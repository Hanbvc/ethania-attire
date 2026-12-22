"""Jalankan server WhatsApp MCP (github.com/lharries/whatsapp-mcp) lewat HTTP untuk AI Agent Ethania.

Server aslinya hanya stdio (untuk Claude Desktop). Skrip ini memakai objek `mcp` yang sama dari
whatsapp-mcp-server/main.py, lalu menyajikannya sebagai MCP Streamable HTTP di /mcp, dilindungi
token Bearer. Hanya untuk 127.0.0.1 di VPS — lihat README.md.

Selain /mcp, ada /inbox (chat pribadi & tag grup yang baru masuk, untuk balasan WhatsApp admin), /link (status + QR) dan /link/start|cancel|logout untuk menautkan nomor dari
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
import re
import sqlite3
import sys
from datetime import datetime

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

STORE = os.path.join(os.environ["WA_MCP_DIR"], "..", "whatsapp-bridge", "store")


def read_inbox(store, after=None, limit=50):
    """Pesan teks untuk kita setelah posisi `after`: chat pribadi, dan pesan grup yang men-tag nomor ini.

    after=None hanya mengembalikan posisi terakhir, supaya pesan lama tidak ikut dijawab.
    Pengirim memakai ID tersamar (@lid); nomor aslinya diambil dari tabel pemetaan milik WhatsApp.
    Pesan grup tanpa tag tidak pernah keluar dari sini. `group` berisi ID grup (None untuk chat pribadi).
    """
    def open_db(name):
        return sqlite3.connect("file:" + os.path.abspath(os.path.join(store, name)) + "?mode=ro", uri=True, timeout=5)

    messages, ids = open_db("messages.db"), open_db("whatsapp.db")
    try:
        last = messages.execute("SELECT COALESCE(MAX(rowid), 0) FROM messages").fetchone()[0]
        if after is None or after > last:
            return {"cursor": last, "messages": []}
        rows = messages.execute(
            "SELECT rowid, id, chat_jid, sender, content, timestamp, is_from_me FROM messages WHERE rowid > ? ORDER BY rowid LIMIT ?",
            (after, limit),
        ).fetchall()

        def plain(jid):
            return (jid or "").split("@")[0].split(":")[0]

        def phone_of_lid(lid):
            found = ids.execute("SELECT pn FROM whatsmeow_lid_map WHERE lid = ?", (lid,)).fetchone()
            return found[0] if found else ""

        # tag di grup tertulis "@<nomor atau lid kita>" di teks pesan
        own = [plain(v) for row in ids.execute("SELECT jid, lid FROM whatsmeow_device") for v in row if plain(v)]
        tag = re.compile("@(?:" + "|".join(map(re.escape, own)) + r")(?!\d)") if own else None

        out, cursor = [], after
        for rowid, msg_id, chat, sender, content, stamp, from_me in rows:
            cursor = rowid
            server = (chat or "").partition("@")[2]
            if from_me or not content:
                continue
            group = None
            if server == "s.whatsapp.net":
                phone = plain(chat)
            elif server == "lid":
                phone = phone_of_lid(plain(chat))
            elif server == "g.us" and tag and tag.search(content):
                group = chat
                content = tag.sub("", content).strip()
                # pengirim yang tidak bisa dipastikan nomornya dilewati
                phone = phone_of_lid(plain(sender))
            else:
                continue
            if phone and content:
                ts = datetime.fromisoformat(str(stamp)).timestamp()
                out.append({"id": msg_id, "phone": phone, "group": group, "text": content, "ts": ts})
        return {"cursor": cursor, "messages": out}
    finally:
        messages.close()
        ids.close()


def inbox(request):
    after = request.query_params.get("after")
    try:
        return JSONResponse(read_inbox(STORE, int(after) if after else None))
    except (sqlite3.Error, ValueError) as e:
        print("inbox:", e, file=sys.stderr)
        return JSONResponse({"error": "inbox_unavailable"}, 503)


app.router.routes.append(Route("/inbox", inbox, methods=["GET"]))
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
