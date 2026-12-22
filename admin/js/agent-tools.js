/* ==========================================================================
   ETHANIA ERP — alat baca data untuk AI Agent
   --------------------------------------------------------------------------
   Dipakai di dua tempat supaya hitungannya selalu sama: dashboard (agent.js)
   dan balasan WhatsApp di server (vps/erp-data.mjs). Hanya membaca data.
   ========================================================================== */
(function () {
  'use strict';

  const { DB, util } = window.ERP;
  const { isoOf, numOf } = util;
  const ISO = /^\d{4}-\d{2}-\d{2}$/;
  const sum = (a, f) => a.reduce((s, x) => s + (+f(x) || 0), 0);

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

  const tools = {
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
  };

  window.EthaniaData = { tools, cust, kebayaTeks, baris, tgl, sum };
})();
