/* Alat baca data untuk balasan WhatsApp: menjalankan data.js + agent-tools.js milik dashboard di
   Node (konteks vm terpisah), dengan data langsung dari database. Jadi jadwal, bentrok, sisa tagihan,
   dan status dihitung dengan kode yang sama persis seperti di dashboard. Hanya-baca: sesi palsunya
   berperan "viewer" dan permintaan selain membaca ditolak. */
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const FILES = ['js/katalog.js', 'admin/js/data.js', 'admin/js/agent-tools.js'];

export function createLoader({ siteDir, sync }) {
  let scripts = null;
  const compile = () => (scripts ||= Promise.all(FILES.map(async (f) => new vm.Script(await readFile(new URL(f, siteDir), 'utf8'), { filename: f }))));

  /** Muat data terbaru dan kembalikan alatnya: nama → fungsi(argumen). */
  return async function loadTools(user) {
    let failed = null;
    const reply = (status, body) => ({ ok: status < 300, status, json: async () => body });
    const sandbox = {
      console, setTimeout, clearTimeout,
      setInterval: () => 0, clearInterval: () => {}, addEventListener: () => {},
      document: { hidden: false, addEventListener: () => {} },
      fetch: async (url, init = {}) => {
        try {
          if ((init.method || 'GET') !== 'GET') return reply(403, { code: 'readonly' });
          const u = new URL(url, 'http://local');
          if (u.pathname === '/api/session') return reply(200, { user: { email: user.email, name: user.name, role: 'viewer' }, setup: false });
          if (u.pathname === '/api/sync') return reply(200, await sync(Math.max(0, +u.searchParams.get('since') || 0)));
          return reply(404, {});
        } catch (e) {
          failed = e;
          return reply(500, {});
        }
      },
    };
    sandbox.window = sandbox;
    const ctx = vm.createContext(sandbox);
    for (const s of await compile()) s.runInContext(ctx);
    const { DB } = sandbox.ERP;
    await DB.ready;
    for (let i = 0; i < 300 && !(DB.auth === 'ok' && DB.loaded); i++) {
      if (failed) throw failed;
      await new Promise((r) => setTimeout(r, 50));
    }
    if (!(DB.auth === 'ok' && DB.loaded)) throw new Error('Data butik tidak bisa dimuat.');
    // hasil disalin ke objek biasa supaya tidak membawa konteks vm
    return Object.fromEntries(Object.entries(sandbox.EthaniaData.tools).map(([name, fn]) => [name, (args) => JSON.parse(JSON.stringify(fn(args)))]));
  };
}
