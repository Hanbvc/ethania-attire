/* ==========================================================================
   ETHANIA ERP — API (Cloudflare Worker + Neon Postgres)
   Login dengan email & kata sandi, sesi cookie HttpOnly, data bersama di
   Neon (Postgres). Hanya /api/* yang lewat sini; file statis dilayani langsung
   oleh Cloudflare. Rahasia: DATABASE_URL (string koneksi Neon) dan SETUP_CODE;
   untuk AI Agent: ANTHROPIC_API_KEY, opsional WA_MCP_URL + WA_MCP_TOKEN (lihat agent.js).
   ========================================================================== */

import { neon } from '@neondatabase/serverless';
import { AGENT_SCHEMA, agentStatus, runAgent, waLink } from './agent.js';


/* ---------- akses database ---------- */
// db.all(sql, params) → baris; db.one → satu baris atau null; db.tx([[sql, params], …]) → satu transaksi
export function neonDb(url) {
  const sql = neon(url);
  return {
    all: (text, params = []) => sql.query(text, params),
    one: async (text, params = []) => (await sql.query(text, params))[0] || null,
    tx: (stmts) => sql.transaction((t) => stmts.map(([text, params = []]) => t.query(text, params))),
  };
}

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (id text PRIMARY KEY, email text NOT NULL UNIQUE, name text NOT NULL, role text NOT NULL CHECK (role IN ('owner', 'editor', 'viewer')), pass_hash text NOT NULL, created_at bigint NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS sessions (token_hash text PRIMARY KEY, user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires_at bigint NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id)`,
  `CREATE TABLE IF NOT EXISTS login_attempts (k text PRIMARY KEY, fails integer NOT NULL DEFAULT 0, locked_until bigint NOT NULL DEFAULT 0)`,
  `CREATE SEQUENCE IF NOT EXISTS docs_seq`,
  `CREATE TABLE IF NOT EXISTS docs (col text NOT NULL, id text NOT NULL, data jsonb NOT NULL, deleted boolean NOT NULL DEFAULT false, seq bigint NOT NULL, PRIMARY KEY (col, id))`,
  `CREATE INDEX IF NOT EXISTS docs_seq_idx ON docs(seq)`,
  ...AGENT_SCHEMA,
  // nomor WhatsApp akun (format 62…): hanya nomor ini yang dijawab AI Agent lewat WhatsApp
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS wa_phone text`,
  `CREATE UNIQUE INDEX IF NOT EXISTS users_wa_phone_idx ON users(wa_phone) WHERE wa_phone IS NOT NULL`,
];
let schemaReady = null;
export function ensureSchema(db) {
  if (!schemaReady) {
    schemaReady = db.tx(SCHEMA.map((s) => [s])).catch(async () => {
      // dua permintaan pertama bisa saling bentrok saat membuat tabel; coba sekali lagi
      await new Promise((r) => setTimeout(r, 300));
      await db.tx(SCHEMA.map((s) => [s]));
    }).catch((e) => { schemaReady = null; throw e; });
  }
  return schemaReady;
}

const COLS = new Set(['koleksi', 'foto', 'pesanan', 'pelanggan', 'biaya', 'perbaikan', 'stok', 'pengaturan']);
const ROLES = ['owner', 'editor', 'viewer'];
const COOKIE = 'ethania_session';
const SESSION_MS = 30 * 24 * 3600 * 1000;
const PBKDF2_ITER = 100000;       // batas tertinggi yang didukung Workers
const MAX_DOC = 1_500_000;        // byte per dokumen (foto dikecilkan di sisi klien)
const MAX_FAILS = 5;
const LOCK_MS = 15 * 60 * 1000;

const enc = new TextEncoder();
const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const b64url = (buf) => b64(buf).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
  });
}
const fail = (status, code, message) => json({ code, message }, status);

/* ---------- kata sandi & token ---------- */
async function hashPassword(password, salt = crypto.getRandomValues(new Uint8Array(16))) {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: PBKDF2_ITER }, key, 256);
  return `pbkdf2$${PBKDF2_ITER}$${b64(salt)}$${b64(bits)}`;
}
async function verifyPassword(password, stored) {
  const [scheme, iter, salt, hash] = String(stored).split('$');
  if (scheme !== 'pbkdf2' || +iter !== PBKDF2_ITER) return false;
  const again = await hashPassword(password, unb64(salt));
  const a = enc.encode(again.split('$')[3]);
  const b = enc.encode(hash);
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}
const sha256 = async (s) => b64url(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const newToken = () => b64url(crypto.getRandomValues(new Uint8Array(32)));
const newId = () => b64url(crypto.getRandomValues(new Uint8Array(9)));

function cookieOf(req, name) {
  const m = (req.headers.get('cookie') || '').split(/;\s*/).find((c) => c.startsWith(name + '='));
  return m ? decodeURIComponent(m.slice(name.length + 1)) : '';
}
const sessionCookie = (value, maxAge) => `${COOKIE}=${value}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`;

async function currentUser(req, db) {
  const t = cookieOf(req, COOKIE);
  if (!t) return null;
  const row = await db.one(
    'SELECT u.id, u.email, u.name, u.role, s.expires_at FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = $1',
    [await sha256(t)],
  );
  if (!row || Number(row.expires_at) < Date.now()) return null;
  return { id: row.id, email: row.email, name: row.name, role: row.role };
}
const publicUser = (u) => ({ id: u.id, email: u.email, name: u.name, role: u.role });

async function startSession(db, userId) {
  const token = newToken();
  await db.tx([
    ['DELETE FROM sessions WHERE expires_at < $1', [Date.now()]],
    ['INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)', [await sha256(token), userId, Date.now() + SESSION_MS]],
  ]);
  return sessionCookie(token, SESSION_MS / 1000);
}

/* ---------- validasi ---------- */
/** Nomor WhatsApp → format internasional tanpa "+" (0812… → 62812…). '' = kosongkan, null = tidak valid. */
export function normWaPhone(value) {
  let d = String(value || '').replace(/\D/g, '');
  if (!d) return String(value || '').trim() ? null : '';
  if (d.startsWith('0')) d = '62' + d.slice(1);
  else if (d.startsWith('8')) d = '62' + d;
  return d.length >= 10 && d.length <= 15 ? d : null;
}
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
function checkNewUser(b) {
  const email = String(b.email || '').trim().toLowerCase();
  const name = String(b.name || '').trim().slice(0, 60) || email.split('@')[0];
  const password = String(b.password || '');
  if (email.length > 254 || !EMAIL.test(email)) return { error: 'Email tidak valid.' };
  if (password.length < 8 || password.length > 200) return { error: 'Kata sandi minimal 8 karakter.' };
  return { email, name, password };
}

async function readJson(req) {
  const len = +req.headers.get('content-length') || 0;
  if (len > MAX_DOC + 1000) throw { status: 413, code: 'too_large', message: 'Data terlalu besar.' };
  try { return await req.json(); } catch (e) { throw { status: 400, code: 'bad_json', message: 'Permintaan tidak valid.' }; }
}

/* ---------- pembatasan percobaan login ---------- */
const attemptKey = async (req, id) => sha256((req.headers.get('cf-connecting-ip') || 'x') + '|' + id);
const getAttempt = (db, k) => db.one('SELECT fails, locked_until FROM login_attempts WHERE k = $1', [k]);
const isLocked = (att) => !!att && Number(att.locked_until) > Date.now();
async function noteFail(db, k, att) {
  const fails = (att ? att.fails : 0) + 1;
  await db.all(
    'INSERT INTO login_attempts (k, fails, locked_until) VALUES ($1, $2, $3) ON CONFLICT (k) DO UPDATE SET fails = EXCLUDED.fails, locked_until = EXCLUDED.locked_until',
    [k, fails, fails >= MAX_FAILS ? Date.now() + LOCK_MS : 0],
  );
}

/* ---------- dokumen ---------- */
const UPSERT = `INSERT INTO docs (col, id, data, deleted, seq) VALUES ($1, $2, $3::jsonb, $4, nextval('docs_seq'))
  ON CONFLICT (col, id) DO UPDATE SET data = EXCLUDED.data, deleted = EXCLUDED.deleted, seq = EXCLUDED.seq`;

/** Dokumen yang berubah sejak `since`, dikelompokkan per koleksi. */
export async function syncDocs(db, since) {
  const rows = await db.all('SELECT col, id, data, deleted, seq FROM docs WHERE seq > $1 ORDER BY seq LIMIT 3000', [since]);
  const cols = {};
  let seq = since;
  for (const r of rows) {
    const c = (cols[r.col] ||= { set: [], del: [] });
    if (r.deleted) c.del.push(r.id); else c.set.push([r.id, r.data]);
    seq = Math.max(seq, Number(r.seq));
  }
  return { seq, more: rows.length === 3000, cols };
}

async function handle(req, env, ctx) {
  const url = new URL(req.url);
  const path = url.pathname.replace(/\/+$/, '');
  const method = req.method;
  if (!path.startsWith('/api/')) return new Response('Not found', { status: 404 });

  // permintaan yang mengubah data wajib membawa header khusus (cadangan selain SameSite=Strict)
  if (method !== 'GET' && method !== 'HEAD' && req.headers.get('x-requested-with') !== 'ethania') {
    return fail(403, 'csrf', 'Permintaan ditolak.');
  }
  const db = env.__db || (env.DATABASE_URL ? neonDb(env.DATABASE_URL) : null);
  if (!db) return fail(503, 'no_database', 'Database belum dikonfigurasi.');
  await ensureSchema(db);

  /* --- sesi --- */
  if (path === '/api/session' && method === 'GET') {
    const user = await currentUser(req, db);
    const { n } = await db.one('SELECT COUNT(*)::int AS n FROM users');
    return json({ user: user ? publicUser(user) : null, setup: n === 0 });
  }

  if (path === '/api/setup' && method === 'POST') {
    const { n } = await db.one('SELECT COUNT(*)::int AS n FROM users');
    if (n > 0) return fail(403, 'already_setup', 'Akun pemilik sudah dibuat.');
    const b = await readJson(req);
    const k = await attemptKey(req, 'setup');
    const att = await getAttempt(db, k);
    if (isLocked(att)) return fail(429, 'locked', 'Terlalu banyak percobaan. Coba lagi nanti.');
    if (!env.SETUP_CODE || String(b.code || '').trim() !== env.SETUP_CODE) {
      await noteFail(db, k, att);
      return fail(403, 'bad_code', 'Kode pengaturan salah.');
    }
    const v = checkNewUser(b);
    if (v.error) return fail(400, 'invalid', v.error);
    const id = newId();
    // atomik: hanya berhasil bila belum ada pengguna sama sekali
    const made = await db.one(
      `INSERT INTO users (id, email, name, role, pass_hash, created_at)
       SELECT $1, $2, $3, 'owner', $4, $5 WHERE NOT EXISTS (SELECT 1 FROM users) RETURNING id`,
      [id, v.email, v.name, await hashPassword(v.password), Date.now()],
    );
    if (!made) return fail(403, 'already_setup', 'Akun pemilik sudah dibuat.');
    const cookie = await startSession(db, id);
    return json({ user: { id, email: v.email, name: v.name, role: 'owner' } }, 200, { 'set-cookie': cookie });
  }

  if (path === '/api/login' && method === 'POST') {
    const b = await readJson(req);
    const email = String(b.email || '').trim().toLowerCase();
    const password = String(b.password || '');
    const k = await attemptKey(req, email);
    const att = await getAttempt(db, k);
    if (isLocked(att)) return fail(429, 'locked', 'Terlalu banyak percobaan. Coba lagi dalam 15 menit.');
    const u = await db.one('SELECT * FROM users WHERE email = $1', [email]);
    // selalu hitung hash agar waktu respons tidak membocorkan keberadaan akun
    const ok = u ? await verifyPassword(password, u.pass_hash) : (await hashPassword(password), false);
    if (!ok) {
      await noteFail(db, k, att);
      return fail(401, 'bad_login', 'Email atau kata sandi salah.');
    }
    await db.all('DELETE FROM login_attempts WHERE k = $1', [k]);
    return json({ user: publicUser(u) }, 200, { 'set-cookie': await startSession(db, u.id) });
  }

  if (path === '/api/logout' && method === 'POST') {
    const t = cookieOf(req, COOKIE);
    if (t) await db.all('DELETE FROM sessions WHERE token_hash = $1', [await sha256(t)]);
    return json({ ok: true }, 200, { 'set-cookie': sessionCookie('', 0) });
  }

  /* --- selebihnya wajib login --- */
  const user = await currentUser(req, db);
  if (!user) return fail(401, 'unauthenticated', 'Silakan masuk.');
  const canWrite = user.role === 'owner' || user.role === 'editor';

  if (path === '/api/password' && method === 'POST') {
    const b = await readJson(req);
    const row = await db.one('SELECT pass_hash FROM users WHERE id = $1', [user.id]);
    if (!(await verifyPassword(String(b.current || ''), row.pass_hash))) return fail(403, 'bad_password', 'Kata sandi saat ini salah.');
    const v = checkNewUser({ email: user.email, password: b.password });
    if (v.error) return fail(400, 'invalid', v.error);
    const t = cookieOf(req, COOKIE);
    await db.tx([
      ['UPDATE users SET pass_hash = $1 WHERE id = $2', [await hashPassword(v.password), user.id]],
      ['DELETE FROM sessions WHERE user_id = $1 AND token_hash <> $2', [user.id, await sha256(t)]],
    ]);
    return json({ ok: true });
  }

  /* --- AI Agent: status (GET) dan percakapan (POST, jawaban NDJSON bertahap) --- */
  if (path === '/api/agent') {
    if (method === 'GET') return json(await agentStatus(env));
    if (method === 'POST') {
      const body = await readJson(req);
      const { readable, writable } = new TransformStream();
      const w = writable.getWriter();
      const emit = (e) => w.write(enc.encode(JSON.stringify(e) + '\n')).catch(() => {});
      const ping = setInterval(() => emit({ type: 'ping' }), 10000); // jaga koneksi saat model berpikir lama
      const task = runAgent({ env, db, user, canWrite, body, emit })
        .catch((e) => { console.error('agent error', (e && e.stack) || e); emit({ type: 'error', message: 'Terjadi kesalahan di server.' }); })
        .finally(() => { clearInterval(ping); w.close().catch(() => {}); });
      if (ctx) ctx.waitUntil(task);
      return new Response(readable, { headers: { 'content-type': 'application/x-ndjson; charset=utf-8', 'cache-control': 'no-store', 'x-accel-buffering': 'no' } });
    }
  }

  /* --- nomor WhatsApp AI Agent: pemilik & editor boleh menautkan, hanya pemilik yang boleh melepas --- */
  const wm = path.match(/^\/api\/whatsapp(?:\/(start|cancel|logout))?$/);
  if (wm) {
    if (!canWrite) return fail(403, 'forbidden', 'Hanya pemilik dan editor yang boleh mengatur WhatsApp.');
    if (wm[1] === 'logout' && user.role !== 'owner') return fail(403, 'forbidden', 'Hanya pemilik yang boleh melepas nomor WhatsApp.');
    if (!wm[1] && method === 'GET') return json(await waLink(env));
    if (wm[1] && method === 'POST') return json(await waLink(env, wm[1]));
  }

  /* --- nama tampilan semua pengguna (untuk riwayat) --- */
  if (path === '/api/directory' && method === 'GET') {
    return json({ users: await db.all('SELECT email, name FROM users') });
  }

  /* --- kelola pengguna (hanya pemilik) --- */
  if (path === '/api/users') {
    if (user.role !== 'owner') return fail(403, 'forbidden', 'Hanya pemilik yang boleh mengelola pengguna.');
    if (method === 'GET') {
      const rows = await db.all('SELECT id, email, name, role, wa_phone, created_at FROM users ORDER BY created_at');
      return json({ users: rows.map((r) => ({ ...r, created_at: Number(r.created_at) })) });
    }
    if (method === 'POST') {
      const b = await readJson(req);
      const v = checkNewUser(b);
      if (v.error) return fail(400, 'invalid', v.error);
      const role = ROLES.includes(b.role) && b.role !== 'owner' ? b.role : 'editor';
      if (await db.one('SELECT 1 FROM users WHERE email = $1', [v.email])) return fail(409, 'exists', 'Email sudah terdaftar.');
      const id = newId();
      await db.all('INSERT INTO users (id, email, name, role, pass_hash, created_at) VALUES ($1, $2, $3, $4, $5, $6)',
        [id, v.email, v.name, role, await hashPassword(v.password), Date.now()]);
      return json({ user: { id, email: v.email, name: v.name, role } });
    }
  }
  const um = path.match(/^\/api\/users\/([\w-]+)$/);
  if (um) {
    if (user.role !== 'owner') return fail(403, 'forbidden', 'Hanya pemilik yang boleh mengelola pengguna.');
    const target = await db.one('SELECT id, role FROM users WHERE id = $1', [um[1]]);
    if (!target) return fail(404, 'not_found', 'Pengguna tidak ditemukan.');
    if (method === 'DELETE') {
      if (target.id === user.id) return fail(400, 'self', 'Akun sendiri tidak bisa dihapus.');
      await db.all('DELETE FROM users WHERE id = $1', [target.id]);
      return json({ ok: true });
    }
    if (method === 'PATCH') {
      const b = await readJson(req);
      const stmts = [];
      if (b.role !== undefined) {
        if (!ROLES.includes(b.role) || b.role === 'owner' || target.role === 'owner') return fail(400, 'invalid', 'Peran tidak valid.');
        stmts.push(['UPDATE users SET role = $1 WHERE id = $2', [b.role, target.id]]);
      }
      if (b.password) {
        const v = checkNewUser({ email: 'x@x.xx', password: b.password });
        if (v.error) return fail(400, 'invalid', v.error);
        stmts.push(['UPDATE users SET pass_hash = $1 WHERE id = $2', [await hashPassword(v.password), target.id]]);
        stmts.push(['DELETE FROM sessions WHERE user_id = $1', [target.id]]);
      }
      if (b.waPhone !== undefined) {
        const phone = normWaPhone(b.waPhone);
        if (phone === null) return fail(400, 'invalid', 'Nomor WhatsApp tidak valid.');
        if (phone && await db.one('SELECT 1 FROM users WHERE wa_phone = $1 AND id <> $2', [phone, target.id])) return fail(409, 'exists', 'Nomor WhatsApp sudah dipakai akun lain.');
        stmts.push(['UPDATE users SET wa_phone = $1 WHERE id = $2', [phone || null, target.id]]);
      }
      if (stmts.length) await db.tx(stmts);
      return json({ ok: true });
    }
  }

  /* --- sinkronisasi dokumen --- */
  if (path === '/api/sync' && method === 'GET') {
    return json(await syncDocs(db, Math.max(0, +url.searchParams.get('since') || 0)));
  }

  const dm = path.match(/^\/api\/docs\/(\w+)\/([\w.-]{1,64})$/);
  if (dm) {
    const [, col, id] = dm;
    if (!COLS.has(col)) return fail(404, 'not_found', 'Koleksi tidak dikenal.');
    if (method === 'GET') {
      const row = await db.one('SELECT 1 AS x FROM docs WHERE col = $1 AND id = $2 AND NOT deleted', [col, id]);
      return row ? json({ exists: true }) : fail(404, 'not_found', 'Tidak ada.');
    }
    if (!canWrite) return fail(403, 'readonly', 'Akun ini hanya bisa melihat.');
    if (method === 'PUT' || method === 'PATCH') {
      const body = await readJson(req);
      if (!body || typeof body !== 'object' || Array.isArray(body)) return fail(400, 'invalid', 'Data tidak valid.');
      const dataJson = JSON.stringify(body);
      if (dataJson.length > MAX_DOC) return fail(413, 'too_large', 'Data terlalu besar.');
      if (method === 'PUT') {
        await db.all(UPSERT, [col, id, dataJson, false]);
      } else {
        // gabung dangkal secara atomik di database
        const rows = await db.all(
          "UPDATE docs SET data = data || $3::jsonb, seq = nextval('docs_seq') WHERE col = $1 AND id = $2 AND NOT deleted RETURNING id",
          [col, id, dataJson],
        );
        if (!rows.length) return fail(404, 'invalid_argument', 'Dokumen tidak ditemukan.');
      }
      return json({ ok: true });
    }
    if (method === 'DELETE') {
      await db.all(UPSERT, [col, id, 'null', true]);
      return json({ ok: true });
    }
  }

  return fail(404, 'not_found', 'Tidak ditemukan.');
}

export default {
  async fetch(req, env, ctx) {
    try {
      return await handle(req, env, ctx);
    } catch (e) {
      if (e && e.status) return fail(e.status, e.code, e.message);
      console.error('api error', (e && e.stack) || e);
      return fail(500, 'server', 'Terjadi kesalahan di server.');
    }
  },
};
