"""Pure-stdlib TCP Source RCON client (no mcrcon dependency)."""

from __future__ import annotations

import socket
import struct
import threading
import time
from typing import Optional

SERVERDATA_AUTH = 3
SERVERDATA_AUTH_RESPONSE = 2
SERVERDATA_EXECCOMMAND = 2
SERVERDATA_RESPONSE_VALUE = 0


class RconError(RuntimeError):
    """Base error for Source RCON communication."""


class RconAuthError(RconError):
    """Raised when RCON authentication fails."""


class RconClient:
    """Thread-safe pure-Python Source RCON client."""

    def __init__(
        self,
        host: str = "127.0.0.1",
        port: int = 25587,
        password: str = "starfall_e2e",
        timeout: float = 10.0,
    ) -> None:
        self.host = host
        self.port = int(port)
        self.password = password
        self.timeout = float(timeout)
        self._sock: Optional[socket.socket] = None
        self._req_id = 0
        self._lock = threading.Lock()

    def __enter__(self) -> "RconClient":
        self.connect()
        return self

    def __exit__(self, exc_type: object, exc_val: object, exc_tb: object) -> None:
        self.close()

    def connect(self, retries: int = 3, retry_delay: float = 1.0) -> None:
        last_exc: Optional[Exception] = None
        for attempt in range(max(1, retries)):
            try:
                sock = socket.create_connection((self.host, self.port), timeout=self.timeout)
                sock.settimeout(self.timeout)
                self._sock = sock
                self._authenticate()
                return
            except RconAuthError:
                self.close()
                raise
            except (OSError, RconError) as exc:
                last_exc = exc
                self.close()
                if attempt + 1 < retries:
                    time.sleep(retry_delay)
        raise RconError(f"Failed to connect/auth RCON {self.host}:{self.port}: {last_exc}")

    def close(self) -> None:
        if self._sock is not None:
            try:
                self._sock.close()
            except OSError:
                pass
            self._sock = None

    def _next_id(self) -> int:
        self._req_id = (self._req_id % 100000) + 1
        return self._req_id

    def _send_packet(self, req_id: int, pkt_type: int, body: str) -> None:
        assert self._sock is not None
        payload = body.encode("utf-8") + b"\x00\x00"
        length = 4 + 4 + len(payload)
        frame = struct.pack("<iii", length, req_id, pkt_type) + payload
        self._sock.sendall(frame)

    def _recv_exact(self, n: int) -> bytes:
        assert self._sock is not None
        chunks: list[bytes] = []
        remaining = n
        while remaining > 0:
            data = self._sock.recv(remaining)
            if not data:
                raise RconError("RCON socket closed by remote server")
            chunks.append(data)
            remaining -= len(data)
        return b"".join(chunks)

    def _read_packet(self) -> tuple[int, int, str]:
        hdr = self._recv_exact(4)
        (length,) = struct.unpack("<i", hdr)
        if length < 10 or length > 65536:
            raise RconError(f"Invalid RCON packet length: {length}")
        body = self._recv_exact(length)
        req_id, pkt_type = struct.unpack("<ii", body[:8])
        text_bytes = body[8:-2]
        return req_id, pkt_type, text_bytes.decode("utf-8", errors="replace")

    def _authenticate(self) -> None:
        auth_id = self._next_id()
        self._send_packet(auth_id, SERVERDATA_AUTH, self.password)
        # Source RCON may send an empty SERVERDATA_RESPONSE_VALUE before SERVERDATA_AUTH_RESPONSE
        for _ in range(3):
            resp_id, pkt_type, _ = self._read_packet()
            if pkt_type == SERVERDATA_AUTH_RESPONSE:
                if resp_id == -1:
                    raise RconAuthError("RCON authentication rejected (-1)")
                if resp_id == auth_id:
                    return
        raise RconAuthError("RCON authentication timed out without AUTH_RESPONSE")

    def command(self, cmd: str, *, auto_reconnect: bool = True) -> str:
        """Execute a single Minecraft server command via RCON and return text response."""
        with self._lock:
            for attempt in range(2):
                if self._sock is None:
                    if not auto_reconnect:
                        raise RconError("RCON socket is not connected")
                    self.connect()
                try:
                    req_id = self._next_id()
                    self._send_packet(req_id, SERVERDATA_EXECCOMMAND, cmd)
                    resp_id, _pkt_type, body = self._read_packet()
                    if resp_id != req_id:
                        raise RconError(f"Unexpected RCON response id {resp_id} != {req_id}")
                    # Handle multi-packet response using an empty sentinel if buffer still has fragments
                    if len(body.encode("utf-8")) >= 3800:
                        sentinel_id = self._next_id()
                        self._send_packet(sentinel_id, SERVERDATA_RESPONSE_VALUE, "")
                        parts = [body]
                        while True:
                            r_id, _p_type, chunk = self._read_packet()
                            if r_id == sentinel_id:
                                break
                            if r_id == req_id:
                                parts.append(chunk)
                        return "".join(parts)
                    return body
                except (OSError, RconError):
                    self.close()
                    if attempt == 0 and auto_reconnect:
                        continue
                    raise
        raise RconError("Unreachable")
