/* ==========================================================================
   ETHANIA ERP — balasan WhatsApp AI Agent untuk admin
   --------------------------------------------------------------------------
   Server VPS memantau pesan masuk di nomor WhatsApp Ethania. Hanya nomor yang
   didaftarkan di dashboard (Pengaturan → Pengguna) yang dijawab: lewat chat
   pribadi, atau di grup bila nomor Ethania di-tag (balasan ke grup itu).
   Pengirim lain, pesan grup tanpa tag, dan pesan lama diabaikan tanpa balasan.
   Di sini AI hanya bisa MEMBACA data butik: tidak ada alat tambah data,
   buat file, baca chat, atau kirim ke nomor lain. Tujuan balasan (pengirim,
   atau grup tempat di-tag) ditentukan oleh server, bukan oleh model.
   ========================================================================== */

import Anthropic from '@anthropic-ai/sdk';
import { CLIENT_TOOLS, MODEL, friendlyError, mcpClient, mcpText } from './agent.js';

const MAX_AGE = 5 * 60 * 1000;      // pesan lebih tua dari ini tidak dijawab (mis. riwayat saat baru ditautkan)
const PER_HOUR = 30;                // pertanyaan per nomor per jam
const HISTORY_TTL = 60 * 60 * 1000;
const HISTORY_TURNS = 8;
const MAX_STEPS = 8;
const MAX_RESULT = 20000;
const MAX_REPLY = 3500;             // karakter per pesan WhatsApp

const READ_TOOLS = CLIENT_TOOLS.filter((t) => !t.write).map(({ name, description, input_schema }) => ({ name, description, input_schema }));

const SYSTEM = `Kamu adalah AI Agent Ethania Attire (butik penyewaan kebaya premium di Malang) yang menjawab admin butik lewat WhatsApp.
- Jawab berdasarkan data dari alat. Jangan mengarang angka, nama, tanggal, atau status; bila data tidak ada, katakan.
- Di WhatsApp kamu hanya bisa membaca data. Untuk menambah pesanan atau pembayaran, membuat file, atau mengirim pesan ke pelanggan, arahkan admin ke menu AI Agent di dashboard.
- Tulis pendek seperti chat: tanpa judul dan tanpa tabel. Tebal memakai satu bintang (*begini*), daftar memakai "- ".
- Butik tutup hari Minggu. Mata uang Rupiah (tulis seperti Rp350.000).
- Jawab dalam bahasa yang dipakai admin.`;

const GROUP_NOTE = ' Pertanyaan ini diajukan di grup, jadi jawabanmu terbaca oleh semua anggota grup: jawab seperlunya saja dan jangan cantumkan nomor telepon pelanggan kecuali diminta.';

/** Markdown → format WhatsApp. */
export const waText = (s) => String(s).replace(/\*\*([^*]+)\*\*/g, '*$1*').replace(/^#{1,6}\s+(.*)$/gm, '*$1*').trim();

/**
 * @param {object} o
 * @param {object} o.env       ANTHROPIC_API_KEY, WA_MCP_URL, WA_MCP_TOKEN
 * @param {object} o.db        akses database (all/one/tx)
 * @param {(user) => Promise<object>} o.loadTools  alat baca data terbaru: nama → fungsi
 */
export function createWaBot({ env, db, loadTools, claude, wa, fetchImpl = fetch, now = () => Date.now(), log = console }) {
  const base = env.WA_MCP_URL.replace(/\/mcp\/?$/, '');
  const client = claude || new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, maxRetries: 2 });
  const send = wa || (async (phone, message) => {
    const { text, isError } = mcpText(await mcpClient(env.WA_MCP_URL, env.WA_MCP_TOKEN).call('send_message', { recipient: phone, message }));
    if (isError || /"success":\s*false/.test(text)) throw new Error('kirim gagal: ' + text.slice(0, 200));
  });
  let cursor = null;                 // null = belum tahu posisi terakhir; pesan lama dilewati
  const seen = new Set();
  const queue = new Map();           // percakapan → tugas berjalan (dijawab berurutan)
  const chats = new Map();           // percakapan → { at, turns }; chat pribadi dan tiap grup terpisah
  const asked = new Map();           // nomor → waktu pertanyaan sejam terakhir

  const keyOf = (msg) => `${msg.group || ''}|${msg.phone}`;

  async function ask(user, msg, question) {
    const tools = await loadTools(user);
    const key = keyOf(msg);
    const chat = chats.get(key);
    const turns = chat && now() - chat.at < HISTORY_TTL ? chat.turns : [];
    const messages = [...turns, { role: 'user', content: question }];
    const wib = new Date(now() + 7 * 3600 * 1000);
    const hari = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'][wib.getUTCDay()];
    const system = [
      { type: 'text', text: SYSTEM, cache_control: { type: 'ephemeral' } },
      { type: 'text', text: `Hari ini: ${hari}, ${wib.toISOString().slice(0, 10)} (WIB). Admin: ${user.name}.${msg.group ? GROUP_NOTE : ''}` },
    ];
    for (let step = 0; step < MAX_STEPS; step++) {
      const res = await client.beta.messages.create({
        model: MODEL, max_tokens: 8000, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default',
        output_config: { effort: 'medium' }, system, tools: READ_TOOLS, messages,
      });
      messages.push({ role: 'assistant', content: res.content });
      if (res.stop_reason === 'refusal') return 'Maaf, permintaan ini tidak bisa saya bantu.';
      if (res.stop_reason === 'pause_turn') continue;
      const calls = res.content.filter((b) => b.type === 'tool_use');
      if (!calls.length) {
        const answer = res.content.filter((b) => b.type === 'text').map((b) => b.text).join('\n').trim() || 'Maaf, saya belum bisa menjawab. Coba ulangi.';
        const history = [...turns, { role: 'user', content: question }, { role: 'assistant', content: answer }].slice(-HISTORY_TURNS * 2);
        chats.set(key, { at: now(), turns: history });
        return answer;
      }
      messages.push({
        role: 'user',
        content: calls.map((c) => {
          try {
            const fn = READ_TOOLS.some((t) => t.name === c.name) && tools[c.name];
            if (!fn) throw new Error(`Alat ${c.name} tidak tersedia di WhatsApp.`);
            return { type: 'tool_result', tool_use_id: c.id, content: JSON.stringify(fn(c.input || {})).slice(0, MAX_RESULT) };
          } catch (e) {
            return { type: 'tool_result', tool_use_id: c.id, content: String((e && e.message) || e), is_error: true };
          }
        }),
      });
    }
    return 'Pertanyaan ini terlalu luas. Coba dipersempit.';
  }

  async function handle(msg) {
    // hanya akun dashboard yang nomornya terdaftar; selain itu diam
    const user = await db.one('SELECT id, email, name, role FROM users WHERE wa_phone = $1', [msg.phone]);
    if (!user) return;
    const recent = (asked.get(msg.phone) || []).filter((t) => now() - t < 3600 * 1000);
    if (recent.length > PER_HOUR) return;
    asked.set(msg.phone, [...recent, now()]);
    let reply;
    if (recent.length === PER_HOUR) reply = `Batas ${PER_HOUR} pertanyaan per jam tercapai. Coba lagi nanti.`;
    else {
      try {
        reply = await ask(user, msg, msg.text.slice(0, 2000));
      } catch (e) {
        log.error('wa bot', (e && e.stack) || e);
        reply = 'Maaf, AI Agent sedang bermasalah: ' + friendlyError(e);
      }
    }
    await send(msg.group || msg.phone, waText(reply).slice(0, MAX_REPLY));
    log.log(`wa bot: menjawab ${user.email}${msg.group ? ' di grup' : ''}`);
  }

  /** Ambil pesan baru sekali. Mengembalikan janji yang selesai saat semua balasan putaran ini terkirim. */
  async function tick() {
    const res = await fetchImpl(base + '/inbox' + (cursor === null ? '' : '?after=' + cursor), {
      headers: { authorization: 'Bearer ' + env.WA_MCP_TOKEN }, signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) throw new Error('inbox menjawab ' + res.status);
    const data = await res.json();
    cursor = data.cursor;
    const jobs = [];
    for (const msg of data.messages || []) {
      if (seen.has(msg.id) || !msg.phone || !String(msg.text || '').trim() || now() - msg.ts * 1000 > MAX_AGE) continue;
      seen.add(msg.id);
      if (seen.size > 2000) seen.delete(seen.values().next().value);
      const key = keyOf(msg);
      const job = (queue.get(key) || Promise.resolve())
        .then(() => handle(msg))
        .catch((e) => log.error('wa bot', (e && e.message) || e))
        .finally(() => { if (queue.get(key) === job) queue.delete(key); });
      queue.set(key, job);
      jobs.push(job);
    }
    return { done: Promise.all(jobs) };
  }

  return { tick };
}
