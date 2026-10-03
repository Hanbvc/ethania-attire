/* ==========================================================================
   ETHANIA ATTIRE — DATA KATALOG & PENGATURAN
   --------------------------------------------------------------------------
   File ini satu-satunya yang perlu diedit untuk update isi website:
   nomor WhatsApp, jam buka, daftar kebaya, harga, FAQ, dan panduan ukuran.

   CARA MENAMBAH FOTO ASLI:
   1. Simpan foto ke folder  images/  (contoh: images/ivory-grace-1.jpg)
   2. Isi  foto: ['images/ivory-grace-1.jpg', 'images/ivory-grace-2.jpg']
      Foto pertama = foto utama, foto berikutnya muncul di galeri detail.
   3. Selama  foto  kosong, website otomatis menampilkan ilustrasi kebaya
      sesuai warna di bagian  ilustrasi.
   ========================================================================== */

window.ETHANIA = {};

ETHANIA.CONFIG = {
  nama: 'Ethania Attire',
  tagline: 'Persewaan Kebaya Premium Malang & Sekitarnya',
  // Format internasional tanpa "+" dan tanpa "0" di depan (0813… → 62813…)
  whatsapp: '628139100260',
  whatsappTampil: '0813 9100 260',
  instagram: 'ethaniaattire',
  linkBio: 'https://msha.ke/ethaniaattire',
  alamat: 'Jl. Kaliurang No. 46, Malang',
  mapsQuery: 'Ethania Attire, Jl. Kaliurang No.46, Malang',
  // Jam operasional (WIB). hariTutup: 0 = Minggu, 1 = Senin, dst.
  jam: { buka: 10, tutup: 18, hariTutup: [0] },
  durasiSewa: '3 hari',
  // Teks pita pengumuman di paling atas halaman
  pengumuman: 'Ready to Rent — bisa langsung fitting di butik, Jl. Kaliurang No. 46 Malang',
  // Promo opsional. Isi seperti contoh di bawah, atau null untuk menyembunyikan.
  // Promo otomatis hilang setelah tanggal "sampai".
  // promo: { teks: 'Diskon 10% untuk sewa bulan ini', sampai: '2026-10-31' },
  promo: null,
  // Kebaya yang tampil bergantian di hero (pakai id dari KATALOG)
  unggulan: ['EA-01', 'EA-05', 'EA-02', 'EA-03'],
};

ETHANIA.ACARA = [
  { id: 'wisuda', label: 'Wisuda' },
  { id: 'lamaran', label: 'Lamaran' },
  { id: 'kondangan', label: 'Kondangan' },
];

// Kelompok warna untuk filter swatch
ETHANIA.KELUARGA_WARNA = [
  { id: 'netral', label: 'Ivory & Nude', hex: '#EDE3D2' },
  { id: 'pink', label: 'Pink', hex: '#E4AEB8' },
  { id: 'merah', label: 'Burgundy & Maroon', hex: '#6E1D2C' },
  { id: 'hijau', label: 'Sage & Teal', hex: '#98AE8C' },
  { id: 'biru', label: 'Biru', hex: '#8FAAC7' },
  { id: 'kuning', label: 'Butter Yellow', hex: '#F0DF9C' },
  { id: 'ungu', label: 'Lilac & Mauve', hex: '#B8A2C4' },
];

ETHANIA.VIBE = {
  soft: 'Soft & Pastel',
  bold: 'Bold & Deep',
  netral: 'Classic Neutral',
  cool: 'Cool Tones',
};

/* --------------------------------------------------------------------------
   DAFTAR KEBAYA
   Harga di bawah adalah CONTOH — sesuaikan dengan harga asli butik.
   populer: angka bebas untuk urutan "Terpopuler" (makin besar makin atas).
   -------------------------------------------------------------------------- */
ETHANIA.KATALOG = [
  {
    id: 'EA-01',
    nama: 'Ivory Grace',
    warna: 'Ivory',
    keluarga: 'netral',
    vibe: 'netral',
    acara: ['wisuda', 'lamaran', 'kondangan'],
    hijab: false,
    ukuran: ['S', 'M', 'L', 'XL'],
    harga: 250000,
    label: 'Best Seller',
    populer: 100,
    bahan: 'Brokat Prancis dengan payet halus',
    termasuk: ['Kebaya', 'Rok lilit batik parang'],
    deskripsi: 'Si paling dicari. Brokat ivory berpayet halus yang memantulkan cahaya dengan lembut — timeless untuk wisuda maupun lamaran.',
    foto: [],
    ilustrasi: { atas: '#EFE5D3', aksen: '#C6A468', bawah: '#6B5140', motif: 'parang', leher: 'v', payet: true },
  },
  {
    id: 'EA-02',
    nama: 'Ice Blue Crystal',
    warna: 'Ice Blue',
    keluarga: 'biru',
    vibe: 'cool',
    acara: ['wisuda', 'kondangan'],
    hijab: false,
    ukuran: ['S', 'M', 'L'],
    harga: 275000,
    label: 'It Girl',
    populer: 92,
    bahan: 'Tulle brokat dengan aplikasi kristal',
    termasuk: ['Kebaya', 'Rok duyung satin'],
    deskripsi: 'IT GIRL uses ice blue. Leher kotak yang tegas dengan kilau kristal di sepanjang garis leher — segar, modern, dan super fotogenik.',
    foto: [],
    ilustrasi: { atas: '#BCD1DE', aksen: '#FFFFFF', bawah: '#A3B8C7', motif: 'satin', leher: 'kotak', payet: true },
  },
  {
    id: 'EA-03',
    nama: 'Burgundy Sequin',
    warna: 'Burgundy',
    keluarga: 'merah',
    vibe: 'bold',
    acara: ['wisuda', 'kondangan'],
    hijab: false,
    ukuran: ['S', 'M', 'L', 'XL'],
    harga: 250000,
    label: 'High Demand',
    populer: 90,
    bahan: 'Brokat sequin',
    termasuk: ['Kebaya', 'Rok lilit silver'],
    deskripsi: 'Siapa yang suka burgundy angkat tangan! Warna deep yang bikin kulit tampak cerah, dipadukan rok silver yang elegan.',
    foto: [],
    ilustrasi: { atas: '#7A1F35', aksen: '#E9CFA6', bawah: '#CFCBC8', motif: 'satin', leher: 'bulat', payet: true },
  },
  {
    id: 'EA-04',
    nama: 'Maroon Velvet Gold',
    warna: 'Maroon Velvet',
    keluarga: 'merah',
    vibe: 'bold',
    acara: ['wisuda', 'lamaran', 'kondangan'],
    hijab: false,
    ukuran: ['M', 'L', 'XL'],
    harga: 300000,
    label: 'Premium',
    populer: 84,
    bahan: 'Velvet dengan bordir benang emas',
    termasuk: ['Kebaya kutubaru', 'Kain batik kawung'],
    deskripsi: 'Velvet maroon dengan bordir emas tangan yang mewah. Pilihan paling regal untuk momen yang ingin dikenang selamanya.',
    foto: [],
    ilustrasi: { atas: '#5C1624', aksen: '#D4AF63', bawah: '#3D2A20', motif: 'kawung', leher: 'v', kain: 'velvet', bordir: true },
  },
  {
    id: 'EA-05',
    nama: 'Strawberry Matcha',
    warna: 'Pink & Matcha',
    keluarga: 'pink',
    vibe: 'soft',
    acara: ['wisuda', 'lamaran'],
    hijab: false,
    ukuran: ['S', 'M', 'L'],
    harga: 275000,
    label: 'High Demand',
    populer: 96,
    bahan: 'Brokat pink dengan payet mutiara',
    termasuk: ['Kebaya', 'Rok lilit matcha'],
    deskripsi: 'Kombinasi paling hits tahun ini. Kebaya strawberry pink bertemu rok hijau matcha — manis, segar, dan pasti mencuri perhatian.',
    foto: [],
    ilustrasi: { atas: '#EBB8C0', aksen: '#FFFFFF', bawah: '#A4B587', motif: 'satin', leher: 'bulat', payet: true },
  },
  {
    id: 'EA-06',
    nama: 'Butter Yellow',
    warna: 'Butter Yellow & Pink',
    keluarga: 'kuning',
    vibe: 'soft',
    acara: ['wisuda', 'kondangan'],
    hijab: false,
    ukuran: ['S', 'M', 'L', 'XL'],
    harga: 250000,
    label: 'New',
    populer: 80,
    bahan: 'Brokat halus',
    termasuk: ['Kebaya', 'Rok lilit pink'],
    deskripsi: 'Butter yellow and pink is always a match. Hangat, ceria, dan lembut di kamera — cocok untuk yang ingin tampil beda.',
    foto: [],
    ilustrasi: { atas: '#F2E3A4', aksen: '#FFFFFF', bawah: '#E5B4BC', motif: 'satin', leher: 'v' },
  },
  {
    id: 'EA-07',
    nama: 'Sage Serenity',
    warna: 'Sage',
    keluarga: 'hijau',
    vibe: 'soft',
    acara: ['wisuda', 'lamaran'],
    hijab: true,
    ukuran: ['M', 'L', 'XL', 'XXL'],
    harga: 250000,
    label: 'Fave',
    populer: 88,
    bahan: 'Brokat dengan selendang tulle',
    termasuk: ['Kebaya', 'Selendang', 'Rok lilit batik'],
    deskripsi: 'Sage is everyone’s most fave. Kerah tinggi dan potongan panjang yang nyaman untuk hijab, lengkap dengan selendang tulle.',
    foto: [],
    ilustrasi: { atas: '#B4C3A5', aksen: '#F6F1E6', bawah: '#6F7D5E', motif: 'parang', leher: 'tinggi', panjang: true, selendang: '#8FA182' },
  },
  {
    id: 'EA-08',
    nama: 'Teal Spotlight',
    warna: 'Teal',
    keluarga: 'hijau',
    vibe: 'cool',
    acara: ['wisuda', 'kondangan'],
    hijab: false,
    ukuran: ['S', 'M', 'L'],
    harga: 250000,
    label: null,
    populer: 74,
    bahan: 'Brokat payet',
    termasuk: ['Kebaya', 'Rok lilit dusty pink'],
    deskripsi: 'Teal selalu jadi spotlight stealer. Warna jewel tone yang kaya, dipadu rok dusty pink untuk kontras yang manis.',
    foto: [],
    ilustrasi: { atas: '#2E6E72', aksen: '#E8D5B2', bawah: '#D8A6AF', motif: 'satin', leher: 'v', payet: true },
  },
  {
    id: 'EA-09',
    nama: 'Navy Silver Rose',
    warna: 'Navy',
    keluarga: 'biru',
    vibe: 'cool',
    acara: ['wisuda', 'lamaran', 'kondangan'],
    hijab: true,
    ukuran: ['M', 'L', 'XL'],
    harga: 300000,
    label: 'Premium',
    populer: 82,
    bahan: 'Brokat dengan payet silver & pink',
    termasuk: ['Kebaya', 'Rok lilit silver'],
    deskripsi: 'Navy + silver + pink combo. Payet berlapis yang berkilau mewah, kerah tinggi yang hijab friendly.',
    foto: [],
    ilustrasi: { atas: '#1F2B4E', aksen: '#D9BFCB', bawah: '#B6BAC6', motif: 'satin', leher: 'tinggi', panjang: true, payet: true },
  },
  {
    id: 'EA-10',
    nama: 'Dusty Pink Hijab',
    warna: 'Dusty Pink',
    keluarga: 'pink',
    vibe: 'soft',
    acara: ['wisuda', 'lamaran', 'kondangan'],
    hijab: true,
    ukuran: ['M', 'L', 'XL', 'XXL'],
    harga: 250000,
    label: 'Most Asked',
    populer: 94,
    bahan: 'Brokat dengan lengan puff',
    termasuk: ['Kebaya', 'Kain batik'],
    deskripsi: 'Paling banyak ditanyakan! Kebaya pink khusus hijab dengan lengan puff yang manis dan potongan longgar yang tetap anggun.',
    foto: [],
    ilustrasi: { atas: '#C98F9B', aksen: '#F6E6E8', bawah: '#7F6068', motif: 'kawung', leher: 'tinggi', panjang: true, lengan: 'puff' },
  },
  {
    id: 'EA-11',
    nama: 'Lilac Pastel',
    warna: 'Lilac',
    keluarga: 'ungu',
    vibe: 'soft',
    acara: ['wisuda', 'kondangan'],
    hijab: false,
    ukuran: ['S', 'M', 'L'],
    harga: 250000,
    label: 'New',
    populer: 72,
    bahan: 'Tulle brokat',
    termasuk: ['Kebaya', 'Rok lilit satin'],
    deskripsi: 'Buat kamu yang selalu nanya: ada warna pastel? Ada dong! Lilac lembut yang dreamy untuk foto wisuda.',
    foto: [],
    ilustrasi: { atas: '#CBB9DA', aksen: '#FFFFFF', bawah: '#9D8BAA', motif: 'satin', leher: 'bulat', payet: true },
  },
  {
    id: 'EA-12',
    nama: 'Mauve Rosé',
    warna: 'Mauve',
    keluarga: 'ungu',
    vibe: 'netral',
    acara: ['lamaran', 'kondangan'],
    hijab: false,
    ukuran: ['S', 'M', 'L', 'XL'],
    harga: 225000,
    label: null,
    populer: 68,
    bahan: 'Brokat payet',
    termasuk: ['Kebaya', 'Kain batik parang'],
    deskripsi: 'Mauve yang kalem dan dewasa. Tampil anggun tanpa berlebihan — pas untuk lamaran maupun kondangan.',
    foto: [],
    ilustrasi: { atas: '#A67B8B', aksen: '#EBD8CA', bawah: '#584843', motif: 'parang', leher: 'v', payet: true },
  },
  {
    id: 'EA-13',
    nama: 'Classic Maroon',
    warna: 'Maroon',
    keluarga: 'merah',
    vibe: 'bold',
    acara: ['wisuda', 'lamaran', 'kondangan'],
    hijab: true,
    ukuran: ['M', 'L', 'XL', 'XXL'],
    harga: 250000,
    label: null,
    populer: 78,
    bahan: 'Brokat klasik',
    termasuk: ['Kebaya', 'Kain batik parang'],
    deskripsi: 'Setuju maroon bikin kulit cerahan? Kebaya klasik dengan kerah tinggi yang hijab friendly dan kain batik parang.',
    foto: [],
    ilustrasi: { atas: '#6C1F2B', aksen: '#F0E0C9', bawah: '#2E2420', motif: 'parang', leher: 'tinggi', panjang: true },
  },
  {
    id: 'EA-14',
    nama: 'Sky Blue Bestie',
    warna: 'Sky Blue',
    keluarga: 'biru',
    vibe: 'cool',
    acara: ['wisuda'],
    hijab: true,
    ukuran: ['M', 'L', 'XL'],
    harga: 250000,
    label: null,
    populer: 70,
    bahan: 'Brokat dengan payet',
    termasuk: ['Kebaya', 'Rok lilit batik'],
    deskripsi: 'Favorit untuk fitting bareng bestie. Biru langit yang lembut, kerah tinggi, dan detail payet yang cantik di kamera.',
    foto: [],
    ilustrasi: { atas: '#9CB6D4', aksen: '#FFFFFF', bawah: '#6B7C97', motif: 'kawung', leher: 'tinggi', panjang: true, payet: true },
  },
];

/* Pita "Colour Stories" — kutipan dari caption Instagram @ethaniaattire */
ETHANIA.CERITA_WARNA = [
  { id: 'EA-01', judul: 'Ivory', kutipan: 'ivory the best seller! ready to rent ~' },
  { id: 'EA-02', judul: 'Ice Blue', kutipan: 'IT GIRL uses ice blue kebaya!' },
  { id: 'EA-05', judul: 'Strawberry Matcha', kutipan: 'HIGH DEMAND, Strawberry Matchaaaa >>' },
  { id: 'EA-03', judul: 'Burgundy', kutipan: 'siapa yang suka burgundy angkat tangaan' },
  { id: 'EA-07', judul: 'Sage', kutipan: 'sageee is everyone’s most fave looh' },
  { id: 'EA-06', judul: 'Butter Yellow', kutipan: 'butter yellow and pink is always a match' },
  { id: 'EA-09', judul: 'Navy', kutipan: 'navy + silver + pink combo' },
];

/* FAQ — sesuaikan jawabannya dengan kebijakan butik */
ETHANIA.FAQ = [
  {
    q: 'Bagaimana cara booking kebaya?',
    a: 'Pilih kebaya di katalog, lalu klik "Tanya via WhatsApp". Pesan otomatis berisi nama kebaya, ukuran, dan tanggal acaramu. Admin akan cek ketersediaan dan memandu langkah booking selanjutnya.',
  },
  {
    q: 'Boleh fitting dulu sebelum sewa?',
    a: 'Boleh banget! Langsung datang ke butik di Jl. Kaliurang No. 46 Malang, Senin–Sabtu pukul 10.00–18.00. Mau fitting bareng bestie juga bisa.',
  },
  {
    q: 'Berapa lama durasi sewanya?',
    a: 'Harga yang tertera berlaku untuk 3 hari sewa. Butuh lebih lama? Chat admin untuk perpanjangan.',
  },
  {
    q: 'Ada kebaya untuk yang berhijab?',
    a: 'Ada dong! Aktifkan filter "Hijab Friendly" di katalog untuk melihat model berkerah tinggi dengan potongan yang lebih panjang dan longgar.',
  },
  {
    q: 'Apa saja yang sudah termasuk dalam harga sewa?',
    a: 'Setiap paket sudah termasuk kebaya dan bawahan (rok atau kain) seperti di katalog. Rincian lengkapnya tertera di halaman detail masing-masing kebaya.',
  },
  {
    q: 'Bagaimana dengan ukuran?',
    a: 'Tersedia ukuran S hingga XXL tergantung model. Cek Panduan Ukuran di halaman detail kebaya, atau fitting langsung di butik supaya pas sempurna.',
  },
  {
    q: 'Apakah ada jaminan saat mengambil kebaya?',
    a: 'Ya, untuk kenyamanan bersama ada jaminan saat pengambilan. Detailnya akan dijelaskan admin via WhatsApp.',
  },
  {
    q: 'Melayani sewa dari luar Kota Malang?',
    a: 'Kami melayani Malang dan sekitarnya. Untuk kebutuhan di luar area tersebut, silakan tanyakan ke admin.',
  },
];

/* Panduan ukuran (cm) — sesuaikan dengan ukuran asli koleksi */
ETHANIA.PANDUAN_UKURAN = {
  kolom: ['Ukuran', 'Lingkar Dada', 'Lingkar Pinggang', 'Panjang Lengan'],
  baris: [
    ['S', '84 – 88', '66 – 70', '55'],
    ['M', '88 – 92', '70 – 76', '56'],
    ['L', '92 – 98', '76 – 82', '57'],
    ['XL', '98 – 104', '82 – 88', '58'],
    ['XXL', '104 – 110', '88 – 94', '58'],
  ],
};
