/* ==========================================================================
   ETHANIA ERP — AI Agent (kantor virtual + alat yang dijalankan di browser)
   --------------------------------------------------------------------------
   Tampilannya kantor virtual 3D (js/office/scene.js): tiap agen mengurus satu
   kelompok data dan terlihat bekerja saat alatnya benar-benar dijalankan.
   Perintah diketik di Command Center; percakapan, kartu persetujuan, dan agen
   terpilih ada di panel kanan.
   Model dipanggil lewat Worker (/api/agent). Alat data dijalankan di sini
   memakai ERP.DB, jadi hitungan jadwal, bentrok, dan DP sama persis dengan
   dashboard. Setiap aksi yang mengubah sesuatu (tambah data, buat file,
   kirim WhatsApp) tampil sebagai kartu Setujui / Tolak dulu.
   Riwayat chat (teks saja) disimpan di browser per pengguna.
   ========================================================================== */
(function () {
  'use strict';

  const { DB, util } = window.ERP;
  const { isoOf, numOf } = util;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const rp = (n) => 'Rp' + Math.round(+n || 0).toLocaleString('id-ID');
  const ic = (n) => `<svg class="ic"><use href="#i-${n}"/></svg>`;
  const ISO = /^\d{4}-\d{2}-\d{2}$/;
  const sum = (a, f) => a.reduce((s, x) => s + (+f(x) || 0), 0);

  /* ---------- alat data (dijalankan di browser) ---------- */
  const tgl = (s, nama) => {
    if (!ISO.test(String(s || ''))) throw new Error(`${nama} harus berformat YYYY-MM-DD`);
    return numOf(s);
  };
  const cust = (r) => DB.customer(r.pelanggan) || { nama: '(tanpa nama)', telp: '' };
  const kebayaTeks = (r) => r.item.map((x) => `${DB.kebaya(x.kebaya).nama} (${x.kebaya})`).join(', ');
  const iso = (n) => (n == null ? null : isoOf(n));
  const baris = (r) => {
    const c = cust(r);
    return {
      id: r.id, pelanggan: c.nama, telp: c.telp, kebaya: kebayaTeks(r), acara: r.acara, kanal: r.kanal,
      tgl_pesan: iso(r.tglPesan), tgl_fitting: iso(r.tglFitting), tgl_ambil: iso(r.tglAmbil), tgl_kembali: iso(r.tglKembali),
      tgl_dikembalikan: iso(r.tglDikembalikan), status: DB.status(r), total: r.total, dibayar: r.dibayar, sisa: DB.sisa(r),
      denda: r.denda || 0, jaminan: r.jaminan, catatan: r.catatan || '',
    };
  };
  const cocok = (q, ...vals) => {
    if (!q) return true;
    const t = q.toLowerCase().trim();
    const tNum = DB.normTelp(q);
    return vals.some((v) => String(v ?? '').toLowerCase().includes(t)) || (tNum.length >= 4 && vals.some((v) => DB.normTelp(v).includes(tNum)));
  };

  const TOOLS = {
    ringkasan() {
      const T = DB.today;
      const rs = DB.rentals;
      const perStatus = {};
      rs.forEach((r) => { const s = DB.status(r); perStatus[s] = (perStatus[s] || 0) + 1; });
      const d = util.dateOf(T);
      const awalBulan = numOf(`${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-01`);
      const bayarBulan = rs.flatMap((r) => r.bayar).filter((p) => p.tgl >= awalBulan && p.tgl <= T);
      const units = {};
      DB.units.forEach((u) => { const s = DB.unitStatus(u.id); units[s] = (units[s] || 0) + 1; });
      return {
        hari_ini: isoOf(T),
        pesanan_per_status: perStatus,
        ambil_hari_ini: rs.filter((r) => r.tglAmbil === T && ['booking', 'fitting'].includes(r.status)).map(baris),
        kembali_hari_ini: rs.filter((r) => r.tglKembali === T && r.status === 'diambil').map(baris),
        fitting_hari_ini: rs.filter((r) => r.tglFitting === T && r.status === 'booking').map(baris),
        terlambat: rs.filter((r) => DB.status(r) === 'terlambat').map(baris),
        bulan_ini: {
          dari: isoOf(awalBulan),
          pesanan_baru: rs.filter((r) => r.tglPesan >= awalBulan && r.tglPesan <= T && r.status !== 'batal').length,
          nilai_pesanan_baru: sum(rs.filter((r) => r.tglPesan >= awalBulan && r.tglPesan <= T), DB.nilai),
          uang_masuk: sum(bayarBulan, (p) => p.jumlah),
          pengeluaran: sum(DB.biaya.filter((b) => b.tgl >= awalBulan && b.tgl <= T), (b) => b.jumlah),
        },
        sisa_tagihan_total: sum(rs, DB.sisa),
        unit_kebaya: { total: DB.units.length, ...units },
      };
    },

    cari_pesanan(a) {
      let rs = DB.rentals.slice();
      if (a.status) rs = rs.filter((r) => DB.status(r) === a.status);
      if (a.dari || a.sampai) {
        const dari = a.dari ? tgl(a.dari, 'dari') : -Infinity;
        const sampai = a.sampai ? tgl(a.sampai, 'sampai') : Infinity;
        rs = rs.filter((r) => r.tglAmbil <= sampai && (r.tglDikembalikan ?? r.tglKembali) >= dari);
      }
      if (a.kata_kunci) rs = rs.filter((r) => { const c = cust(r); return cocok(a.kata_kunci, r.id, c.nama, c.telp, kebayaTeks(r)); });
      rs.sort((x, y) => y.tglAmbil - x.tglAmbil);
      const batas = Math.min(60, Math.max(1, a.batas || 20));
      return { jumlah_cocok: rs.length, ditampilkan: Math.min(batas, rs.length), pesanan: rs.slice(0, batas).map(baris) };
    },

    jadwal(a) {
      const dari = tgl(a.dari, 'dari');
      const sampai = tgl(a.sampai, 'sampai');
      if (sampai - dari > 92) throw new Error('Rentang maksimal 3 bulan');
      const ev = [];
      for (const r of DB.rentals) {
        if (r.status === 'batal') continue;
        const c = cust(r);
        const base = { pesanan: r.id, pelanggan: c.nama, telp: c.telp, kebaya: kebayaTeks(r), status: DB.status(r) };
        if (r.tglFitting != null && r.tglFitting >= dari && r.tglFitting <= sampai) ev.push({ tgl: isoOf(r.tglFitting), jam: r.jamFitting, jenis: 'fitting', ...base });
        if (r.tglAmbil >= dari && r.tglAmbil <= sampai) ev.push({ tgl: isoOf(r.tglAmbil), jam: r.jamAmbil, jenis: 'ambil', ...base });
        if (r.tglKembali >= dari && r.tglKembali <= sampai) ev.push({ tgl: isoOf(r.tglKembali), jenis: 'kembali', sudah_kembali: r.tglDikembalikan != null, ...base });
      }
      ev.sort((x, y) => (x.tgl < y.tgl ? -1 : x.tgl > y.tgl ? 1 : 0));
      return { dari: a.dari, sampai: a.sampai, jumlah: ev.length, jadwal: ev };
    },

    cek_ketersediaan(a) {
      const dari = tgl(a.tgl_ambil, 'tgl_ambil');
      const sampai = tgl(a.tgl_kembali, 'tgl_kembali');
      if (sampai < dari) throw new Error('tgl_kembali sebelum tgl_ambil');
      let list = DB.katalog.filter((k) => k.aktif !== false && DB.units.some((u) => u.kebaya === k.id));
      if (a.kebaya) {
        list = list.filter((k) => k.id.toLowerCase() === String(a.kebaya).toLowerCase());
        if (!list.length) return { error: `Kebaya ${a.kebaya} tidak ditemukan atau tidak aktif` };
      }
      const ada = [];
      const tidak = [];
      for (const k of list) {
        const hits = DB.conflicts(DB.unitId(k.id), dari, sampai);
        if (!hits.length) ada.push({ kode: k.id, nama: k.nama, warna: k.warna, harga: k.harga, acara: k.acara });
        else tidak.push({ kode: k.id, nama: k.nama, bentrok_dengan: hits.map((h) => (h.r ? `pesanan ${h.r.id}` : 'perbaikan')) });
      }
      return { tgl_ambil: a.tgl_ambil, tgl_kembali: a.tgl_kembali, laundry_hari: DB.LAUNDRY, tersedia: ada, tidak_tersedia: tidak };
    },

    cari_kebaya(a) {
      const list = DB.katalog.filter((k) => !k.dihapus && cocok(a.kata_kunci, k.id, k.nama, k.warna, k.keluarga, k.vibe));
      return {
        jumlah: list.length,
        kebaya: list.map((k) => ({
          kode: k.id, nama: k.nama, warna: k.warna, harga: k.harga, acara: k.acara, hijab: !!k.hijab, aktif: k.aktif !== false,
          status_hari_ini: DB.units.some((u) => u.kebaya === k.id) ? DB.unitStatus(DB.unitId(k.id)) : 'tidak ada unit',
        })),
      };
    },

    cari_pelanggan(a) {
      const list = DB.customers.filter((c) => cocok(a.kata_kunci, c.nama, c.telp, c.asal)).slice(0, 30);
      return {
        jumlah: list.length,
        pelanggan: list.map((c) => {
          const rs = DB.rentals.filter((r) => r.pelanggan === c.id).sort((x, y) => y.tglAmbil - x.tglAmbil);
          return {
            id: c.id, nama: c.nama, telp: c.telp, asal: c.asal, pelanggan_sejak: iso(c.sejak),
            jumlah_pesanan: rs.filter((r) => r.status !== 'batal').length, total_belanja: sum(rs, DB.nilai), sisa_tagihan: sum(rs, DB.sisa),
            pesanan_terakhir: rs[0] ? baris(rs[0]) : null,
          };
        }),
      };
    },

    keuangan(a) {
      const dari = tgl(a.dari, 'dari');
      const sampai = tgl(a.sampai, 'sampai');
      const inR = (n) => n >= dari && n <= sampai;
      const bayar = DB.rentals.flatMap((r) => r.bayar.map((p) => ({ ...p, r }))).filter((p) => inR(p.tgl));
      const perMetode = {};
      bayar.forEach((p) => { perMetode[p.metode] = (perMetode[p.metode] || 0) + p.jumlah; });
      const biaya = DB.biaya.filter((b) => inR(b.tgl));
      const perKategori = {};
      biaya.forEach((b) => { perKategori[b.kategori] = (perKategori[b.kategori] || 0) + b.jumlah; });
      const baru = DB.rentals.filter((r) => inR(r.tglPesan) && r.status !== 'batal');
      const masuk = sum(bayar, (p) => p.jumlah);
      const keluar = sum(biaya, (b) => b.jumlah);
      return {
        dari: a.dari, sampai: a.sampai,
        uang_masuk: masuk, uang_masuk_per_metode: perMetode,
        pesanan_baru: baru.length, nilai_pesanan_baru: sum(baru, DB.nilai),
        pengeluaran: keluar, pengeluaran_per_kategori: perKategori,
        daftar_pengeluaran: biaya.map((b) => ({ tgl: isoOf(b.tgl), kategori: b.kategori, keterangan: b.ket, jumlah: b.jumlah })),
        arus_kas_bersih: masuk - keluar,
        sisa_tagihan_saat_ini: sum(DB.rentals, DB.sisa),
      };
    },

    /* ---- aksi tulis (hanya setelah disetujui) ---- */
    async buat_pesanan(a) {
      if (!DB.koleksiExists(a.kebaya)) throw new Error(`Kode kebaya ${a.kebaya} tidak dikenal`);
      if (DB.normTelp(a.telp).length < 9) throw new Error('Nomor WhatsApp tidak valid');
      const f = {
        nama: String(a.nama).trim(), telp: String(a.telp).trim(), asal: (a.asal || '').trim(),
        acara: a.acara, kanal: a.kanal, bayar: a.bayar, metode: a.metode || 'Transfer', jaminan: a.jaminan, catatan: (a.catatan || '').trim(),
        kebaya: a.kebaya, tglAmbil: tgl(a.tgl_ambil, 'tgl_ambil'), tglKembali: tgl(a.tgl_kembali, 'tgl_kembali'),
        tglFitting: a.tgl_fitting ? tgl(a.tgl_fitting, 'tgl_fitting') : null,
      };
      const r = await DB.addRental(f);
      return { ok: true, pesan: `Pesanan ${r.id} tersimpan`, pesanan: baris(r) };
    },
    async catat_pembayaran(a) {
      const r = DB.rental(a.pesanan_id);
      if (!r) throw new Error(`Pesanan ${a.pesanan_id} tidak ditemukan`);
      if (!(a.jumlah > 0)) throw new Error('Jumlah harus lebih dari 0');
      await DB.addPayment(r, Math.round(a.jumlah), a.metode);
      return { ok: true, pesan: `Pembayaran ${rp(a.jumlah)} dicatat`, pesanan: baris(r) };
    },
    async catat_pengeluaran(a) {
      if (!(a.jumlah > 0)) throw new Error('Jumlah harus lebih dari 0');
      await DB.addBiaya({ tgl: tgl(a.tgl, 'tgl'), kategori: a.kategori, ket: String(a.keterangan || '').trim(), jumlah: Math.round(a.jumlah) });
      return { ok: true, pesan: `Pengeluaran ${rp(a.jumlah)} dicatat` };
    },
    async catat_kerusakan(a) {
      if (!DB.koleksiExists(a.kebaya)) throw new Error(`Kode kebaya ${a.kebaya} tidak dikenal`);
      await DB.addRepair({ kebaya: a.kebaya, unit: 1, masalah: String(a.masalah).trim(), estimasi: tgl(a.estimasi_selesai, 'estimasi_selesai'), biaya: Math.max(0, Math.round(a.biaya || 0)), pesanan: null });
      return { ok: true, pesan: `Kerusakan ${a.kebaya} dicatat, unit dikunci sampai perbaikan selesai` };
    },
    async buat_file(a, card) {
      const name = String(a.nama_file || 'file').replace(/[\\/:*?"<>|]+/g, '-').slice(0, 120) || 'file';
      const mime = { csv: 'text/csv', txt: 'text/plain', md: 'text/markdown', html: 'text/html', json: 'application/json' }[a.jenis] || 'text/plain';
      const blob = new Blob([a.jenis === 'csv' ? '﻿' + a.isi : a.isi], { type: mime + ';charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url; link.download = name;
      document.body.append(link); link.click(); link.remove();
      if (card) card.querySelector('.ag-card-foot').insertAdjacentHTML('beforeend', `<a class="btn btn-ghost btn-sm" href="${url}" download="${esc(name)}">${ic('download')}Unduh lagi</a>`);
      return { ok: true, pesan: `File ${name} (${blob.size} byte) sudah diunduh admin` };
    },
  };

  /* ---------- label & ringkasan aksi untuk kartu persetujuan ---------- */
  const LABEL = {
    ringkasan: 'Membaca ringkasan bisnis', cari_pesanan: 'Mencari pesanan', jadwal: 'Membaca jadwal', cek_ketersediaan: 'Mengecek ketersediaan',
    cari_kebaya: 'Membaca koleksi kebaya', cari_pelanggan: 'Mencari pelanggan', keuangan: 'Membaca laporan keuangan',
    buat_pesanan: 'Tambah pesanan sewa', catat_pembayaran: 'Catat pembayaran', catat_pengeluaran: 'Catat pengeluaran',
    catat_kerusakan: 'Catat kerusakan', buat_file: 'Buat file', wa_send_message: 'Kirim pesan WhatsApp',
  };
  const labelOf = (name) => LABEL[name] || (name.startsWith('wa_') ? 'Membaca WhatsApp' : name);
  const ACARA = { wisuda: 'Wisuda', lamaran: 'Lamaran', kondangan: 'Kondangan' };
  const BAYAR = { dp: 'DP', lunas: 'Lunas', belum: 'Belum bayar' };

  function detailRows(name, a) {
    const k = (id) => (DB.koleksiExists(id) ? `${DB.kebaya(id).nama} (${id}) · ${rp(DB.kebaya(id).harga)}` : `${id} (tidak dikenal)`);
    switch (name) {
      case 'buat_pesanan': return [
        ['Pelanggan', `${a.nama} · ${a.telp}${a.asal ? ' · ' + a.asal : ''}`], ['Kebaya', k(a.kebaya)],
        ['Jadwal', `Ambil ${a.tgl_ambil} → kembali ${a.tgl_kembali}${a.tgl_fitting ? ` · fitting ${a.tgl_fitting}` : ''}`],
        ['Acara', ACARA[a.acara] || a.acara], ['Pembayaran', `${BAYAR[a.bayar] || a.bayar}${a.metode ? ' · ' + a.metode : ''}`],
        ['Jaminan', a.jaminan], ['Kanal', (DB.KANAL.find((x) => x.id === a.kanal) || { label: a.kanal }).label], ...(a.catatan ? [['Catatan', a.catatan]] : []),
      ];
      case 'catat_pembayaran': {
        const r = DB.rental(a.pesanan_id);
        return [['Pesanan', r ? `${r.id} · ${cust(r).nama} · sisa ${rp(DB.sisa(r))}` : `${a.pesanan_id} (tidak ditemukan)`], ['Jumlah', rp(a.jumlah)], ['Metode', a.metode]];
      }
      case 'catat_pengeluaran': return [['Tanggal', a.tgl], ['Kategori', a.kategori], ['Keterangan', a.keterangan], ['Jumlah', rp(a.jumlah)]];
      case 'catat_kerusakan': return [['Kebaya', k(a.kebaya)], ['Masalah', a.masalah], ['Estimasi selesai', a.estimasi_selesai], ...(a.biaya ? [['Biaya', rp(a.biaya)]] : [])];
      case 'buat_file': return [['Nama file', a.nama_file], ['Jenis', String(a.jenis || '').toUpperCase()], ['Ukuran', `${String(a.isi || '').length.toLocaleString('id-ID')} karakter`]];
      case 'wa_send_message': return [['Kepada', a.recipient], ['Pesan', a.message]];
      default: return Object.entries(a || {}).map(([key, v]) => [key, typeof v === 'string' ? v : JSON.stringify(v)]);
    }
  }

  /* ---------- markdown ringan untuk jawaban ---------- */
  function md(text) {
    const lines = esc(text).split('\n');
    let html = '';
    let list = null;
    const inline = (s) => s.replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/(^|[\s(])_([^_]+)_(?=[\s).,!?]|$)/g, '$1<i>$2</i>');
    const close = () => { if (list) { html += `</${list}>`; list = null; } };
    for (const raw of lines) {
      const line = raw.trimEnd();
      let m;
      if ((m = /^\s*[-*•]\s+(.*)$/.exec(line))) { if (list !== 'ul') { close(); html += '<ul>'; list = 'ul'; } html += `<li>${inline(m[1])}</li>`; continue; }
      if ((m = /^\s*\d+[.)]\s+(.*)$/.exec(line))) { if (list !== 'ol') { close(); html += '<ol>'; list = 'ol'; } html += `<li>${inline(m[1])}</li>`; continue; }
      close();
      if ((m = /^#{1,4}\s+(.*)$/.exec(line))) { html += `<p class="ag-h">${inline(m[1])}</p>`; continue; }
      if (!line.trim()) { html += '<p class="ag-gap"></p>'; continue; }
      html += `<p>${inline(line)}</p>`;
    }
    close();
    return html;
  }

  /* ---------- tampilan: kantor virtual + panel perintah ---------- */
  let root = null;
  let state = null;
  /** Kantor 3D. mod = data ruangan & agen (office/agents.js); scene = adegan three.js, null bila WebGL tidak tersedia. */
  const office = { mod: null, scene: null, status: {}, selected: null, used: new Set(), ready: false, fit: null };
  const key = () => 'ethania-agent:' + ((DB.user && DB.user.email) || 'x');
  const SARAN = [
    'Ringkas kondisi butik hari ini',
    'Siapa saja yang ambil & kembalikan kebaya minggu ini?',
    'Siapa yang masih punya sisa tagihan?',
  ];
  const CHEV = '<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  function load() {
    try { return JSON.parse(localStorage.getItem(key()) || '[]').filter((m) => m && m.text); } catch (e) { return []; }
  }
  function save() {
    try { localStorage.setItem(key(), JSON.stringify(state.history.slice(-60))); } catch (e) { /* penyimpanan penuh */ }
  }

  /** Buka / tutup kartu Command Center. Tertutup: tinggal judulnya, kantor memakai seluruh kanvas. Pilihan diingat. */
  const FOLD = 'ethania-vo-fold';
  /** Layar lebar: panel melayang di kanan dan gedung digeser ke kiri. Layar sempit: panel jadi lembar di bawah. */
  const WIDE = matchMedia('(min-width: 1040px)');
  function fold(on, quiet) {
    if (root.classList.contains('folded') === on && !quiet) return;
    root.classList.toggle('folded', on);
    const b = $('#voFold', root);
    b.setAttribute('aria-expanded', String(!on));
    b.setAttribute('aria-label', on ? 'Buka panel' : 'Tutup panel');
    b.title = on ? 'Buka panel' : 'Tutup panel';
    $('#voBody', root).hidden = on;
    if (office.fit) office.fit(false);
    if (quiet) return;
    try { localStorage.setItem(FOLD, on ? '1' : '0'); } catch (e) { /* penyimpanan diblokir */ }
    if (!on) scroll();
  }

  function build() {
    root = document.createElement('div');
    root.className = 'vo';
    root.innerHTML = `
      <div class="vo-stage">
        <div class="vo-host" id="voHost"></div>
        <p class="vo-wait" id="voWait">Menyiapkan butik…</p>
        <div class="vo-top">
          <button type="button" class="vo-menu" id="voMenu" aria-label="Menu" title="Menu">${ic('menu')}</button>
          <div class="vo-roomnav">
            <button type="button" class="vo-roombtn" id="voRoomBtn" aria-expanded="false" aria-controls="voRooms"><span>Ruangan</span>${CHEV}</button>
            <ul class="vo-rooms" id="voRooms" hidden></ul>
          </div>
          <div class="vo-chips">
            <span class="vo-kpi">Agen aktif <b id="voActive" translate="no">–</b></span>
            <span class="vo-kpi">Tugas berjalan <b id="voTasks" translate="no">0</b></span>
          </div>
        </div>
        <div class="vo-ticker" aria-live="off"><b translate="no">LIVE</b><span id="voTick">Butik siap menerima perintah</span><em id="voTickAt" translate="no"></em></div>
      </div>
      <aside class="vo-side" id="voSide">
        <section class="vo-panel" id="voPanel">
          <header class="vo-head">
            <h2 translate="no">Command Center</h2>
            <button type="button" class="vo-ib" id="agNew" aria-label="Percakapan baru" title="Percakapan baru">${ic('refresh')}</button>
            <button type="button" class="vo-ib vo-fold" id="voFold" aria-expanded="true" aria-controls="voBody" aria-label="Tutup panel" title="Tutup panel">${CHEV}</button>
          </header>
          <div class="vo-body" id="voBody">
            <div class="ag-log" id="agLog" aria-live="polite"></div>
            <form class="vo-cmd" id="agForm">
              <!-- textarea tidak dilewati penerjemah (i18n), jadi teksnya langsung English seperti tampilan dashboard -->
              <textarea id="agInput" rows="1" placeholder="Type a command…" aria-label="Message the AI Agent" maxlength="8000"></textarea>
              <button class="vo-go" type="submit" id="agSend" aria-label="Kirim" title="Kirim">${ic('arrow')}</button>
            </form>
          </div>
        </section>
        <section class="vo-agent" id="voAgent" hidden></section>
      </aside>`;
    const input = $('#agInput', root);
    const grow = () => { input.style.height = 'auto'; input.style.height = Math.min(input.scrollHeight, 120) + 'px'; };
    input.addEventListener('input', grow);
    input.addEventListener('focus', () => office.scene && office.scene.attend());
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $('#agForm', root).requestSubmit(); }
    });
    $('#agForm', root).addEventListener('submit', (e) => {
      e.preventDefault();
      const text = input.value.trim();
      if (!text || state.busy) return;
      input.value = ''; grow();
      ask(text);
    });
    $('#agNew', root).addEventListener('click', () => {
      if (state.busy) return;
      state.history = [];
      save();
      renderLog();
      input.focus();
    });
    $('#voFold', root).addEventListener('click', () => fold(!root.classList.contains('folded')));
    // Header halaman disembunyikan di sini, jadi tombol menu sidebar dipindah ke dalam kantor.
    $('#voMenu', root).addEventListener('click', () => document.getElementById('menuBtn')?.click());
    root.addEventListener('click', (e) => {
      const s = e.target.closest('[data-saran]');
      if (s && !state.busy) { fold(false); ask(s.dataset.saran); return; }
      if (e.target.closest('[data-tutup]')) {
        pick(null);
        if (office.scene) office.scene.showRole(null);
        return;
      }
      const r = e.target.closest('[data-room]');
      if (r) {
        $$('[data-room]', root).forEach((b) => b.classList.toggle('on', b === r));
        if (office.scene) office.scene.focus(r.dataset.room || null);
        return;
      }
      const btn = $('#voRoomBtn', root);
      const open = !!e.target.closest('#voRoomBtn') && btn.getAttribute('aria-expanded') !== 'true';
      if (e.target.closest('#voRoomBtn') || !e.target.closest('.vo-roomnav')) {
        btn.setAttribute('aria-expanded', open);
        $('#voRooms', root).hidden = !open;
      }
    });
    state = { history: load(), busy: false };
    renderLog();
    // Layar sempit: kartu mulai tertutup supaya kantor terlihat penuh (kecuali pengguna pernah memilih sendiri).
    let folded = !WIDE.matches;
    try { const v = localStorage.getItem(FOLD); if (v) folded = v === '1'; } catch (e) { /* penyimpanan diblokir */ }
    fold(folded, true);
    openOffice();
  }

  /* ---------- kantor 3D ---------- */
  const theme = () => document.documentElement.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  const at = (file) => new URL('js/office/' + file, document.baseURI).href;

  /** Muat data agen dulu (kecil), lalu adegan 3D + three.js (±140 KB terkompres) hanya saat halaman ini dibuka. */
  async function openOffice() {
    try {
      office.mod = await import(at('agents.js'));
    } catch (e) {
      $('#voWait', root).textContent = 'Kantor virtual gagal dimuat. Command Center tetap bisa dipakai.';
      return;
    }
    const { ROOMS, AGENTS } = office.mod;
    $('#voRooms', root).innerHTML = `<li><button type="button" data-room="" class="on"><i style="background:var(--gold-light)"></i><span>Seluruh butik</span><b translate="no">${AGENTS.length}</b></button></li>`
      + ROOMS.map((r) => `<li><button type="button" data-room="${r.id}"><i style="background:${r.color}"></i><span>${esc(r.name)}</span><b translate="no">${AGENTS.filter((a) => a.room === r.id).length}</b></button></li>`).join('');
    AGENTS.forEach((a) => { office.status[a.id] = 'siaga'; });
    renderAgent();
    renderKpi(); // status server bisa tiba lebih dulu daripada data agen
    try {
      const { OfficeScene } = await import(at('scene.js'));
      office.scene = new OfficeScene($('#voHost', root), {
        onSelect: (id) => pick(id),
        onStatus: (id, s) => { office.status[id] = s; renderKpi(); if (id === office.selected) renderAgent(); },
      }, theme());
      $('#voWait', root).remove();
    } catch (e) {
      // WebGL mati / perangkat lama: panel perintah tetap berfungsi penuh.
      $('#voWait', root).textContent = 'Tampilan 3D tidak tersedia di perangkat ini. Command Center tetap bisa dipakai.';
      return;
    }
    const sc = office.scene;
    sc.setAccess({}, office.ready);
    sc.select(null);
    // Panel melayang di kanan (desktop): gedung digeser ke bagian kanvas yang tidak tertutup.
    const side = $('#voSide', root);
    const inset = (snap) => sc.setInset(WIDE.matches && !root.classList.contains('folded') ? side.offsetWidth + 20 : 0, snap);
    office.fit = inset;
    inset(true);
    new ResizeObserver(() => inset(false)).observe(root);
    new MutationObserver(() => sc.setTheme(theme())).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  }

  function renderKpi() {
    if (!office.mod) return;
    const n = office.mod.AGENTS.length;
    $('#voActive', root).textContent = `${office.ready ? n : 0}/${n}`;
    $('#voTasks', root).textContent = Object.values(office.status).filter((s) => s === 'bekerja' || s === 'berjalan').length;
  }

  /** Pilih agen (klik karakternya) atau lepas pilihan (klik lantai / tombol tutup). */
  function pick(id) {
    office.selected = id || null;
    if (office.scene) office.scene.select(office.selected);
    renderAgent();
  }

  /** Kartu agen: hanya tampil selama ada karakter yang diklik. */
  function renderAgent() {
    const el = $('#voAgent', root);
    if (!office.mod) return;
    const a = office.mod.AGENTS.find((x) => x.id === office.selected);
    if (!a) {
      el.hidden = true;
      el.innerHTML = '';
      return;
    }
    const room = office.mod.ROOMS.find((r) => r.id === a.room);
    const st = office.status[a.id] || 'siaga';
    el.hidden = false;
    el.innerHTML = `
      <div class="vo-agent-head">
        <span class="vo-ava" style="background:${a.kebaya}" translate="no">${esc(a.nick[0])}</span>
        <div><b><span translate="no">${esc(a.nick)}</span> <i>${esc(a.name)}</i></b><small>${esc(a.role)}</small></div>
        <span class="vo-st ${st.replace(' ', '-')}">${esc(st)}</span>
        <button type="button" class="vo-x" data-tutup aria-label="Tutup">×</button>
      </div>
      <dl>
        <div><dt>Ruang</dt><dd>${esc(room ? room.name : '-')}</dd></div>
        <div><dt>Tugas</dt><dd>${a.tools.map((t) => esc(t === 'wa_' ? 'WhatsApp' : labelOf(t))).map((t) => `<span>${t}</span>`).join('')}</dd></div>
      </dl>
      <button type="button" class="ag-chip vo-ask" data-saran="${esc(a.ask)}">${esc(a.ask)}</button>`;
  }

  /** Baris "LIVE" di bawah kantor: kegiatan terakhir yang benar-benar terjadi. */
  function tick(text, who) {
    const el = $('#voTick', root);
    el.innerHTML = who ? `<b translate="no">${esc(who)}</b> · <span>${esc(text)}</span>` : `<span>${esc(text)}</span>`;
    $('#voTickAt', root).textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  const agentOf = (tool) => (office.mod ? office.mod.agentOf(tool) : { id: 'asisten', nick: 'Jasmine' });
  /** Agen `tool` mulai bekerja: berjalan ke tempat datanya dengan balon `text`; Asisten menunggu hasilnya. */
  function work(tool, text) {
    const a = agentOf(tool);
    office.used.add(a.id);
    tick(text, a.nick);
    if (!office.scene) return a;
    office.scene.work(a.id, text);
    if (a.id !== 'asisten') office.scene.work('asisten', `Minta bantuan ${a.nick}…`);
    return a;
  }
  /** Semua agen kembali ke meja. ok = jawaban jadi (Asisten melompat senang), false = gagal, null = diam saja. */
  function settle(ok) {
    const sc = office.scene;
    if (sc) {
      for (const id of office.used) sc.rest(id);
      sc.rest('asisten');
      if (ok) { sc.say('asisten', 'Jawaban siap'); sc.cheer(); }
      else if (ok === false) sc.say('asisten', 'Maaf, gagal menjawab');
    }
    office.used.clear();
    if (ok) tick('Jawaban siap', 'Jasmine');
    else if (ok === false) tick('Gagal menjawab', 'Jasmine');
  }

  /** Claude sudah dipasang di server? Belum: semua agen duduk di mejanya berstatus "nonaktif" dan baris LIVE memberi tahu. */
  async function checkStatus() {
    try {
      const s = await (await fetch('/api/agent', { credentials: 'same-origin' })).json();
      office.ready = !!s.ready;
      if (!s.ready) tick('AI Agent belum aktif: ANTHROPIC_API_KEY belum diisi di server');
    } catch (e) {
      office.ready = false;
      tick('Tidak terhubung ke server');
    }
    // Jangan mengganggu agen yang sedang bekerja.
    if (office.scene && !state.busy) office.scene.setAccess({}, office.ready);
    renderKpi();
  }

  const log = () => $('#agLog', root);
  const scroll = () => { const l = log(); l.scrollTop = l.scrollHeight; };

  function renderLog() {
    const l = log();
    l.innerHTML = '';
    if (!state.history.length) {
      l.innerHTML = `<div class="ag-empty">
        <div class="ag-saran">${SARAN.map((s) => `<button type="button" class="ag-chip" data-saran="${esc(s)}">${esc(s)}</button>`).join('')}</div>
      </div>`;
      return;
    }
    state.history.forEach((m) => bubble(m.role, m.text));
    scroll();
  }

  function bubble(role, text) {
    const l = log();
    l.querySelector('.ag-empty')?.remove();
    const el = document.createElement('div');
    el.className = 'ag-msg ' + (role === 'user' ? 'ag-user' : 'ag-bot');
    el.setAttribute('translate', 'no');
    el.innerHTML = role === 'user' ? `<p>${esc(text).replace(/\n/g, '<br>')}</p>` : md(text);
    l.append(el);
    scroll();
    return el;
  }

  function statusLine() {
    const el = document.createElement('div');
    el.className = 'ag-status';
    el.innerHTML = '<span class="ag-dots" aria-hidden="true"><i></i><i></i><i></i></span><span class="ag-status-text">Berpikir…</span><span class="ag-steps"></span>';
    log().append(el);
    scroll();
    return {
      text(t) { el.querySelector('.ag-status-text').textContent = t; },
      step(t) { el.querySelector('.ag-steps').insertAdjacentHTML('beforeend', `<span class="ag-step">${esc(t)}</span>`); scroll(); },
      remove() { el.remove(); },
    };
  }

  function setBusy(b) {
    state.busy = b;
    $('#agSend', root).disabled = b;
    root.classList.toggle('busy', b);
  }

  /* ---------- percakapan ---------- */
  async function ask(text) {
    const history = state.history.slice();
    state.history.push({ role: 'user', text });
    save();
    bubble('user', text);
    office.used.clear();
    tick('Memikirkan perintah…', 'Jasmine');
    if (office.scene) office.scene.work('asisten', 'Memikirkan perintah…');
    await converse({ message: text, history });
  }

  async function converse(body) {
    setBusy(true);
    const st = statusLine();
    let need = null;
    let ended = false; // sudah ada jawaban / pesan gagal: agen sudah dipulangkan
    try {
      const res = await fetch('/api/agent', {
        method: 'POST', credentials: 'same-origin',
        headers: { 'content-type': 'application/json', 'x-requested-with': 'ethania' },
        body: JSON.stringify(body),
      });
      if (!res.ok || !res.body) {
        let msg = 'Gagal menghubungi AI Agent.';
        try { msg = (await res.json()).message || msg; } catch (e) { /* bukan JSON */ }
        throw new Error(msg);
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = '';
      let done = false;
      while (!done) {
        const chunk = await reader.read();
        if (chunk.done) break;
        buf += dec.decode(chunk.value, { stream: true });
        let i;
        while ((i = buf.indexOf('\n')) >= 0) {
          const line = buf.slice(0, i).trim();
          buf = buf.slice(i + 1);
          if (!line) continue;
          let ev;
          try { ev = JSON.parse(line); } catch (e) { continue; }
          if (ev.type === 'status') st.text(ev.text);
          else if (ev.type === 'tool') { st.step(labelOf(ev.name)); work(ev.name, labelOf(ev.name)); }
          else if (ev.type === 'result' && serverCards.has(ev.id)) { setCardResult(serverCards.get(ev.id), ev.ok, ev.ok ? 'Terkirim' : ev.text); serverCards.delete(ev.id); }
          else if (ev.type === 'answer') { finish(ev.text); ended = done = true; }
          else if (ev.type === 'error') { error(ev.message); ended = done = true; }
          else if (ev.type === 'need') { need = ev; done = true; }
        }
      }
    } catch (e) {
      error(e.message || 'Koneksi terputus.');
      ended = true;
    } finally {
      st.remove();
      setBusy(false);
      if (!need && !ended) settle(null); // aliran berhenti tanpa jawaban
    }
    if (need) await handleNeed(need);
  }

  function finish(text) {
    state.history.push({ role: 'assistant', text });
    save();
    bubble('assistant', text);
    settle(true);
  }
  function error(msg) {
    const el = document.createElement('div');
    el.className = 'ag-error';
    el.innerHTML = `${ic('alert')}<span>${esc(msg)}</span>`;
    log().append(el);
    scroll();
    settle(false);
  }

  const serverCards = new Map(); // id panggilan → kartu (aksi WhatsApp yang dijalankan Worker)

  async function handleNeed(ev) {
    if (ev.text) bubble('assistant', ev.text);
    const results = [];
    const approvals = {};
    const reads = ev.calls.filter((c) => c.side === 'client' && !c.write);
    const writes = ev.calls.filter((c) => c.write);
    if (reads.length) {
      const st = statusLine();
      st.text('Membaca data dashboard…');
      for (const c of reads) {
        st.step(labelOf(c.name));
        work(c.name, labelOf(c.name));
        results.push(await runClientTool(c));
      }
      st.remove();
    }
    if (writes.length) {
      // Agen pemilik aksi menunggu di tempatnya sampai admin memutuskan.
      writes.forEach((c) => work(c.name, 'Menunggu persetujuan'));
      const decisions = await Promise.all(writes.map((c) => approvalCard(c)));
      for (let i = 0; i < writes.length; i++) {
        const c = writes[i];
        const { ok, card } = decisions[i];
        if (ok) work(c.name, labelOf(c.name));
        else if (office.scene) office.scene.say(agentOf(c.name).id, 'Dibatalkan');
        if (c.side === 'server') { approvals[c.id] = ok; if (ok) serverCards.set(c.id, card); continue; }
        if (!ok) { results.push({ id: c.id, content: 'Ditolak oleh admin. Aksi tidak dijalankan.', is_error: true }); continue; }
        const r = await runClientTool(c, card);
        setCardResult(card, !r.is_error, r.is_error ? r.content : (JSON.parse(r.content).pesan || 'Selesai'));
        results.push(r);
      }
      const ringkas = writes.map((c, i) => `${decisions[i].ok ? '✓' : '✕'} ${labelOf(c.name)}`).join(' · ');
      state.history.push({ role: 'assistant', text: `_Aksi: ${ringkas}_` });
      save();
    }
    await converse({ run: ev.run, results, approvals });
  }

  async function runClientTool(c, card) {
    const fn = TOOLS[c.name];
    if (!fn) return { id: c.id, content: `Alat ${c.name} tidak tersedia di dashboard ini.`, is_error: true };
    try {
      const out = await fn(c.input || {}, card);
      return { id: c.id, content: JSON.stringify(out), is_error: !!(out && out.error) };
    } catch (e) {
      const msg = e && e.code === 'bentrok' ? 'Kebaya tidak tersedia pada tanggal itu (bentrok dengan jadwal lain).'
        : (e && (e.message || e.code)) || 'Gagal dijalankan.';
      return { id: c.id, content: 'Gagal: ' + msg, is_error: true };
    }
  }

  function approvalCard(c) {
    return new Promise((resolve) => {
      const card = document.createElement('div');
      card.className = 'ag-card';
      const isWa = c.name.startsWith('wa_');
      const rows = detailRows(c.name, c.input || {});
      const preview = c.name === 'buat_file' ? `<pre class="ag-pre">${esc(String(c.input.isi || '').slice(0, 1200))}${String(c.input.isi || '').length > 1200 ? '\n…' : ''}</pre>` : '';
      card.innerHTML = `
        <div class="ag-card-head">${ic(isWa ? 'wa' : c.name === 'buat_file' ? 'download' : 'edit')}<b>${esc(labelOf(c.name))}</b><span class="pill pill-warn"><i></i>Menunggu persetujuan</span></div>
        <dl class="ag-kv">${rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd translate="no">${esc(v).replace(/\n/g, '<br>')}</dd></div>`).join('')}</dl>
        ${preview}
        <div class="ag-card-foot">
          <button class="btn btn-dark btn-sm" type="button" data-ok ${DB.canWrite ? '' : 'disabled'}>${ic('check')}Setujui</button>
          <button class="btn btn-ghost btn-sm" type="button" data-no>${ic('close')}Tolak</button>
        </div>`;
      log().append(card);
      scroll();
      const decide = (ok) => {
        card.querySelectorAll('[data-ok],[data-no]').forEach((b) => b.remove());
        const pill = card.querySelector('.pill');
        pill.className = 'pill ' + (ok ? 'pill-info' : 'pill-mute');
        pill.innerHTML = `<i></i>${ok ? 'Disetujui' : 'Ditolak'}`;
        resolve({ ok, card });
      };
      card.querySelector('[data-ok]').addEventListener('click', () => decide(true));
      card.querySelector('[data-no]').addEventListener('click', () => decide(false));
    });
  }

  function setCardResult(card, ok, text) {
    const pill = card.querySelector('.pill');
    pill.className = 'pill ' + (ok ? 'pill-good' : 'pill-crit');
    pill.innerHTML = `<i></i>${ok ? 'Berhasil' : 'Gagal'}`;
    card.querySelector('.ag-card-foot').insertAdjacentHTML('afterbegin', `<span class="ag-result ${ok ? '' : 'bad'}" translate="no">${esc(text)}</span>`);
  }

  window.EthaniaAgent = {
    /** dipanggil router admin.js; elemen kantor dipertahankan supaya adegan 3D dan chat tidak hilang saat data diperbarui */
    mount(view) {
      if (!root) build();
      if (view.firstElementChild !== root) { view.replaceChildren(root); checkStatus(); }
      requestAnimationFrame(scroll);
    },
    /** untuk pemeriksaan di konsol: adegan 3D dan status agen */
    office,
  };
})();
