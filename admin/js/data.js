/* ==========================================================================
   ETHANIA ERP — DATA
   --------------------------------------------------------------------------
   Data tersimpan di database Neon Postgres lewat API (/api/*) dan dipakai
   bersama oleh semua admin. Akses wajib login (email & kata sandi); peran:
   pemilik (kelola pengguna), editor (ubah data), dan hanya-lihat.
   Perubahan dari perangkat lain tampil otomatis (polling berkala).

   Kebaya & harga katalog dibaca dari ../js/katalog.js.
   Tanggal disimpan sebagai teks 'YYYY-MM-DD'; di memori diubah menjadi
   nomor hari (UTC) supaya mudah dihitung.
   ========================================================================== */
(function () {
  'use strict';

  // Katalog awal dari website; admin bisa menambah/mengubah lewat koleksi `koleksi` di database
  const BASE = ETHANIA.KATALOG;
  const BASE_IDS = new Set(BASE.map((k) => k.id));
  const ILUSTRASI_AWAL = { atas: '#EFE5D3', aksen: '#C6A468', bawah: '#6B5140', motif: 'satin', leher: 'v' };
  const KEBAYA_AWAL = { nama: 'Kebaya baru', warna: '', keluarga: 'netral', vibe: 'netral', acara: ['wisuda'], hijab: false, harga: 0, label: null, populer: 50, bahan: '', termasuk: [], deskripsi: '', foto: [], aktif: true };
  let KATALOG = BASE.slice();
  let KEBAYA = Object.fromEntries(KATALOG.map((k) => [k.id, k]));
  const DAY = 864e5;
  const ATURAN_AWAL = { dpPersen: 50, denda: 50000, jaminanUang: 200000, laundry: 1 };
  const COLS = ['koleksi', 'foto', 'pesanan', 'pelanggan', 'biaya', 'perbaikan', 'stok', 'pengaturan'];

  const KANAL = [
    { id: 'whatsapp', label: 'WhatsApp' },
    { id: 'instagram', label: 'Instagram' },
    { id: 'website', label: 'Website katalog' },
    { id: 'walkin', label: 'Datang ke butik' },
    { id: 'tiktok', label: 'TikTok' },
    { id: 'gmaps', label: 'Google Maps' },
  ];
  const KATEGORI_BIAYA = ['Sewa tempat', 'Gaji', 'Laundry', 'Perbaikan', 'Marketing', 'Utilitas', 'Perlengkapan', 'Koleksi baru', 'Lainnya'];
  const METODE = ['Tunai', 'Transfer', 'QRIS'];

  /* ---------- tanggal ---------- */
  const todayNum = () => {
    const d = new Date();
    return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY);
  };
  const dateOf = (n) => new Date(n * DAY);
  const isoOf = (n) => dateOf(n).toISOString().slice(0, 10);
  const numOf = (iso) => Math.floor(Date.parse(iso + 'T00:00:00Z') / DAY);
  const dow = (n) => dateOf(n).getUTCDay();
  const nowIso = () => new Date().toISOString();
  // Butik tutup hari Minggu: ambil maju ke Sabtu, kembali mundur ke Senin

  let today = todayNum();
  const sumPay = (list) => (list || []).reduce((s, p) => s + (+p.jumlah || 0), 0);
  const rid = (prefix) => prefix + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 5).toUpperCase();
  const normTelp = (t) => { let d = String(t || '').replace(/\D/g, ''); if (d.startsWith('62')) d = '0' + d.slice(2); return d; };

  // 1 koleksi = 1 pcs, ukuran fleksibel (disesuaikan saat fitting): id unit = kode koleksi.
  // Pesanan lama yang masih menyimpan ukuran/nomor unit tetap terbaca sebagai unit koleksinya.
  const unitId = (kebaya) => kebaya;
  const itemUnit = (x) => x.kebaya;

  /* ---------- konversi dokumen <-> memori ---------- */
  const DATE_FIELDS = {
    pesanan: ['tglPesan', 'tglFitting', 'tglAcara', 'tglAmbil', 'tglKembali', 'tglDikembalikan'],
    pelanggan: ['sejak'],
    biaya: ['tgl'],
    perbaikan: ['sejak', 'estimasi', 'selesai'],
  };

  function toMem(col, id, d) {
    const o = { ...d, id };
    for (const f of DATE_FIELDS[col] || []) o[f] = o[f] ? numOf(o[f]) : null;
    if (col === 'pesanan') {
      o.item = (o.item || []).map((x) => ({ unit: 1, ...x }));
      o.bayar = (o.bayar || []).map((p) => ({ ...p, tgl: numOf(p.tgl) }));
      o.riwayat = o.riwayat || [];
      o.denda = o.denda || 0;
      o.diskon = o.diskon || 0;
      o.catatan = o.catatan || '';
      o.dibayar = sumPay(o.bayar);
    }
    if (col === 'perbaikan') o.unitId = unitId(o.kebaya);
    if (col === 'pelanggan') o.asal = o.asal || '—';
    return o;
  }

  function toDoc(col, o) {
    const d = JSON.parse(JSON.stringify(o));
    delete d.id;
    delete d.dibayar;
    delete d.unitId;
    for (const f of DATE_FIELDS[col] || []) if (f in o) d[f] = o[f] == null ? null : isoOf(o[f]);
    if (col === 'pesanan' && o.bayar) d.bayar = o.bayar.map((p) => ({ ...p, tgl: isoOf(p.tgl) }));
    return d;
  }

  /* ---------- tempat simpan: API Cloudflare ---------- */
  async function api(method, path, body) {
    let res;
    try {
      res = await fetch('/api' + path, {
        method,
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json', 'x-requested-with': 'ethania' },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch (e) {
      throw { code: 'unavailable', status: 0, message: '' };
    }
    let data = null;
    try { data = await res.json(); } catch (e) { /* tanpa isi */ }
    if (!res.ok) throw { code: (data && data.code) || 'server', status: res.status, message: (data && data.message) || '' };
    return data;
  }

  function httpBackend({ onAuthLost, onLink }) {
    const cache = {};                 // col -> Map(id -> dokumen)
    const subs = {};                  // col -> [callback]
    let seq = 0;
    let started = false;
    let busy = false;
    let timer = 0;
    const list = (col) => [...(cache[col] || new Map()).entries()];
    const fire = (col) => (subs[col] || []).forEach((fn) => fn(list(col)));
    const put = (col, id, doc) => {
      const m = (cache[col] ||= new Map());
      if (JSON.stringify(m.get(id)) === JSON.stringify(doc)) return false;
      m.set(id, doc);
      return true;
    };

    async function sync() {
      if (busy) return;
      busy = true;
      try {
        let more = true;
        const first = !started;
        const changed = new Set(first ? COLS : []);
        // sedikit tumpang-tindih: transaksi yang selesai belakangan tetap terambil
        let from = Math.max(0, seq - 200);
        while (more) {
          const r = await api('GET', '/sync?since=' + from);
          for (const [col, c] of Object.entries(r.cols)) {
            if (!COLS.includes(col)) continue;
            for (const [id, doc] of c.set) if (put(col, id, doc)) changed.add(col);
            for (const id of c.del) if ((cache[col] || new Map()).delete(id)) changed.add(col);
          }
          seq = Math.max(seq, r.seq);
          from = r.seq;
          more = r.more;
        }
        started = true;
        changed.forEach(fire);
        onLink(true);
      } catch (e) {
        if (e.status === 401) onAuthLost();
        else onLink(false);
      } finally {
        busy = false;
      }
    }

    const tick = () => { if (!document.hidden) sync(); };
    return {
      subscribe(col, next) { (subs[col] ||= []).push(next); },
      start() {
        sync();
        clearInterval(timer);
        timer = setInterval(tick, 6000);
        document.addEventListener('visibilitychange', tick);
        addEventListener('focus', tick);
      },
      async set(col, id, data) {
        const doc = JSON.parse(JSON.stringify(data));
        await api('PUT', `/docs/${col}/${encodeURIComponent(id)}`, doc);
        if (put(col, id, doc)) fire(col);
      },
      async update(col, id, data) {
        await api('PATCH', `/docs/${col}/${encodeURIComponent(id)}`, JSON.parse(JSON.stringify(data)));
        const cur = (cache[col] || new Map()).get(id);
        if (cur && put(col, id, { ...cur, ...JSON.parse(JSON.stringify(data)) })) fire(col);
        sync();
      },
      async remove(col, id) {
        await api('DELETE', `/docs/${col}/${encodeURIComponent(id)}`);
        if ((cache[col] || new Map()).delete(id)) fire(col);
      },
      async exists(col, id) {
        try { await api('GET', `/docs/${col}/${encodeURIComponent(id)}`); return true; } catch (e) {
          if (e.status === 404) return false;
          throw e;
        }
      },
    };
  }

  /* ---------- keadaan di memori ---------- */
  const S = {
    mode: 'memuat',        // memuat | online | offline
    auth: 'memuat',        // memuat | setup | masuk | ok | offline
    canWrite: false,
    uid: null,
    user: null,
    backend: null,
    error: '',
    loaded: new Set(),
    pesanan: [],
    pelanggan: [],
    biaya: [],
    perbaikan: [],
    stok: {},
    koleksi: {},
    foto: {},
    aturan: { ...ATURAN_AWAL },
    units: [],
    rentMap: new Map(),
    custMap: new Map(),
  };
  const listeners = new Set();
  let notifyTimer = 0;
  const notify = () => { clearTimeout(notifyTimer); notifyTimer = setTimeout(() => listeners.forEach((fn) => fn()), 16); };

  /** gabungkan katalog website dengan ubahan admin (ubahan menang) */
  function rebuildKatalog() {
    const merge = (base, d) => ({ ...base, ...d, ilustrasi: { ...ILUSTRASI_AWAL, ...(base.ilustrasi || {}), ...((d && d.ilustrasi) || {}) } });
    const list = BASE.map((k) => ({ ...merge(k, S.koleksi[k.id]), id: k.id, aktif: S.koleksi[k.id]?.aktif ?? true }));
    for (const [id, d] of Object.entries(S.koleksi)) if (!BASE_IDS.has(id)) list.push({ ...merge(KEBAYA_AWAL, d), id });
    list.sort((a, b) => a.id.localeCompare(b.id, 'id', { numeric: true }));
    // koleksi yang dihapus tidak tampil lagi, tapi namanya tetap dikenal untuk riwayat pesanan
    KATALOG = list.filter((k) => !k.dihapus);
    KEBAYA = Object.fromEntries(list.map((k) => [k.id, k]));
  }

  function rebuildUnits() {
    S.units = KATALOG.filter((k) => k.aktif !== false).map((k) => ({ id: unitId(k.id), kebaya: k.id, no: 1, n: 1 }));
  }
  rebuildUnits();

  function apply(col, entries) {
    if (col === 'pengaturan') {
      const a = entries.find(([id]) => id === 'aturan');
      S.aturan = { ...ATURAN_AWAL, ...(a ? a[1] : {}) };
    } else if (col === 'stok') {
      S.stok = Object.fromEntries(entries);
      rebuildUnits();
    } else if (col === 'foto') {
      S.foto = Object.fromEntries(entries.filter(([, d]) => d && typeof d.data === 'string').map(([id, d]) => [id, d.data]));
    } else if (col === 'koleksi') {
      S.koleksi = Object.fromEntries(entries);
      rebuildKatalog();
      rebuildUnits();
    } else {
      S[col] = entries.map(([id, d]) => toMem(col, id, d));
      if (col === 'pesanan') S.rentMap = new Map(S.pesanan.map((r) => [r.id, r]));
      if (col === 'pelanggan') S.custMap = new Map(S.pelanggan.map((c) => [c.id, c]));
    }
    S.loaded.add(col);
    notify();
  }

  function pesanError(e) {
    switch (e && e.code) {
      case 'bentrok': return 'Kebaya ini sudah terisi pada tanggal itu. Pilih tanggal lain.';
      case 'quota_exceeded': return 'Database penuh. Hapus data lama yang tidak diperlukan.';
      case 'resource_exhausted': return 'Terlalu banyak perubahan sekaligus. Tunggu sebentar lalu coba lagi.';
      case 'invalid_argument': return 'Data yang diubah sudah tidak ada. Muat ulang halaman.';
      case 'unauthenticated': return 'Sesi berakhir. Muat ulang halaman lalu masuk lagi.';
      case 'too_large': return 'Data terlalu besar. Kecilkan ukuran foto.';
      case 'locked': return 'Terlalu banyak percobaan. Coba lagi nanti.';
      case 'readonly': return 'Akun ini hanya bisa melihat. Minta pemilik mengubah peran Anda menjadi Editor.';
      default: return 'Gagal menyimpan. Periksa koneksi internet lalu coba lagi.';
    }
  }

  async function write(fn) {
    if (!S.backend || !S.canWrite) throw new Error(pesanError({ code: 'readonly' }));
    try {
      return await fn(S.backend);
    } catch (e) {
      if (e && e.code === 'unavailable') {
        await new Promise((r) => setTimeout(r, 400 + Math.random() * 600));
        try { return await fn(S.backend); } catch (e2) { throw new Error(pesanError(e2)); }
      }
      if (e && e.code === 'unauthenticated') { S.mode = 'offline'; S.auth = 'masuk'; S.canWrite = false; notify(); }
      throw new Error(e instanceof Error ? e.message : (e && e.message) || pesanError(e));
    }
  }

  const log = (aksi) => ({ t: nowIso(), oleh: S.uid, aksi });
  const dpAmount = (total) => Math.ceil((total * S.aturan.dpPersen) / 100 / 5000) * 5000;

  async function nextId(be) {
    const ym = isoOf(today).slice(2, 7).replace('-', '');
    const prefix = `ET-${ym}-`;
    let n = S.pesanan.reduce((m, r) => (r.id.startsWith(prefix) ? Math.max(m, +r.id.slice(prefix.length) || 0) : m), 0) + 1;
    // cegah dua admin memakai nomor yang sama
    while (await be.exists('pesanan', prefix + String(n).padStart(3, '0'))) n++;
    return prefix + String(n).padStart(3, '0');
  }

  async function ensureCustomer(be, f) {
    const telp = normTelp(f.telp);
    let c = S.pelanggan.find((x) => normTelp(x.telp) === telp);
    if (c) {
      const ch = {};
      if (f.nama && f.nama !== c.nama) ch.nama = f.nama;
      if (f.asal && f.asal !== c.asal) ch.asal = f.asal;
      if (Object.keys(ch).length) { await be.update('pelanggan', c.id, ch); Object.assign(c, ch); }
      return c;
    }
    const id = rid('PL-');
    const doc = { nama: f.nama, telp: f.telp, asal: f.asal || '', sejak: isoOf(today), dibuat: nowIso(), oleh: S.uid };
    await be.set('pelanggan', id, doc);
    c = toMem('pelanggan', id, doc);
    if (!S.custMap.has(id)) { S.pelanggan.push(c); S.custMap.set(id, c); }
    return c;
  }

  const DB = {
    get today() { return today; },
    /** dashboard dibiarkan terbuka melewati tengah malam: geser "hari ini" ke tanggal baru */
    syncToday() {
      const t = todayNum();
      if (t === today) return false;
      today = t;
      return true;
    },
    KANAL,
    KATEGORI_BIAYA,
    METODE,
    get start() {
      let m = today;
      for (const r of S.pesanan) m = Math.min(m, r.tglPesan ?? m, r.tglAmbil ?? m);
      return m;
    },
    get aturan() { return S.aturan; },
    get LAUNDRY() { return S.aturan.laundry; },
    get DENDA() { return S.aturan.denda; },
    get JAMINAN_UANG() { return S.aturan.jaminanUang; },
    get mode() { return S.mode; },
    get canWrite() { return S.canWrite; },
    get auth() { return S.auth; },
    get user() { return S.user; },
    get uid() { return S.uid; },
    get error() { return S.error; },
    get loaded() { return S.auth !== 'ok' || COLS.every((c) => S.loaded.has(c)); },
    get units() { return S.units; },
    get rentals() { return S.pesanan; },
    get customers() { return S.pelanggan; },
    get biaya() { return S.biaya; },
    get repairs() { return S.perbaikan; },
    onChange(fn) { listeners.add(fn); },

    /** semua model, termasuk yang diarsipkan (aktif: false) */
    get katalog() { return KATALOG; },
    /** model kebaya; id yang sudah tidak dikenal tetap aman ditampilkan */
    kebaya: (id) => KEBAYA[id] || { ...KEBAYA_AWAL, id, nama: id, ilustrasi: { ...ILUSTRASI_AWAL }, aktif: false },
    isBaseKoleksi: (id) => BASE_IDS.has(id),
    /** foto koleksi (data URL JPEG) atau null bila belum diunggah */
    fotoOf: (id) => S.foto[id] || null,
    /** foto untuk tampilan: unggahan admin, selain itu foto katalog website (../images/…) */
    fotoSrc: (id) => S.foto[id] || (KEBAYA[id] && KEBAYA[id].foto && KEBAYA[id].foto[0] ? '../' + KEBAYA[id].foto[0] : null),
    koleksiExists: (id) => id in KEBAYA,
    nextKoleksiId() {
      const n = Object.values(KEBAYA).reduce((m, k) => Math.max(m, +(/^EA-(\d+)$/.exec(k.id) || [0, 0])[1]), 0) + 1;
      return 'EA-' + String(n).padStart(2, '0');
    },
    rental: (id) => S.rentMap.get(id),
    customer: (id) => S.custMap.get(id),
    unitId,
    itemUnit,
    dpAmount,
    normTelp,

    /** status tampilan: 'terlambat' bila belum kembali melewati jadwal */
    status(r) { return r.status === 'diambil' && r.tglKembali < today ? 'terlambat' : r.status; },
    nilai: (r) => (r.status === 'batal' ? 0 : r.total + (r.denda || 0)),
    sisa: (r) => (r.status === 'batal' ? 0 : Math.max(0, r.total + (r.denda || 0) - r.dibayar)),
    /** hari terakhir kebaya berada di tangan pelanggan */
    akhirSewa(r) {
      if (r.tglDikembalikan != null) return r.tglDikembalikan;
      return this.status(r) === 'terlambat' ? today : r.tglKembali;
    },
    punya: (r, unit) => r.item.some((x) => itemUnit(x) === unit),

    /** potongan jadwal satu unit untuk kalender */
    segments(unit) {
      const out = [];
      const L = S.aturan.laundry;
      for (const r of S.pesanan) {
        if (r.status === 'batal' || !this.punya(r, unit)) continue;
        const st = this.status(r);
        if (st === 'booking' || st === 'fitting') out.push({ from: r.tglAmbil, to: r.tglKembali, phase: 'dipesan', r });
        else if (st === 'diambil') out.push({ from: r.tglAmbil, to: r.tglKembali, phase: 'disewa', r });
        else if (st === 'terlambat') {
          out.push({ from: r.tglAmbil, to: r.tglKembali, phase: 'disewa', r });
          out.push({ from: r.tglKembali + 1, to: today, phase: 'terlambat', r });
        } else if (st === 'kembali') {
          out.push({ from: r.tglAmbil, to: r.tglDikembalikan, phase: 'selesai', r });
          if (L > 0 || r.tglDikembalikan < today) out.push({ from: r.tglDikembalikan + 1, to: Math.max(r.tglDikembalikan + L, today), phase: 'perawatan', r });
        } else out.push({ from: r.tglAmbil, to: r.tglDikembalikan ?? r.tglKembali, phase: 'selesai', r });
      }
      for (const p of S.perbaikan) {
        if (p.unitId === unit && p.tahap !== 'selesai') out.push({ from: p.sejak, to: Math.max(p.estimasi, today), phase: 'perawatan', p });
      }
      return out;
    },

    /** status unit hari ini: tersedia | dipesan | disewa | perawatan */
    unitStatus(unit) {
      let res = 'tersedia';
      for (const r of S.pesanan) {
        if (!this.punya(r, unit)) continue;
        const st = this.status(r);
        if (st === 'kembali') return 'perawatan';
        if (r.status === 'batal' || r.tglAmbil > today || this.akhirSewa(r) < today) continue;
        if (st === 'diambil' || st === 'terlambat') return 'disewa';
        if (st === 'fitting' || st === 'booking') res = 'dipesan';
      }
      if (S.perbaikan.some((p) => p.unitId === unit && p.tahap !== 'selesai' && p.sejak <= today)) return 'perawatan';
      return res;
    },

    /** jadwal yang bentrok bila unit disewa dari tglAmbil a s.d. tglKembali b */
    conflicts(unit, a, b, ignoreId) {
      const L = S.aturan.laundry;
      const end = b + L;
      const hits = [];
      for (const r of S.pesanan) {
        if (r.id === ignoreId || r.status === 'batal' || !this.punya(r, unit)) continue;
        const st = this.status(r);
        if (st === 'selesai' && (r.tglDikembalikan ?? r.tglKembali) + L < a) continue;
        const exEnd = (st === 'terlambat' ? today + 1 : this.akhirSewa(r)) + L;
        if (a <= exEnd && r.tglAmbil <= end) hits.push({ r, from: r.tglAmbil, to: exEnd });
      }
      for (const p of S.perbaikan) {
        if (p.unitId === unit && p.tahap !== 'selesai' && a <= Math.max(p.estimasi, today) && p.sejak <= end) hits.push({ p, from: p.sejak, to: p.estimasi });
      }
      return hits;
    },

    /** 1 bila koleksi (1 pcs) kosong pada rentang itu, selain itu 0 */
    freeUnit(kebaya, a, b, ignoreId) {
      if (!S.units.some((u) => u.kebaya === kebaya)) return 0;
      return this.conflicts(unitId(kebaya), a, b, ignoreId).length ? 0 : 1;
    },

    /* ---------- penulisan ---------- */
    addRental(f) {
      return write(async (be) => {
        // jadwal dipilih langsung di form: tanggal ambil & tanggal dikembalikan
        const ambil = f.tglAmbil;
        const kembali = Math.max(f.tglAmbil, f.tglKembali);
        if (!this.freeUnit(f.kebaya, ambil, kembali)) throw { code: 'bentrok' };
        const c = await ensureCustomer(be, f);
        const total = this.kebaya(f.kebaya).harga;
        const awal = f.bayar === 'lunas' ? total : f.bayar === 'dp' ? dpAmount(total) : 0;
        const id = await nextId(be);
        const r = {
          pelanggan: c.id,
          item: [{ kebaya: f.kebaya, unit: 1 }],
          acara: f.acara,
          kanal: f.kanal,
          tglPesan: today,
          tglFitting: f.tglFitting != null ? Math.min(f.tglFitting, ambil) : null,
          jamFitting: '13.00',
          tglAcara: null,
          tglAmbil: ambil,
          jamAmbil: '10.00',
          tglKembali: kembali,
          tglDikembalikan: null,
          status: 'booking',
          perawatan: null,
          harga: total,
          diskon: 0,
          total,
          denda: 0,
          jaminan: f.jaminan,
          jaminanUang: f.jaminan === 'Uang' ? S.aturan.jaminanUang : 0,
          catatan: f.catatan || '',
          bayar: awal ? [{ tgl: today, jumlah: awal, metode: f.metode || 'Transfer', oleh: S.uid }] : [],
          riwayat: [log('Pesanan dibuat')],
          dibuat: nowIso(),
        };
        const doc = toDoc('pesanan', r);
        await be.set('pesanan', id, doc);
        let mem = S.rentMap.get(id);
        if (!mem) { mem = toMem('pesanan', id, doc); S.pesanan.push(mem); S.rentMap.set(id, mem); }
        notify();
        return mem;
      });
    },

    editRental(r, f) {
      return write(async (be) => {
        const ambil = f.tglAmbil;
        const kembali = Math.max(f.tglAmbil, f.tglKembali);
        if (!this.freeUnit(f.kebaya, ambil, kembali, r.id)) throw { code: 'bentrok' };
        const c = S.custMap.get(r.pelanggan);
        if (c && (f.nama !== c.nama || f.telp !== c.telp || (f.asal || '—') !== c.asal)) {
          const ch = { nama: f.nama, telp: f.telp, asal: f.asal || '' };
          await be.update('pelanggan', c.id, ch);
          Object.assign(c, ch, { asal: ch.asal || '—' });
        }
        const harga = r.item.slice(1).reduce((s, x) => s + this.kebaya(x.kebaya).harga, this.kebaya(f.kebaya).harga);
        const changes = {
          item: [{ kebaya: f.kebaya, unit: 1 }, ...r.item.slice(1)],
          acara: f.acara,
          kanal: f.kanal,
          tglFitting: f.tglFitting != null ? Math.min(f.tglFitting, ambil) : null,
          tglAmbil: ambil,
          tglKembali: kembali,
          harga,
          total: harga - (r.diskon || 0),
          jaminan: f.jaminan,
          jaminanUang: f.jaminan === 'Uang' ? S.aturan.jaminanUang : 0,
          catatan: f.catatan || '',
        };
        await this._update(be, r, changes, 'Pesanan diubah');
        return r;
      });
    },

    async _update(be, r, changes, aksi) {
      const riwayat = aksi ? [...r.riwayat, log(aksi)] : r.riwayat;
      await be.update('pesanan', r.id, toDoc('pesanan', { ...changes, riwayat }));
      Object.assign(r, changes, { riwayat });
      r.dibayar = sumPay(r.bayar);
      notify();
    },

    update(r, changes, aksi) {
      return write((be) => this._update(be, r, changes, aksi));
    },

    addPayment(r, jumlah, metode) {
      const bayar = [...r.bayar, { tgl: today, jumlah, metode, oleh: S.uid }];
      return this.update(r, { bayar }, `Pembayaran Rp ${jumlah.toLocaleString('id-ID')} (${metode})`);
    },

    removeRental(r) {
      return write(async (be) => {
        await be.remove('pesanan', r.id);
        S.pesanan = S.pesanan.filter((x) => x !== r);
        S.rentMap.delete(r.id);
        notify();
      });
    },

    /** hapus permanen beberapa pesanan sekaligus (mode Edit di Pesanan Sewa) */
    removeRentals(list) {
      return write(async (be) => {
        try {
          for (const r of list) {
            await be.remove('pesanan', r.id);
            S.pesanan = S.pesanan.filter((x) => x !== r);
            S.rentMap.delete(r.id);
          }
        } finally {
          notify();
        }
        return list.length;
      });
    },

    saveCustomer(c, changes) {
      return write(async (be) => {
        await be.update('pelanggan', c.id, toDoc('pelanggan', changes));
        Object.assign(c, changes, { asal: changes.asal || c.asal || '—' });
        notify();
      });
    },

    addBiaya(b) {
      return write(async (be) => {
        const id = rid('B-');
        const doc = toDoc('biaya', { ...b, dibuat: nowIso(), oleh: S.uid });
        await be.set('biaya', id, doc);
        if (!S.biaya.some((x) => x.id === id)) S.biaya.push(toMem('biaya', id, doc));
        notify();
      });
    },

    removeBiaya(b) {
      return write(async (be) => {
        await be.remove('biaya', b.id);
        S.biaya = S.biaya.filter((x) => x !== b);
        notify();
      });
    },

    addRepair(p) {
      return write(async (be) => {
        const id = rid('PR-');
        const doc = toDoc('perbaikan', { ...p, sejak: p.sejak ?? today, tahap: 'perbaikan', dibuat: nowIso(), oleh: S.uid });
        await be.set('perbaikan', id, doc);
        if (!S.perbaikan.some((x) => x.id === id)) S.perbaikan.push(toMem('perbaikan', id, doc));
        notify();
      });
    },

    updateRepair(p, changes) {
      return write(async (be) => {
        await be.update('perbaikan', p.id, toDoc('perbaikan', changes));
        Object.assign(p, changes);
        notify();
      });
    },

    /** simpan detail model (+ foto bila berubah: objek baru, null = hapus) */
    saveKoleksi(id, data, foto) {
      return write(async (be) => {
        if (foto) {
          await be.set('foto', id, { data: foto.data, w: foto.w, h: foto.h, diubah: nowIso(), oleh: S.uid });
          S.foto = { ...S.foto, [id]: foto.data };
        } else if (foto === null && S.foto[id]) {
          await be.remove('foto', id);
          const { [id]: _f, ...rest } = S.foto;
          S.foto = rest;
        }
        const detail = { ...data, diubah: nowIso(), oleh: S.uid };
        await be.set('koleksi', id, detail);
        S.koleksi = { ...S.koleksi, [id]: detail };
        rebuildKatalog();
        rebuildUnits();
        notify();
        return KEBAYA[id];
      });
    },

    /**
     * Hapus koleksi. Koleksi bawaan website atau yang pernah dipesan hanya ditandai
     * `dihapus` (riwayat pesanan tetap menampilkan namanya); koleksi tambahan yang
     * belum pernah dipesan dihapus total. Stok & foto selalu ikut dihapus.
     */
    deleteKoleksi(id) {
      return write(async (be) => {
        const aktif = S.pesanan.find((r) => r.item.some((x) => x.kebaya === id) && ['booking', 'fitting', 'diambil', 'kembali'].includes(r.status));
        if (aktif) throw new Error(`Masih ada pesanan aktif ${aktif.id}. Selesaikan atau batalkan dulu.`);
        const jejak = BASE_IDS.has(id) || S.pesanan.some((r) => r.item.some((x) => x.kebaya === id));
        if (jejak) {
          const k = KEBAYA[id] || {};
          const doc = { ...(S.koleksi[id] || {}), nama: k.nama, harga: k.harga, ilustrasi: k.ilustrasi, aktif: false, dihapus: true, diubah: nowIso(), oleh: S.uid };
          await be.set('koleksi', id, doc);
          S.koleksi = { ...S.koleksi, [id]: doc };
        } else {
          await be.remove('koleksi', id);
          const { [id]: _k, ...kol } = S.koleksi;
          S.koleksi = kol;
        }
        if (S.stok[id]) {
          await be.remove('stok', id);
          const { [id]: _s, ...stok } = S.stok;
          S.stok = stok;
        }
        if (S.foto[id]) {
          await be.remove('foto', id);
          const { [id]: _f, ...rest } = S.foto;
          S.foto = rest;
        }
        rebuildKatalog();
        rebuildUnits();
        notify();
      });
    },

    setAturan(a) {
      return write(async (be) => {
        const doc = { ...S.aturan, ...a, diubah: nowIso(), oleh: S.uid };
        await be.set('pengaturan', 'aturan', doc);
        S.aturan = { ...ATURAN_AWAL, ...doc };
        notify();
      });
    },

    /** nama tampilan dari username (untuk riwayat & pembayaran) */
    async names(ids) {
      const list = [...new Set(ids.filter(Boolean))];
      if (!S.user || !list.length) return {};
      try {
        const { users } = await api('GET', '/directory');
        const byName = Object.fromEntries(users.map((u) => [u.email, u.name]));
        return Object.fromEntries(list.map((id) => [id, byName[id] || id]));
      } catch (e) {
        return {};
      }
    },

    /** pengguna yang sedang masuk */
    async me() {
      return S.user ? { name: S.user.name, isOwner: S.user.role === 'owner', canEdit: S.user.role !== 'viewer' } : null;
    },

    /** masuk / pembuatan akun pemilik pertama / keluar / ganti kata sandi / kelola pengguna */
    async login(email, password) { const r = await api('POST', '/login', { email, password }); await bukaSesi(r.user); },
    async setup(code, email, password) { const r = await api('POST', '/setup', { code, email, password }); await bukaSesi(r.user); },
    async logout() { try { await api('POST', '/logout'); } finally { location.reload(); } },
    changePassword: (current, password) => api('POST', '/password', { current, password }),
    users: async () => (await api('GET', '/users')).users,
    addUser: (u) => api('POST', '/users', u),
    editUser: (id, ch) => api('PATCH', '/users/' + encodeURIComponent(id), ch),
    removeUser: (id) => api('DELETE', '/users/' + encodeURIComponent(id)),

    /** nomor WhatsApp untuk AI Agent (pemilik): status + QR; aksi: start | cancel | logout */
    waLink: (aksi) => (aksi ? api('POST', '/whatsapp/' + aksi) : api('GET', '/whatsapp')),

    /** seluruh data sebagai objek JSON untuk cadangan */
    exportAll() {
      const dump = (col) => Object.fromEntries(S[col].map((o) => [o.id, toDoc(col, o)]));
      return { dibuat: nowIso(), koleksi: S.koleksi, stok: S.stok, foto: S.foto, pesanan: dump('pesanan'), pelanggan: dump('pelanggan'), biaya: dump('biaya'), perbaikan: dump('perbaikan'), pengaturan: { aturan: S.aturan } };
    },
  };

  /* ---------- mulai ---------- */
  function mulaiData() {
    const be = httpBackend({
      onAuthLost() { S.mode = 'offline'; S.auth = 'masuk'; S.canWrite = false; S.user = null; notify(); },
      onLink(ok) {
        const mode = ok ? 'online' : 'offline';
        const err = ok ? '' : 'Tidak bisa terhubung ke server. Periksa koneksi internet.';
        if (S.mode !== mode || S.error !== err) { S.mode = mode; S.error = err; notify(); }
      },
    });
    S.backend = be;
    COLS.forEach((col) => be.subscribe(col, (entries) => apply(col, entries)));
    be.start();
  }

  async function bukaSesi(user) {
    S.user = user;
    S.uid = user.email;
    S.canWrite = user.role !== 'viewer';
    S.auth = 'ok';
    S.mode = 'online';
    S.error = '';
    mulaiData();
    notify();
  }

  DB.ready = (async () => {
    try {
      const ses = await api('GET', '/session');
      if (ses.user) await bukaSesi(ses.user);
      else { S.auth = ses.setup ? 'setup' : 'masuk'; S.mode = 'offline'; notify(); }
    } catch (e) {
      S.auth = 'offline';
      S.mode = 'offline';
      S.error = 'Tidak bisa terhubung ke server. Periksa koneksi internet.';
      notify();
    }
  })();

  window.ERP = { DB, util: { DAY, dateOf, isoOf, numOf, dow, todayNum, sumPay } };
})();
