"""Open the bundled static viewer on loopback. Run after npm run build or from the ZIP."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import re
import webbrowser


class ViewerHandler(SimpleHTTPRequestHandler):
    """Allow a chapter jump without first loading the entire MP4."""

    def do_GET(self):
        path = Path(self.translate_path(self.path))
        if path.suffix != ".mp4" or not path.is_file():
            return super().do_GET()
        size = path.stat().st_size
        match = re.fullmatch(r"bytes=(\d+)-(\d*)", self.headers.get("Range", ""))
        start, end = 0, size - 1
        if match:
            start = int(match[1])
            end = min(end, int(match[2] or end))
            if start > end:
                self.send_response(416)
                self.send_header("Content-Range", f"bytes */{size}")
                self.end_headers()
                return
        self.send_response(206 if match else 200)
        self.send_header("Content-Type", "video/mp4")
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Content-Length", str(end - start + 1))
        if match:
            self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
        self.end_headers()
        with path.open("rb") as video:
            video.seek(start)
            try:
                while video.tell() <= end:
                    block = video.read(min(65536, end + 1 - video.tell()))
                    if not block:
                        break
                    self.wfile.write(block)
            except (ConnectionAbortedError, ConnectionResetError, BrokenPipeError):
                pass  # The viewer closed the player or jumped to another chapter.


if __name__ == "__main__":
    root = Path(__file__).resolve().parent / "dist"
    if not (root / "index.html").is_file():
        raise SystemExit("Build first with npm ci followed by npm run build, or use the bundled ZIP.")
    handler = partial(ViewerHandler, directory=str(root))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
        url = f"http://127.0.0.1:{server.server_port}/"
        print(f"QUORUM is available at {url}  Press Ctrl+C to stop.", flush=True)
        webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass

