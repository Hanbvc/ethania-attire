/* ==========================================================================
   ETHANIA ERP — tampilan & interaksi
   Modul: Ringkasan · Pesanan · Kalender · Inventaris · Perawatan ·
          Pelanggan · Keuangan · Pengaturan
   ========================================================================== */
(function () {
  'use strict';

  const { DB, util } = window.ERP;
  const CH = window.ERPCharts;
  const ART = window.EthaniaArt;
  const CFG = ETHANIA.CONFIG;
  const { dateOf, isoOf, numOf, dow } = util;
  let T = DB.today;

  /* ---------- utilitas ---------- */
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = CH.esc;
  const sum = (arr, f = (x) => x) => arr.reduce((s, x) => s + f(x), 0);
  const ic = (id) => `<svg class="ic"><use href="#i-${id}"/></svg>`;

  // bahasa tampilan: teks diterjemahkan oleh i18n.js; tanggal & angka mengikuti locale di sini
  const I18N = window.ERPBahasa;
  const EN = () => I18N.lang === 'en';
  let LOC = I18N.locale();
  let nf = new Intl.NumberFormat(LOC);
  const num = (n) => nf.format(Math.round(n));
  const rp = (n) => (n < 0 ? '−Rp ' : 'Rp ') + nf.format(Math.round(Math.abs(n)));
  const rpK = (n) => {
    const a = Math.abs(n);
    const s = n < 0 ? '−' : '';
    if (a >= 1e6) return `${s}Rp ${(a / 1e6).toLocaleString(LOC, { maximumFractionDigits: a >= 1e8 ? 0 : 1 })}${EN() ? 'M' : ' jt'}`;
    if (a >= 1e3) return `${s}Rp ${Math.round(a / 1e3)}${EN() ? 'k' : ' rb'}`;
    return `${s}Rp ${a}`;
  };
  const axisRp = (n) => (n === 0 ? '0' : n >= 1e6 ? (n / 1e6).toLocaleString(LOC, { maximumFractionDigits: 1 }) + (EN() ? 'M' : ' jt') : Math.round(n / 1e3) + (EN() ? 'k' : ' rb'));
  const pct = (x, d = 0) => ((isFinite(x) ? x : 0) * 100).toLocaleString(LOC, { maximumFractionDigits: d }) + '%';
  const jamTeks = (v) => (EN() ? (v || '').replace('.', ':') : (v || '').replace(':', '.'));  // 10:00 (EN) · 10.00 (ID)

  const DTF = (o) => new Intl.DateTimeFormat(LOC, { timeZone: 'UTC', ...o });
  const mkF = () => ({
    d: DTF({ day: 'numeric', month: 'short' }),
    dy: DTF({ day: 'numeric', month: 'short', year: 'numeric' }),
    wd: DTF({ weekday: 'short', day: 'numeric', month: 'short' }),
    wdn: DTF({ weekday: 'short' }),
    long: DTF({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
    lng: DTF({ weekday: 'long', day: 'numeric', month: 'long' }),
    mon: DTF({ month: 'short' }),
    monY: DTF({ month: 'long', year: 'numeric' }),
    day: DTF({ day: 'numeric' }),
  });
  let F = mkF();
  function setLocale() {
    LOC = I18N.locale();
    nf = new Intl.NumberFormat(LOC);
    F = mkF();
  }
  const fd = (k, n) => F[k].format(dateOf(n));
  const waktu = (iso) => new Intl.DateTimeFormat(LOC, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(iso));
  const rel = (n) => {
    const x = n - T;
    if (x === 0) return 'hari ini';
    if (x === 1) return 'besok';
    if (x === -1) return 'kemarin';
    return x > 0 ? `${x} hari lagi` : `${-x} hari lalu`;
  };

  /* ---------- kamus ---------- */
  const ACARA = [
    { id: 'wisuda', label: 'Wisuda', cls: 's1' },
    { id: 'lamaran', label: 'Lamaran', cls: 's2' },
    { id: 'kondangan', label: 'Kondangan', cls: 's3' },
  ];
  const ACARA_LABEL = Object.fromEntries(ACARA.map((a) => [a.id, a.label]));
  const KANAL = DB.KANAL.map((k, i) => ({ ...k, cls: 's' + (i + 1) }));
  const KANAL_LABEL = Object.fromEntries(KANAL.map((k) => [k.id, k.label]));
  const STATUS = {
    booking: { label: 'Booking', cls: 'info' },
    fitting: { label: 'Siap diambil', cls: 'gold' },
    diambil: { label: 'Disewa', cls: 'ink' },
    terlambat: { label: 'Terlambat', cls: 'crit' },
    kembali: { label: 'Dikembalikan', cls: 'good' },
    selesai: { label: 'Selesai', cls: 'mute' },
    batal: { label: 'Batal', cls: 'mute' },
  };
  const PHASE = {
    dipesan: { label: 'Dipesan', cls: 's1' },
    disewa: { label: 'Disewa', cls: 's2' },
    perawatan: { label: 'Perawatan', cls: 's3' },
    selesai: { label: 'Selesai', cls: 'n0' },
    terlambat: { label: 'Terlambat', cls: 'crit-c' },
  };
  const UNIT_STATUS = { tersedia: 'Tersedia', dipesan: 'Siap diambil', disewa: 'Disewa', perawatan: 'Perawatan' };
  const UNIT_CLS = { tersedia: 'none', dipesan: 's1', disewa: 's2', perawatan: 's3' };
  const SEGMEN = {
    loyal: { label: 'Loyal', cls: 'gold' },
    kembali: { label: 'Kembali', cls: 'info' },
    baru: { label: 'Baru', cls: 'mute' },
  };
  const WARNA = ETHANIA.KELUARGA_WARNA;
  const TANPA_NAMA = { nama: 'Pelanggan', asal: '—', telp: '', demo: true };

  /* ---------- potongan UI ---------- */
  const K = (id) => DB.kebaya(id);
  const cust = (r) => DB.customer(r.pelanggan) || TANPA_NAMA;
  const firstName = (nama) => (nama || '').trim().split(/\s+/)[0] || 'Kak';
  const initials = (nama) => (nama || '?').trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  const itemText = (r) => r.item.map((x) => K(x.kebaya).nama).join(', ');
  /** "Wisuda · Sen, 5 Okt" — pesanan baru tidak menyimpan tanggal acara, jadi tanggalnya dilewati */
  const acaraTeks = (r, k = 'wd') => ACARA_LABEL[r.acara] + (r.tglAcara != null ? ' · ' + fd(k, r.tglAcara) : '');
  /** tanggal acuan untuk urutan & ringkasan: tanggal acara bila ada, selain itu tanggal ambil */
  const tglAcuan = (r) => r.tglAcara ?? r.tglAmbil;
  const kswatch = (k) => `<i class="kswatch" style="--a:${k.ilustrasi.atas};--b:${k.ilustrasi.bawah}" aria-hidden="true"></i>`;
  /** foto koleksi bila sudah diunggah, selain itu ilustrasi warna */
  const media = (k, view) => {
    const src = DB.fotoSrc(k.id);
    return src ? `<img class="kfoto" src="${src}" alt="Foto ${esc(k.nama)}" loading="lazy" decoding="async">` : ART.kebaya(k, view ? { view } : {});
  };
  const thumb = (k, cls = '') => `<span class="thumb ${cls}">${media(k, 'atas')}</span>`;
  const telpTampil = (c) => (c.demo && c.telp ? `${c.telp.slice(0, 4)} •••• ${c.telp.slice(-4)}` : c.telp || '—');
  const unitsOf = (kid) => DB.units.filter((u) => u.kebaya === kid);
  const emptyNote = (t) => `<p class="empty-note">${t}</p>`;

  function pill(st) {
    const s = STATUS[st];
    return `<span class="pill pill-${s.cls}">${st === 'terlambat' ? ic('alert') : '<i></i>'}${s.label}</span>`;
  }
  function payTag(r) {
    if (r.status === 'batal') return '<small class="pay">—</small>';
    const sisa = DB.sisa(r);
    if (!sisa) return '<small class="pay lunas"><i></i>Lunas</small>';
    return r.dibayar ? `<small class="pay dp"><i></i>Sisa <b>${rpK(sisa)}</b></small>` : `<small class="pay dp"><i></i>Belum bayar</small>`;
  }
  function jadwalRel(r) {
    const st = DB.status(r);
    if (st === 'booking' || st === 'fitting') return `diambil ${rel(r.tglAmbil)}`;
    if (st === 'diambil') return `kembali ${rel(r.tglKembali)}`;
    if (st === 'terlambat') return `telat ${T - r.tglKembali} hari`;
    if (st === 'kembali') return `kembali ${rel(r.tglDikembalikan)}`;
    return '';
  }
  function delta(cur, prev, { up = true, pp = false, label = '' } = {}) {
    if (prev == null || (!pp && !prev)) return '<span class="delta flat"><b>—</b>belum ada pembanding</span>';
    const ch = pp ? cur - prev : (cur - prev) / prev;
    const txt = (ch >= 0 ? '+' : '−') + Math.abs(ch * 100).toLocaleString(LOC, { maximumFractionDigits: 1 }) + (pp ? ' poin' : '%');
    const flat = Math.abs(ch) < 0.005;
    const cls = flat ? 'flat' : ch > 0 === up ? 'good' : 'bad';
    return `<span class="delta ${cls}"><b>${flat ? '' : ic(ch > 0 ? 'up' : 'down')}${txt}</b>${esc(label)}</span>`;
  }
  const tableHtml = (head, rows, rightFrom = 1) => `<table class="tbl tbl-compact"><thead><tr>${head.map((h, i) => `<th class="${i >= rightFrom ? 'r' : ''}">${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((row) => `<tr>${row.map((v, i) => `<td class="${i >= rightFrom ? 'r' : ''}">${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  const toggleBtn = (id) => `<div class="seg seg-sm" role="group" aria-label="Tampilan">
    <button type="button" data-toggle-table="${id}" data-view="chart" aria-pressed="true">${ic('chart')}<span>Grafik</span></button>
    <button type="button" data-toggle-table="${id}" data-view="table" aria-pressed="false">${ic('table')}<span>Tabel</span></button>
  </div>`;
  const mini = (label, value, small = '', cls = '') => `<article class="card"><p class="kpi-mini-label">${cls ? `<i class="key ${cls}"></i>` : ''}${label}</p><p class="kpi-mini-value">${value}${small ? `<small>${small}</small>` : ''}</p></article>`;

  /** jalankan penyimpanan: tombol dinonaktifkan selama proses, galat jadi toast */
  async function run(btn, fn, ok) {
    if (btn) btn.disabled = true;
    try {
      const res = await fn();
      if (ok) toast(typeof ok === 'function' ? ok(res) : ok);
      return res;
    } catch (e) {
      toast((e && e.message) || 'Gagal menyimpan', 'err');
      return undefined;
    } finally {
      if (btn && btn.isConnected) btn.disabled = false;
    }
  }

  /** tombol dua langkah untuk aksi yang tidak bisa dibatalkan */
  function armed(btn, label) {
    if (btn.classList.contains('armed')) return true;
    const old = btn.innerHTML;
    btn.classList.add('armed');
    btn.textContent = label;
    setTimeout(() => { if (btn.isConnected && btn.classList.contains('armed')) { btn.classList.remove('armed'); btn.innerHTML = old; } }, 3500);
    return false;
  }

  /** unduh berkas dari browser */
  async function saveFile(filename, data, mime) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([data], { type: mime }));
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  }

  /* ---------- perhitungan ---------- */
  function stats(a, b) {
    const rs = DB.rentals.filter((r) => r.status !== 'batal' && r.tglAmbil >= a && r.tglAmbil <= b);
    const pendapatan = sum(rs, DB.nilai);
    let occ = 0;
    for (const r of DB.rentals) {
      if (r.status === 'batal') continue;
      const s = Math.max(r.tglAmbil, a);
      const e = Math.min(DB.akhirSewa(r), b);
      if (e >= s) occ += (e - s + 1) * r.item.length;
    }
    return {
      rs,
      pendapatan,
      n: rs.length,
      items: sum(rs, (r) => r.item.length),
      avg: rs.length ? pendapatan / rs.length : 0,
      util: occ / ((DB.units.length || 1) * (b - a + 1)),
      baru: DB.customers.filter((c) => c.sejak >= a && c.sejak <= b).length,
    };
  }

  /** hari terpakai per kebaya dalam rentang [a, b] */
  function occByKebaya(a, b) {
    const m = {};
    for (const r of DB.rentals) {
      if (r.status === 'batal') continue;
      const s = Math.max(r.tglAmbil, a);
      const e = Math.min(DB.akhirSewa(r), b);
      if (e < s) continue;
      for (const x of r.item) m[x.kebaya] = (m[x.kebaya] || 0) + (e - s + 1);
    }
    return m;
  }

  function firstOrder() {
    const m = new Map();
    for (const r of DB.rentals) if (r.status !== 'batal') m.set(r.pelanggan, Math.min(m.get(r.pelanggan) ?? Infinity, r.tglPesan));
    return m;
  }

  function custAgg() {
    const m = new Map();
    for (const r of DB.rentals) {
      if (r.status === 'batal') continue;
      let a = m.get(r.pelanggan);
      if (!a) m.set(r.pelanggan, (a = { n: 0, total: 0, last: -Infinity, acara: {} }));
      a.n++;
      a.total += DB.nilai(r);
      a.last = Math.max(a.last, tglAcuan(r));
      a.acara[r.acara] = (a.acara[r.acara] || 0) + 1;
    }
    return m;
  }
  const segmenOf = (a) => (!a ? 'baru' : a.n >= 3 ? 'loyal' : a.n === 2 ? 'kembali' : 'baru');

  function buckets(P) {
    if (P <= 30) {
      return Array.from({ length: P }, (_, i) => {
        const d = T - P + 1 + i;
        return { a: d, b: d, label: P === 7 ? fd('wdn', d) : fd('day', d), full: fd('long', d) };
      });
    }
    if (P <= 90) {
      return Array.from({ length: 13 }, (_, i) => {
        const b = T - 7 * (12 - i);
        const a = b - 6;
        return { a, b, label: fd('d', a), full: `${fd('d', a)} – ${fd('dy', b)}` };
      });
    }
    const t = dateOf(T);
    return Array.from({ length: 12 }, (_, i) => {
      const y = t.getUTCFullYear();
      const m = t.getUTCMonth() - 11 + i;
      const a = Date.UTC(y, m, 1) / util.DAY;
      const e = Date.UTC(y, m + 1, 0) / util.DAY;
      return { a, b: Math.min(e, T), label: fd('mon', a), full: fd('monY', a) + (e > T ? ' (berjalan)' : '') };
    });
  }

  /* ---------- state tampilan ---------- */
  const UI = {
    pesanan: { tab: 'semua', q: '', acara: '', page: 1, edit: false, pilih: new Set() },
    kalender: { month: null, kebaya: '', cari: null },  // month: hari pertama bulan yang tampil
    inventaris: { q: '', warna: '', status: 'aktif' },
    pelanggan: { q: '', seg: 'semua', page: 1 },
  };
  const PAGE = 15;

  /* ======================================================================
     RINGKASAN
     ====================================================================== */
  function vRingkasan(root) {
    // Overview selalu bulanan: bulan berjalan penuh (1 s.d. akhir bulan), pesanan terjadwal ikut dihitung
    const a = awalBulan(T);
    const b = geserBulan(a, 1) - 1;
    const len = b - a + 1;
    const bs = Array.from({ length: len }, (_, i) => ({ a: a + i, b: a + i, label: fd('day', a + i), full: fd('long', a + i) }));
    const cur = stats(a, b);
    const pa = geserBulan(a, -1);
    const prev = pa >= DB.start ? stats(pa, a - 1) : null;
    const vs = ` vs ${fd('monY', pa)}`;
    const perB = bs.map((bk) => {
      const rs = cur.rs.filter((r) => r.tglAmbil >= bk.a && r.tglAmbil <= bk.b);
      return ACARA.map((s) => sum(rs.filter((r) => r.acara === s.id), DB.nilai));
    });
    const totB = perB.map((v) => sum(v));
    const best = totB.some((v) => v > 0) ? totB.indexOf(Math.max(...totB)) : -1;
    const first = firstOrder();
    const repeat = cur.n ? cur.rs.filter((r) => r.tglPesan > first.get(r.pelanggan)).length / cur.n : 0;
    const gran = 'hari';
    const recent = [...DB.rentals].sort((x, y) => y.tglPesan - x.tglPesan || y.id.localeCompare(x.id)).slice(0, 7);
    const kanalRows = KANAL.map((k) => ({ label: k.label, cls: k.cls, value: cur.rs.filter((r) => r.kanal === k.id).length }));
    const kanalTop = [...kanalRows].sort((x, y) => y.value - x.value)[0];
    const warnaCnt = {};
    cur.rs.forEach((r) => r.item.forEach((x) => { const kel = K(x.kebaya).keluarga; warnaCnt[kel] = (warnaCnt[kel] || 0) + 1; }));
    const warnaTop = WARNA.map((w) => ({ label: w.label, value: warnaCnt[w.id] || 0 })).sort((x, y) => y.value - x.value)[0];

    const tile = (label, icon, value, d, foot) => `
      <article class="card tile">
        <div class="tile-top"><p class="tile-label">${label}</p><span class="tile-ic">${ic(icon)}</span></div>
        <p class="tile-value">${value}</p>
        <div class="tile-foot">${d}</div>
      </article>`;

    root.innerHTML = `
      <section class="kpis fade-in">
        <article class="hero">
          <p class="hero-label">Pendapatan sewa · ${fd('monY', a)}</p>
          <p class="hero-value"><small>Rp</small>${num(cur.pendapatan)}</p>
          ${delta(cur.pendapatan, prev?.pendapatan, { label: vs })}
          ${CH.spark(totB)}
          <div class="hero-foot">
            <span>Rata-rata <b>${rpK(cur.pendapatan / len)}</b> / hari</span>
            <span>Tertinggi <b>${best >= 0 ? esc(bs[best].full.replace(' (berjalan)', '')) : '—'}</b></span>
          </div>
        </article>
        ${tile('Pesanan sewa', 'receipt', num(cur.n), delta(cur.n, prev?.n), `${num(cur.items)} kebaya keluar`)}
        ${tile('Rata-rata nilai sewa', 'wallet', rp(cur.avg), delta(cur.avg, prev?.avg), `dari ${num(cur.n)} pesanan`)}
        ${tile('Utilisasi koleksi', 'hanger', pct(cur.util, 1), delta(cur.util, prev?.util, { pp: true }), `${DB.units.length} unit`)}
        ${tile('Pelanggan baru', 'users', num(cur.baru), delta(cur.baru, prev?.baru), `${pct(repeat)} order dari pelanggan lama`)}
      </section>

      <!-- MacBook: satu grid 12 kolom. Operasional penuh · pendapatan 8 + status koleksi 4 · tiga kartu 4/4/4 · pesanan terbaru penuh -->
      <div class="ov-grid fade-in">
        ${opsCard()}
        <section class="card card-col ov-rev">
          <header class="card-head">
            <h2 class="card-title">Pendapatan per acara</h2>
            <div class="card-tools">${CH.legend(ACARA)}${toggleBtn('acara')}</div>
          </header>
          <div class="chart chart-fill" id="acaraChart"></div>
          <div class="data-table table-wrap" id="acaraTable" hidden>
            ${tableHtml(['Periode', ...ACARA.map((x) => x.label), 'Total'], bs.map((bk, i) => [bk.full, ...perB[i].map(rp), rp(totB[i])]))}
          </div>
          <ul class="sum-row">${ACARA.map((s, j) => {
            const v = sum(perB, (x) => x[j]);
            const n = cur.rs.filter((r) => r.acara === s.id).length;
            return `<li><span class="sum-label"><i class="key ${s.cls}"></i>${s.label}</span><b>${rpK(v)}</b><small>${pct(v / (cur.pendapatan || 1))} · ${num(n)} pesanan</small></li>`;
          }).join('')}</ul>
        </section>
        ${koleksiCard()}
        ${terlarisCard(cur, a, b)}
        <section class="card card-col ov-third">
          <header class="card-head"><h2 class="card-title">Kanal pemesanan</h2></header>
          ${cur.n ? CH.stack100(kanalRows, { fmt: (v) => num(v) + ' pesanan', pct }) : emptyNote('Belum ada pesanan.')}
          ${cur.n && kanalTop ? `<p class="card-foot"><span>Kanal teratas</span><b>${esc(kanalTop.label)}</b><span class="sep">${pct(kanalTop.value / cur.n)} pesanan</span></p>` : ''}
        </section>
        <section class="card card-col ov-third ov-wrap">
          <header class="card-head"><h2 class="card-title">Warna paling dicari</h2></header>
          ${cur.n ? warnaBars(cur.rs) : emptyNote('Belum ada data.')}
          ${cur.n && warnaTop ? `<p class="card-foot"><span>Paling dicari</span><b>${esc(warnaTop.label)}</b><span class="sep">${pct(warnaTop.value / (cur.items || 1))} kebaya disewa</span></p>` : ''}
        </section>
        <section class="card card-flush ov-recent">
          <header class="card-head">
            <h2 class="card-title">Pesanan terbaru</h2>
            <a class="link" href="#pesanan">Semua pesanan ${ic('arrow')}</a>
          </header>
          <div class="table-wrap">
            <table class="tbl tbl-compact tbl-stack stack-recent">
              <thead><tr><th>Pelanggan</th><th>Kebaya &amp; acara</th><th>Jadwal sewa</th><th class="r">Total</th><th>Status</th></tr></thead>
              <tbody>${recent.map((r) => {
                const k = K(r.item[0].kebaya);
                return `<tr data-open="${r.id}" tabindex="0">
                  <td><span class="strong">${esc(cust(r).nama)}</span><small>${r.id} · ${fd('d', r.tglPesan)}</small></td>
                  <td><span class="kb">${kswatch(k)}<span>${esc(k.nama)}${r.item.length > 1 ? ' +1' : ''}<small>${acaraTeks(r)}</small></span></span></td>
                  <td class="nowrap">${fd('d', r.tglAmbil)} – ${fd('d', r.tglKembali)}<small>${jadwalRel(r)}</small></td>
                  <td class="r"><span class="strong">${rp(r.total)}</span>${payTag(r)}</td>
                  <td>${pill(DB.status(r))}</td>
                </tr>`;
              }).join('') || '<tr class="empty-row"><td colspan="5">Belum ada pesanan.</td></tr>'}</tbody>
            </table>
          </div>
        </section>
      </div>`;

    CH.columns($('#acaraChart'), {
      buckets: bs.map((bk, i) => ({ label: bk.label, full: bk.full, values: perB[i] })),
      series: ACARA,
      stacked: true,
      fmt: rp,
      fmtAxis: axisRp,
      labelW: 44,
      label: 'Pendapatan per acara',
    });
  }

  function opsCard() {
    const byJam = (k) => (x, y) => (x[k] || '').localeCompare(y[k] || '');
    const ambil = DB.rentals.filter((r) => r.tglAmbil === T && ['fitting', 'diambil', 'booking'].includes(r.status)).sort(byJam('jamAmbil'));
    const kembali = DB.rentals.filter((r) => r.tglKembali === T && ['diambil', 'kembali'].includes(r.status)).sort(byJam('jamAmbil'));
    const fitting = DB.rentals.filter((r) => r.tglFitting === T && ['booking', 'fitting'].includes(r.status)).sort(byJam('jamFitting'));
    const late = DB.rentals.filter((r) => DB.status(r) === 'terlambat');
    const tutup = dow(T) === 0;

    const row = (r, time, done, doneLabel) => `
      <li><button class="ops-item" type="button" data-open="${r.id}">
        <span title="${esc(cust(r).nama + ' — ' + itemText(r))}"><b>${esc(cust(r).nama)}</b><small><time>${time}</time>${kswatch(K(r.item[0].kebaya))}<span>${esc(itemText(r))}</span></small></span>
        ${done ? `<span class="ops-done" title="${doneLabel}">${ic('check')}</span>` : `<span class="ops-wait" title="Menunggu">${ic('clock')}</span>`}
      </button></li>`;
    const col = (title, list, render, empty) => `
      <div class="ops-col">
        <h3>${title}<b>${list.length}</b></h3>
        ${list.length ? `<ul class="ops-list">${list.map(render).join('')}</ul>` : `<p class="ops-empty">${empty}</p>`}
      </div>`;

    return `
      <section class="card ov-ops">
        <header class="card-head">
          <div><h2 class="card-title">Operasional hari ini</h2><p class="card-sub">${fd('long', T)}${tutup ? ' · Libur' : ''}</p></div>
          <a class="link" href="#kalender">Kalender ${ic('arrow')}</a>
        </header>
        ${late.length ? `<div class="alert">${ic('alert')}<p><b>${late.length} kebaya terlambat dikembalikan</b> <span>— ${late.map((r) => esc(firstName(cust(r).nama)) + ` (${T - r.tglKembali} hari)`).join(', ')}</span></p><button class="btn btn-sm" type="button" data-open="${late[0].id}">Tindak lanjut</button></div>` : ''}
        <div class="ops-cols">
          ${col('Pengambilan', ambil, (r) => row(r, jamTeks(r.jamAmbil), r.status === 'diambil', 'Sudah diambil'), 'Kosong')}
          ${col('Pengembalian', kembali, (r) => row(r, 's.d. 18.00', r.status === 'kembali', 'Sudah kembali'), 'Kosong')}
          ${col('Fitting', fitting, (r) => row(r, jamTeks(r.jamFitting), r.status === 'fitting', 'Sudah fitting'), 'Kosong')}
        </div>
      </section>`;
  }

  function koleksiCard() {
    const c = { dipesan: 0, disewa: 0, perawatan: 0, tersedia: 0 };
    DB.units.forEach((u) => c[DB.unitStatus(u.id)]++);
    const n = DB.units.length || 1;
    const soon = DB.rentals.filter((r) => ['booking', 'fitting'].includes(r.status) && r.tglAmbil > T && r.tglAmbil <= T + 7);
    const fit = DB.rentals.filter((r) => r.status === 'booking' && r.tglFitting > T && r.tglFitting <= T + 7);
    return `
      <section class="card card-col ov-inv">
        <header class="card-head">
          <h2 class="card-title">Status koleksi</h2>
          <a class="link" href="#inventaris">Inventaris ${ic('arrow')}</a>
        </header>
        <div class="big-num"><b>${c.tersedia}</b><span>/ ${DB.units.length} tersedia</span></div>
        ${CH.stack100([
          { label: 'Siap diambil hari ini', cls: 's1', value: c.dipesan },
          { label: 'Sedang disewa', cls: 's2', value: c.disewa },
          { label: 'Perawatan & perbaikan', cls: 's3', value: c.perawatan },
          { label: 'Tersedia', cls: 'n0', value: c.tersedia },
        ], { fmt: (v) => v + ' unit', pct })}
        <dl class="mini-stats">
          <div><dt>Diambil 7 hari ke depan</dt><dd>${soon.length} <small>pesanan</small></dd></div>
          <div><dt>Fitting terjadwal</dt><dd>${fit.length} <small>pelanggan</small></dd></div>
          <div><dt>Sisa tagihan</dt><dd>${rpK(sum(soon, DB.sisa))}</dd></div>
        </dl>
      </section>`;
  }

  function warnaBars(rs) {
    const cnt = Object.fromEntries(WARNA.map((w) => [w.id, 0]));
    rs.forEach((r) => r.item.forEach((x) => { const kel = K(x.kebaya).keluarga; if (kel in cnt) cnt[kel]++; }));
    const rows = WARNA.map((w) => ({ label: w.label, value: cnt[w.id], pre: `<i class="swatch" style="--sw:${w.hex}"></i>`, unit: 'kebaya disewa' })).sort((x, y) => y.value - x.value);
    return CH.hbars(rows, { fmt: num, cls: 's1' });
  }

  function terlarisCard(cur, a, b) {
    const cnt = {};
    cur.rs.forEach((r) => r.item.forEach((x) => { cnt[x.kebaya] = (cnt[x.kebaya] || 0) + 1; }));
    const occ = occByKebaya(a, b);
    const len = b - a + 1;
    const top = Object.entries(cnt).sort((x, y) => y[1] - x[1]).slice(0, 5);
    return `
      <section class="card ov-third">
        <header class="card-head">
          <h2 class="card-title">Kebaya terlaris</h2>
          <a class="link" href="#inventaris">Semua ${ic('arrow')}</a>
        </header>
        ${top.length ? `<ol class="rank">${top.map(([id, n], i) => {
          const k = K(id);
          const u = (occ[id] || 0) / ((unitsOf(id).length || 1) * len);
          return `<li>
            <span class="rank-no">${i + 1}</span>
            ${thumb(k)}
            <div><p class="rank-name">${esc(k.nama)}</p><div class="rank-meta"><span class="meter"><i style="width:${Math.min(100, u * 100).toFixed(1)}%"></i></span><span>utilisasi ${pct(u)}</span></div></div>
            <p class="rank-val">${n}× <small>${rpK(n * k.harga)}</small></p>
          </li>`;
        }).join('')}</ol>` : emptyNote('Belum ada data.')}
      </section>`;
  }

  /* ======================================================================
     PESANAN
     ====================================================================== */
  const TABS = [['semua', 'Semua'], ['booking', 'Booking'], ['fitting', 'Siap diambil'], ['diambil', 'Disewa'], ['terlambat', 'Terlambat'], ['kembali', 'Dikembalikan'], ['selesai', 'Selesai'], ['batal', 'Batal']];

  function filteredRentals() {
    const st = UI.pesanan;
    const q = st.q.trim().toLowerCase();
    let list = DB.rentals.filter((r) => (st.tab === 'semua' || DB.status(r) === st.tab) && (!st.acara || r.acara === st.acara));
    if (q) {
      list = list.filter((r) => {
        const c = cust(r);
        return (r.id + ' ' + c.nama + ' ' + c.asal + ' ' + c.telp + ' ' + itemText(r)).toLowerCase().includes(q);
      });
    }
    const upcoming = st.tab === 'booking' || st.tab === 'fitting';
    list.sort(upcoming ? (x, y) => x.tglAmbil - y.tglAmbil : (x, y) => y.tglPesan - x.tglPesan || y.id.localeCompare(x.id));
    return list;
  }

  function vPesanan(root) {
    const st = UI.pesanan;
    root.innerHTML = `
      <div class="toolbar fade-in">
        <div class="seg" role="tablist" aria-label="Status pesanan" id="pesTabs"></div>
        <div class="toolbar-right">
          <label class="search-field">${ic('search')}<input class="input input-search" type="search" id="pesQ" placeholder="No. pesanan, nama, kebaya…" value="${esc(st.q)}" aria-label="Cari pesanan"></label>
          <label class="select"><select id="pesAcara" aria-label="Filter acara"><option value="">Semua acara</option>${ACARA.map((a) => `<option value="${a.id}" ${st.acara === a.id ? 'selected' : ''}>${a.label}</option>`).join('')}</select></label>
          <button class="btn btn-ghost" type="button" id="pesCsv">${ic('download')}Ekspor CSV</button>
          <button class="btn ${st.edit ? 'btn-dark' : 'btn-ghost'}" type="button" id="pesEdit" aria-pressed="${st.edit}" data-write>${st.edit ? `${ic('check')}Selesai` : `${ic('edit')}Edit`}</button>
        </div>
      </div>
      <section class="card card-flush fade-in">
        <div class="edit-bar" id="pesEditBar" data-write ${st.edit ? '' : 'hidden'}></div>
        <div class="table-wrap">
          <table class="tbl tbl-stack stack-pes">
            <thead><tr><th>Pesanan</th><th>Pelanggan</th><th>Kebaya &amp; acara</th><th>Jadwal sewa</th><th class="r">Total</th><th>Status</th></tr></thead>
            <tbody id="pesBody"></tbody>
          </table>
        </div>
        <footer class="tbl-foot" id="pesFoot"></footer>
      </section>`;

    $('#pesQ').addEventListener('input', (e) => { st.q = e.target.value; st.page = 1; drawPesanan(); });
    $('#pesAcara').addEventListener('change', (e) => { st.acara = e.target.value; st.page = 1; drawPesanan(); });
    $('#pesCsv').addEventListener('click', () => exportCSV(filteredRentals()));
    $('#pesEdit').addEventListener('click', () => {
      st.edit = !st.edit;
      st.pilih.clear();
      vPesanan(root);
    });
    drawPesanan();
  }

  /** baris pilih di mode Edit: pilih semua (halaman ini), jumlah terpilih, tombol hapus permanen */
  function drawEditBar(slice) {
    const st = UI.pesanan;
    const bar = $('#pesEditBar');
    if (!bar || !st.edit) return;
    bar.style.setProperty('--top-h', `${$('.top').offsetHeight}px`);
    const n = st.pilih.size;
    const onPage = slice.filter((r) => st.pilih.has(r.id)).length;
    bar.innerHTML = `
      <label class="pick-all"><input type="checkbox" id="pesAll" ${slice.length ? '' : 'disabled'}><span>Pilih semua di halaman ini</span></label>
      <span class="edit-count">${n ? `<b>${num(n)}</b> pesanan dipilih` : '0 dipilih'}</span>
      <button class="btn btn-danger-solid btn-sm" type="button" id="pesHapus" ${n ? '' : 'disabled'}>${ic('trash')}Hapus permanen</button>`;
    const all = $('#pesAll');
    all.checked = !!slice.length && onPage === slice.length;
    all.indeterminate = onPage > 0 && onPage < slice.length;
    all.addEventListener('change', () => {
      slice.forEach((r) => (all.checked ? st.pilih.add(r.id) : st.pilih.delete(r.id)));
      drawPesanan();
    });
    $('#pesHapus').addEventListener('click', openHapusPesanan);
  }

  function drawPesanan() {
    const st = UI.pesanan;
    const counts = {};
    DB.rentals.forEach((r) => {
      if (st.acara && r.acara !== st.acara) return;
      const s = DB.status(r);
      counts[s] = (counts[s] || 0) + 1;
      counts.semua = (counts.semua || 0) + 1;
    });
    $('#pesTabs').innerHTML = TABS.map(([id, label]) => `<button type="button" role="tab" data-tab="${id}" aria-selected="${st.tab === id}">${label}<span class="n ${id === 'terlambat' && counts[id] ? 'crit' : ''}">${counts[id] || 0}</span></button>`).join('');
    // iPhone: tab status bisa digeser; pastikan tab aktif selalu terlihat
    const onTab = $('#pesTabs [aria-selected="true"]');
    if (onTab) {
      const bar = $('#pesTabs');
      bar.scrollLeft += onTab.getBoundingClientRect().left - bar.getBoundingClientRect().left - (bar.clientWidth - onTab.offsetWidth) / 2;
    }

    const list = filteredRentals();
    const pages = Math.max(1, Math.ceil(list.length / PAGE));
    st.page = Math.min(st.page, pages);
    const slice = list.slice((st.page - 1) * PAGE, st.page * PAGE);
    const empty = DB.rentals.length ? 'Tidak ada hasil.' : 'Belum ada pesanan.';
    const edit = st.edit && DB.canWrite;
    st.pilih.forEach((id) => { if (!DB.rental(id)) st.pilih.delete(id); });
    $('#pesBody').innerHTML = slice.length ? slice.map((r) => rentalRow(r, edit)).join('') : `<tr class="empty-row"><td colspan="6">${empty}</td></tr>`;
    $('#pesFoot').innerHTML = pagerHtml(list.length, st.page, pages, 'pes');
    drawEditBar(slice);
  }

  function rentalRow(r, edit = false) {
    const c = cust(r);
    const k = K(r.item[0].kebaya);
    const on = edit && UI.pesanan.pilih.has(r.id);
    const idCell = `<span class="id">${r.id}</span><small>${fd('d', r.tglPesan)} · ${KANAL_LABEL[r.kanal] || '—'}</small>`;
    return `<tr ${edit ? `data-pick="${r.id}" aria-selected="${on}" class="${on ? 'picked' : ''}"` : `data-open="${r.id}"`} tabindex="0">
      <td>${edit ? `<span class="pick-cell"><input type="checkbox" class="pick" tabindex="-1" aria-label="Pilih ${r.id}" ${on ? 'checked' : ''}><span>${idCell}</span></span>` : idCell}</td>
      <td><span class="strong">${esc(c.nama)}</span><small class="clip">${esc(c.asal)}</small></td>
      <td><span class="kb">${kswatch(k)}<span>${esc(k.nama)}${r.item.length > 1 ? ` <span class="muted">+${r.item.length - 1}</span>` : ''}<small>${acaraTeks(r)}</small></span></span></td>
      <td class="nowrap">${fd('d', r.tglAmbil)} – ${fd('d', r.tglKembali)}<small>${jadwalRel(r)}</small></td>
      <td class="r"><span class="strong">${rp(r.total + (r.denda || 0))}</span>${payTag(r)}</td>
      <td>${pill(DB.status(r))}</td>
    </tr>`;
  }

  function pagerHtml(total, page, pages, key) {
    const from = total ? (page - 1) * PAGE + 1 : 0;
    const to = Math.min(total, page * PAGE);
    const nums = [];
    for (let p = Math.max(1, page - 2); p <= Math.min(pages, page + 2); p++) nums.push(p);
    return `<span>${num(from)}–${num(to)} / ${num(total)}</span>
      <div class="pager">
        <button type="button" data-page="${key}:${page - 1}" ${page <= 1 ? 'disabled' : ''} aria-label="Sebelumnya">${ic('chev-l')}</button>
        ${nums.map((p) => `<button type="button" data-page="${key}:${p}" ${p === page ? 'aria-current="page"' : ''}>${p}</button>`).join('')}
        <button type="button" data-page="${key}:${page + 1}" ${page >= pages ? 'disabled' : ''} aria-label="Berikutnya">${ic('chev-r')}</button>
      </div>`;
  }

  const csvCell = (v) => {
    let s = String(v ?? '');
    if (/^[=+\-@]/.test(s)) s = "'" + s; // cegah formula injection di Excel
    return /[",;\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };

  function exportCSV(list) {
    if (!list.length) { toast('Tidak ada pesanan untuk diekspor'); return; }
    const head = ['No. Pesanan', 'Tgl Pesan', 'Pelanggan', 'No. WhatsApp', 'Asal', 'Kebaya', 'Acara', 'Tgl Acara', 'Tgl Ambil', 'Tgl Kembali', 'Status', 'Kanal', 'Total', 'Dibayar', 'Sisa', 'Denda', 'Jaminan', 'Catatan'];
    const rows = list.map((r) => {
      const c = cust(r);
      return [r.id, isoOf(r.tglPesan), c.nama, c.demo ? '' : c.telp, c.asal, itemText(r), ACARA_LABEL[r.acara], r.tglAcara != null ? isoOf(r.tglAcara) : '', isoOf(r.tglAmbil), isoOf(r.tglKembali), STATUS[DB.status(r)].label, KANAL_LABEL[r.kanal], r.total, r.dibayar, DB.sisa(r), r.denda, r.jaminan, r.catatan];
    });
    const csv = [head, ...rows].map((row) => row.map(csvCell).join(',')).join('\n');
    saveFile(`pesanan-ethania-${isoOf(T)}.csv`, '﻿' + csv, 'text/csv;charset=utf-8');
  }

  /* ======================================================================
     KALENDER KETERSEDIAAN
     ====================================================================== */
  /** hari pertama bulan dari tanggal n, dan geser bulan */
  const awalBulan = (n) => numOf(isoOf(n).slice(0, 8) + '01');
  const geserBulan = (m, k) => {
    const [y, mo] = isoOf(m).split('-').map(Number);
    const t = new Date(Date.UTC(y, mo - 1 + k, 1));
    return numOf(t.toISOString().slice(0, 10));
  };
  const unitTampil = () => DB.units.filter((u) => !UI.kalender.kebaya || u.kebaya === UI.kalender.kebaya);

  function vKalender(root) {
    const st = UI.kalender;
    if (st.month == null) st.month = awalBulan(T);
    const cari = st.cari ?? T;
    root.innerHTML = `
      <section class="card cal-find fade-in">
        <form class="cal-find-form" id="calFind">
          <h2 class="card-title">Cari tanggal</h2>
          <div class="cal-find-ctl">
            <label class="cal-date">${ic('cal')}<input type="date" id="calDate" name="tgl" value="${isoOf(cari)}" required aria-label="Tanggal yang dicari"></label>
            <button class="btn btn-dark" type="submit">${ic('search')}Cari</button>
            ${st.cari != null ? `<button class="btn btn-ghost" type="button" id="calClear">Reset</button>` : ''}
          </div>
        </form>
        <div id="calHasil"></div>
      </section>
      <div class="cal-bar fade-in">
        <div class="cal-nav">
          <button class="icon-btn" type="button" data-cal="-1" aria-label="Bulan sebelumnya">${ic('chev-l')}</button>
          <button class="btn btn-ghost btn-sm" type="button" data-cal="0">Bulan ini</button>
          <button class="icon-btn" type="button" data-cal="1" aria-label="Bulan berikutnya">${ic('chev-r')}</button>
          <p class="cal-range" id="calRange"></p>
        </div>
        <div class="toolbar-right">
          <label class="select"><select id="calKebaya" aria-label="Filter kebaya"><option value="">Semua kebaya</option>${DB.katalog.filter((k) => k.aktif !== false).map((k) => `<option value="${k.id}" ${st.kebaya === k.id ? 'selected' : ''}>${esc(k.nama)}</option>`).join('')}</select></label>
        </div>
      </div>
      <section class="card card-flush fade-in">
        <header class="card-head">
          <h2 class="card-title">Jadwal per unit</h2>
          <ul class="legend">${['dipesan', 'disewa', 'perawatan', 'terlambat', 'selesai'].map((p) => `<li><i class="key key-bar ${PHASE[p].cls}"></i>${PHASE[p].label}</li>`).join('')}</ul>
        </header>
        <div class="gantt-wrap" id="ganttWrap"></div>
      </section>`;

    const cariTanggal = () => {
      const v = $('#calDate').value;
      if (!v) return;
      st.cari = numOf(v);
      st.month = awalBulan(st.cari);
      vKalender(root);
    };
    $('#calFind').addEventListener('submit', (e) => { e.preventDefault(); cariTanggal(); });
    $('#calDate').addEventListener('change', cariTanggal);
    $('#calClear')?.addEventListener('click', () => { st.cari = null; st.month = awalBulan(T); vKalender(root); });
    $('#calKebaya').addEventListener('change', (e) => { st.kebaya = e.target.value; drawGantt(); drawCariTanggal(); });
    drawGantt();
    drawCariTanggal();
  }

  /** hasil pencarian tanggal: ringkasan status koleksi + daftar koleksi yang kosong */
  function drawCariTanggal() {
    const st = UI.kalender;
    const box = $('#calHasil');
    if (!box) return;
    if (st.cari == null) { box.innerHTML = ''; return; }
    const d = st.cari;
    const units = unitTampil();
    const cnt = { tersedia: 0, dipesan: 0, disewa: 0, perawatan: 0 };
    const kosong = [];
    units.forEach((u) => {
      const sg = DB.segments(u.id).find((x) => x.from <= d && x.to >= d);
      const k = !sg ? 'tersedia' : sg.phase === 'dipesan' ? 'dipesan' : sg.phase === 'perawatan' ? 'perawatan' : 'disewa';
      cnt[k]++;
      if (k === 'tersedia') kosong.push(u.kebaya);
    });
    const lewat = d < T;
    const bisaPesan = !lewat && DB.canWrite;
    const stat = (k, cls, label) => `<li><i class="key ${cls}"></i>${label}<b>${num(cnt[k])}</b></li>`;
    const chip = (kid) => {
      const k = K(kid);
      return bisaPesan
        ? `<button type="button" class="item-chip" data-new-order data-kebaya="${kid}" data-tgl="${d}" aria-label="Pesan ${esc(k.nama)}">${kswatch(k)}${esc(k.nama)}</button>`
        : `<span class="item-chip">${kswatch(k)}${esc(k.nama)}</span>`;
    };
    box.innerHTML = `
      <div class="cal-hasil">
        <div class="cal-hasil-head">
          <p class="cal-hasil-date">${fd('long', d)}${dow(d) === 0 ? `<small>Libur</small>` : ''}</p>
          <p class="cal-hasil-total"><b>${num(cnt.tersedia)}</b> dari ${num(units.length)} koleksi tersedia</p>
        </div>
        <ul class="cal-stats">
          ${stat('tersedia', 'none', 'Tersedia')}
          ${stat('dipesan', 's1', 'Dipesan')}
          ${stat('disewa', 's2', 'Disewa')}
          ${stat('perawatan', 's3', 'Perawatan')}
        </ul>
        ${kosong.length ? `
          <p class="cal-hasil-label">Koleksi tersedia</p>
          <div class="cal-items">${kosong.map(chip).join('')}</div>`
        : emptyNote('Tidak ada yang tersedia.')}
      </div>`;
  }

  function drawGantt({ keepScroll = false } = {}) {
    const st = UI.kalender;
    const from = st.month;
    const nDays = geserBulan(from, 1) - from;
    const to = from + nDays - 1;
    const days = Array.from({ length: nDays }, (_, i) => from + i);
    const dcls = (d) => [dow(d) === 0 || dow(d) === 6 ? 'we' : '', dow(d) === 0 ? 'closed' : '', dow(d) === 1 ? 'mon' : '', d === T ? 'now' : '', d === st.cari ? 'hit' : ''].join(' ');
    $('#calRange').textContent = fd('monY', from);

    const bar = (s) => {
      const a = Math.max(s.from, from);
      const b = Math.min(s.to, to);
      const ph = PHASE[s.phase];
      const span = b - a + 1;
      const who = s.r ? cust(s.r).nama : 'Perbaikan';
      let text = '';
      if (s.phase === 'terlambat') text = ic('alert') + (span >= 2 ? 'Telat' : '');
      else if (span >= 3) text = esc(s.r ? firstName(who) : 'Perbaikan');
      const rows = s.r
        ? [[ph.label, `${fd('d', s.from)} – ${fd('d', s.to)}`, ph.cls], [s.r.id, ACARA_LABEL[s.r.acara], 'none']]
        : [['Perbaikan', s.p.masalah, ph.cls], [`s.d. ${fd('d', s.p.estimasi)}`, 'estimasi selesai', 'none']];
      const target = s.r ? `data-open="${s.r.id}"` : 'data-go="perawatan"';
      return `<button type="button" class="g-bar ${s.phase} ${ph.cls} ${s.from < from ? 'cont-l' : ''} ${s.to > to ? 'cont-r' : ''}" style="left:${((a - from) / nDays) * 100}%;width:${(span / nDays) * 100}%" ${target} data-tip="${CH.tipAttr(who, rows)}" aria-label="${esc(ph.label + ' · ' + who)}">${text}</button>`;
    };

    const units = unitTampil();
    let html = `<div class="gantt" style="--days:${nDays}">
      <div class="g-head"><div class="g-corner">Koleksi</div><div class="g-days">${days.map((d) => `<div class="g-day ${dcls(d)}"><span>${fd('wdn', d)}</span><b>${fd('day', d)}</b></div>`).join('')}</div></div>`;
    // 1 koleksi = 1 pcs (ukuran fleksibel): satu baris per koleksi
    for (const u of units) {
      const k = K(u.kebaya);
      const segs = DB.segments(u.id).filter((x) => x.to >= from && x.from <= to);
      html += `<div class="g-row">
        <div class="g-label g-item">${thumb(k, 'thumb-sm')}<span><b>${esc(k.nama)}</b><small>${k.id} · ${rpK(k.harga)}</small></span></div>
        <div class="g-track" data-unit="${u.id}">${days.map((d) => `<span class="${dcls(d)}" data-day="${d}"></span>`).join('')}${segs.map(bar).join('')}</div>
      </div>`;
    }
    if (!units.length) html += '<p class="empty-note" style="padding:30px 20px">Tidak ada koleksi dengan filter ini.</p>';
    html += '</div>';
    const wrap = $('#ganttWrap');
    const sx = wrap.scrollLeft;
    wrap.innerHTML = html;
    if (keepScroll) { wrap.scrollLeft = sx; return; }

    // layar sempit: geser kalender ke tanggal yang dicari / hari ini
    const fokus = $('.g-day.hit', wrap) || $('.g-day.now', wrap);
    if (fokus && wrap.scrollWidth > wrap.clientWidth) {
      const label = $('.g-corner', wrap).offsetWidth;
      const x = fokus.getBoundingClientRect().left - wrap.getBoundingClientRect().left + wrap.scrollLeft;
      wrap.scrollLeft = Math.max(0, x - label - (wrap.clientWidth - label - fokus.offsetWidth) / 2);
    }
  }

  /* ======================================================================
     INVENTARIS
     ====================================================================== */
  function vInventaris(root) {
    const st = UI.inventaris;
    const c = { dipesan: 0, disewa: 0, perawatan: 0, tersedia: 0 };
    const unitSt = {};
    DB.units.forEach((u) => { unitSt[u.id] = DB.unitStatus(u.id); c[unitSt[u.id]]++; });
    const s30 = stats(T - 29, T);
    const occ30 = occByKebaya(T - 29, T);
    // angka di kartu koleksi: 30 hari terakhir (berdasarkan tanggal ambil)
    const r30 = DB.rentals.filter((r) => r.status !== 'batal' && r.tglAmbil >= T - 29 && r.tglAmbil <= T);
    const cnt30 = {};
    r30.forEach((r) => r.item.forEach((x) => { cnt30[x.kebaya] = (cnt30[x.kebaya] || 0) + 1; }));
    const next = {};
    DB.rentals.forEach((r) => {
      if (!['booking', 'fitting'].includes(r.status) || r.tglAmbil < T) return;
      r.item.forEach((x) => { next[x.kebaya] = Math.min(next[x.kebaya] ?? Infinity, r.tglAmbil); });
    });
    const util30 = (k) => { const n = unitsOf(k.id).length; return n ? (occ30[k.id] || 0) / (n * 30) : 0; };
    const aktif = DB.katalog.filter((k) => k.aktif !== false && unitsOf(k.id).length);
    const byUtil = [...aktif].sort((x, y) => util30(y) - util30(x));
    const cukup = s30.n >= 10;

    root.innerHTML = `
      <section class="kpi-strip fade-in">
        ${mini('Total koleksi', DB.units.length)}
        ${mini('Tersedia hari ini', c.tersedia, '', 'n0')}
        ${mini('Disewa / siap diambil', c.disewa + c.dipesan, '', 's2')}
        ${mini('Perawatan', c.perawatan, '', 's3')}
        ${mini('Utilisasi 30 hari', pct(s30.util, 1))}
      </section>

      <div class="fade-in">
        <section class="card">
          <header class="card-head"><h2 class="card-title">Rekomendasi stok</h2></header>
          ${cukup ? [...byUtil.slice(0, 2).map((k) => `
            <div class="insight">
              <span class="alert-ic gold">${ic('up')}</span>
              <p><b>${esc(k.nama)}</b><span class="insight-val">${pct(util30(k))}</span></p>
              <button class="btn btn-ghost btn-sm" type="button" data-cal-kebaya="${k.id}">Jadwal</button>
            </div>`),
            ...byUtil.slice(-2).reverse().map((k) => `
            <div class="insight">
              <span class="alert-ic info">${ic('down')}</span>
              <p><b>${esc(k.nama)}</b><span class="insight-val">${pct(util30(k))}</span></p>
              <button class="btn btn-ghost btn-sm" type="button" data-cal-kebaya="${k.id}">Jadwal</button>
            </div>`)].join('') : emptyNote('Belum cukup data.')}
        </section>
      </div>

      <div class="toolbar fade-in">
        <div class="toolbar-right">
          <label class="search-field">${ic('search')}<input class="input input-search" type="search" id="invQ" placeholder="Cari…" value="${esc(st.q)}" aria-label="Cari kebaya"></label>
          <label class="select"><select id="invWarna" aria-label="Filter warna"><option value="">Semua warna</option>${WARNA.map((w) => `<option value="${w.id}" ${st.warna === w.id ? 'selected' : ''}>${esc(w.label)}</option>`).join('')}</select></label>
          <label class="select"><select id="invStatus" aria-label="Filter status koleksi">${[['aktif', 'Koleksi aktif'], ['arsip', 'Diarsipkan'], ['semua', 'Semua koleksi']].map(([v, l]) => `<option value="${v}" ${st.status === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
          <button class="btn btn-dark" type="button" data-koleksi="" data-write>${ic('plus')}Tambah koleksi</button>
        </div>
      </div>
      <div class="inv-grid fade-in" id="invGrid"></div>`;

    const drawGrid = () => {
      const q = st.q.trim().toLowerCase();
      const list = DB.katalog.filter((k) => (st.status === 'semua' || (st.status === 'arsip') === (k.aktif === false)) && (!st.warna || k.keluarga === st.warna) && (!q || (k.nama + ' ' + k.id + ' ' + k.warna).toLowerCase().includes(q)));
      $('#invGrid').innerHTML = list.map((k) => {
        const unit = unitsOf(k.id)[0];
        const arsip = k.aktif === false;
        const badge = arsip ? 'Diarsipkan' : k.label;
        const kel = WARNA.find((w) => w.id === k.keluarga);
        return `<article class="card inv ${arsip ? 'is-arsip' : ''}">
          <div class="inv-media">
            ${media(k)}
            <span class="inv-code">${k.id}</span>
            ${badge ? `<span class="inv-badge">${esc(badge)}</span>` : ''}
          </div>
          <div class="inv-body">
            <header class="inv-head">
              <p class="inv-eyebrow">${esc(k.warna || (kel ? kel.label : ''))}${k.hijab ? ' · Hijab friendly' : ''}</p>
              <h3 title="${esc(k.nama)}">${esc(k.nama)}</h3>
              <p class="inv-price"><b>${rp(k.harga)}</b> / ${CFG.durasiSewa}</p>
            </header>
            <div class="sizes">${unit
              ? `<button type="button" class="inv-state ${unitSt[unit.id]}" data-cal-kebaya="${k.id}" title="Lihat jadwal ${esc(k.nama)}"><i></i>${UNIT_STATUS[unitSt[unit.id]]} hari ini${ic('chev-r')}</button>`
              : '<span class="inv-empty">Diarsipkan</span>'}</div>
            <dl class="inv-stats">
              <div><dt>Disewa 30 hr</dt><dd>${cnt30[k.id] || 0}×</dd></div>
              <div><dt>Pendapatan 30 hr</dt><dd>${rpK((cnt30[k.id] || 0) * k.harga)}</dd></div>
              <div><dt>Berikutnya</dt><dd>${next[k.id] != null && next[k.id] !== Infinity ? fd('d', next[k.id]) : '—'}</dd></div>
            </dl>
            <div class="inv-foot">
              <button class="btn btn-ghost btn-sm" type="button" data-koleksi="${k.id}" data-write>${ic('edit')}Edit</button>
              <button class="btn btn-dark btn-sm" type="button" data-new-order data-kebaya="${k.id}" data-write aria-label="Pesan ${esc(k.nama)}" ${unit ? '' : 'disabled'}>${ic('plus')}Pesan</button>
            </div>
          </div>
        </article>`;
      }).join('') || emptyNote(st.status === 'arsip' ? 'Kosong' : 'Tidak ada hasil.');
    };
    $('#invQ').addEventListener('input', (e) => { st.q = e.target.value; drawGrid(); });
    $('#invWarna').addEventListener('change', (e) => { st.warna = e.target.value; drawGrid(); });
    $('#invStatus').addEventListener('change', (e) => { st.status = e.target.value; drawGrid(); });
    drawGrid();
  }

  /* ======================================================================
     PERAWATAN
     ====================================================================== */
  const LANES = [
    { id: 'antre', label: 'Antre laundry', cls: 's1', next: 'laundry', btn: 'Mulai laundry' },
    { id: 'laundry', label: 'Laundry / dry clean', cls: 's3', next: 'qc', btn: 'Cek kualitas' },
    { id: 'qc', label: 'Cek kualitas', cls: 's4', next: 'selesai', btn: 'Siap disewa' },
    { id: 'perbaikan', label: 'Perbaikan', cls: 's2' },
  ];

  function vPerawatan(root) {
    const jobs = DB.rentals.filter((r) => r.status === 'kembali');
    const repairs = DB.repairs.filter((p) => p.tahap !== 'selesai');
    const t0 = dateOf(T);
    const m0 = Date.UTC(t0.getUTCFullYear(), t0.getUTCMonth(), 1) / util.DAY;
    const biayaBulan = sum(DB.biaya.filter((x) => x.tgl >= m0 && (x.kategori === 'Laundry' || x.kategori === 'Perbaikan')), (x) => x.jumlah);
    const unitCount = sum(jobs, (r) => r.item.length) + repairs.length;
    const late = jobs.filter((r) => r.denda > 0);

    const jobCard = (r) => {
      const lane = LANES.find((l) => l.id === (r.perawatan || 'antre'));
      return `<article class="job">
        ${r.item.map((x) => `<div class="job-top">${thumb(K(x.kebaya), 'thumb-sm')}<span><b>${esc(K(x.kebaya).nama)}</b><small>${x.kebaya}</small></span></div>`).join('')}
        <div class="job-meta"><span>${r.id} · ${esc(cust(r).nama)}</span><span>kembali ${rel(r.tglDikembalikan)}</span></div>
        ${r.denda ? `<p class="job-note">Terlambat ${Math.round(r.denda / (DB.DENDA || 1))} hari · denda ${rp(r.denda)}</p>` : ''}
        <div class="job-actions" data-write>
          <button class="btn btn-soft btn-sm" type="button" data-care="${r.id}">${lane.btn} ${ic('arrow')}</button>
          <button class="btn btn-ghost btn-sm" type="button" data-damage="${r.id}">Ada kerusakan</button>
        </div>
      </article>`;
    };
    const repairCard = (p) => `<article class="job">
        <div class="job-top">${thumb(K(p.kebaya), 'thumb-sm')}<span><b>${esc(K(p.kebaya).nama)}</b><small>${p.kebaya}${p.pesanan ? ' · dari ' + esc(p.pesanan) : ''}</small></span></div>
        <p class="job-note">${esc(p.masalah)}</p>
        <div class="job-meta"><span>Sejak ${fd('d', p.sejak)} · estimasi ${fd('d', p.estimasi)}${p.biaya ? ` · ${rpK(p.biaya)}` : ''}</span></div>
        <button class="btn btn-soft btn-sm btn-block" type="button" data-repair="${p.id}" data-write>Selesai perbaikan ${ic('check')}</button>
      </article>`;

    root.innerHTML = `
      <section class="kpi-strip fade-in">
        ${mini('Unit dalam perawatan', unitCount)}
        ${mini('Kembali terlambat', late.length)}
        ${mini('Perbaikan aktif', repairs.length)}
        ${mini('Biaya laundry & perbaikan', rpK(biayaBulan))}
      </section>
      <div class="toolbar fade-in">
        <button class="btn btn-ghost" type="button" data-new-repair data-write>${ic('plus')}Catat kerusakan</button>
      </div>
      <div class="kanban fade-in">
        ${LANES.map((l) => {
          const items = l.id === 'perbaikan' ? repairs : jobs.filter((r) => (r.perawatan || 'antre') === l.id);
          return `<section class="lane">
            <header class="lane-head"><h3><i class="key ${l.cls}"></i>${l.label}</h3><b>${items.length}</b></header>
            <div class="lane-list">${items.length ? items.map(l.id === 'perbaikan' ? repairCard : jobCard).join('') : '<p class="lane-empty">Kosong</p>'}</div>
          </section>`;
        }).join('')}
      </div>`;
  }

  /* ======================================================================
     PELANGGAN
     ====================================================================== */
  function vPelanggan(root) {
    const st = UI.pelanggan;
    const agg = custAgg();
    const aktif = DB.customers.filter((c) => agg.has(c.id));
    const seg = { loyal: 0, kembali: 0, baru: 0 };
    aktif.forEach((c) => seg[segmenOf(agg.get(c.id))]++);
    const repeat = (seg.loyal + seg.kembali) / (aktif.length || 1);
    const baru30 = DB.customers.filter((c) => c.sejak >= T - 29).length;
    const avg = sum(aktif, (c) => agg.get(c.id).total) / (aktif.length || 1);
    const kampus = {};
    DB.rentals.forEach((r) => { if (r.status !== 'batal' && r.acara === 'wisuda' && r.tglAmbil >= T - 364) { const a = cust(r).asal; if (a && a !== '—') kampus[a] = (kampus[a] || 0) + 1; } });
    const kampusRows = Object.entries(kampus).sort((x, y) => y[1] - x[1]).slice(0, 6).map(([label, value]) => ({ label, value, unit: 'sewa wisuda' }));

    root.innerHTML = `
      <section class="kpi-strip fade-in">
        ${mini('Total pelanggan', num(aktif.length))}
        ${mini('Pelanggan baru', num(baru30), '30 hari')}
        ${mini('Repeat customer', pct(repeat, 1))}
        ${mini('Nilai rata-rata', rpK(avg), '/ pelanggan')}
      </section>
      <div class="grid g-2 fade-in">
        <section class="card">
          <header class="card-head"><h2 class="card-title">Asal kampus (wisuda)</h2></header>
          ${kampusRows.length ? CH.hbars(kampusRows, { fmt: num, cls: 's1' }) : emptyNote('Belum ada data.')}
        </section>
        <section class="card">
          <header class="card-head"><h2 class="card-title">Segmen pelanggan</h2></header>
          ${aktif.length ? CH.stack100([
            { label: 'Loyal (3× atau lebih)', cls: 's1', value: seg.loyal },
            { label: 'Kembali (2×)', cls: 's2', value: seg.kembali },
            { label: 'Baru (1×)', cls: 's3', value: seg.baru },
          ], { fmt: (v) => num(v) + ' orang', pct }) : emptyNote('Belum ada pelanggan.')}
        </section>
      </div>
      <div class="toolbar fade-in">
        <div class="seg" role="tablist" aria-label="Segmen" id="plTabs"></div>
        <div class="toolbar-right"><label class="search-field">${ic('search')}<input class="input input-search" type="search" id="plQ" placeholder="Cari…" value="${esc(st.q)}" aria-label="Cari pelanggan"></label></div>
      </div>
      <section class="card card-flush fade-in">
        <div class="table-wrap">
          <table class="tbl tbl-stack stack-pl">
            <thead><tr><th>Pelanggan</th><th>Asal</th><th class="r">Sewa</th><th class="r">Total belanja</th><th>Acara terakhir</th><th>Acara favorit</th><th>Segmen</th></tr></thead>
            <tbody id="plBody"></tbody>
          </table>
        </div>
        <footer class="tbl-foot" id="plFoot"></footer>
      </section>`;

    const draw = () => {
      const q = st.q.trim().toLowerCase();
      $('#plTabs').innerHTML = [['semua', 'Semua', aktif.length], ['loyal', 'Loyal', seg.loyal], ['kembali', 'Kembali', seg.kembali], ['baru', 'Baru', seg.baru]]
        .map(([id, label, n]) => `<button type="button" role="tab" data-seg="${id}" aria-selected="${st.seg === id}">${label}<span class="n">${num(n)}</span></button>`).join('');
      const list = aktif
        .filter((c) => (st.seg === 'semua' || segmenOf(agg.get(c.id)) === st.seg) && (!q || (c.nama + ' ' + c.asal + ' ' + c.telp).toLowerCase().includes(q)))
        .sort((x, y) => agg.get(y.id).last - agg.get(x.id).last);
      const pages = Math.max(1, Math.ceil(list.length / PAGE));
      st.page = Math.min(st.page, pages);
      $('#plBody').innerHTML = list.slice((st.page - 1) * PAGE, st.page * PAGE).map((c) => {
        const a = agg.get(c.id);
        const fav = Object.entries(a.acara).sort((x, y) => y[1] - x[1])[0][0];
        const sg = SEGMEN[segmenOf(a)];
        return `<tr data-cust="${c.id}" tabindex="0">
          <td><span class="person"><span class="avatar" translate="no">${esc(initials(c.nama))}</span><span><span class="strong">${esc(c.nama)}</span><small>${esc(telpTampil(c))}</small></span></span></td>
          <td>${esc(c.asal)}</td>
          <td class="r">${a.n}×</td>
          <td class="r">${rp(a.total)}</td>
          <td class="nowrap">${fd('d', a.last)}<small>${rel(a.last)}</small></td>
          <td>${ACARA_LABEL[fav]}</td>
          <td><span class="pill pill-${sg.cls}"><i></i>${sg.label}</span></td>
        </tr>`;
      }).join('') || `<tr class="empty-row"><td colspan="7">${aktif.length ? 'Tidak ada pelanggan yang cocok.' : 'Pelanggan otomatis tercatat saat Anda membuat pesanan.'}</td></tr>`;
      $('#plFoot').innerHTML = pagerHtml(list.length, st.page, pages, 'pl');
    };
    UI.pelanggan.draw = draw;
    $('#plQ').addEventListener('input', (e) => { st.q = e.target.value; st.page = 1; draw(); });
    draw();
  }

  /* ======================================================================
     KEUANGAN
     ====================================================================== */
  function vKeuangan(root) {
    const bs = buckets(365);
    const a = bs[0].a;
    const inc = bs.map((bk) => sum(DB.rentals.filter((r) => r.status !== 'batal' && r.tglAmbil >= bk.a && r.tglAmbil <= bk.b), DB.nilai));
    const exp = bs.map((bk) => sum(DB.biaya.filter((x) => x.tgl >= bk.a && x.tgl <= bk.b), (x) => x.jumlah));
    const P = sum(inc);
    const E = sum(exp);
    const L = P - E;
    const aktif = DB.rentals.filter((r) => ['booking', 'fitting'].includes(r.status));
    const piutang = sum(DB.rentals.filter((r) => r.status !== 'batal'), DB.sisa);
    const jaminan = DB.rentals.filter((r) => r.status === 'diambil');
    const kat = {};
    DB.biaya.filter((x) => x.tgl >= a).forEach((x) => { kat[x.kategori] = (kat[x.kategori] || 0) + x.jumlah; });
    const katRows = Object.entries(kat).sort((x, y) => y[1] - x[1]).map(([label, value]) => ({ label, value, sub: pct(value / (E || 1)) }));

    // arus kas nyata: pembayaran pelanggan + pengeluaran
    const kas = [];
    DB.rentals.forEach((r) => r.bayar.forEach((p) => {
      if (p.tgl >= T - 30) kas.push({ tgl: p.tgl, ket: `Pembayaran ${r.id}${r.status === 'batal' ? ' (batal)' : ''}`, sub: `${cust(r).nama} · ${p.metode}`, masuk: p.jumlah, id: r.id });
    }));
    DB.biaya.filter((x) => x.tgl >= T - 30).forEach((x) => kas.push({ tgl: x.tgl, ket: x.ket || x.kategori, sub: x.kategori, keluar: x.jumlah }));
    kas.sort((x, y) => y.tgl - x.tgl);
    const masuk30 = sum(kas, (x) => x.masuk || 0);
    const keluar30 = sum(kas, (x) => x.keluar || 0);

    const tagihan = DB.rentals.filter((r) => r.status !== 'batal' && DB.sisa(r) > 0).sort((x, y) => x.tglAmbil - y.tglAmbil);
    const biayaTerbaru = [...DB.biaya].sort((x, y) => y.tgl - x.tgl || (y.dibuat || '').localeCompare(x.dibuat || '')).slice(0, 10);

    root.innerHTML = `
      <section class="kpi-strip fade-in">
        ${mini('Pendapatan 12 bulan', rpK(P), '', 's1')}
        ${mini('Pengeluaran 12 bulan', rpK(E), '', 's2')}
        ${mini('Laba bersih', rpK(L), `margin ${pct(L / (P || 1))}`)}
        ${mini('Sisa tagihan pelanggan', rpK(piutang), `${tagihan.length} pesanan`)}
        ${mini('Jaminan ditahan', num(jaminan.length), `KTM/KTP · uang ${rpK(sum(jaminan, (r) => r.jaminanUang))}`)}
      </section>

      <section class="card fade-in">
        <header class="card-head">
          <h2 class="card-title">Pendapatan vs pengeluaran</h2>
          <div class="card-tools">${CH.legend([{ label: 'Pendapatan', cls: 's1' }, { label: 'Pengeluaran', cls: 's2' }])}${toggleBtn('fin')}</div>
        </header>
        <div class="chart" id="finChart" style="min-height:280px"></div>
        <div class="data-table table-wrap" id="finTable" hidden>
          ${tableHtml(['Bulan', 'Pendapatan', 'Pengeluaran', 'Laba bersih', 'Margin'], bs.map((bk, i) => [bk.full, rp(inc[i]), rp(exp[i]), rp(inc[i] - exp[i]), inc[i] ? pct((inc[i] - exp[i]) / inc[i]) : '—']))}
        </div>
      </section>

      <div class="grid g-2 fade-in">
        <section class="card">
          <header class="card-head"><h2 class="card-title">Pengeluaran per kategori</h2></header>
          ${katRows.length ? CH.hbars(katRows, { fmt: rpK, cls: 's2' }) : emptyNote('Belum ada data.')}
        </section>
        <section class="card card-flush">
          <header class="card-head"><h2 class="card-title">Tagihan belum lunas</h2></header>
          <div class="table-wrap"><table class="tbl tbl-compact">
            <thead><tr><th>Pesanan</th><th class="r">Sisa</th></tr></thead>
            <tbody>${tagihan.slice(0, 5).map((r) => `<tr data-open="${r.id}" tabindex="0">
              <td><span class="id">${r.id}</span><small>${esc(cust(r).nama)}</small></td>
              <td class="r"><span class="strong">${rp(DB.sisa(r))}</span><small>${DB.status(r) === 'booking' || DB.status(r) === 'fitting' ? 'diambil ' + rel(r.tglAmbil) : STATUS[DB.status(r)].label.toLowerCase()}</small></td>
            </tr>`).join('') || '<tr class="empty-row"><td colspan="2">Semua tagihan sudah lunas.</td></tr>'}</tbody>
          </table></div>
          ${tagihan.length > 5 ? `<footer class="tbl-foot"><span>+${tagihan.length - 5} tagihan lain</span></footer>` : ''}
        </section>
      </div>
      <div class="grid g-2 fade-in">
        <section class="card card-flush">
          <header class="card-head">
            <h2 class="card-title">Pengeluaran terbaru</h2>
            <button class="btn btn-dark btn-sm" type="button" data-new-biaya data-write>${ic('plus')}Catat pengeluaran</button>
          </header>
          <div class="table-wrap"><table class="tbl tbl-compact">
            <thead><tr><th>Tanggal</th><th>Keterangan</th><th class="r">Jumlah</th><th></th></tr></thead>
            <tbody>${biayaTerbaru.map((x) => `<tr>
              <td class="nowrap">${fd('d', x.tgl)}</td>
              <td><span class="strong">${esc(x.ket || x.kategori)}</span><small>${esc(x.kategori)}</small></td>
              <td class="r">${rp(x.jumlah)}</td>
              <td class="r"><button class="icon-btn icon-btn-del" type="button" data-del-biaya="${x.id}" data-write aria-label="Hapus pengeluaran" title="Hapus">${ic('close')}</button></td>
            </tr>`).join('') || '<tr class="empty-row"><td colspan="4">Belum ada pengeluaran tercatat.</td></tr>'}</tbody>
          </table></div>
        </section>
        <section class="card card-flush">
          <header class="card-head"><div><h2 class="card-title">Arus kas 30 hari</h2><p class="card-sub">Masuk ${rp(masuk30)} · keluar ${rp(keluar30)}</p></div></header>
          <div class="table-wrap"><table class="tbl tbl-compact">
            <thead><tr><th>Tanggal</th><th>Keterangan</th><th class="r">Masuk</th><th class="r">Keluar</th></tr></thead>
            <tbody>${kas.slice(0, 10).map((x) => `<tr ${x.id ? `data-open="${x.id}" tabindex="0"` : ''}>
              <td class="nowrap">${fd('d', x.tgl)}</td>
              <td><span class="strong">${esc(x.ket)}</span><small>${esc(x.sub)}</small></td>
              <td class="r">${x.masuk ? `<span class="in">+${rp(x.masuk)}</span>` : ''}</td>
              <td class="r">${x.keluar ? `−${rp(x.keluar)}` : ''}</td>
            </tr>`).join('') || '<tr class="empty-row"><td colspan="4">Belum ada transaksi 30 hari terakhir.</td></tr>'}</tbody>
          </table></div>
        </section>
      </div>
      `;

    CH.columns($('#finChart'), {
      buckets: bs.map((bk, i) => ({ label: bk.label, full: bk.full, values: [inc[i], exp[i]] })),
      series: [{ label: 'Pendapatan', cls: 's1' }, { label: 'Pengeluaran', cls: 's2' }],
      stacked: false,
      height: 280,
      fmt: rp,
      fmtAxis: axisRp,
      label: 'Pendapatan vs pengeluaran per bulan',
    });
  }

  /* ======================================================================
     PENGATURAN
     ====================================================================== */
  /* nomor WhatsApp AI Agent: tautkan lewat scan QR (server WhatsApp MCP di VPS) */
  const WA_ERR = {
    timeout: 'QR kedaluwarsa sebelum discan. Coba lagi.',
    outdated: 'Server WhatsApp perlu diperbarui sebelum bisa menautkan nomor.',
    passkey: 'WhatsApp meminta verifikasi passkey yang belum didukung. Coba lagi dari HP.',
    failed: 'Nomor gagal ditautkan. Coba lagi.',
  };
  let waLast = null;    // status terakhir, supaya kartu tidak berkedip saat halaman digambar ulang
  let waTimer = 0;
  function waCard(el) {
    clearTimeout(waTimer);
    if (!el) return;
    const PILL = { connected: ['good', 'Tersambung'], connecting: ['warn', 'Menghubungkan…'], qr: ['warn', 'Menunggu scan'], idle: ['mute', 'Belum tertaut'], off: ['mute', 'Server belum disiapkan'], down: ['crit', 'Server tidak terjangkau'] };
    const draw = (s) => {
      const [tone, label] = s ? PILL[s.state] || PILL.down : ['mute', 'Memeriksa…'];
      const st = s ? s.state : '';
      let body = '';
      if (st === 'connected' || (st === 'connecting' && s.phone)) {
        body = `<div class="wa-num" translate="no"><b>+${esc(s.phone)}</b>${s.name ? `<span>${esc(s.name)}</span>` : ''}</div>
          <p class="field-note">AI Agent membaca chat dan mengirim pesan dari nomor ini. Setiap pesan tetap butuh persetujuan admin.</p>
          ${DB.user && DB.user.role === 'owner' ? '<div class="btn-row"><button class="btn btn-ghost" type="button" data-wa="logout">Lepas nomor</button></div>' : ''}`;
      } else if (st === 'qr') {
        body = `<div class="wa-link">
          <img class="wa-qr" src="${esc(s.qr)}" alt="QR untuk menautkan WhatsApp" width="232" height="232">
          <ol class="wa-steps"><li>Buka WhatsApp di HP dengan nomor Ethania</li><li>Ketuk Setelan, lalu Perangkat tertaut</li><li>Ketuk Tautkan perangkat, lalu scan QR ini</li></ol>
        </div>
        <p class="field-note">QR diperbarui otomatis. Jangan bagikan QR ini ke orang lain.</p>
        <div class="btn-row"><button class="btn btn-ghost" type="button" data-wa="cancel">Tutup QR</button></div>`;
      } else if (st === 'connecting') {
        body = '<p class="field-note">Menyiapkan QR…</p>';
      } else if (st === 'idle') {
        body = `${WA_ERR[s.error] ? `<p class="wa-err">${ic('alert')}<span>${WA_ERR[s.error]}</span></p>` : ''}
          <p class="field-note">Tautkan nomor WhatsApp Ethania supaya AI Agent bisa membaca chat dan mengirim pesan.</p>
          <div class="btn-row"><button class="btn btn-dark" type="button" data-wa="start">${ic('wa')}Hubungkan nomor</button></div>`;
      } else if (st === 'off') {
        body = '<p class="field-note">Server WhatsApp di VPS belum disambungkan ke dashboard.</p>';
      } else if (st) {
        body = `<p class="field-note">Server WhatsApp di VPS sedang tidak bisa dihubungi.</p>
          <div class="btn-row"><button class="btn btn-ghost" type="button" data-wa="">${ic('refresh')}Coba lagi</button></div>`;
      }
      el.innerHTML = `<header class="card-head"><h2 class="card-title">WhatsApp AI Agent</h2><span class="pill pill-${tone}"><i></i>${label}</span></header>${body}`;
    };
    const show = (s) => {
      const same = waLast && el.firstChild && JSON.stringify({ ...waLast, expires: 0 }) === JSON.stringify({ ...s, expires: 0 });
      const linked = waLast && waLast.state !== 'connected' && s.state === 'connected' && (waLast.state === 'qr' || waLast.state === 'connecting');
      waLast = s;
      if (!same) draw(s);
      if (linked) toast('Nomor WhatsApp tertaut');
      clearTimeout(waTimer);
      // hanya dipantau rapat saat ada yang ditunggu, dan berhenti begitu halaman ditinggalkan
      if (s.state === 'qr' || s.state === 'connecting') waTimer = setTimeout(load, 2500);
    };
    async function load() {
      if (!el.isConnected) return;
      let s;
      try { s = await DB.waLink(); } catch (e) { s = { state: 'down' }; }
      if (el.isConnected) show(s);
    }
    draw(waLast);
    load();
    el.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-wa]');
      if (!b) return;
      const act = b.dataset.wa;
      if (act === 'logout' && !armed(b, 'Lepas nomor ini?')) return;
      clearTimeout(waTimer);
      const s = await run(b, () => DB.waLink(act), act === 'logout' ? (r) => (r.state === 'down' ? 'Memproses…' : 'Nomor WhatsApp dilepas') : null);
      if (!s || !el.isConnected) return;
      show(act === 'start' && s.state === 'idle' ? { state: 'idle', error: WA_ERR[s.error] ? s.error : 'failed' } : s);
      // setelah aksi, server butuh sesaat untuk berganti status (saat lepas nomor ia memulai ulang)
      if (act === 'logout' || act === 'cancel') { clearTimeout(waTimer); waTimer = setTimeout(load, act === 'logout' ? 6000 : 1200); }
    });
  }

  function vPengaturan(root) {
    const A = DB.aturan;
    root.innerHTML = `
      <div class="grid g-2 g-top fade-in">
        <section class="card">
          <header class="card-head"><h2 class="card-title">Aturan sewa</h2></header>
          <form id="aturanForm" class="fields" novalidate>
            <label class="field"><span>DP minimal (% dari harga)</span><input type="number" id="atDp" name="dpPersen" min="0" max="100" step="5" value="${A.dpPersen}" required></label>
            <label class="field"><span>Denda keterlambatan per hari (Rp)</span><input type="number" id="atDenda" name="denda" min="0" step="5000" value="${A.denda}" required></label>
            <label class="field"><span>Uang jaminan (Rp)</span><input type="number" id="atJaminan" name="jaminanUang" min="0" step="10000" value="${A.jaminanUang}" required></label>
            <label class="field"><span>Lama laundry setelah kembali (hari)</span><input type="number" id="atLaundry" name="laundry" min="0" max="7" step="1" value="${A.laundry}" required></label>
            <div class="span-2"><button class="btn btn-dark" type="submit" data-write>${ic('check')}Simpan aturan</button></div>
          </form>
        </section>
        <div class="stack">
          ${DB.user && (DB.user.role === 'owner' || DB.user.role === 'editor') ? '<section class="card" id="waCard" aria-live="polite"></section>' : ''}
          <section class="card">
            <header class="card-head"><div><h2 class="card-title">Akun saya</h2><p class="card-sub" id="meLine">&nbsp;</p></div></header>
            <form id="pwForm" class="fields" novalidate>
              <label class="field span-2"><span>Kata sandi saat ini</span><input name="current" type="password" autocomplete="current-password" required></label>
              <label class="field span-2"><span>Kata sandi baru</span><input name="password" type="password" autocomplete="new-password" minlength="8" required></label>
              <div class="span-2 btn-row"><button class="btn btn-dark" type="submit">${ic('check')}Ganti kata sandi</button><button class="btn btn-ghost" type="button" id="logoutBtn2">Logout</button></div>
            </form>
          </section>
          ${DB.user && DB.user.role === 'owner' ? `<section class="card" id="usersCard">
            <header class="card-head"><h2 class="card-title">Pengguna</h2></header>
            <p class="field-note">Nomor WhatsApp yang diisi di sini bisa bertanya ke AI Agent lewat chat ke nomor Ethania atau tag di grup. Nomor lain tidak dibalas.</p>
            <ul class="user-list" id="userList"></ul>
            <form id="userForm" class="fields" novalidate>
              <label class="field"><span>Email</span><input name="email" type="email" autocomplete="off" autocapitalize="none" spellcheck="false" required></label>
              <label class="field"><span>Kata sandi</span><input name="password" type="password" autocomplete="new-password" minlength="8" required></label>
              <label class="field"><span>Peran</span><select name="role"><option value="editor">Editor</option><option value="viewer">Hanya lihat</option></select></label>
              <div class="span-2"><button class="btn btn-dark" type="submit">${ic('plus')}Tambah pengguna</button></div>
            </form>
          </section>` : ''}
          <section class="card">
            <header class="card-head"><h2 class="card-title">Cadangan data</h2></header>
            <div class="btn-row">
              <button class="btn btn-ghost" type="button" data-backup="csv">${ic('download')}Pesanan (CSV)</button>
              <button class="btn btn-ghost" type="button" data-backup="json">${ic('download')}Semua data (JSON)</button>
            </div>
            <p class="field-note">${num(DB.rentals.length)} pesanan · ${num(DB.customers.length)} pelanggan · ${num(DB.biaya.length)} pengeluaran</p>
          </section>
          <section class="card">
            <header class="card-head"><div><h2 class="card-title">Katalog kebaya</h2><p class="card-sub">${DB.katalog.filter((k) => k.aktif !== false).length} model aktif · ${DB.katalog.filter((k) => k.aktif === false).length} diarsipkan</p></div><a class="link" href="#inventaris">Inventaris ${ic('arrow')}</a></header>
            <div class="btn-row"><button class="btn btn-ghost" type="button" data-backup="katalog">${ic('download')}Katalog (JSON)</button></div>
          </section>
        </div>
      </div>`;

    DB.me().then((me) => {
      const el = $('#meLine');
      if (!el) return;
      el.textContent = me ? `${me.name || 'admin'} · ${me.isOwner ? 'pemilik' : me.canEdit ? 'editor' : 'hanya lihat'}` : ' ';
    });

    waCard($('#waCard'));
    $('#logoutBtn2').addEventListener('click', () => DB.logout());
    $('#pwForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = e.currentTarget;
      const ok = await run(e.submitter || f.querySelector('[type=submit]'), () => DB.changePassword(f.current.value, f.password.value), 'Kata sandi diganti');
      if (ok) f.reset();
    });

    const ROLE_LABEL = { owner: 'Pemilik', editor: 'Editor', viewer: 'Hanya lihat' };
    async function drawUsers() {
      const ul = $('#userList');
      if (!ul) return;
      let list = [];
      try { list = await DB.users(); } catch (e) { toast((e && e.message) || 'Gagal memuat pengguna', 'err'); }
      ul.innerHTML = list.map((u) => `<li data-uid-row="${esc(u.id)}">
        <span class="u-name"><b>${esc(u.email)}</b></span>
        ${u.role === 'owner' ? `<span class="pill pill-gold"><i></i>${ROLE_LABEL.owner}</span>`
          : `<select data-user-role aria-label="Peran"><option value="editor" ${u.role === 'editor' ? 'selected' : ''}>Editor</option><option value="viewer" ${u.role === 'viewer' ? 'selected' : ''}>Hanya lihat</option></select>
             <button class="btn btn-ghost btn-sm" type="button" data-user-reset>Reset sandi</button>
             <button class="icon-btn icon-btn-del" type="button" data-user-del aria-label="Hapus pengguna" title="Hapus">${ic('close')}</button>`}
        <input class="u-wa" data-user-wa type="tel" inputmode="tel" autocomplete="off" aria-label="Nomor WhatsApp" placeholder="Nomor WhatsApp, mis. 0812…" value="${esc(u.wa_phone || '')}" data-old="${esc(u.wa_phone || '')}">
      </li>`).join('');
    }
    drawUsers();
    $('#userForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = e.currentTarget;
      const ok = await run(e.submitter || f.querySelector('[type=submit]'), () => DB.addUser({ email: f.email.value, password: f.password.value, role: f.role.value }), 'Pengguna ditambahkan');
      if (ok) { f.reset(); drawUsers(); }
    });
    $('#userList')?.addEventListener('change', async (e) => {
      const wa = e.target.closest('[data-user-wa]');
      if (wa) {
        const value = wa.value.trim();
        const ok = await run(wa, () => DB.editUser(wa.closest('li').dataset.uidRow, { waPhone: value }), value ? 'Nomor WhatsApp disimpan' : 'Nomor WhatsApp dihapus');
        if (ok) drawUsers(); else wa.value = wa.dataset.old;
        return;
      }
      const sel = e.target.closest('[data-user-role]');
      if (!sel) return;
      run(sel, () => DB.editUser(sel.closest('li').dataset.uidRow, { role: sel.value }), 'Peran diubah');
    });
    $('#userList')?.addEventListener('click', async (e) => {
      const li = e.target.closest('li');
      const del = e.target.closest('[data-user-del]');
      const rst = e.target.closest('[data-user-reset]');
      if (del) {
        if (!armed(del, 'Hapus?')) return;
        await run(del, () => DB.removeUser(li.dataset.uidRow), 'Pengguna dihapus');
        drawUsers();
      } else if (rst) {
        const pw = prompt('Kata sandi baru untuk pengguna ini (minimal 8 karakter):');
        if (pw) run(rst, () => DB.editUser(li.dataset.uidRow, { password: pw }), 'Kata sandi direset');
      }
    });

    $('#aturanForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const f = e.currentTarget;
      const v = (n) => Math.max(0, Math.round(+f[n].value || 0));
      const a = { dpPersen: Math.min(100, v('dpPersen')), denda: v('denda'), jaminanUang: v('jaminanUang'), laundry: Math.min(7, v('laundry')) };
      run(e.submitter || f.querySelector('[type=submit]'), () => DB.setAturan(a), 'Aturan sewa disimpan');
    });
  }

  /* ======================================================================
     DETAIL PESANAN (drawer)
     ====================================================================== */
  const drawer = $('#drawer');
  let drawerFor = null;

  function openRental(id) {
    const r = DB.rental(id);
    if (!r) { toast('Pesanan tidak ditemukan'); return; }
    drawerFor = { type: 'rental', id };
    renderRentalDrawer(r);
    openDialog(drawer);
  }

  function renderRentalDrawer(r) {
    const c = cust(r);
    const st = DB.status(r);
    const after = (list) => list.includes(st);
    const sisa = DB.sisa(r);
    const telat = st === 'terlambat' ? T - r.tglKembali : 0;
    const steps = [
      { label: 'Dipesan', sub: `via ${KANAL_LABEL[r.kanal] || '—'}`, day: r.tglPesan, done: true },
      { label: 'Fitting', sub: r.tglFitting != null ? `pukul ${jamTeks(r.jamFitting)}` : 'belum dijadwalkan', day: r.tglFitting, done: after(['fitting', 'diambil', 'terlambat', 'kembali', 'selesai']) },
      { label: 'Kebaya diambil', sub: `pukul ${jamTeks(r.jamAmbil)} · jaminan ${r.jaminan === 'Uang' ? rp(r.jaminanUang) : r.jaminan}`, day: r.tglAmbil, done: after(['diambil', 'terlambat', 'kembali', 'selesai']) },
      { label: 'Dikembalikan', sub: r.tglDikembalikan != null ? (r.denda ? `terlambat · denda ${rp(r.denda)}` : 'tepat waktu') : 's.d. 18.00', day: r.tglDikembalikan ?? r.tglKembali, done: after(['kembali', 'selesai']), late: st === 'terlambat' },
      { label: 'Selesai & siap disewa', sub: '', day: null, done: st === 'selesai' },
    ];
    const cur = st === 'batal' ? -1 : steps.findIndex((s) => !s.done);

    let primary = '';
    if (st === 'booking') primary = `<button class="btn btn-dark" type="button" data-act="fitting">${ic('check')}Tandai sudah fitting</button>`;
    else if (st === 'fitting') primary = `<button class="btn btn-dark" type="button" data-act="ambil">${ic('hanger')}Serahkan kebaya${sisa ? ' · terima ' + rpK(sisa) : ''}</button>`;
    else if (st === 'diambil' || st === 'terlambat') primary = `<button class="btn btn-dark" type="button" data-act="kembali">${ic('check')}Terima pengembalian${telat ? ' · denda ' + rpK(telat * DB.DENDA) : ''}</button>`;
    else if (st === 'kembali') primary = `<button class="btn btn-dark" type="button" data-act="selesai">${ic('check')}Selesai perawatan</button>`;
    const waLabel = { booking: 'Ingatkan fitting', fitting: 'Kabari siap diambil', diambil: 'Ingatkan pengembalian', terlambat: 'Tagih pengembalian', kembali: 'Kirim terima kasih', selesai: 'Kirim terima kasih' }[st];
    const canPay = sisa > 0 && st !== 'batal';

    $('#drawerBody').innerHTML = `
      <header class="d-head">
        <div>
          <h2 id="drawerTitle">${r.id}</h2>
          ${pill(st)}
        </div>
        <button class="icon-btn" type="button" data-close aria-label="Tutup">${ic('close')}</button>
      </header>
      <div class="d-body">
        <section class="d-sec">
          <div class="d-person">
            <span class="avatar avatar-lg" translate="no">${esc(initials(c.nama))}</span>
            <div><b>${esc(c.nama)}</b><small>${esc(c.asal)}</small><small>${esc(telpTampil(c))}</small></div>
            ${DB.customer(r.pelanggan) ? `<button class="btn btn-ghost btn-sm" type="button" data-cust="${r.pelanggan}">Profil</button>` : ''}
          </div>
        </section>
        <section class="d-sec">
          <h3>Kebaya · ${esc(acaraTeks(r, 'lng'))}</h3>
          <div class="d-items">${r.item.map((x) => `<div class="d-item">${thumb(K(x.kebaya), 'thumb-lg')}<div><b>${esc(K(x.kebaya).nama)}</b><small>${x.kebaya}<br>${esc((K(x.kebaya).termasuk || []).join(' + '))}</small></div><span class="r">${rp(K(x.kebaya).harga)}</span></div>`).join('')}</div>
        </section>
        <section class="d-sec">
          <h3>Alur sewa</h3>
          ${st === 'batal' ? '<p class="d-note">Dibatalkan</p>' : `<ol class="steps">${steps.map((s, i) => `
            <li class="step ${s.done ? 'done' : ''} ${i === cur ? 'current' : ''} ${s.late ? 'late' : ''}">
              <span class="step-dot">${s.done ? ic('check') : s.late ? ic('alert') : ''}</span>
              <span><b>${s.label}</b><small>${s.late ? `terlambat ${telat} hari dari jadwal` : esc(s.sub)}</small></span>
              <time>${s.day != null ? fd('wd', s.day) : ''}</time>
            </li>`).join('')}</ol>`}
        </section>
        <section class="d-sec">
          <h3>Pembayaran</h3>
          <dl class="kv">
            <div><dt>Harga sewa (${CFG.durasiSewa})</dt><dd>${rp(r.harga)}</dd></div>
            ${r.diskon ? `<div><dt>Diskon${r.item.length > 1 ? ' paket bestie' : ''}</dt><dd>−${rp(r.diskon)}</dd></div>` : ''}
            ${r.denda ? `<div class="late"><dt>Denda keterlambatan</dt><dd>${rp(r.denda)}</dd></div>` : ''}
            <div class="total"><dt>Total</dt><dd>${rp(r.total + (r.denda || 0))}</dd></div>
            <div><dt>Sudah dibayar</dt><dd>${rp(r.dibayar)}</dd></div>
            ${sisa ? `<div class="due"><dt>Sisa tagihan</dt><dd>${rp(sisa)}</dd></div>` : ''}
            <div><dt>Jaminan</dt><dd>${r.jaminan === 'Uang' ? 'Uang ' + rp(r.jaminanUang) : r.jaminan}${['kembali', 'selesai'].includes(st) ? ' · dikembalikan' : ''}</dd></div>
          </dl>
          ${r.bayar.length ? `<ul class="pay-list">${r.bayar.map((p) => `<li><span>${fd('d', p.tgl)} · ${esc(p.metode)}${p.oleh ? `<span data-uid="${esc(p.oleh)}"></span>` : ''}</span><b>${rp(p.jumlah)}</b></li>`).join('')}</ul>` : ''}
          ${canPay ? `<div class="pay-form" data-write>
            <label class="field"><span>Jumlah diterima</span><input type="number" id="payJumlah" data-keep min="1000" step="5000" value="${sisa}"></label>
            <label class="field"><span>Metode</span><select id="payMetode" data-keep>${DB.METODE.map((m) => `<option>${m}</option>`).join('')}</select></label>
            <button class="btn btn-ghost" type="button" data-act="bayar">Catat pembayaran</button>
          </div>` : ''}
          ${r.catatan ? `<p class="d-note" style="margin-top:12px">${esc(r.catatan)}</p>` : ''}
        </section>
        ${r.riwayat.length ? `<section class="d-sec">
          <h3>Riwayat perubahan</h3>
          <ul class="log-list">${[...r.riwayat].reverse().map((x) => `<li><span>${esc(x.aksi)}${x.oleh ? `<span data-uid="${esc(x.oleh)}"></span>` : ''}</span><time>${waktu(x.t)}</time></li>`).join('')}</ul>
        </section>` : ''}
      </div>
      <footer class="d-foot" data-write>
        ${primary}
        <div class="d-foot-row">
          ${st === 'batal' ? '' : c.demo || !c.telp
            ? `<button class="btn btn-ghost btn-wa" type="button" data-act="wa">${ic('copy')}Salin pesan WA</button>`
            : `<a class="btn btn-ghost btn-wa" href="${esc(waHref(r))}" target="_blank" rel="noopener">${ic('wa')}${waLabel}</a>`}
          ${['booking', 'fitting'].includes(st) ? `<button class="btn btn-ghost" type="button" data-act="edit">Ubah</button><button class="btn btn-danger" type="button" data-act="batal">Batalkan</button>` : ''}
          ${st === 'batal' ? `<button class="btn btn-danger" type="button" data-act="hapus">Hapus pesanan</button>` : ''}
        </div>
      </footer>`;
    fillNames($('#drawerBody'));
  }

  /** isi nama admin pada elemen [data-uid] (hanya mode online) */
  function fillNames(root) {
    const els = $$('[data-uid]', root);
    if (!els.length) return;
    DB.names(els.map((el) => el.dataset.uid)).then((map) => {
      els.forEach((el) => { el.textContent = map[el.dataset.uid] ? ' · oleh ' + map[el.dataset.uid] : ''; });
    });
  }

  function act(r, a, btn) {
    const st = DB.status(r);
    const metode = $('#payMetode')?.value || 'Tunai';
    if (a === 'wa') return copyWA(r);
    if (a === 'edit') { closeDialog(drawer); openOrderForm({ edit: r }); return; }
    if (a === 'batal' && !armed(btn, 'Yakin batalkan?')) return;
    if (a === 'hapus' && !armed(btn, 'Hapus permanen?')) return;
    if (a === 'hapus') { run(btn, () => DB.removeRental(r), `${r.id} dihapus`).then(() => { if (!DB.rental(r.id)) closeDialog(drawer); }); return; }
    if (a === 'bayar') {
      const j = Math.round(+$('#payJumlah').value || 0);
      if (j <= 0) { toast('Isi jumlah pembayaran', 'err'); return; }
      run(btn, () => DB.addPayment(r, j, metode), `Pembayaran ${rp(j)} dicatat`);
      return;
    }
    let changes = null;
    let aksi = '';
    let msg = '';
    if (a === 'fitting') { changes = { status: 'fitting', tglFitting: r.tglFitting != null ? Math.min(r.tglFitting, T) : T }; aksi = 'Fitting selesai'; msg = `Fitting ${r.id} dicatat`; }
    if (a === 'ambil') {
      const sisa = DB.sisa(r);
      changes = { status: 'diambil', tglAmbil: Math.min(r.tglAmbil, T), bayar: sisa ? [...r.bayar, { tgl: T, jumlah: sisa, metode, oleh: DB.uid }] : r.bayar };
      aksi = 'Kebaya diserahkan' + (sisa ? ` · pelunasan ${rp(sisa)} (${metode})` : '');
      msg = `${itemText(r)} diserahkan ke ${firstName(cust(r).nama)}`;
    }
    if (a === 'kembali') {
      const telat = Math.max(0, T - r.tglKembali);
      const denda = telat * DB.DENDA;
      changes = { status: 'kembali', tglDikembalikan: T, denda, perawatan: 'antre', bayar: denda ? [...r.bayar, { tgl: T, jumlah: denda, metode, oleh: DB.uid }] : r.bayar };
      aksi = 'Kebaya dikembalikan' + (denda ? ` · denda ${rp(denda)}` : '');
      msg = denda ? `Diterima dengan denda ${rp(denda)} · masuk antre laundry` : 'Kebaya diterima · masuk antre laundry';
    }
    if (a === 'selesai') { changes = { status: 'selesai', perawatan: null }; aksi = 'Selesai perawatan'; msg = 'Kebaya siap disewa kembali'; }
    if (a === 'batal') { changes = { status: 'batal' }; aksi = 'Pesanan dibatalkan'; msg = `${r.id} dibatalkan`; }
    if (!changes) return;
    run(btn, () => DB.update(r, changes, aksi), st !== changes.status ? msg : '');
  }

  function waMessage(r) {
    const c = cust(r);
    const st = DB.status(r);
    const nama = firstName(c.nama);
    const kb = itemText(r);
    const sisa = DB.sisa(r);
    const head = `Halo Kak ${nama} 🤍\nIni admin ${CFG.nama}.`;
    switch (st) {
      case 'booking':
        return `${head} Mengingatkan jadwal fitting kebaya ${kb}${r.tglFitting != null ? ` pada ${fd('long', r.tglFitting)} pukul ${jamTeks(r.jamFitting)}` : ''} di butik ${CFG.alamat}.\n\nNo. pesanan: ${r.id}. Sampai ketemu, Kak!`;
      case 'fitting':
        return `${head} Kebaya ${kb} sudah siap diambil pada ${fd('long', r.tglAmbil)} mulai pukul ${jamTeks(r.jamAmbil)}.${sisa ? ` Sisa pembayaran ${rp(sisa)}.` : ''} Jangan lupa bawa ${r.jaminan === 'Uang' ? 'uang jaminan ' + rp(r.jaminanUang) : r.jaminan} sebagai jaminan ya.\n\nNo. pesanan: ${r.id}`;
      case 'diambil':
        return `${head} Mengingatkan pengembalian kebaya ${kb} pada ${fd('long', r.tglKembali)}, paling lambat pukul 18.00 di butik ${CFG.alamat}. Semoga acaranya lancar & cantik selalu!`;
      case 'terlambat':
        return `${head} Kebaya ${kb} dijadwalkan kembali ${fd('long', r.tglKembali)} dan belum kami terima. Mohon dikembalikan hari ini ya, Kak. Denda keterlambatan ${rp(DB.DENDA)} per hari. Terima kasih 🙏`;
      default:
        return `${head} Terima kasih sudah menyewa kebaya ${kb} di ${CFG.nama}! Semoga momennya berkesan. Boleh share foto terbaiknya & tag @${CFG.instagram} ya 🤍`;
    }
  }

  function waHref(r) {
    let tel = String(cust(r).telp || '').replace(/\D/g, '');
    if (tel.startsWith('0')) tel = '62' + tel.slice(1);
    return `https://wa.me/${tel}?text=${encodeURIComponent(waMessage(r))}`;
  }

  /* pelanggan tanpa nomor (atau data contoh): isi pesan disalin saja */
  function copyWA(r) {
    navigator.clipboard.writeText(waMessage(r))
      .then(() => toast('Isi pesan WhatsApp disalin'))
      .catch(() => toast('Browser menolak akses clipboard', 'err'));
  }

  /* ---------- detail pelanggan ---------- */
  function openCustomer(id, edit = false) {
    const c = DB.customer(id);
    if (!c) return;
    drawerFor = { type: 'cust', id, edit };
    const hist = DB.rentals.filter((r) => r.pelanggan === id).sort((x, y) => tglAcuan(y) - tglAcuan(x));
    const a = custAgg().get(id);
    const sg = SEGMEN[segmenOf(a)];
    $('#drawerBody').innerHTML = `
      <header class="d-head">
        <div>
          <h2 id="drawerTitle">${esc(c.nama)}</h2>
          <span class="pill pill-${sg.cls}"><i></i>${sg.label}</span>
        </div>
        <button class="icon-btn" type="button" data-close aria-label="Tutup">${ic('close')}</button>
      </header>
      <div class="d-body">
        <section class="d-sec">
          <dl class="d-stats">
            <div><dt>Total sewa</dt><dd>${a ? a.n : 0}×</dd></div>
            <div><dt>Total belanja</dt><dd>${rpK(a ? a.total : 0)}</dd></div>
            <div><dt>Pelanggan sejak</dt><dd>${fd('mon', c.sejak)} ${dateOf(c.sejak).getUTCFullYear()}</dd></div>
          </dl>
        </section>
        <section class="d-sec">
          <h3>Kontak</h3>
          ${edit ? `<form class="fields" id="custForm" novalidate>
              <label class="field span-2"><span>Nama</span><input id="cNama" name="nama" value="${esc(c.nama)}" required></label>
              <label class="field"><span>No. WhatsApp</span><input id="cTelp" name="telp" inputmode="tel" value="${esc(c.demo ? '' : c.telp)}"></label>
              <label class="field"><span>Kampus / domisili</span><input id="cAsal" name="asal" value="${esc(c.asal === '—' ? '' : c.asal)}"></label>
              <div class="span-2 btn-row"><button class="btn btn-dark btn-sm" type="submit">Simpan</button><button class="btn btn-ghost btn-sm" type="button" data-cust="${c.id}">Batal</button></div>
            </form>` : `<dl class="kv">
              <div><dt>WhatsApp</dt><dd>${esc(telpTampil(c))}${c.demo ? ' <span class="muted">(contoh)</span>' : ''}</dd></div>
              <div><dt>Kampus / domisili</dt><dd>${esc(c.asal)}</dd></div>
            </dl>
            <p style="margin-top:10px" data-write><button class="link" type="button" data-cust-edit="${c.id}">Ubah data ${ic('arrow')}</button></p>`}
        </section>
        <section class="d-sec">
          <h3>Riwayat sewa</h3>
          <div class="history">${hist.map((r) => `<button type="button" data-open="${r.id}">${kswatch(K(r.item[0].kebaya))}<span><b>${esc(itemText(r))}</b><small>${r.id} · ${esc(acaraTeks(r, 'dy'))}${r.tglAcara == null ? ' · ambil ' + fd('dy', r.tglAmbil) : ''}</small></span><span class="r">${pill(DB.status(r))}</span></button>`).join('') || emptyNote('Belum ada sewa.')}</div>
        </section>
      </div>
      <footer class="d-foot" data-write>
        <button class="btn btn-dark" type="button" data-new-order data-cust-pre="${c.id}">${ic('plus')}Pesanan baru untuk ${esc(firstName(c.nama))}</button>
      </footer>`;
    const cf = $('#custForm');
    if (cf) {
      cf.addEventListener('submit', (e) => {
        e.preventDefault();
        const nama = cf.nama.value.trim();
        if (!nama) { cf.nama.setAttribute('aria-invalid', 'true'); cf.nama.focus(); return; }
        const ch = { nama, asal: cf.asal.value.trim() };
        if (cf.telp.value.trim()) ch.telp = cf.telp.value.trim();
        run(e.submitter || cf.querySelector('[type=submit]'), () => DB.saveCustomer(c, ch), 'Data pelanggan disimpan').then(() => openCustomer(c.id));
      });
      setTimeout(() => cf.nama.focus(), 40);
    }
    openDialog(drawer);
  }

  /* ======================================================================
     FORM PESANAN (baru & ubah)
     ====================================================================== */
  const modal = $('#orderModal');
  const form = $('#orderForm');
  let editing = null;
  const LAMA_AWAL = 2;          // tanggal dikembalikan otomatis: tanggal ambil + 2 hari
  let kembaliManual = false;    // true setelah admin mengubah tanggal dikembalikan sendiri

  function openOrderForm(pre = {}) {
    cekHari();
    editing = pre.edit || null;
    kembaliManual = false;
    form.reset();
    $$('[aria-invalid]', form).forEach((el) => el.removeAttribute('aria-invalid'));
    // 1 koleksi = 1 pcs, ukuran fleksibel (disesuaikan saat fitting)
    const aktif = DB.katalog.filter((k) => unitsOf(k.id).length);
    if (!aktif.length) { toast('Belum ada koleksi aktif. Tambahkan koleksi di Inventaris dulu.', 'err'); return; }
    form.kebaya.innerHTML = aktif.map((k) => `<option value="${k.id}">${esc(k.nama)} · ${rpK(k.harga)}</option>`).join('');
    form.acara.innerHTML = ACARA.map((a) => `<option value="${a.id}">${a.label}</option>`).join('');
    form.kanal.innerHTML = KANAL.map((k) => `<option value="${k.id}">${k.label}</option>`).join('');
    form.metode.innerHTML = DB.METODE.map((m) => `<option>${m}</option>`).join('');
    form.jaminan.options[2].textContent = `Uang jaminan ${rp(DB.JAMINAN_UANG)}`;
    form.tglAmbil.min = isoOf(T);
    form.tglFitting.min = isoOf(T);
    $('#dpLabel').textContent = `DP ${DB.aturan.dpPersen}%`;
    $('#orderTitle').textContent = editing ? 'Ubah pesanan' : 'Pesanan sewa';
    $('#orderEyebrow').textContent = editing ? editing.id : 'Transaksi baru';
    $('#orderSubmitLabel').textContent = editing ? 'Simpan perubahan' : 'Simpan pesanan';
    $('#fsBayar').hidden = !!editing;

    if (editing) {
      const r = editing;
      const c = DB.customer(r.pelanggan) || TANPA_NAMA;
      form.nama.value = c.nama;
      form.telp.value = c.demo ? '' : c.telp;
      form.asal.value = c.asal === '—' ? '' : c.asal;
      if (!aktif.some((k) => k.id === r.item[0].kebaya)) form.kebaya.insertAdjacentHTML('afterbegin', `<option value="${r.item[0].kebaya}">${esc(K(r.item[0].kebaya).nama)}</option>`);
      form.kebaya.value = r.item[0].kebaya;
      form.acara.value = r.acara;
      form.tglAmbil.min = isoOf(Math.min(T, r.tglAmbil));
      form.tglAmbil.value = isoOf(r.tglAmbil);
      form.tglKembali.value = isoOf(r.tglKembali);
      kembaliManual = r.tglKembali !== r.tglAmbil + LAMA_AWAL;
      if (r.tglFitting != null) {
        form.tglFitting.min = isoOf(Math.min(T, r.tglFitting));
        form.tglFitting.value = isoOf(r.tglFitting);
      }
      form.kanal.value = r.kanal;
      form.jaminan.value = r.jaminan;
      form.catatan.value = r.catatan || '';
    } else {
      if (pre.kebaya && aktif.some((k) => k.id === pre.kebaya)) form.kebaya.value = pre.kebaya;
      if (pre.tglAmbil != null) form.tglAmbil.value = isoOf(pre.tglAmbil);
      if (pre.cust) {
        const c = DB.customer(pre.cust);
        if (c) { form.nama.value = c.nama; form.telp.value = c.demo ? '' : c.telp; form.asal.value = c.asal === '—' ? '' : c.asal; }
      }
    }
    syncKembali();
    updateOrder();
    openDialog(modal);
    setTimeout(() => (pre.cust ? form.telp : form.nama).focus(), 60);
  }

  /** isi tanggal dikembalikan = tanggal ambil + LAMA_AWAL hari, kecuali admin sudah mengubahnya */
  function syncKembali() {
    const a = form.tglAmbil.value;
    form.tglKembali.min = a || isoOf(T);
    form.tglFitting.max = a;
    if (!a) return;
    const ambil = numOf(a);
    if (!kembaliManual || !form.tglKembali.value || numOf(form.tglKembali.value) < ambil) {
      form.tglKembali.value = isoOf(ambil + LAMA_AWAL);
      kembaliManual = false;
    }
  }

  function orderDates() {
    if (!form.tglAmbil.value || !form.tglKembali.value) return null;
    const fit = form.tglFitting.value ? numOf(form.tglFitting.value) : null;
    return { ambil: numOf(form.tglAmbil.value), kembali: numOf(form.tglKembali.value), fit };
  }

  function updateOrder() {
    const k = K(form.kebaya.value);
    const box = $('#availBox');
    const d = orderDates();
    const ignore = editing ? editing.id : undefined;
    let ok = false;
    if (!d) {
      box.innerHTML = `<div class="avail-box idle">${ic('cal')}<p>Pilih tanggal ambil untuk cek ketersediaan unit.</p></div>`;
    } else if (d.ambil < T) {
      box.innerHTML = `<div class="avail-box bad">${ic('alert')}<p><b>Tanggal ambil sudah lewat</b><small>Pengambilan paling cepat hari ini (${fd('wd', T)}).</small></p></div>`;
    } else if (d.kembali < d.ambil) {
      box.innerHTML = `<div class="avail-box bad">${ic('alert')}<p><b>Tanggal dikembalikan sebelum tanggal ambil</b><small>Pilih tanggal dikembalikan mulai ${fd('wd', d.ambil)}.</small></p></div>`;
    } else if (d.fit != null && d.fit > d.ambil) {
      box.innerHTML = `<div class="avail-box bad">${ic('alert')}<p><b>Tanggal fitting setelah tanggal ambil</b><small>Fitting paling lambat di hari pengambilan (${fd('wd', d.ambil)}).</small></p></div>`;
    } else if (d.fit != null && d.fit < T && !(editing && editing.tglFitting === d.fit)) {
      box.innerHTML = `<div class="avail-box bad">${ic('alert')}<p><b>Tanggal fitting sudah lewat</b><small>Pilih mulai hari ini (${fd('wd', T)}) atau kosongkan.</small></p></div>`;
    } else {
      const no = DB.freeUnit(k.id, d.ambil, d.kembali, ignore);
      const lama = d.kembali - d.ambil;
      const minggu = [d.fit, d.ambil, d.kembali].some((x) => x != null && dow(x) === 0) ? ' · perhatian: butik tutup hari Minggu' : '';
      const periode = `${d.fit != null ? `Fitting ${fd('wd', d.fit)} · a` : 'A'}mbil ${fd('wd', d.ambil)} · kembali ${fd('wd', d.kembali)} · ${lama ? lama + ' hari' : 'hari yang sama'}${DB.LAUNDRY ? ` · laundry s.d. ${fd('d', d.kembali + DB.LAUNDRY)}` : ''}${minggu}`;
      if (no) {
        ok = true;
        box.innerHTML = `<div class="avail-box ok">${ic('check')}<p><b>${esc(k.nama)} tersedia</b><small>${periode}</small></p></div>`;
      } else {
        const hit = DB.conflicts(DB.unitId(k.id), d.ambil, d.kembali, ignore)[0];
        const why = !hit ? 'koleksi sedang tidak tersedia' : hit.r ? `${hit.r.id} (${esc(cust(hit.r).nama)}, ${fd('d', hit.from)} – ${fd('d', hit.to)})` : `perbaikan hingga ${fd('d', hit.to)}`;
        // alternatif: koleksi lain yang kosong, keluarga warna sama didahulukan
        const alts = DB.katalog
          .filter((x) => x.id !== k.id && x.aktif !== false && DB.freeUnit(x.id, d.ambil, d.kembali, ignore))
          .sort((x, y) => (y.keluarga === k.keluarga) - (x.keluarga === k.keluarga))
          .map((x) => [x.id, x.nama]);
        box.innerHTML = `<div class="avail-box bad">${ic('alert')}<p><b>Bentrok dengan jadwal ${why}</b><small>${periode}</small>
          ${alts.length ? `<span class="avail-alt">${alts.slice(0, 5).map(([kid, label]) => `<button type="button" data-alt="${kid}">${esc(label)}</button>`).join('')}</span>` : '<small>Tidak ada koleksi lain yang kosong. Coba tanggal lain.</small>'}</p></div>`;
      }
    }
    if (editing) {
      $('#orderSum').innerHTML = `<span>Total sewa</span><b>${rp(k.harga)}</b><span>pembayaran dicatat di detail pesanan</span>`;
    } else {
      const bayar = form.bayar.value;
      const awal = bayar === 'lunas' ? k.harga : bayar === 'dp' ? DB.dpAmount(k.harga) : 0;
      form.metode.disabled = !awal;
      $('#orderSum').innerHTML = `<span>${bayar === 'lunas' ? 'Dibayar lunas' : bayar === 'dp' ? 'DP dibayar sekarang' : 'Belum ada pembayaran'}</span><b>${rp(awal)}</b><span>dari total ${rp(k.harga)} / ${CFG.durasiSewa}</span>`;
    }
    $('#orderSubmit').disabled = !ok || !DB.canWrite;
  }

  form.addEventListener('change', (e) => {
    if (e.target.name === 'tglKembali') kembaliManual = true;
    if (e.target.name === 'tglAmbil') syncKembali();
    updateOrder();
  });
  form.addEventListener('input', (e) => { if (e.target.hasAttribute('aria-invalid')) e.target.removeAttribute('aria-invalid'); });
  form.addEventListener('click', (e) => {
    const alt = e.target.closest('[data-alt]');
    if (!alt) return;
    form.kebaya.value = alt.dataset.alt;
    updateOrder();
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const bad = [];
    if (!form.nama.value.trim()) bad.push(form.nama);
    if (DB.normTelp(form.telp.value).length < 9) bad.push(form.telp);
    if (!form.tglAmbil.value) bad.push(form.tglAmbil);
    if (!form.tglKembali.value) bad.push(form.tglKembali);
    bad.forEach((el) => el.setAttribute('aria-invalid', 'true'));
    if (bad.length) { bad[0].focus(); toast('Lengkapi nama, nomor WhatsApp, tanggal ambil & tanggal dikembalikan', 'err'); return; }
    const d = orderDates();
    const f = {
      nama: form.nama.value.trim(),
      telp: form.telp.value.trim(),
      asal: form.asal.value.trim(),
      acara: form.acara.value,
      tglFitting: d.fit,
      tglAmbil: d.ambil,
      tglKembali: d.kembali,
      kebaya: form.kebaya.value,
      kanal: form.kanal.value,
      bayar: form.bayar.value,
      metode: form.metode.value,
      jaminan: form.jaminan.value,
      catatan: form.catatan.value.trim(),
    };
    const r0 = editing;
    run($('#orderSubmit'), () => (r0 ? DB.editRental(r0, f) : DB.addRental(f)), (r) => (r0 ? `${r.id} diperbarui` : `Pesanan ${r.id} tersimpan`)).then((r) => {
      if (!r) return;
      closeDialog(modal);
      setTimeout(() => openRental(r.id), 200);
    });
  });

  /* ======================================================================
     FORM KECIL: pengeluaran, stok, kerusakan
     ====================================================================== */
  const miniModal = $('#miniModal');
  const miniForm = $('#miniForm');
  let miniSubmit = null;

  function openMini({ eyebrow, title, body, submit, onSubmit, onReady, wide = false, extra = '', danger = false }) {
    $('#miniEyebrow').textContent = eyebrow;
    $('#miniTitle').textContent = title;
    $('#miniBody').innerHTML = body;
    $('#miniSubmitLabel').textContent = submit;
    $('#miniExtra').innerHTML = extra;
    const btn = $('#miniSubmit');
    btn.disabled = false;
    btn.classList.toggle('btn-dark', !danger);
    btn.classList.toggle('btn-danger-solid', danger);
    btn.firstElementChild.outerHTML = ic(danger ? 'trash' : 'check');
    miniModal.classList.toggle('modal-sm', !wide);
    miniModal.classList.toggle('modal-lg', wide);
    miniForm.oninput = null;
    miniForm.onchange = null;
    miniSubmit = onSubmit;
    openDialog(miniModal);
    if (onReady) onReady(miniForm);
    setTimeout(() => miniForm.querySelector('input:not([type=hidden]), select')?.focus(), 60);
  }
  miniForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!miniSubmit) return;
    const res = miniSubmit(miniForm);
    if (res === false) return;
    run($('#miniSubmit'), () => res.promise, res.ok).then((v) => { if (v !== undefined || res.always) closeDialog(miniModal); });
  });

  function openBiaya() {
    openMini({
      eyebrow: 'Keuangan',
      title: 'Catat pengeluaran',
      submit: 'Simpan pengeluaran',
      body: `<div class="fields">
        <label class="field"><span>Tanggal</span><input type="date" id="bTgl" name="tgl" value="${isoOf(T)}" max="${isoOf(T)}" required></label>
        <label class="field"><span>Kategori</span><select id="bKat" name="kategori">${DB.KATEGORI_BIAYA.map((k) => `<option>${k}</option>`).join('')}</select></label>
        <label class="field span-2"><span>Keterangan</span><input id="bKet" name="ket" autocomplete="off" placeholder="mis. Dry clean 6 kebaya"></label>
        <label class="field span-2"><span>Jumlah (Rp)</span><input type="number" id="bJumlah" name="jumlah" min="1000" step="1000" inputmode="numeric" required></label>
      </div>`,
      onSubmit(f) {
        const jumlah = Math.round(+f.jumlah.value || 0);
        if (!f.tgl.value || jumlah <= 0) { (jumlah <= 0 ? f.jumlah : f.tgl).setAttribute('aria-invalid', 'true'); toast('Isi tanggal dan jumlah', 'err'); return false; }
        const b = { tgl: numOf(f.tgl.value), kategori: f.kategori.value, ket: f.ket.value.trim(), jumlah };
        return { promise: DB.addBiaya(b).then(() => true), ok: `Pengeluaran ${rp(jumlah)} dicatat` };
      },
    });
  }

  /* ---------- tambah / ubah koleksi kebaya ---------- */
  const AKTIF_ST = ['booking', 'fitting', 'diambil', 'kembali'];

  /** foto yang dipilih di form koleksi: undefined = tidak berubah, null = hapus, objek = foto baru */
  let fotoKoleksi;

  /** kecilkan foto dari perangkat menjadi JPEG yang muat di satu dokumen database */
  async function siapkanFoto(file) {
    if (!file || !/^image\//.test(file.type)) throw new Error('Pilih berkas gambar (JPG atau PNG).');
    if (file.size > 25 * 1024 * 1024) throw new Error('Foto terlalu besar (maks. 25 MB).');
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((res, rej) => {
        const i = new Image();
        i.onload = () => res(i);
        i.onerror = () => rej(new Error('Foto tidak bisa dibaca. Coba format JPG atau PNG.'));
        i.src = url;
      });
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      let max = 960;
      for (let round = 0; round < 4; round++, max = Math.round(max * 0.8)) {
        const scale = Math.min(1, (max * 0.75) / img.naturalWidth, max / img.naturalHeight);
        canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
        ctx.fillStyle = '#FBF8F3';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        for (let q = 0.82; q >= 0.5; q -= 0.08) {
          const data = canvas.toDataURL('image/jpeg', q);
          if (data.length <= 190000) return { data, w: canvas.width, h: canvas.height };
        }
      }
      throw new Error('Foto terlalu detail untuk disimpan. Coba foto lain atau potong dulu.');
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  /** konfirmasi hapus permanen pesanan terpilih (mode Edit): admin harus mengetik HAPUS */
  function openHapusPesanan() {
    const st = UI.pesanan;
    const list = [...st.pilih].map((id) => DB.rental(id)).filter(Boolean);
    if (!list.length) return;
    const n = list.length;
    const aktif = list.filter((r) => ['booking', 'fitting', 'diambil', 'terlambat'].includes(DB.status(r)));
    const dibayar = list.reduce((s, r) => s + (r.dibayar || 0), 0);
    const KODE = 'HAPUS';
    openMini({
      eyebrow: 'Hapus permanen',
      title: n === 1 ? `Pesanan ${list[0].id}` : `${num(n)} pesanan`,
      submit: n === 1 ? 'Hapus pesanan' : `Hapus ${num(n)} pesanan`,
      danger: true,
      body: `<div class="danger-box">
          <span class="danger-ic">${ic('trash')}</span>
          <div>
            <b>Yakin menghapus ${n === 1 ? 'pesanan ini' : `${num(n)} pesanan ini`}?</b>
            <ol class="del-list">${list.slice(0, 5).map((r) => `<li><span class="id">${r.id}</span> ${esc(cust(r).nama)} · ${esc(itemText(r))} ${pill(DB.status(r))}</li>`).join('')}${n > 5 ? `<li class="muted">dan ${num(n - 5)} pesanan lainnya</li>` : ''}</ol>
            <ul>
              <li>Pesanan, jadwal, dan riwayatnya hilang dari semua menu dan kalender.</li>
              ${dibayar ? `<li>Pembayaran ${rp(dibayar)} ikut hilang dari laporan Keuangan.</li>` : ''}
              ${aktif.length ? `<li><strong>${num(aktif.length)} pesanan masih aktif.</strong> Jadwal unitnya akan kosong dan bisa dipesan orang lain.</li>` : ''}
              <li>Data pelanggan tetap tersimpan.</li>
              <li>Tindakan ini tidak bisa dibatalkan. Unduh cadangan di Pengaturan bila perlu.</li>
            </ul>
          </div>
        </div>
        <label class="field confirm-field"><span>Ketik <b>${KODE}</b> untuk mengonfirmasi</span><input id="hapusKonfirmasi" name="konfirmasi" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="${KODE}"></label>`,
      onReady(f) {
        const btn = $('#miniSubmit');
        btn.disabled = true;
        f.oninput = () => { btn.disabled = f.konfirmasi.value.trim().toUpperCase() !== KODE; };
      },
      onSubmit(f) {
        if (f.konfirmasi.value.trim().toUpperCase() !== KODE) {
          f.konfirmasi.setAttribute('aria-invalid', 'true');
          f.konfirmasi.focus();
          toast(`Ketik ${KODE} untuk mengonfirmasi`, 'err');
          return false;
        }
        const ids = new Set(list.map((r) => r.id));
        return {
          promise: DB.removeRentals(list).then(() => {
            st.pilih.clear();
            st.edit = false;
            if (drawer.open && drawerFor?.type === 'rental' && ids.has(drawerFor.id)) closeDialog(drawer);
            if (current === 'pesanan') render();
            return true;
          }),
          ok: n === 1 ? `Pesanan ${list[0].id} dihapus permanen` : `${num(n)} pesanan dihapus permanen`,
        };
      },
    });
  }

  /** konfirmasi hapus: admin harus mengetik kode koleksi */
  function openHapusKoleksi(id) {
    const k = K(id);
    const pesanan = DB.rentals.filter((r) => r.item.some((x) => x.kebaya === id));
    const aktif = pesanan.filter((r) => AKTIF_ST.includes(r.status));
    const unit = unitsOf(id).length;
    const foto = !!DB.fotoOf(id);
    const blocked = aktif.length > 0;
    openMini({
      eyebrow: `Hapus koleksi · ${id}`,
      title: k.nama,
      submit: 'Hapus koleksi',
      danger: true,
      extra: `<button class="btn btn-ghost btn-sm" type="button" data-koleksi="${id}">${ic('chev-l')}Kembali ke edit</button>`,
      body: `<div class="danger-box">
          <span class="danger-media">${media(k, 'atas')}</span>
          <div>
            <b>${blocked ? 'Koleksi ini belum bisa dihapus' : `Yakin menghapus ${esc(k.nama)}?`}</b>
            ${blocked
              ? `<p>Masih ada ${aktif.length} pesanan aktif: ${aktif.slice(0, 3).map((r) => r.id).join(', ')}${aktif.length > 3 ? ', …' : ''}. Selesaikan atau batalkan pesanan tersebut dulu.</p>`
              : `<ul>
                  <li>Koleksi hilang dari Inventaris, kalender, dan form pesanan.</li>
                  <li>Stok ${unit} unit${foto ? ' dan fotonya' : ''} ikut dihapus.</li>
                  <li>${pesanan.length ? `Riwayat ${pesanan.length} pesanan lama tetap tersimpan dengan nama koleksi ini.` : 'Koleksi ini belum pernah dipesan.'}</li>
                  ${DB.isBaseKoleksi(id) ? '<li>Koleksi ini berasal dari katalog website dan tetap tampil di website publik sampai katalognya diperbarui.</li>' : ''}
                  <li>Tindakan ini tidak bisa dibatalkan dari dashboard.</li>
                </ul>`}
          </div>
        </div>
        ${blocked ? '' : `<label class="field confirm-field"><span>Ketik <b>${esc(id)}</b> untuk mengonfirmasi</span><input id="hapusKonfirmasi" name="konfirmasi" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="${esc(id)}"></label>`}`,
      onReady(f) {
        const btn = $('#miniSubmit');
        btn.disabled = true;
        if (blocked) return;
        f.oninput = () => { btn.disabled = f.konfirmasi.value.trim().toUpperCase() !== id.toUpperCase(); };
      },
      onSubmit(f) {
        if (blocked || f.konfirmasi.value.trim().toUpperCase() !== id.toUpperCase()) {
          if (!blocked) { f.konfirmasi.setAttribute('aria-invalid', 'true'); f.konfirmasi.focus(); toast(`Ketik ${id} untuk mengonfirmasi`, 'err'); }
          return false;
        }
        return { promise: DB.deleteKoleksi(id).then(() => true), ok: `Koleksi ${k.nama} dihapus` };
      },
    });
  }

  function openKoleksi(kid) {
    fotoKoleksi = undefined;
    const baru = !kid;
    const k = baru
      ? { id: DB.nextKoleksiId(), nama: '', warna: '', keluarga: 'netral', vibe: 'netral', acara: ACARA.map((a) => a.id), hijab: false, harga: 250000, label: '', bahan: '', termasuk: ['Kebaya'], deskripsi: '', aktif: true, ilustrasi: { atas: '#EFE5D3', aksen: '#C6A468', bawah: '#6B5140', motif: 'satin', leher: 'v', payet: false } }
      : K(kid);
    const il = k.ilustrasi || {};
    const opt = (list, v) => list.map(([val, label]) => `<option value="${val}" ${val === v ? 'selected' : ''}>${esc(label)}</option>`).join('');
    const chk = (name, value, on, label) => `<label class="radio"><input type="checkbox" name="${name}" value="${value}" ${on ? 'checked' : ''}><span>${label}</span></label>`;

    openMini({
      wide: true,
      extra: baru ? '' : `<button class="btn btn-danger btn-sm" type="button" data-del-koleksi="${k.id}" data-write>${ic('trash')}Hapus koleksi</button>`,
      eyebrow: baru ? 'Koleksi baru' : `Koleksi · ${k.id}`,
      title: baru ? 'Tambah koleksi' : k.nama,
      submit: baru ? 'Tambah koleksi' : 'Simpan perubahan',
      body: `<div class="kol">
        <aside class="kol-side">
          <div class="kol-photo" id="kolDrop">
            <span class="inv-arch kol-preview" id="kolPreview">${baru ? ART.kebaya(k) : media(k)}</span>
            <div class="kol-photo-actions">
              <label class="btn btn-dark btn-sm upload-btn">${ic('upload')}<span id="kFotoLabel">${DB.fotoOf(k.id) && !baru ? 'Ganti foto' : 'Unggah foto'}</span><input type="file" id="kFoto" accept="image/*"></label>
              <button class="btn btn-ghost btn-sm" type="button" id="kFotoHapus" ${DB.fotoOf(k.id) && !baru ? '' : 'hidden'}>Hapus foto</button>
            </div>
            <p class="field-note" id="kFotoNote"></p>
          </div>
        </aside>
        <div class="kol-main">
          <fieldset>
            <legend>Detail</legend>
            <div class="fields">
              <label class="field"><span>Kode</span><input id="kKode" name="kode" value="${esc(k.id)}" ${baru ? '' : 'readonly'} autocomplete="off" maxlength="20"></label>
              <label class="field"><span>Harga sewa / ${CFG.durasiSewa} (Rp)</span><input type="number" id="kHarga" name="harga" min="0" step="5000" value="${k.harga || ''}" required></label>
              <label class="field span-2"><span>Nama koleksi</span><input id="kNama" name="nama" value="${esc(k.nama)}" autocomplete="off" placeholder="mis. Rose Gold Glam" required></label>
              <label class="field"><span>Warna</span><input id="kWarna" name="warna" value="${esc(k.warna || '')}" autocomplete="off" placeholder="mis. Rose Gold"></label>
              <label class="field"><span>Keluarga warna</span><select id="kKeluarga" name="keluarga">${opt(WARNA.map((w) => [w.id, w.label]), k.keluarga)}</select></label>
              <label class="field"><span>Label</span><input id="kLabel" name="label" value="${esc(k.label || '')}" autocomplete="off" placeholder="Best Seller, New, Premium…"></label>
              <label class="field"><span>Nuansa (Style Finder)</span><select id="kVibe" name="vibe">${opt(Object.entries(ETHANIA.VIBE), k.vibe || 'netral')}</select></label>
            </div>
          </fieldset>
          <fieldset>
            <legend>Acara &amp; model</legend>
            <div class="radio-row">${ACARA.map((a) => chk('acara', a.id, (k.acara || []).includes(a.id), a.label)).join('')}${chk('hijab', '1', !!k.hijab, 'Hijab friendly')}</div>
          </fieldset>
          <fieldset>
            <legend>Paket</legend>
            <div class="fields">
              <label class="field span-2"><span>Termasuk dalam paket</span><input id="kTermasuk" name="termasuk" value="${esc((k.termasuk || []).join(', '))}" autocomplete="off" placeholder="Kebaya, Rok lilit batik"></label>
            </div>
          </fieldset>
          ${baru ? '' : `<fieldset>
            <legend>Status</legend>
            <div class="radio-row">${chk('aktif', '1', k.aktif !== false, 'Aktif')}</div>
          </fieldset>`}
        </div>
      </div>`,
      onReady(f) {
        const ilus = () => ART.kebaya({
            nama: f.nama.value || 'Koleksi baru',
            ilustrasi: { ...il, panjang: f.hijab.checked },
          });
        const fotoLama = baru ? null : DB.fotoOf(k.id);
        const tampil = () => (fotoKoleksi === undefined ? fotoLama : fotoKoleksi && fotoKoleksi.data);
        const preview = () => {
          const src = tampil();
          $('#kolPreview').innerHTML = src ? `<img class="kfoto" src="${src}" alt="Pratinjau foto">` : ilus();
          $('#kFotoHapus').hidden = !src;
          $('#kFotoLabel').textContent = src ? 'Ganti foto' : 'Unggah foto';
        };
        const pakai = async (file) => {
          const note = $('#kFotoNote');
          note.textContent = 'Menyiapkan foto…';
          try {
            fotoKoleksi = await siapkanFoto(file);
            note.textContent = `Foto siap (${fotoKoleksi.w}×${fotoKoleksi.h} px). Tersimpan saat Anda menekan Simpan.`;
            preview();
          } catch (e) {
            note.textContent = e.message;
            toast(e.message, 'err');
          }
        };
        f.oninput = (e) => { if (e.target.type !== 'file') preview(); };
        f.onchange = (e) => {
          if (e.target.id === 'kFoto') { if (e.target.files[0]) pakai(e.target.files[0]); e.target.value = ''; return; }
          preview();
        };
        $('#kFotoHapus').addEventListener('click', () => {
          fotoKoleksi = null;
          $('#kFotoNote').textContent = 'Foto akan dihapus saat Anda menekan Simpan. Ilustrasi warna dipakai kembali.';
          preview();
        });
        const drop = $('#kolDrop');
        drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('drag'); });
        drop.addEventListener('dragleave', () => drop.classList.remove('drag'));
        drop.addEventListener('drop', (e) => {
          e.preventDefault();
          drop.classList.remove('drag');
          const file = [...(e.dataTransfer?.files || [])].find((x) => x.type.startsWith('image/'));
          if (file) pakai(file); else toast('Seret berkas gambar (JPG atau PNG)', 'err');
        });
      },
      onSubmit(f) {
        const invalid = (el, msg) => { el.setAttribute('aria-invalid', 'true'); el.focus(); toast(msg, 'err'); return false; };
        const id = f.kode.value.trim().toUpperCase();
        const nama = f.nama.value.trim();
        const harga = Math.round(+f.harga.value || 0);
        const acara = [...f.querySelectorAll('[name=acara]:checked')].map((x) => x.value);
        if (baru && !/^[A-Z0-9][A-Z0-9-]{1,19}$/.test(id)) return invalid(f.kode, 'Kode hanya boleh huruf, angka, dan tanda minus (mis. EA-15)');
        if (baru && DB.koleksiExists(id)) return invalid(f.kode, `Kode ${id} sudah dipakai`);
        if (!nama) return invalid(f.nama, 'Isi nama koleksi');
        if (harga <= 0) return invalid(f.harga, 'Isi harga sewa');
        if (!acara.length) { toast('Pilih minimal satu acara', 'err'); return false; }

        const aktif = baru ? true : f.aktif.checked;
        if (!aktif && k.aktif !== false) {
          const used = DB.rentals.find((r) => r.item.some((x) => x.kebaya === id) && AKTIF_ST.includes(r.status));
          if (used) { toast(`Belum bisa diarsipkan: masih ada pesanan aktif ${used.id}`, 'err'); return false; }
        }

        const data = {
          nama,
          warna: f.warna.value.trim(),
          keluarga: f.keluarga.value,
          vibe: f.vibe.value,
          label: f.label.value.trim() || null,
          harga,
          acara,
          hijab: f.hijab.checked,
          bahan: k.bahan || '',  // kolom Bahan tidak ditampilkan lagi; isi lama tetap disimpan
          termasuk: f.termasuk.value.split(',').map((s) => s.trim()).filter(Boolean),
          deskripsi: k.deskripsi || '',  // kolom Deskripsi tidak ditampilkan lagi; isi lama tetap disimpan
          aktif,
          populer: k.populer ?? 50,
          ilustrasi: { ...il, panjang: f.hijab.checked },
        };
        return {
          promise: DB.saveKoleksi(id, data, fotoKoleksi).then(() => true),
          ok: baru ? `Koleksi ${nama} ditambahkan` : !aktif && k.aktif !== false ? `${nama} diarsipkan` : `${nama} disimpan`,
        };
      },
    });
  }

  function openRepair(rentalId) {
    const r = rentalId ? DB.rental(rentalId) : null;
    const aktif = DB.katalog.filter((k) => unitsOf(k.id).length);
    const kid0 = r ? r.item[0].kebaya : aktif[0].id;
    openMini({
      eyebrow: r ? `Dari ${r.id}` : 'Perawatan',
      title: 'Catat kerusakan',
      submit: 'Simpan & kunci unit',
      body: `<div class="fields">
        <label class="field span-2"><span>Kebaya</span><select id="rKebaya" name="kebaya">${aktif.map((k) => `<option value="${k.id}" ${k.id === kid0 ? 'selected' : ''}>${esc(k.nama)} · ${k.id}</option>`).join('')}</select></label>
        <label class="field span-2"><span>Kerusakan</span><input id="rMasalah" name="masalah" autocomplete="off" placeholder="mis. Payet lepas di lengan kiri" required></label>
        <label class="field"><span>Perkiraan selesai</span><input type="date" id="rEst" name="estimasi" value="${isoOf(T + 2)}" min="${isoOf(T)}" required></label>
        <label class="field"><span>Perkiraan biaya (Rp)</span><input type="number" id="rBiaya" name="biaya" min="0" step="5000" value="0"></label>
      </div>`,
      onSubmit(f) {
        const masalah = f.masalah.value.trim();
        if (!masalah) { f.masalah.setAttribute('aria-invalid', 'true'); toast('Tulis kerusakannya', 'err'); return false; }
        const p = { kebaya: f.kebaya.value, unit: 1, masalah, estimasi: numOf(f.estimasi.value), biaya: Math.max(0, Math.round(+f.biaya.value || 0)), pesanan: r ? r.id : null };
        const promise = DB.addRepair(p).then(() => (r && r.status === 'kembali' ? DB.update(r, { status: 'selesai', perawatan: null }, `Masuk perbaikan: ${masalah}`) : null)).then(() => true);
        return { promise, ok: 'Kerusakan dicatat · unit dikunci' };
      },
    });
  }

  /* ======================================================================
     KERANGKA: router, dialog, pencarian, notifikasi
     ====================================================================== */
  const VIEWS = {
    ringkasan: { title: 'Ringkasan', eyebrow: 'Dashboard', render: vRingkasan },
    pesanan: { title: 'Pesanan Sewa', eyebrow: 'Transaksi', render: vPesanan },
    kalender: { title: 'Kalender', eyebrow: 'Ketersediaan unit', render: vKalender },
    inventaris: { title: 'Inventaris', eyebrow: 'Koleksi kebaya', render: vInventaris },
    perawatan: { title: 'Perawatan', eyebrow: 'Laundry & perbaikan', render: vPerawatan },
    pelanggan: { title: 'Pelanggan', eyebrow: 'CRM', render: vPelanggan },
    keuangan: { title: 'Keuangan', eyebrow: 'Laporan', render: vKeuangan },
    pengaturan: { title: 'Pengaturan', eyebrow: 'Butik', render: vPengaturan },
    agen: { title: 'AI Agent', eyebrow: 'Asisten', render: (el) => window.EthaniaAgent.mount(el) },
  };
  const view = $('#view');
  let current = null;

  function render() {
    const v = VIEWS[current];
    $('#pageTitle').textContent = v.title;
    document.title = `${v.title} — Ethania ERP`;
    $$('.side-nav a').forEach((a) => {
      if (a.dataset.route === current) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    CH.hideTip();
    v.render(view);
    updateChrome();
  }

  function route() {
    const [name, arg] = decodeURIComponent(location.hash.slice(1)).split('/');
    const next = VIEWS[name] ? name : 'ringkasan';
    closeSide();
    if (next !== current) {
      UI.pesanan.edit = false;
      UI.pesanan.pilih.clear();
      current = next;
      render();
      window.scrollTo(0, 0);
    }
    if (arg) {
      if (next === 'pesanan') openRental(arg);
      if (next === 'pelanggan') openCustomer(arg);
    }
  }

  /** gambar ulang tampilan aktif + drawer setelah data berubah, fokus & isian dijaga */
  function refresh() {
    const y = window.scrollY;
    const act = document.activeElement;
    const keepId = act && act.id && (view.contains(act) || drawer.contains(act)) ? act.id : null;
    const keep = $$('[data-keep]').map((el) => [el.id, el.value]);
    const sel = keepId && typeof act.selectionStart === 'number' ? act.selectionStart : null;
    render();
    window.scrollTo(0, y);
    if (drawer.open && drawerFor) {
      if (drawerFor.type === 'rental') {
        const r = DB.rental(drawerFor.id);
        if (r) renderRentalDrawer(r); else closeDialog(drawer);
      } else openCustomer(drawerFor.id, drawerFor.edit);
    }
    keep.forEach(([id, v]) => { const el = document.getElementById(id); if (el) el.value = v; });
    if (keepId) {
      const el = document.getElementById(keepId);
      if (el) { el.focus({ preventScroll: true }); if (sel != null) try { el.setSelectionRange(sel, sel); } catch (e) { /* bukan input teks */ } }
    }
    if (modal.open) updateOrder();
  }

  /** cek pergantian hari: "hari ini" di semua tampilan ikut tanggal baru */
  function cekHari() {
    if (!DB.syncToday()) return;
    T = DB.today;
    if (modal.open && !editing) form.tglAmbil.min = form.tglFitting.min = isoOf(T);
    if (current) refresh();
  }

  function updateChrome() {
    const counts = { aktif: 0, late: 0, care: 0 };
    DB.rentals.forEach((r) => {
      const st = DB.status(r);
      if (['booking', 'fitting', 'diambil', 'terlambat'].includes(st)) counts.aktif++;
      if (st === 'terlambat') counts.late++;
      if (st === 'kembali') counts.care++;
    });
    counts.care += DB.repairs.filter((p) => p.tahap !== 'selesai').length;
    const bp = $('[data-badge="pesanan"]');
    bp.hidden = !counts.aktif;
    bp.textContent = counts.late ? `${counts.late} telat` : counts.aktif;
    bp.classList.toggle('crit', !!counts.late);
    const bc = $('[data-badge="perawatan"]');
    bc.hidden = !counts.care;
    bc.textContent = counts.care;
    // status penyimpanan & mode hanya-lihat
    const m = DB.mode;
    const [cls, txt, title] = m === 'memuat' || (!DB.loaded && m !== 'offline')
      ? ['wait', 'Memuat data…', 'Menghubungkan database']
      : m === 'online'
        ? DB.canWrite ? ['ok', 'Tersimpan online', 'Data tersimpan di database bersama dan langsung terlihat oleh semua admin.'] : ['ro', 'Hanya lihat', 'Akun ini belum bisa mengubah data.']
        : ['off', 'Tidak terhubung', 'Tidak bisa menjangkau server.'];
    const chip = $('#syncChip');
    chip.className = 'sync-chip ' + cls;
    chip.textContent = txt;
    chip.title = title;
    document.body.classList.toggle('readonly', !DB.canWrite);

    const note = $('#notice');
    const msg = m === 'offline' ? 'Tidak terhubung' : m === 'online' && !DB.canWrite ? 'Hanya lihat' : DB.error;
    note.hidden = !msg;
    $('#noticeText').textContent = msg || '';
    applyGate();
  }

  /* ---------- layar masuk: tanpa login tidak ada dashboard ---------- */
  let gateShown = '';
  function applyGate() {
    const st = DB.auth === 'ok' ? '' : DB.auth;
    document.body.classList.toggle('gated', !!st);
    $('#gate').hidden = !st;
    if (st === gateShown) return;
    gateShown = st;
    if (!st) { fillUser(); return; }
    [drawer, modal, miniModal].forEach(closeDialog);
    const body = $('#gateBody');
    if (st === 'memuat') {
      body.innerHTML = `<span class="gate-spin" aria-hidden="true"></span>`;
      return;
    }
    if (st === 'offline') {
      body.innerHTML = `
        <h1 class="gate-title">Tidak bisa terhubung ke server</h1>
        <button class="btn gate-btn" type="button" id="gateReload">${ic('refresh')}Muat ulang halaman</button>`;
      $('#gateReload').addEventListener('click', () => location.reload());
      return;
    }
    const setup = st === 'setup';
    body.innerHTML = `
      <h1 class="gate-title">${setup ? 'Buat akun pemilik' : 'Login'}</h1>
      <form class="gate-form fields" id="gateForm" novalidate autocomplete="on">
        ${setup ? '<label class="field span-2"><span>Kode pengaturan</span><input name="code" type="password" autocomplete="off" required></label>' : ''}
        <label class="field span-2"><span>Email</span><input name="email" type="email" autocomplete="username" autocapitalize="none" spellcheck="false" required autofocus></label>
        <label class="field span-2"><span>Kata sandi</span><input name="password" type="password" autocomplete="${setup ? 'new-password' : 'current-password'}" required></label>
        <p class="gate-err" id="gateErr" role="alert" hidden></p>
        <button class="btn gate-btn span-2" type="submit">${setup ? 'Buat akun' : 'Login'}</button>
      </form>`;
    const form = $('#gateForm');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = e.currentTarget;
      const err = $('#gateErr');
      err.hidden = true;
      const btn = f.querySelector('button[type=submit]');
      btn.disabled = true;
      try {
        if (setup) await DB.setup(f.code.value, f.email.value, f.password.value);
        else await DB.login(f.email.value, f.password.value);
      } catch (ex) {
        err.textContent = ex.message || 'Gagal masuk. Coba lagi.';
        err.hidden = false;
        f.password.value = '';
        f.password.focus();
      } finally {
        btn.disabled = false;
      }
    });
  }

  /** nama & tombol keluar di sidebar */
  function fillUser() {
    const u = DB.user;
    if (!u) return;
    $('#sideUserName').textContent = u.name || u.email;
    $('#sideUserAvatar').textContent = initials(u.name || u.email);
  }
  $('#logoutBtn').addEventListener('click', () => DB.logout());

  /* dialog */
  function openDialog(d) {
    if (!d.open) d.showModal();
    document.documentElement.classList.add('lock');
  }
  function closeDialog(d) {
    if (d.open) d.close();
  }
  [drawer, modal, miniModal].forEach((d) => {
    d.addEventListener('close', () => {
      if (!drawer.open && !modal.open && !miniModal.open) document.documentElement.classList.remove('lock');
      if (d === drawer) {
        drawerFor = null;
        if (location.hash.split('/').length > 1) history.replaceState(null, '', location.hash.split('/')[0]);
      }
      if (d === modal) editing = null;
      if (d === miniModal) miniSubmit = null;
    });
    d.addEventListener('click', (e) => { if (e.target === d) closeDialog(d); });
  });

  /* sidebar mobile */
  const side = $('#side');
  const SIDE_KEY = 'ethania-erp-sidebar';
  const wide = window.matchMedia('(min-width: 1025px)');
  const menuBtn = $('#menuBtn');
  // layar lebar: bar bisa dilipat dan pilihannya diingat; layar sempit: bar berupa laci
  let collapsed = false;
  try { collapsed = localStorage.getItem(SIDE_KEY) === 'closed'; } catch (e) { /* penyimpanan diblokir */ }
  function syncSide() {
    const open = wide.matches ? !collapsed : side.classList.contains('open');
    document.body.classList.toggle('side-collapsed', wide.matches && collapsed);
    side.inert = wide.matches ? false : !open;   // rel ikon di layar lebar tetap bisa difokus
    // rel ikon: label menu jadi tooltip
    const rail = wide.matches && collapsed;
    $$('.side-nav a[data-route]').forEach((a) => {
      if (rail) a.title = VIEWS[a.dataset.route].title; else a.removeAttribute('title');
    });
    const web = side.querySelector('.side-link');
    if (web) { if (rail) web.title = 'Lihat website'; else web.removeAttribute('title'); }
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Tutup menu' : 'Buka menu');
    $('#sideScrim').hidden = wide.matches || !open;
  }
  // closeSide/openSide: hanya laci layar sempit (dipakai pindah halaman, Esc, pencarian)
  function closeSide() {
    if (wide.matches) return;
    side.classList.remove('open');
    syncSide();
  }
  function openSide() {
    if (wide.matches) return;
    letakkanPencarian();  // pastikan kotak pencarian ada di tempat yang benar (mis. setelah layar diputar)
    side.classList.add('open');
    syncSide();
  }
  // tombol buka/tutup: layar lebar melipat bar dan mengingat pilihannya
  function toggleSide() {
    if (wide.matches) {
      collapsed = !collapsed;
      try { localStorage.setItem(SIDE_KEY, collapsed ? 'closed' : 'open'); } catch (e) { /* abaikan */ }
      syncSide();
    } else if (side.classList.contains('open')) closeSide();
    else openSide();
  }
  menuBtn.addEventListener('click', toggleSide);
  $('#sideClose').addEventListener('click', toggleSide);
  $('#sideScrim').addEventListener('click', closeSide);
  wide.addEventListener('change', () => { side.classList.remove('open'); syncSide(); });
  syncSide();

  /* pencarian global */
  const sInput = $('#searchInput');
  const sPop = $('#searchResults');
  let sIdx = -1;
  function runSearch() {
    const q = sInput.value.trim().toLowerCase();
    if (q.length < 2) { sPop.hidden = true; return; }
    const rs = DB.rentals.filter((r) => (r.id + ' ' + cust(r).nama + ' ' + cust(r).telp).toLowerCase().includes(q)).sort((x, y) => y.tglPesan - x.tglPesan).slice(0, 5);
    const cs = DB.customers.filter((c) => (c.nama + ' ' + c.asal + ' ' + c.telp).toLowerCase().includes(q)).slice(0, 4);
    const ks = DB.katalog.filter((k) => (k.nama + ' ' + k.id + ' ' + k.warna).toLowerCase().includes(q)).slice(0, 3);
    const grp = (label, items) => (items.length ? `<p class="pop-label">${label}</p>${items.join('')}` : '');
    sPop.innerHTML = (grp('Pesanan', rs.map((r) => `<button class="pop-item" type="button" data-open="${r.id}">${ic('receipt')}<span><b>${r.id} · ${esc(cust(r).nama)}</b><small>${esc(itemText(r))} · ambil ${fd('d', r.tglAmbil)}</small></span>${pill(DB.status(r))}</button>`)) +
      grp('Pelanggan', cs.map((c) => `<button class="pop-item" type="button" data-cust="${c.id}">${ic('users')}<span><b>${esc(c.nama)}</b><small>${esc(c.asal)}</small></span></button>`)) +
      grp('Kebaya', ks.map((k) => `<button class="pop-item" type="button" data-cal-kebaya="${k.id}">${kswatch(k)}<span><b>${esc(k.nama)}</b><small>${k.id} · ${rpK(k.harga)} · lihat jadwal</small></span></button>`))) ||
      `<p class="pop-empty">Tidak ditemukan “${esc(sInput.value.trim())}”</p>`;
    sPop.hidden = false;
    sIdx = -1;
  }
  // iPhone: kotak pencarian pindah ke dalam menu burger, header jadi satu baris
  const searchBox = $('#searchBox');
  const mqHp = matchMedia('(max-width: 640px)');
  let diMenu = null;
  function letakkanPencarian() {
    if (diMenu === mqHp.matches) return;
    diMenu = mqHp.matches;
    sPop.hidden = true;
    if (diMenu) $('#sideSearch').appendChild(searchBox);
    else $('.top').insertBefore(searchBox, $('.top-actions'));
    sInput.placeholder = diMenu ? 'Cari pesanan, pelanggan…' : 'Cari pesanan, pelanggan, kebaya…';
  }
  // tema selalu ada di sidebar; header tinggal status + tombol pesanan baru
  $('#prefStatus').appendChild($('#syncChip'));
  $('#prefTema').appendChild($('#themeBtn'));
  letakkanPencarian();
  if (mqHp.addEventListener) mqHp.addEventListener('change', letakkanPencarian);
  else mqHp.addListener(letakkanPencarian);  // Safari iOS 13
  addEventListener('resize', letakkanPencarian);  // cadangan bila event media query tidak terkirim
  /** ⌘K, "/" : fokus ke pencarian (di iPhone buka menu dulu) */
  function fokusPencarian() {
    if (mqHp.matches) openSide();
    sInput.focus();
    sInput.select();
  }
  sInput.addEventListener('input', runSearch);
  sInput.addEventListener('focus', runSearch);
  sInput.addEventListener('keydown', (e) => {
    const items = $$('.pop-item', sPop);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!items.length) return;
      sIdx = (sIdx + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
      items.forEach((it, i) => it.classList.toggle('active', i === sIdx));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      (items[sIdx] || items[0])?.click();
    } else if (e.key === 'Escape') {
      sPop.hidden = true;
      sInput.blur();
    }
  });

  /* bahasa: English (bawaan, tanpa tombol pilihan) */
  I18N.onChange(() => {
    setLocale();
    if (current) refresh();
  });

  /* kredit: layar tetap di dashboard — gelembung hati memenuhi layar + kartu kecil berisi tautan Instagram */
  const creditPop = $('#creditPop');
  let creditTimer = 0;
  const tutupKredit = () => { creditPop.classList.remove('show'); clearTimeout(creditTimer); creditTimer = setTimeout(() => { creditPop.hidden = true; }, 400); };
  $('#creditClose')?.addEventListener('click', tutupKredit);
  creditPop?.querySelector('.credit-pop-link').addEventListener('click', () => setTimeout(tutupKredit, 300));
  $('#sideCredit')?.addEventListener('click', () => {
    // iPhone/iPad: tutup menu dulu supaya dashboard terlihat di balik gelembung
    if (side.classList.contains('open')) closeSide();
    clearTimeout(creditTimer);
    creditPop.hidden = false;
    void creditPop.offsetWidth;  // paksa reflow supaya transisi masuk tetap berjalan
    creditPop.classList.add('show');
    creditTimer = setTimeout(tutupKredit, 9000);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const layer = document.createElement('div');
    layer.className = 'love-layer';
    layer.setAttribute('aria-hidden', 'true');
    const lebar = window.innerWidth;
    const tinggi = window.innerHeight;
    const jumlah = Math.max(24, Math.min(56, Math.round(lebar / 32)));
    for (let i = 0; i < jumlah; i++) {
      const b = document.createElement('span');
      b.className = 'love-bubble';
      b.innerHTML = '<i>❤️</i>';
      // tersebar rata di seluruh lebar layar, mulai sedikit di bawah tepi bawah
      b.style.left = `${Math.round(((i + Math.random()) / jumlah) * lebar)}px`;
      b.style.top = `${tinggi + 30}px`;
      b.style.setProperty('--s', (0.6 + Math.random() * 1).toFixed(2));
      b.style.setProperty('--dx', `${Math.round(Math.random() * 120 - 60)}px`);
      b.style.setProperty('--rise', `${Math.round(tinggi + 80 + Math.random() * 120)}px`);
      b.style.setProperty('--t', `${(2.6 + Math.random() * 1.6).toFixed(2)}s`);
      b.style.animationDelay = `${Math.round(Math.random() * 1400)}ms`;
      layer.appendChild(b);
    }
    document.body.appendChild(layer);
    setTimeout(() => layer.remove(), 6000);
  });

  /* tema */
  $('#themeBtn').addEventListener('click', () => {
    const root = document.documentElement;
    const now = root.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    root.dataset.theme = now === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('ethania-erp-theme', root.dataset.theme); } catch (e) { /* abaikan */ }
  });

  /* toast */
  let toastTimer;
  function toast(msg, kind) {
    if (!msg) return;
    const el = $('#toast');
    el.classList.toggle('err', kind === 'err');
    el.innerHTML = `${ic(kind === 'err' ? 'alert' : 'check')}<span></span>`;
    el.lastChild.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), kind === 'err' ? 5000 : 3400);
  }

  /* klik terdelegasi */
  document.addEventListener('click', (e) => {
    const t = e.target;
    if (!t.closest('#searchBox')) sPop.hidden = true;
    // hasil pencarian di dalam menu (iPhone): tutup menu & kosongkan kolom setelah dipilih
    if (t.closest('#searchResults .pop-item') && side.contains(t)) {
      closeSide();
      setTimeout(() => { sInput.value = ''; sPop.hidden = true; }, 0);
    }

    const el = t.closest('[data-close],[data-open],[data-pick],[data-cust],[data-cust-edit],[data-new-order],[data-new-biaya],[data-new-repair],[data-tab],[data-seg],[data-page],[data-cal],[data-cal-kebaya],[data-toggle-table],[data-act],[data-care],[data-damage],[data-repair],[data-koleksi],[data-del-koleksi],[data-del-biaya],[data-backup],[data-go],.g-track > span');
    if (!el) return;
    const ds = el.dataset;

    if ('close' in ds) { closeDialog(el.closest('dialog')); return; }
    if ('newOrder' in ds) {
      e.preventDefault();
      if (drawer.open) closeDialog(drawer);
      openOrderForm({ kebaya: ds.kebaya, tglAmbil: ds.tgl != null ? +ds.tgl : undefined, cust: ds.custPre });
      return;
    }
    if ('newBiaya' in ds) { openBiaya(); return; }
    if ('newRepair' in ds) { openRepair(); return; }
    if (ds.pick) {
      // mode Edit: ketuk baris atau kotaknya untuk memilih
      const box = el.querySelector('input.pick');
      if (t !== box) box.checked = !box.checked;
      if (box.checked) UI.pesanan.pilih.add(ds.pick); else UI.pesanan.pilih.delete(ds.pick);
      el.classList.toggle('picked', box.checked);
      el.setAttribute('aria-selected', String(box.checked));
      drawEditBar(filteredRentals().slice((UI.pesanan.page - 1) * PAGE, UI.pesanan.page * PAGE));
      return;
    }
    if (ds.open) { e.preventDefault(); sPop.hidden = true; openRental(ds.open); return; }
    if (ds.custEdit) { openCustomer(ds.custEdit, true); return; }
    if (ds.cust) { sPop.hidden = true; openCustomer(ds.cust); return; }
    if (ds.tab) { UI.pesanan.tab = ds.tab; UI.pesanan.page = 1; drawPesanan(); return; }
    if (ds.seg) { UI.pelanggan.seg = ds.seg; UI.pelanggan.page = 1; UI.pelanggan.draw(); return; }
    if (ds.page) {
      const [key, p] = ds.page.split(':');
      if (key === 'pes') { UI.pesanan.page = +p; drawPesanan(); }
      if (key === 'pl') { UI.pelanggan.page = +p; UI.pelanggan.draw(); }
      el.closest('.card').scrollIntoView({ block: 'start', behavior: 'smooth' });
      return;
    }
    if (ds.cal != null && ds.cal !== '') {
      const step = +ds.cal;
      UI.kalender.month = step === 0 ? awalBulan(T) : geserBulan(UI.kalender.month ?? awalBulan(T), step);
      drawGantt();
      return;
    }
    if (ds.calKebaya) {
      sPop.hidden = true;
      UI.kalender.kebaya = ds.calKebaya;
      UI.kalender.month = awalBulan(T);
      if (current === 'kalender') { $('#calKebaya').value = ds.calKebaya; drawGantt(); } else location.hash = '#kalender';
      return;
    }
    if (ds.toggleTable) {
      const id = ds.toggleTable;
      const showTable = ds.view === 'table';
      el.parentElement.querySelectorAll('[data-toggle-table]').forEach((b) => b.setAttribute('aria-pressed', String(b === el)));
      $(`#${id}Chart`).hidden = showTable;
      $(`#${id}Table`).hidden = !showTable;
      if (!showTable) $(`#${id}Chart`)._draw?.();
      return;
    }
    if (ds.act && drawerFor?.type === 'rental') { act(DB.rental(drawerFor.id), ds.act, el); return; }
    if (ds.care) {
      const r = DB.rental(ds.care);
      const lane = LANES.find((l) => l.id === (r.perawatan || 'antre'));
      if (lane.next === 'selesai') run(el, () => DB.update(r, { status: 'selesai', perawatan: null }, 'Selesai perawatan'), `${itemText(r)} siap disewa kembali`);
      else run(el, () => DB.update(r, { perawatan: lane.next }, LANES.find((l) => l.id === lane.next).label), `${r.id} → ${LANES.find((l) => l.id === lane.next).label}`);
      return;
    }
    if (ds.damage) { openRepair(ds.damage); return; }
    if (ds.repair) {
      const p = DB.repairs.find((x) => x.id === ds.repair);
      run(el, async () => {
        await DB.updateRepair(p, { tahap: 'selesai', selesai: T });
        if (p.biaya > 0) await DB.addBiaya({ tgl: T, kategori: 'Perbaikan', ket: `${p.masalah} · ${K(p.kebaya).nama}`, jumlah: p.biaya });
      }, `${K(p.kebaya).nama} selesai diperbaiki`);
      return;
    }
    if ('koleksi' in ds) { openKoleksi(ds.koleksi); return; }
    if (ds.delKoleksi) { openHapusKoleksi(ds.delKoleksi); return; }
    if (ds.delBiaya) {
      if (!armed(el, 'Hapus?')) return;
      const b = DB.biaya.find((x) => x.id === ds.delBiaya);
      if (b) run(el, () => DB.removeBiaya(b), 'Pengeluaran dihapus');
      return;
    }
    if (ds.backup) {
      if (ds.backup === 'csv') exportCSV([...DB.rentals].sort((x, y) => y.tglPesan - x.tglPesan));
      else if (ds.backup === 'katalog') saveFile(`katalog-ethania-${isoOf(T)}.json`, JSON.stringify(DB.katalog.map((k) => ({ ...k, fotoData: DB.fotoOf(k.id) })), null, 2), 'application/json');
      else saveFile(`cadangan-ethania-${isoOf(T)}.json`, JSON.stringify(DB.exportAll(), null, 2), 'application/json');
      return;
    }
    if (ds.go) { location.hash = '#' + ds.go; return; }

    // slot kosong di kalender → pesanan baru untuk tanggal itu
    if (el.matches('.g-track > span')) {
      if (!DB.canWrite) return;
      const day = +ds.day;
      const u = DB.units.find((x) => x.id === el.parentElement.dataset.unit);
      if (!u) return;
      if (day < T) { toast('Tanggal itu sudah lewat untuk pesanan baru'); return; }
      openOrderForm({ kebaya: u.kebaya, tglAmbil: day });
    }
  });

  // baris tabel bisa dibuka dengan Enter
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.matches('tr[data-open], tr[data-cust], tr[data-pick]')) { e.preventDefault(); e.target.click(); }
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k' && !modal.open && !miniModal.open) { e.preventDefault(); fokusPencarian(); return; }
    if (e.key === '/' && !e.target.closest('input, textarea, select, [contenteditable]') && !modal.open && !miniModal.open) { e.preventDefault(); fokusPencarian(); }
    if (e.key === 'Escape') { sPop.hidden = true; closeSide(); }
  });

  /* mulai */
  $$('[data-ornamen]').forEach((el) => { el.innerHTML = ART.ornamen(); });
  // Mac/iPad dengan keyboard: tampilkan pintasan ⌘K (perangkat sentuh menyembunyikannya lewat CSS)
  const isMac = /Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent);
  const kbd = $('#searchBox kbd');
  if (kbd) kbd.textContent = isMac ? '⌘K' : 'Ctrl K';
  addEventListener('hashchange', route);
  DB.onChange(() => (current ? refresh() : route()));
  // hari berganti saat dashboard tetap terbuka: semua tampilan ikut tanggal baru tanpa muat ulang
  document.addEventListener('visibilitychange', () => { if (!document.hidden) cekHari(); });
  setInterval(cekHari, 60 * 1000);
  route();
})();
