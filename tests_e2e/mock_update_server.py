"""Local mock HTTP server on 127.0.0.1 for R3 cloud-update E2E tests."""

from __future__ import annotations

from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import hashlib
import io
import json
import threading
import time
from typing import Any
import zipfile


def build_dummy_override_zip() -> tuple[bytes, str]:
    """Build an in-memory overrides_server.zip with SHA-256."""
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        zf.writestr("config/starfall_e2e_dummy.txt", "ok\n")
    raw = buf.getvalue()
    return raw, hashlib.sha256(raw).hexdigest()


class MockUpdateServer:
    """Thread-safe ephemeral HTTP server serving /manifest.json and /overrides_server.zip."""

    def __init__(
        self,
        *,
        version: str = "0.22.1",
        client_mods_fingerprint: str = "same_mods_fp",
        client_fingerprint: str = "same_client_fp",
        status_code: int = 200,
        raw_body: str | None = None,
        delay_sec: float = 0.0,
    ) -> None:
        self.version = version
        self.client_mods_fingerprint = client_mods_fingerprint
        self.client_fingerprint = client_fingerprint
        self.status_code = int(status_code)
        self.raw_body = raw_body
        self.delay_sec = float(delay_sec)
        self.requests: list[dict[str, Any]] = []
        self._lock = threading.Lock()
        self._zip_bytes, self._zip_sha = build_dummy_override_zip()
        self._httpd: ThreadingHTTPServer | None = None
        self._thread: threading.Thread | None = None
        self.port: int = 0

    @property
    def manifest_url(self) -> str:
        return f"http://127.0.0.1:{self.port}/manifest.json"

    def configure(
        self,
        *,
        version: str | None = None,
        client_mods_fingerprint: str | None = None,
        client_fingerprint: str | None = None,
        status_code: int | None = None,
        raw_body: str | None = None,
        clear_raw_body: bool = False,
        delay_sec: float | None = None,
    ) -> None:
        with self._lock:
            if version is not None:
                self.version = version
            if client_mods_fingerprint is not None:
                self.client_mods_fingerprint = client_mods_fingerprint
            if client_fingerprint is not None:
                self.client_fingerprint = client_fingerprint
            if status_code is not None:
                self.status_code = int(status_code)
            if clear_raw_body:
                self.raw_body = None
            elif raw_body is not None:
                self.raw_body = raw_body
            if delay_sec is not None:
                self.delay_sec = float(delay_sec)

    def set_zip(self, raw: bytes) -> str:
        """Serve a custom /overrides_server.zip (hot-update E2E); returns its sha256."""
        with self._lock:
            self._zip_bytes = bytes(raw)
            self._zip_sha = hashlib.sha256(self._zip_bytes).hexdigest()
            return self._zip_sha

    def start(self) -> "MockUpdateServer":
        parent = self

        class _Handler(BaseHTTPRequestHandler):
            def do_GET(self) -> None:
                with parent._lock:
                    delay = parent.delay_sec
                    code = parent.status_code
                    raw_override = parent.raw_body
                    ver = parent.version
                    cm_fp = parent.client_mods_fingerprint
                    c_fp = parent.client_fingerprint
                    zip_bytes = parent._zip_bytes
                    zip_sha = parent._zip_sha
                    parent.requests.append(
                        {"path": self.path, "time": time.time(), "ua": self.headers.get("User-Agent", "")}
                    )

                if delay > 0.0:
                    time.sleep(delay)

                if self.path.startswith("/overrides_server.zip"):
                    self.send_response(200)
                    self.send_header("Content-Type", "application/zip")
                    self.send_header("Content-Length", str(len(zip_bytes)))
                    self.end_headers()
                    self.wfile.write(zip_bytes)
                    return

                if code != 200:
                    msg = (raw_override or f"Mock HTTP {code}").encode("utf-8")
                    self.send_response(code)
                    self.send_header("Content-Type", "text/plain; charset=utf-8")
                    self.send_header("Content-Length", str(len(msg)))
                    self.end_headers()
                    self.wfile.write(msg)
                    return

                if raw_override is not None:
                    payload = raw_override.encode("utf-8")
                else:
                    manifest = {
                        "version": ver,
                        "minecraft_version": "1.21.1",
                        "client_mods_fingerprint": cm_fp,
                        "client_fingerprint": c_fp,
                        "mods": [],
                        "overrides_server": {
                            "url": f"http://127.0.0.1:{parent.port}/overrides_server.zip",
                            "sha256": zip_sha,
                        },
                    }
                    payload = json.dumps(manifest, ensure_ascii=False, indent=2).encode("utf-8")

                self.send_response(200)
                self.send_header("Content-Type", "application/json; charset=utf-8")
                self.send_header("Content-Length", str(len(payload)))
                self.end_headers()
                self.wfile.write(payload)

            def log_message(self, format: str, *args: Any) -> None:
                return

        self._httpd = ThreadingHTTPServer(("127.0.0.1", 0), _Handler)
        self.port = int(self._httpd.server_address[1])
        self._thread = threading.Thread(target=self._httpd.serve_forever, daemon=True, name="MockUpdateHTTP")
        self._thread.start()
        return self

    def stop(self) -> None:
        if self._httpd is not None:
            try:
                self._httpd.shutdown()
                self._httpd.server_close()
            except OSError:
                pass
            self._httpd = None
        if self._thread is not None:
            self._thread.join(timeout=3.0)
            self._thread = None

    def __enter__(self) -> "MockUpdateServer":
        return self.start()

    def __exit__(self, exc_type: object, exc_val: object, exc_tb: object) -> None:
        self.stop()
