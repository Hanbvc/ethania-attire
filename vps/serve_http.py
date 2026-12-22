"""Jalankan server WhatsApp MCP (github.com/lharries/whatsapp-mcp) lewat HTTP untuk AI Agent Ethania.

Server aslinya hanya stdio (untuk Claude Desktop). Skrip ini memakai objek `mcp` yang sama dari
whatsapp-mcp-server/main.py, lalu menyajikannya sebagai MCP Streamable HTTP di /mcp, dilindungi
token Bearer. Hanya untuk 127.0.0.1 di VPS — lihat README.md.

Selain /mcp, ada /link (status + QR) dan /link/start|cancel|logout untuk menautkan nomor dari
Pengaturan dashboard; semuanya diteruskan ke whatsapp-bridge di mesin yang sama.

Env:
  WA_MCP_DIR    folder whatsapp-mcp-server (berisi main.py)       wajib
  WA_MCP_TOKEN  token rahasia, sama dengan milik ethania-web       wajib, min. 32 karakter
  HOST / PORT   default 127.0.0.1 / 8090 (jangan dibuka ke publik tanpa HTTPS)
  BRIDGE_URL    default http://127.0.0.1:8080

Butuh paket mcp 1.x versi baru (>=1.12,<2): `uv add "mcp[cli]>=1.12,<2" uvicorn` di folder server.
"""
import hmac
import os
import sys

import httpx
import uvicorn
from starlette.responses import JSONResponse, Response
from starlette.routing import Route

TOKEN = os.environ.get("WA_MCP_TOKEN", "")
if len(TOKEN) < 32:
    sys.exit("WA_MCP_TOKEN wajib diisi (minimal 32 karakter).")
sys.path.insert(0, os.environ["WA_MCP_DIR"])

from main import mcp  # noqa: E402  (objek FastMCP dari whatsapp-mcp-server)

# Alat yang dipakai AI Agent. Alat berkas (send_file, send_audio_message, download_media) memakai
# path di server, jadi tidak dibuka lewat HTTP.
ALLOWED = {
    "search_contacts", "list_chats", "list_messages", "get_chat", "get_direct_chat_by_contact",
    "get_contact_chats", "get_last_interaction", "get_message_context", "send_message",
}
for name in [t.name for t in mcp._tool_manager.list_tools()]:
    if name not in ALLOWED:
        mcp._tool_manager._tools.pop(name, None)

mcp.settings.stateless_http = True   # tiap permintaan berdiri sendiri; aman di belakang proxy
mcp.settings.json_response = True
app = mcp.streamable_http_app()

BRIDGE = os.environ.get("BRIDGE_URL", "http://127.0.0.1:8080").rstrip("/")


async def link(request):
    """Teruskan status / aksi penautan nomor ke bridge."""
    try:
        async with httpx.AsyncClient(timeout=30) as http:
            r = await http.request(request.method, BRIDGE + "/api" + request.url.path)
        return Response(r.content, r.status_code, media_type="application/json")
    except httpx.HTTPError:
        return JSONResponse({"error": "bridge_down"}, 502)


app.router.routes.append(Route("/link", link, methods=["GET"]))
for action in ("start", "cancel", "logout"):
    app.router.routes.append(Route(f"/link/{action}", link, methods=["POST"]))
EXPECTED = ("Bearer " + TOKEN).encode()


class BearerAuth:
    """Tolak semua permintaan tanpa header Authorization: Bearer <WA_MCP_TOKEN>."""

    def __init__(self, inner):
        self.inner = inner

    async def __call__(self, scope, receive, send):
        if scope["type"] == "http":
            got = dict(scope.get("headers") or []).get(b"authorization", b"")
            if not hmac.compare_digest(got, EXPECTED):
                await send({"type": "http.response.start", "status": 401, "headers": [(b"content-type", b"application/json")]})
                await send({"type": "http.response.body", "body": b'{"error":"unauthorized"}'})
                return
        await self.inner(scope, receive, send)


if __name__ == "__main__":
    uvicorn.run(BearerAuth(app), host=os.environ.get("HOST", "127.0.0.1"), port=int(os.environ.get("PORT", "8090")), proxy_headers=True)
