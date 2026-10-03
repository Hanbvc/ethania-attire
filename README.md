# Ethania Attire — Website Katalog Sewa Kebaya

Website katalog untuk **Ethania Attire** (Sewa Kebaya Premium Malang). Pengunjung memilih kebaya, lalu langsung bertanya lewat WhatsApp dengan pesan yang sudah terisi otomatis.

Tanpa build tool: cukup HTML, CSS, dan JavaScript biasa.

## Struktur

```
index.html          Struktur halaman
css/style.css       Tampilan (warna, font, layout)
js/katalog.js       ← DATA: kebaya, harga, WA, jam buka, FAQ, panduan ukuran
js/ilustrasi.js     Ilustrasi kebaya otomatis (dipakai selama belum ada foto)
js/app.js           Interaksi (filter, detail, Pilihanku, Style Finder, dll.)
assets/favicon.svg  Ikon tab browser
images/             Taruh foto kebaya di sini
```

## Update isi website

Semua isi ada di **`js/katalog.js`**, jadi file lain tidak perlu disentuh.

- **Nomor WhatsApp**: `whatsapp: '628139100260'` (awali dengan 62, tanpa 0 di depan)
- **Harga**: angka `harga` di tiap kebaya adalah **contoh**. Sesuaikan dengan harga asli.
- **Kebaya baru**: salin satu blok `{ id: 'EA-xx', ... }`, lalu ubah isinya. `id` harus unik.
- **Promo**: isi `promo: { teks: 'Diskon 10% bulan ini', sampai: '2026-10-31' }`. Promo hilang sendiri setelah tanggalnya lewat.
- **FAQ & panduan ukuran**: ubah di bagian `FAQ` dan `PANDUAN_UKURAN`. Isinya masih umum, jadi sesuaikan dengan kebijakan butik (jaminan, durasi sewa, ukuran asli).

## Menambah foto asli

1. Simpan foto ke folder `images/`, misalnya `images/ivory-grace-1.jpg`.
2. Di `js/katalog.js`, isi `foto: ['images/ivory-grace-1.jpg', 'images/ivory-grace-2.jpg']`.
3. Foto pertama menjadi foto utama. Foto kedua muncul saat kartu di-hover dan di galeri detail.

Saran: foto potret dengan rasio **3:4** (misal 1200×1600 px) dan ukuran file di bawah 300 KB (kompres di squoosh.app). Selama `foto` masih kosong, website memakai ilustrasi kebaya sesuai warna di `ilustrasi`.

## Dashboard ERP (back office)

Folder `admin/` berisi dashboard ERP untuk operasional butik, dengan palet yang sama dengan website. Buka `http://localhost:4190/admin/` saat server lokal berjalan.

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
admin/js/data.js     Penyimpanan: database Artifact (online) atau localStorage (lokal)
admin/js/demo.js     Data contoh untuk tombol Demo di sidebar (juga ?demo di versi lokal)
admin/js/charts.js   Grafik ringan tanpa library
admin/js/i18n.js     Bahasa tampilan: kamus Indonesia → English
admin/js/admin.js    Semua modul & interaksi
```

Dua cara dashboard menyimpan data:

- **Online (dipakai sehari-hari):** versi Artifact di claude.ai. Datanya tersimpan di database bersama dan langsung tersinkron ke semua admin. Undang admin lewat email sebagai **Editor** di menu Share. Editor bisa melihat dan mengubah semua data, sama persis dengan pemilik, **asal "Anyone with the link" dimatikan**. Aturan platform Claude: selama link publik aktif, akun dari luar organisasi Anda (termasuk Editor yang diundang lewat email) hanya bisa melihat. Pengunjung yang belum login hanya melihat layar masuk.
- **Lokal:** buka `admin/` dari server lokal. Data hanya tersimpan di browser itu. Tambahkan `?demo` di URL (`/admin/?demo`) untuk mencoba dengan data contoh.
- **Tombol Demo** (sidebar, di bawah Pengaturan): menukar tampilan ke data contoh yang hanya ada di memori browser. Koleksi, foto, dan aturan tetap milik butik; pesanan, pelanggan, pengeluaran, dan perbaikan diganti contoh. Perubahan selama demo tidak pernah ditulis ke database, dan Keluar demo (atau muat ulang) mengembalikan data asli.

Catatan:

- Katalog awal diambil dari `js/katalog.js`. Setelah itu koleksi dikelola di menu Inventaris: **Tambah koleksi** untuk model baru, dan **Edit** untuk mengubah nama, harga, warna ilustrasi, atau mengarsipkan model. Setiap koleksi adalah **1 pcs dengan ukuran fleksibel (all size)** yang disesuaikan saat fitting, jadi dashboard tidak mencatat ukuran. Perubahan ini tersimpan di database dashboard dan belum otomatis tampil di website publik. Unduh "Katalog (JSON)" di Pengaturan, atau minta Claude menyalinnya ke `js/katalog.js`.
- Setelah mengubah kode dashboard, versi Artifact perlu diterbitkan ulang supaya ikut berubah. Datanya tetap aman.
- Unduh cadangan (CSV/JSON) dari menu Pengaturan minimal sebulan sekali.
- Dashboard tampil dalam bahasa Inggris secara bawaan. Tombol **ID / EN** di kanan atas mengganti bahasa tampilan, dan pilihannya tersimpan di masing-masing perangkat. Pesan WhatsApp ke pelanggan, file ekspor, dan data yang diketik admin tetap dalam bahasa aslinya. Kalau menambah teks baru di dashboard, tambahkan juga terjemahannya di `admin/js/i18n.js`.
- Jangan unggah folder `admin/` ke hosting publik. Versi lokal tidak punya login.

## Mencoba di komputer

```bash
python3 -m http.server 4190 --directory ethania-attire
```

Setelah itu buka http://localhost:4190.

## Online-kan (gratis)

- **Netlify Drop**: buka app.netlify.com/drop, lalu seret folder `ethania-attire`.
- **Vercel** atau **GitHub Pages**: upload folder ini apa adanya karena tidak ada proses build.

Setelah online, taruh link-nya di bio Instagram. Link detail tiap kebaya bisa dibagikan langsung, misalnya `namadomain.com/#kebaya/EA-01`.
