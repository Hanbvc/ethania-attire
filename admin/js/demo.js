/* ==========================================================================
   ETHANIA ERP — DATA CONTOH (hanya untuk mencoba secara lokal)
   Dipakai tombol Demo di sidebar (data hanya di memori, database asli tidak
   disentuh) dan admin/index.html?demo pada browser yang belum punya data lokal.
   ========================================================================== */
(function () {
  'use strict';

  const DAY = 864e5;
  const LAUNDRY = 1;
  const DENDA = 50000;

  const dateOf = (n) => new Date(n * DAY);
  const isoOf = (n) => dateOf(n).toISOString().slice(0, 10);
  const dow = (n) => dateOf(n).getUTCDay();
  const ambilUntuk = (acara) => { const d = acara - 1; return dow(d) === 0 ? d - 1 : d; };
  const kembaliUntuk = (acara) => { const d = acara + 1; return dow(d) === 0 ? d + 1 : d; };

  const KANAL = [['whatsapp', 0.46], ['instagram', 0.22], ['website', 0.2], ['walkin', 0.12]];
  const ACARA_W = { wisuda: 0.55, kondangan: 0.28, lamaran: 0.17 };
  const MUSIM = [0.75, 1.05, 0.85, 1.1, 0.8, 0.75, 0.95, 1.2, 1.3, 1.25, 0.95, 1.15];
  const HARI = [1.5, 0.7, 0.75, 0.8, 0.85, 1.0, 1.9];
  const JAM = ['10.00', '10.30', '11.00', '13.00', '13.30', '14.00', '15.00', '15.30', '16.00', '16.30', '17.00'];
  const DEPAN = ['Aulia', 'Nadia', 'Salsabila', 'Putri', 'Anisa', 'Rahma', 'Dinda', 'Alya', 'Zahra', 'Nabila', 'Syifa', 'Aisyah', 'Kirana', 'Laras', 'Ayu', 'Citra', 'Dewi', 'Fitri', 'Indah', 'Intan', 'Maya', 'Nurul', 'Rizka', 'Sekar', 'Tiara', 'Vina', 'Wulan', 'Yasmin', 'Amanda', 'Bella', 'Clarissa', 'Farah', 'Hana', 'Jihan', 'Keisha', 'Meisya', 'Naura', 'Adinda', 'Anindya', 'Cahya', 'Della', 'Elsa', 'Febby', 'Gita', 'Hilda', 'Kayla', 'Mutia', 'Nisa', 'Qonita', 'Raisa', 'Sabrina', 'Talitha', 'Ulfa', 'Vania', 'Zalfa'];
  const BELAKANG = ['Pratiwi', 'Maharani', 'Safitri', 'Rahmawati', 'Lestari', 'Wulandari', 'Anggraini', 'Kusuma', 'Permatasari', 'Ramadhani', 'Hidayah', 'Nugraheni', 'Puspitasari', 'Handayani', 'Setyowati', 'Oktaviani', 'Febriani', 'Azzahra', 'Saraswati', 'Kartika', 'Larasati', 'Paramitha', 'Fadhilah', 'Nurhaliza', 'Cahyani', 'Amalia', 'Rosyidah', 'Mawarni'];
  const KAMPUS = [['Universitas Brawijaya', 0.3], ['Universitas Negeri Malang', 0.2], ['UIN Maulana Malik Ibrahim', 0.14], ['Universitas Muhammadiyah Malang', 0.14], ['Politeknik Negeri Malang', 0.08], ['Universitas Islam Malang', 0.06], ['Universitas Merdeka Malang', 0.03], ['ITN Malang', 0.03], ['Universitas Ma Chung', 0.02]];
  const KOTA = ['Lowokwaru, Malang', 'Klojen, Malang', 'Blimbing, Malang', 'Sukun, Malang', 'Kedungkandang, Malang', 'Kota Batu', 'Singosari', 'Kepanjen', 'Lawang', 'Pakis'];
  const MASALAH = ['Payet lepas di bagian lengan', 'Resleting macet', 'Kait kebaya lepas', 'Noda make-up di kerah', 'Jahitan brokat terbuka'];
  const PERBAIKAN = ['Jahit ulang payet', 'Ganti resleting', 'Perbaikan kait kebaya', 'Permak ukuran'];

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /** Mengembalikan isi tempat simpan: { pesanan: {id: dok}, pelanggan, biaya, perbaikan } */
  window.ERP_DEMO = function (today, katalog) {
    const KATALOG = katalog && katalog.length ? katalog : ETHANIA.KATALOG;
    const KEBAYA = Object.fromEntries(KATALOG.map((k) => [k.id, k]));
    const rnd = mulberry32(46);
    const pick = (a) => a[Math.floor(rnd() * a.length)];
    const pickW = (a, w) => { let t = a.reduce((s, x) => s + w(x), 0) * rnd(); for (const x of a) { t -= w(x); if (t <= 0) return x; } return a[a.length - 1]; };
    const poisson = (l) => { const L = Math.exp(-l); let k = 0, p = 1; do { k++; p *= rnd(); } while (p > L); return k - 1; };

    // butik: setiap koleksi 1 pcs, ukuran fleksibel (disesuaikan saat fitting) → satu unit per koleksi
    const occ = {};
    KATALOG.forEach((k) => { occ[k.id] = []; });
    const isFree = (unit, a, b) => occ[unit].every(([x, y]) => b < x || a > y);

    const customers = [];
    const rentals = [];
    let overdue = 0;
    const newCustomer = (acara, day) => {
      const c = {
        id: 'PL-' + String(customers.length + 1).padStart(4, '0'),
        nama: pick(DEPAN) + ' ' + pick(BELAKANG),
        asal: acara === 'wisuda' ? pickW(KAMPUS, (x) => x[1])[0] : pick(KOTA),
        telp: '08' + pick(['12', '13', '21', '22', '52', '57', '77', '95']) + String(Math.floor(rnd() * 1e8)).padStart(8, '0'),
        sejak: day,
        demo: true,
      };
      customers.push(c);
      return c;
    };

    const start = today - 364;
    const end = today + 60;
    for (let d = start; d <= end; d++) {
      const growth = 0.82 + (0.32 * (d - start)) / (end - start);
      const n = poisson(1.6 * growth * MUSIM[dateOf(d).getUTCMonth()] * HARI[dow(d)]);
      for (let i = 0; i < n; i++) {
        const lead = 2 + Math.floor(rnd() ** 1.7 * 38);
        const tglPesan = d - lead;
        if (tglPesan > today) continue;
        const acara = pickW(Object.keys(ACARA_W), (a) => ACARA_W[a]);
        const tglAmbil = ambilUntuk(d);
        const tglKembali = kembaliUntuk(d);
        let tglFitting = tglAmbil - (1 + Math.floor(rnd() * 6));
        if (tglFitting <= tglPesan) tglFitting = Math.min(tglPesan + 1, tglAmbil);
        if (dow(tglFitting) === 0) tglFitting -= 1;

        let status;
        let tglDikembalikan = null;
        let denda = 0;
        let perawatan = null;
        let occEnd = tglKembali + LAUNDRY;
        if (rnd() < 0.03) status = 'batal';
        else if (tglAmbil > today) status = tglFitting < today ? 'fitting' : 'booking';
        else if (tglAmbil === today) status = rnd() < 0.5 ? 'diambil' : 'fitting';
        else if (tglKembali > today) status = 'diambil';
        else if (tglKembali === today) {
          if (rnd() < 0.45) { status = 'kembali'; tglDikembalikan = today; perawatan = 'antre'; } else status = 'diambil';
        } else if (overdue < 2 && tglKembali >= today - 2 && rnd() < 0.35) {
          status = 'diambil';
          occEnd = today + 1 + LAUNDRY;
          overdue++;
        } else {
          const telat = rnd() < 0.05 ? 1 + Math.floor(rnd() * 2) : 0;
          tglDikembalikan = Math.min(tglKembali + telat, today);
          denda = (tglDikembalikan - tglKembali) * DENDA;
          occEnd = tglDikembalikan + LAUNDRY;
          if (tglDikembalikan >= today - 1) { status = 'kembali'; perawatan = tglDikembalikan === today ? pick(['antre', 'laundry']) : pick(['laundry', 'qc']); } else status = 'selesai';
        }

        const pool = KATALOG.filter((k) => (k.acara || []).includes(acara));
        const jumlah = rnd() < 0.14 ? 2 : 1;
        const item = [];
        for (let j = 0; j < jumlah && pool.length; j++) {
          for (let t = 0; t < 8; t++) {
            const k = pickW(pool, (x) => (x.populer || 50) ** 2);
            if (item.some((x) => x.kebaya === k.id)) continue;
            if (status === 'batal' || isFree(k.id, tglAmbil, occEnd)) { item.push({ kebaya: k.id, unit: 1 }); break; }
          }
        }
        if (!item.length) { if (status === 'diambil' && tglKembali < today) overdue--; continue; }
        if (status !== 'batal') item.forEach((x) => occ[x.kebaya].push([tglAmbil, occEnd]));

        const harga = item.reduce((s, x) => s + (KEBAYA[x.kebaya].harga || 0), 0);
        const diskon = item.length > 1 ? Math.round((harga * 0.1) / 1000) * 1000 : rnd() < 0.06 ? 25000 : 0;
        const total = harga - diskon;
        const dp = rnd() < 0.3 ? total : Math.ceil(total / 2 / 5000) * 5000;
        const aktif = status === 'booking' || status === 'fitting';
        const c = customers.length > 20 && rnd() < 0.2 ? pick(customers) : newCustomer(acara, tglPesan);
        c.sejak = Math.min(c.sejak, tglPesan);
        const jaminan = acara === 'wisuda' && rnd() < 0.7 ? 'KTM' : rnd() < 0.78 ? 'KTP' : 'Uang';
        const dibayar = status === 'batal' ? 0 : aktif ? dp : total + denda;

        rentals.push({
          pelanggan: c.id, item, acara, kanal: pickW(KANAL, (k) => k[1])[0],
          tglPesan, tglFitting, jamFitting: pick(JAM), tglAcara: d, tglAmbil, jamAmbil: pick(JAM), tglKembali, tglDikembalikan,
          status, perawatan, harga, diskon, total, denda, jaminan, jaminanUang: jaminan === 'Uang' ? 200000 : 0, catatan: '',
          bayar: dibayar ? [{ tgl: aktif ? tglPesan : tglAmbil, jumlah: dibayar, metode: pick(['Transfer', 'Transfer', 'QRIS', 'Tunai']), oleh: null }] : [],
        });
      }
    }

    rentals.sort((a, b) => a.tglPesan - b.tglPesan || a.tglAcara - b.tglAcara);
    const seq = {};
    const pesanan = {};
    for (const r of rentals) {
      const ym = isoOf(r.tglPesan).slice(2, 7).replace('-', '');
      seq[ym] = (seq[ym] || 0) + 1;
      const id = `ET-${ym}-${String(seq[ym]).padStart(3, '0')}`;
      pesanan[id] = {
        ...r,
        tglPesan: isoOf(r.tglPesan), tglFitting: isoOf(r.tglFitting), tglAcara: isoOf(r.tglAcara), tglAmbil: isoOf(r.tglAmbil), tglKembali: isoOf(r.tglKembali),
        tglDikembalikan: r.tglDikembalikan == null ? null : isoOf(r.tglDikembalikan),
        bayar: r.bayar.map((p) => ({ ...p, tgl: isoOf(p.tgl) })),
        riwayat: [],
      };
    }

    const perbaikan = {};
    for (let t = 0, made = 0; made < 2 && t < 60; t++) {
      const kid = pick(KATALOG).id;
      const sejak = today - 1 - Math.floor(rnd() * 2);
      const estimasi = today + 1 + Math.floor(rnd() * 2);
      if (!isFree(kid, sejak, estimasi)) continue;
      occ[kid].push([sejak, estimasi]);
      made++;
      perbaikan['PR-DEMO' + made] = { kebaya: kid, unit: 1, masalah: pick(MASALAH), sejak: isoOf(sejak), estimasi: isoOf(estimasi), tahap: 'perbaikan', biaya: pick([75000, 100000, 150000]) };
    }

    const biaya = {};
    let bn = 0;
    const addB = (tgl, kategori, ket, jumlah) => { if (tgl <= today && tgl >= start) biaya['B-DEMO' + ++bn] = { tgl: isoOf(tgl), kategori, ket, jumlah }; };
    const s0 = dateOf(start);
    const t0 = dateOf(today);
    for (let y = s0.getUTCFullYear(), m = s0.getUTCMonth(); y < t0.getUTCFullYear() || (y === t0.getUTCFullYear() && m <= t0.getUTCMonth()); m === 11 ? (y++, (m = 0)) : m++) {
      const first = Date.UTC(y, m, 1) / DAY;
      const last = Date.UTC(y, m + 1, 0) / DAY;
      const ago = (t0.getUTCFullYear() - y) * 12 + t0.getUTCMonth() - m;
      addB(first, 'Sewa tempat', 'Sewa ruko Jl. Kaliurang No. 46', 2500000);
      addB(first + 4, 'Marketing', 'Iklan Instagram & konten', 500000 + Math.round(rnd() * 7) * 100000);
      addB(first + 9, 'Utilitas', 'Listrik, air & internet', 380000 + Math.round(rnd() * 14) * 10000);
      addB(first + 14, 'Perlengkapan', 'Hanger, garment bag & plastik', 150000 + Math.round(rnd() * 15) * 10000);
      addB(last - 1, 'Gaji', 'Gaji 2 staf butik', 4400000);
      if (ago === 3 || ago === 8) addB(first + 17, 'Koleksi baru', 'Pembelian 2 kebaya baru', 3200000 + Math.round(rnd() * 12) * 100000);
      for (let k = Math.floor(rnd() * 3); k > 0; k--) addB(first + 3 + Math.floor(rnd() * 24), 'Perbaikan', pick(PERBAIKAN), 75000 + Math.round(rnd() * 7) * 25000);
    }
    for (let w = start + ((8 - dow(start)) % 7); w <= today; w += 7) {
      const n = rentals.reduce((s, r) => s + (r.tglDikembalikan != null && r.tglDikembalikan >= w - 7 && r.tglDikembalikan < w ? r.item.length : 0), 0);
      if (n) addB(w, 'Laundry', `Dry clean ${n} kebaya`, n * 35000);
    }

    const pelanggan = Object.fromEntries(customers.map(({ id, ...c }) => [id, { ...c, sejak: isoOf(c.sejak) }]));
    return { pesanan, pelanggan, biaya, perbaikan };
  };
})();
