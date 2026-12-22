/* ==========================================================================
   ETHANIA ERP — Kantor virtual AI Agent: data ruangan & agen (tanpa three.js)
   --------------------------------------------------------------------------
   Dipakai kantor 3D (scene.js) dan panel di halaman AI Agent (../agent.js).
   Satu agen = satu kelompok alat di worker/agent.js; Asisten (Nia) yang
   menerima perintah dan merangkum jawabannya.
   Koordinat: x ke kanan, z ke arah kamera; gedung 20 × 12 (x −10…10, z −6…6).
   ========================================================================== */

export const ROOMS = [
  { id: 'asisten', name: 'Meja Asisten', color: '#C9A45C', x: [-3, 4], z: [0, 6] },
  { id: 'pesanan', name: 'Pesanan & Jadwal', color: '#D98BA0', x: [-10, -2], z: [-6, 0] },
  { id: 'koleksi', name: 'Koleksi', color: '#7FB08A', x: [-2, 4], z: [-6, 0] },
  { id: 'keuangan', name: 'Keuangan', color: '#9B7CC4', x: [4, 10], z: [-6, 0] },
  { id: 'layanan', name: 'Layanan Pelanggan', color: '#3FB877', x: [4, 10], z: [0, 6] },
  { id: 'fitting', name: 'Ruang Fitting', color: '#8E2F48', x: [-10, -3], z: [0, 6] },
];

/* kepala: sanggul | mahkota | hijab | blangkon | headset | pita | cepol
   aksesori: selendang | meteran | kancing | kacamata
   home = kursi di belakang meja, spot = tempat mengambil data (lemari, papan, rak). Arah hadap dalam radian, 0 = ke kamera. */
export const AGENTS = [
  {
    id: 'asisten', nick: 'Nia', name: 'Asisten', room: 'asisten',
    role: 'Menerima perintah, membagi tugas ke tim, lalu merangkum jawabannya',
    tools: ['ringkasan'],
    kebaya: '#C9A45C', kain: '#5A2333', hair: '#2B2118', head: { kind: 'mahkota', color: '#E8C76A' }, acc: ['selendang'], sash: '#8E2F48',
    home: [0.5, 1.5], faceHome: 0,
    ask: 'Ringkas kondisi butik hari ini',
  },
  {
    id: 'pesanan', nick: 'Sekar', name: 'Pesanan', room: 'pesanan',
    role: 'Pesanan sewa, pembayaran, dan sisa tagihan',
    tools: ['cari_pesanan', 'buat_pesanan', 'catat_pembayaran'],
    kebaya: '#E08AA3', kain: '#4A2F27', hair: '#33241B', head: { kind: 'sanggul', color: '#F7C6D3' }, acc: [],
    home: [-4.4, -5.12], faceHome: 0, spot: [-3.3, -2.1], faceSpot: Math.PI / 2,
    ask: 'Siapa yang masih punya sisa tagihan?',
  },
  {
    id: 'jadwal', nick: 'Laras', name: 'Jadwal', room: 'pesanan',
    role: 'Jadwal fitting, ambil, kembali, dan ketersediaan tanggal',
    tools: ['jadwal', 'cek_ketersediaan'],
    kebaya: '#7FA3D1', kain: '#3B3F5C', hair: '#2B2118', head: { kind: 'hijab', color: '#F6EBD9' }, acc: [],
    home: [-8.2, -5.12], faceHome: 0, spot: [-8.9, -1.7], faceSpot: -Math.PI / 2,
    ask: 'Siapa saja yang ambil dan kembalikan kebaya minggu ini?',
  },
  {
    id: 'koleksi', nick: 'Ayu', name: 'Koleksi', room: 'koleksi',
    role: 'Katalog kebaya, unit yang tersedia, dan perawatan',
    tools: ['cari_kebaya', 'catat_kerusakan'],
    kebaya: '#7FB08A', kain: '#4B3A2A', hair: '#3A2A1C', head: { kind: 'cepol', color: '#FFFFFF' }, acc: ['meteran'],
    home: [1, -5.12], faceHome: 0, spot: [2.6, -2], faceSpot: Math.PI / 2,
    ask: 'Kebaya apa yang tersedia untuk wisuda tanggal 20 sampai 21 bulan depan?',
  },
  {
    id: 'keuangan', nick: 'Ratna', name: 'Keuangan', room: 'keuangan',
    role: 'Uang masuk, pengeluaran, dan laporan keuangan',
    tools: ['keuangan', 'catat_pengeluaran'],
    kebaya: '#9B7CC4', kain: '#3E2A45', hair: '#2A2420', head: { kind: 'pita', color: '#8E2F48' }, acc: ['kacamata'],
    home: [5.6, -5.12], faceHome: 0, spot: [5.4, -1.8], faceSpot: -Math.PI / 2,
    ask: 'Berapa uang masuk dan pengeluaran bulan ini?',
  },
  {
    id: 'berkas', nick: 'Bima', name: 'Berkas', room: 'keuangan',
    role: 'Membuat file laporan (CSV atau teks) untuk diunduh',
    tools: ['buat_file'],
    kebaya: '#34405A', kain: '#5B3F2A', hair: '#1F1A17', head: { kind: 'blangkon', color: '#6B4A2E' }, acc: ['kancing'],
    home: [8.5, -5.12], faceHome: 0, spot: [8.4, -1.1], faceSpot: Math.PI / 2,
    ask: 'Buat laporan keuangan bulan ini dalam file CSV',
  },
  {
    id: 'layanan', nick: 'Melati', name: 'Pelanggan & WhatsApp', room: 'layanan',
    role: 'Data pelanggan serta membaca dan mengirim chat WhatsApp',
    tools: ['cari_pelanggan', 'wa_'],
    kebaya: '#58C08A', kain: '#2F4A3C', hair: '#33261B', head: { kind: 'headset', color: '#FBF6EE' }, acc: [],
    home: [6.6, 2.38], faceHome: 0, spot: [8.4, 1.35], faceSpot: Math.PI,
    ask: 'Tampilkan chat WhatsApp terbaru dari pelanggan',
  },
];

/** Agen yang mengerjakan sebuah alat ('wa_' = semua alat WhatsApp). Alat tak dikenal dikerjakan Asisten. */
export function agentOf(tool) {
  const t = String(tool || '');
  return AGENTS.find((a) => a.tools.some((x) => (x.endsWith('_') ? t.startsWith(x) : x === t))) || AGENTS[0];
}
