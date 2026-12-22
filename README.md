# Ethania Attire — Website Katalog Sewa Kebaya

Website katalog untuk **Ethania Attire** (Sewa Kebaya Premium Malang). Pengunjung memilih kebaya, lalu langsung bertanya lewat WhatsApp dengan pesan yang sudah terisi otomatis.

Tanpa build tool: cukup HTML, CSS, dan JavaScript biasa.

## Struktur

```
index.html          Struktur halaman
css/style.css       Tampilan (warna, font, layout)
js/katalog.js       ← DATA: kebaya, harga, WA, jam buka, FAQ
js/ilustrasi.js     Ilustrasi kebaya otomatis (dipakai selama belum ada foto)
js/app.js           Interaksi (filter, detail, Pilihanku, Style Finder, dll.)
worker/             API dashboard (Cloudflare Worker) + AI Agent (agent.js)
vps/                Server VPS: situs, API, dan WhatsApp MCP (panduan di vps/README.md)
assets/favicon.svg  Ikon tab browser
images/             Taruh foto kebaya di sini
```

## Update isi website

Semua isi ada di **`js/katalog.js`**, jadi file lain tidak perlu disentuh.

- **Nomor WhatsApp**: `whatsapp: '628139100260'` (awali dengan 62, tanpa 0 di depan)
- **Harga**: angka `harga` di tiap kebaya adalah **contoh**. Sesuaikan dengan harga asli.
- **Kebaya baru**: salin satu blok `{ id: 'EA-xx', ... }`, lalu ubah isinya. `id` harus unik.
- **Promo / pengumuman**: pita pengumuman di atas halaman sudah dihapus, jadi isian `pengumuman` dan `promo` saat ini tidak tampil di website.
- **FAQ**: ubah di bagian `FAQ`. Isinya masih umum, jadi sesuaikan dengan kebijakan butik (jaminan, durasi sewa).
- **Ukuran**: website dan dashboard tidak menampilkan ukuran. Setiap kebaya 1 pcs dan disesuaikan saat fitting.

## Menambah foto asli

1. Simpan foto ke folder `images/`, misalnya `images/ivory-grace-1.jpg`.
2. Di `js/katalog.js`, isi `foto: ['images/ivory-grace-1.jpg', 'images/ivory-grace-2.jpg']`.
3. Foto pertama menjadi foto utama. Foto kedua muncul saat kartu di-hover dan di galeri detail.

Saran: foto potret dengan rasio **3:4** (misal 1200×1600 px) dan ukuran file di bawah 300 KB (kompres di squoosh.app). Selama `foto` masih kosong, website memakai ilustrasi kebaya sesuai warna di `ilustrasi`.

## Dashboard ERP (back office)

Folder `admin/` berisi dashboard ERP untuk operasional butik, dengan palet yang sama dengan website. Buka di `https://afifnashan.site/admin/`. Dashboard memakai login email & kata sandi, dan datanya tersimpan di Neon Postgres lewat API di `worker/`, yang berjalan di VPS lewat `vps/server.mjs`.

| Modul | Isi |
|---|---|
| Ringkasan | KPI pendapatan, pesanan, utilisasi koleksi, pelanggan baru; agenda hari ini (ambil, kembali, fitting); pendapatan per acara; kanal pemesanan; warna & kebaya terlaris |
| Pesanan Sewa | Daftar pesanan per status, pencarian, ekspor CSV, detail + alur Booking → Fitting → Diambil → Dikembalikan → Selesai, pengingat WhatsApp |
| Kalender | Jadwal satu bulan penuh, satu baris per koleksi; cari tanggal untuk melihat koleksi yang kosong dan langsung memesan; klik slot kosong untuk membuat pesanan |
| Inventaris | Status setiap koleksi hari ini, utilisasi 30 hari, rekomendasi stok |
| Perawatan | Alur laundry → cek kualitas → siap disewa, plus tiket perbaikan |
| Pelanggan | Segmen (baru / kembali / loyal), asal kampus, riwayat sewa |
| Keuangan | Pendapatan vs pengeluaran 12 bulan, pengeluaran per kategori, tagihan belum lunas, arus kas |

File penting:

```
admin/index.html     Kerangka halaman
admin/css/admin.css  Tampilan (terang & gelap)
admin/js/data.js     Koneksi ke API: login, sinkronisasi data tiap 6 detik
admin/js/charts.js   Grafik ringan tanpa library
admin/js/i18n.js     Bahasa tampilan: kamus Indonesia → English
admin/js/admin.js    Semua modul & interaksi
worker/index.js      API: login, pengguna, data → Neon
worker/schema.sql    Struktur tabel (dibuat otomatis saat pertama jalan)
```

Akun & akses:

- **Akun pertama (pemilik):** buka `/admin/`, isi kode pengaturan (rahasia `SETUP_CODE` di VPS), email, dan kata sandi. Form ini hanya muncul selama belum ada akun sama sekali.
- **Tambah staf:** Pengaturan → Pengguna (khusus pemilik). Peran: **Pemilik** (semua, termasuk kelola pengguna), **Editor** (lihat & ubah data), **Viewer** (hanya lihat).
- Ganti kata sandi sendiri di Pengaturan → Akun saya. Login dikunci 15 menit setelah 5 kali salah.

Deploy & rahasia (lengkapnya di `vps/README.md`):

```bash
vps/deploy.sh                            # upload website + dashboard + API ke VPS
# di VPS:
sudo ethania-secret DATABASE_URL         # string koneksi Neon (branch production)
sudo ethania-secret SETUP_CODE           # kode untuk membuat akun pemilik pertama
```

Untuk mencoba API di komputer, buat file `.dev.vars` (tidak ikut git) berisi `SETUP_CODE=...` dan `DATABASE_URL=...` (sebaiknya branch Neon terpisah, bukan production), lalu jalankan `npx wrangler dev`.

Catatan:

- Katalog awal diambil dari `js/katalog.js`. Setelah itu koleksi dikelola di menu Inventaris: **Tambah koleksi** untuk model baru, dan **Edit** untuk mengubah nama, harga, warna ilustrasi, atau mengarsipkan model. Setiap koleksi adalah **1 pcs dengan ukuran fleksibel (all size)** yang disesuaikan saat fitting, jadi dashboard tidak mencatat ukuran. Perubahan ini tersimpan di database dashboard dan belum otomatis tampil di website publik. Unduh "Katalog (JSON)" di Pengaturan, atau minta Claude menyalinnya ke `js/katalog.js`.
- Setelah mengubah kode dashboard, jalankan `vps/deploy.sh`. Datanya tetap aman di Neon.
- Unduh cadangan (CSV/JSON) dari menu Pengaturan minimal sebulan sekali.
- Dashboard tampil dalam bahasa Inggris. Pesan WhatsApp ke pelanggan, file ekspor, dan data yang diketik admin tetap dalam bahasa aslinya. Kalau menambah teks baru di dashboard, tambahkan juga terjemahannya di `admin/js/i18n.js`.

## AI Agent (menu AI Agent di dashboard)

Asisten chat berbasis Claude (`claude-opus-5-5`). Kemampuannya:

- Menjawab pertanyaan tentang data butik: ringkasan hari ini, pesanan, jadwal ambil/kembali/fitting, ketersediaan kebaya, pelanggan, dan keuangan.
- Menambah data (pesanan, pembayaran, pengeluaran, kerusakan) dan membuat file unduhan, seperti laporan CSV.
- Membaca dan mengirim WhatsApp, setelah server WhatsApp tersambung.

**Setiap aksi yang mengubah sesuatu muncul sebagai kartu Setujui / Tolak** dan baru dijalankan setelah admin menyetujuinya. Akun hanya-lihat tidak bisa menyetujui aksi.

- **Kode:** `worker/agent.js` (Worker: memanggil Claude, memanggil server WhatsApp MCP, menyimpan percakapan yang menunggu persetujuan di tabel `agent_runs`) dan `admin/js/agent.js` (tampilan chat dan alat data). Alat data dijalankan di browser memakai fungsi dashboard yang sama, jadi pengecekan bentrok jadwal dan DP selalu konsisten.
- **Mengaktifkan:** `sudo ethania-secret ANTHROPIC_API_KEY` di VPS (buat key di console.anthropic.com). Model dipanggil dengan effort `medium` dan *fallback* bawaan Anthropic bila sebuah permintaan ditolak filter keamanan.
- **WhatsApp:** berjalan di VPS lewat WhatsApp MCP (lihat `vps/README.md`). Nomor ditautkan pemilik atau editor lewat scan QR di Pengaturan; hanya pemilik yang bisa melepasnya. Sebelum itu, AI Agent tetap berjalan tanpa alat WhatsApp.
- **Tanya lewat WhatsApp:** nomor admin yang diisi di Pengaturan → Pengguna (khusus pemilik) bisa bertanya lewat chat pribadi ke nomor Ethania, atau men-tag nomor itu di grup (dibalas di grup tersebut, terbaca semua anggota). Hanya membaca data; nomor lain, pesan grup tanpa tag, dan pesan lama tidak dibalas. Maksimal 30 pertanyaan per nomor per jam. Kode: `worker/wa-bot.js`, `vps/erp-data.mjs`, `/inbox` di `vps/serve_http.py`.
- **Riwayat chat:** disimpan di browser masing-masing admin. Tombol **New chat** menghapusnya.

## Mencoba di komputer

```bash
python3 -m http.server 4190 --directory ethania-attire
```

Setelah itu buka http://localhost:4190.

## Online

Situs berjalan di VPS (Caddy + Node) dengan domain `afifnashan.site` dan `www.afifnashan.site`; DNS-nya di Cloudflare. Deploy ulang dengan `vps/deploy.sh`. Link detail tiap kebaya bisa dibagikan langsung, misalnya `afifnashan.site/#kebaya/KBP-PINK-002`.
