/* Menjalankan API dashboard (worker/index.js) di VPS dengan Node, tanpa Cloudflare Workers.
   Hanya mendengarkan 127.0.0.1; Caddy di depannya mengurus HTTPS, file statis, batas ukuran
   permintaan, dan mengisi X-Client-IP. Rahasia dibaca dari environment (/etc/ethania/web.env). */
import http from 'node:http';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import worker, { ensureSchema, neonDb, syncDocs } from './worker/index.js';
import { createWaBot } from './worker/wa-bot.js';
import { createLoader } from './erp-data.mjs';

const HOST = '127.0.0.1';
const PORT = Number(process.env.PORT || 8787);
const env = {
  DATABASE_URL: process.env.DATABASE_URL,
  SETUP_CODE: process.env.SETUP_CODE,
  ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY,
  WA_MCP_URL: process.env.WA_MCP_URL,
  WA_MCP_TOKEN: process.env.WA_MCP_TOKEN,
};

const running = new Set();          // tugas AI Agent yang masih berjalan
const ctx = {
  waitUntil(p) {
    const t = Promise.resolve(p).catch((e) => console.error('task error', e)).finally(() => running.delete(t));
    running.add(t);
  },
};

function toRequest(req) {
  const headers = new Headers();
  for (let i = 0; i < req.rawHeaders.length; i += 2) headers.append(req.rawHeaders[i], req.rawHeaders[i + 1]);
  // Pembatas percobaan login memakai header ini; nilainya hanya boleh datang dari Caddy.
  headers.set('cf-connecting-ip', headers.get('x-client-ip') || req.socket.remoteAddress || 'x');
  const hasBody = req.method !== 'GET' && req.method !== 'HEAD';
  return new Request(new URL(req.url, 'http://localhost'), {
    method: req.method,
    headers,
    ...(hasBody ? { body: Readable.toWeb(req), duplex: 'half' } : {}),
  });
}

const server = http.createServer(async (req, res) => {
  try {
    if (req.url === '/healthz') { res.end('ok'); return; }
    const r = await worker.fetch(toRequest(req), env, ctx);
    const headers = {};
    r.headers.forEach((v, k) => { if (k !== 'set-cookie') headers[k] = v; });
    const cookies = r.headers.getSetCookie();
    if (cookies.length) headers['set-cookie'] = cookies;
    res.writeHead(r.status, headers);
    if (!r.body) { res.end(); return; }
    await pipeline(Readable.fromWeb(r.body), res);
  } catch (e) {
    if (res.destroyed || (e && e.code === 'ERR_STREAM_PREMATURE_CLOSE')) return; // browser menutup koneksi
    console.error('server error', e);
    if (!res.headersSent) res.writeHead(500, { 'content-type': 'application/json' });
    res.end('{"code":"server","message":"Terjadi kesalahan di server."}');
  }
});
server.requestTimeout = 60_000;     // batas menerima permintaan, bukan lama jawaban
server.listen(PORT, HOST, () => console.log(`Ethania API di http://${HOST}:${PORT}`));

// Balasan WhatsApp untuk admin: pantau pesan masuk tiap beberapa detik (database baru disentuh bila ada pesan).
if (env.DATABASE_URL && env.ANTHROPIC_API_KEY && env.WA_MCP_URL && env.WA_MCP_TOKEN) {
  const db = neonDb(env.DATABASE_URL);
  const siteDir = new URL('../site/', import.meta.url);
  const load = createLoader({ siteDir, sync: (since) => syncDocs(db, since) });
  const bot = createWaBot({ env, db, loadTools: async (user) => load(user) });
  let down = false;
  const loop = async () => {
    try {
      await ensureSchema(db);
      const { done } = await bot.tick();
      ctx.waitUntil(done);
      down = false;
    } catch (e) {
      if (!down) console.error('wa bot: tidak bisa membaca pesan masuk:', (e && e.message) || e);
      down = true;
    }
    setTimeout(loop, down ? 30_000 : 4000);
  };
  loop();
}

// Saat di-restart: berhenti menerima permintaan baru, beri waktu AI Agent menyelesaikan langkahnya.
process.on('SIGTERM', async () => {
  server.close();
  await Promise.race([Promise.all(running), new Promise((r) => setTimeout(r, 25_000))]);
  process.exit(0);
});
