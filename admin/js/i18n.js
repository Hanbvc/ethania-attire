/* ==========================================================================
   ETHANIA ERP — bahasa tampilan (Indonesia / English)
   Teks dashboard ditulis dalam bahasa Indonesia. Saat English dipilih,
   lapisan ini menerjemahkan teks yang tampil di layar (kamus + pola),
   termasuk teks yang muncul belakangan (tabel, dialog, toast, tooltip).
   Data yang diketik admin (nama, catatan, dll.) tidak ikut diterjemahkan.
   ========================================================================== */
(function () {
  'use strict';

  const KEY = 'ethania-erp-bahasa';
  // selalu English; tidak ada tombol pilihan bahasa
  let lang = 'en';
  try { localStorage.removeItem(KEY); } catch (e) { /* penyimpanan diblokir */ }

  /* ---------- kamus: teks utuh ----------
     Istilah bisnis penyewaan yang dipakai konsisten:
     Reserved · Ready for pickup · On rent · Overdue · Returned · Completed · Cancelled,
     check out (serahkan) / check in (terima kembali), down payment (DP), security deposit (jaminan uang),
     balance due (sisa), accounts receivable (sisa tagihan), utilisation, average order value. */
  const EN = {
    'WhatsApp AI Agent': 'AI Agent WhatsApp',
    'Tersambung': 'Connected',
    'Menghubungkan…': 'Connecting…',
    'Menunggu scan': 'Waiting for scan',
    'Belum tertaut': 'Not linked',
    'Server belum disiapkan': 'Server not set up',
    'Server tidak terjangkau': 'Server unreachable',
    'AI Agent membaca chat dan mengirim pesan dari nomor ini. Setiap pesan tetap butuh persetujuan admin.': 'The AI Agent reads chats and sends messages from this number. Every message still needs admin approval.',
    'Tutup QR': 'Close QR',
    'Lepas nomor': 'Unlink number',
    'Lepas nomor ini?': 'Unlink this number?',
    'QR untuk menautkan WhatsApp': 'QR code to link WhatsApp',
    'Buka WhatsApp di HP dengan nomor Ethania': 'Open WhatsApp on the phone with the Ethania number',
    'Ketuk Setelan, lalu Perangkat tertaut': 'Tap Settings, then Linked devices',
    'Ketuk Tautkan perangkat, lalu scan QR ini': 'Tap Link a device, then scan this QR code',
    'QR diperbarui otomatis. Jangan bagikan QR ini ke orang lain.': 'The QR code refreshes automatically. Do not share it with anyone.',
    'Menyiapkan QR…': 'Preparing QR code…',
    'Tautkan nomor WhatsApp Ethania supaya AI Agent bisa membaca chat dan mengirim pesan.': 'Link the Ethania WhatsApp number so the AI Agent can read chats and send messages.',
    'Hubungkan nomor': 'Link number',
    'Server WhatsApp di VPS belum disambungkan ke dashboard.': 'The WhatsApp server on the VPS is not connected to the dashboard yet.',
    'Server WhatsApp di VPS sedang tidak bisa dihubungi.': 'The WhatsApp server on the VPS cannot be reached right now.',
    'QR kedaluwarsa sebelum discan. Coba lagi.': 'The QR code expired before it was scanned. Try again.',
    'Server WhatsApp perlu diperbarui sebelum bisa menautkan nomor.': 'The WhatsApp server needs an update before a number can be linked.',
    'WhatsApp meminta verifikasi passkey yang belum didukung. Coba lagi dari HP.': 'WhatsApp asked for a passkey check that is not supported yet. Try again from the phone.',
    'Nomor gagal ditautkan. Coba lagi.': 'The number could not be linked. Try again.',
    'Nomor WhatsApp tertaut': 'WhatsApp number linked',
    'Nomor WhatsApp dilepas': 'WhatsApp number unlinked',
    'Memproses…': 'Processing…',
    'Coba lagi': 'Try again',
    'Hanya pemilik dan editor yang boleh mengatur WhatsApp.': 'Only owners and editors can manage WhatsApp.',
    'Hanya pemilik yang boleh melepas nomor WhatsApp.': 'Only the owner can unlink the WhatsApp number.',
    'Nomor WhatsApp yang diisi di sini bisa bertanya ke AI Agent lewat chat ke nomor Ethania atau tag di grup. Nomor lain tidak dibalas.': 'WhatsApp numbers entered here can ask the AI Agent by chatting the Ethania number or tagging it in a group. Other numbers get no reply.',
    'Nomor WhatsApp, mis. 0812…': 'WhatsApp number, e.g. 0812…',
    'Nomor WhatsApp disimpan': 'WhatsApp number saved',
    'Nomor WhatsApp': 'WhatsApp number',
    'Nomor WhatsApp tidak valid.': 'Invalid WhatsApp number.',
    'Nomor WhatsApp dihapus': 'WhatsApp number removed',
    'Nomor WhatsApp sudah dipakai akun lain.': 'That WhatsApp number is used by another account.',
    'Tautkan nomor di Pengaturan': 'Link a number in Settings',
    'Isi ANTHROPIC_API_KEY di server': 'Set ANTHROPIC_API_KEY on the server',
    'Login': 'Login',
    'Logout': 'Sign out',
    'Nama lengkap': 'Full name',
    'Email': 'Email',
    'Kata sandi': 'Password',
    'Kode pengaturan': 'Setup code',
    'Buat akun pemilik': 'Create owner account',
    'Buat akun': 'Create account',
    'Akun saya': 'My account',
    'Pengguna': 'Users',
    'Peran': 'Role',
    'Pemilik': 'Owner',
    'Tambah pengguna': 'Add user',
    'Ganti kata sandi': 'Change password',
    'Kata sandi saat ini': 'Current password',
    'Kata sandi baru': 'New password',
    'Reset sandi': 'Reset password',
    'Hapus pengguna': 'Delete user',
    'Pengguna ditambahkan': 'User added',
    'Pengguna dihapus': 'User deleted',
    'Peran diubah': 'Role updated',
    'Kata sandi diganti': 'Password changed',
    'Kata sandi direset': 'Password reset',
    'Tidak bisa terhubung ke server': 'Cannot reach the server',
    'Tidak bisa menjangkau server.': 'Cannot reach the server.',
    'Tidak bisa terhubung ke server. Periksa koneksi internet.': 'Cannot reach the server. Check your internet connection.',
    'Gagal masuk. Coba lagi.': 'Sign-in failed. Try again.',
    'Email atau kata sandi salah.': 'Incorrect email or password.',
    'Kode pengaturan salah.': 'Incorrect setup code.',
    'Akun pemilik sudah dibuat.': 'The owner account already exists.',
    'Terlalu banyak percobaan. Coba lagi dalam 15 menit.': 'Too many attempts. Try again in 15 minutes.',
    'Terlalu banyak percobaan. Coba lagi nanti.': 'Too many attempts. Try again later.',
    'Kata sandi minimal 8 karakter.': 'Password must be at least 8 characters.',
    'Email tidak valid.': 'Invalid email address.',
    'Username sudah dipakai.': 'This email is already registered.',
    'Kata sandi saat ini salah.': 'Current password is incorrect.',
    'Sesi berakhir. Muat ulang halaman lalu masuk lagi.': 'Session expired. Reload the page and sign in again.',
    'Akun ini hanya bisa melihat. Minta pemilik mengubah peran Anda menjadi Editor.': 'This account is view-only. Ask the owner to change your role to Editor.',
    'Data yang diubah sudah tidak ada. Muat ulang halaman.': 'The item you changed no longer exists. Reload the page.',
    'Data terlalu besar. Kecilkan ukuran foto.': 'Data too large. Use a smaller photo.',
    'Kata sandi baru untuk pengguna ini (minimal 8 karakter):': 'New password for this user (at least 8 characters):',
    // navigasi & kerangka
    'Ringkasan': 'Overview', 'Pesanan Sewa': 'Rental Orders', 'Kalender': 'Calendar', 'Inventaris': 'Inventory',
    'Perawatan': 'Maintenance', 'Pelanggan': 'Customers', 'Keuangan': 'Finance', 'Pengaturan': 'Settings',
    'Utama': 'Main', 'Operasional': 'Operations', 'Laporan': 'Reports', 'Butik': 'Store', 'Menu utama': 'Main menu',
    'Dashboard': 'Dashboard', 'Transaksi': 'Transactions', 'CRM': 'CRM', 'Admin Butik': 'Store Admin',
    'Lihat website': 'View website', 'Buka menu': 'Open menu', 'Tutup menu': 'Close menu', 'Ganti tema': 'Switch theme', 'Bahasa': 'Language', 'Tema': 'Theme',
    'Pencarian global': 'Global search', 'Cari pesanan, pelanggan…': 'Search orders, customers…', 'Cari pesanan, pelanggan, kebaya…': 'Search orders, customers, or kebayas…',
    'Pesanan Baru': 'New Order', 'Pesanan baru': 'New order', 'Transaksi baru': 'New transaction', 'Tutup': 'Close',
    'Persewaan Kebaya Premium': 'Premium Kebaya', 'Back Office · ERP': 'Back Office · ERP',
    'Memuat data…': 'Loading data…', 'Menghubungkan database': 'Connecting to the database',
    'Tersimpan online': 'Synced', 'Data tersimpan di database bersama dan langsung terlihat oleh semua admin.': 'Data is stored in the shared database and synced to all admins in real time.',
    'Hanya lihat': 'View only', 'Akun ini belum bisa mengubah data.': 'This account does not have edit permission yet.',
    'Mode lokal': 'Local mode', 'Data hanya tersimpan di browser ini.': 'Data is stored in this browser only.',
    'Tidak terhubung': 'Offline', 'Database tidak tersedia di tampilan ini.': 'The database is unavailable in this view.',
    'Database tidak tersedia di tampilan ini. Buka link ini lewat akun Claude yang diundang sebagai Editor untuk melihat dan mencatat data.': 'The database is unavailable in this view. Open this link with a Claude account that has been invited as an Editor to view and record data.',
    'Akun Anda hanya bisa melihat, sehingga data pesanan & pelanggan disembunyikan. Minta pemilik mengundang Anda sebagai Editor lewat menu Share.': 'Your account has view-only access, so order and customer data is hidden. Ask the owner to invite you as an Editor via the Share menu.',
    'Mode lokal: data hanya tersimpan di browser ini. Pakai link Artifact untuk berbagi dengan admin lain.': 'Local mode: data is stored in this browser only. Use the Artifact link to collaborate with other admins.',

    // mode demo
    'Demo': 'Demo', 'Keluar demo': 'Exit demo', 'Mode demo': 'Demo mode',
    'Coba dashboard dengan data contoh': 'Try the dashboard with sample data',
    'Data contoh. Perubahan tidak tersimpan ke database.': 'Sample data. Changes are not saved to the database.',
    'Mode demo: Anda melihat data contoh. Perubahan tidak tersimpan ke database.': 'Demo mode: you are viewing sample data. Changes are not saved to the database.',
    'Mode demo: dashboard memakai data contoh. Semua perubahan hanya tersimpan sementara di browser ini dan hilang saat keluar demo. Database asli tidak berubah.': 'Demo mode: the dashboard is running on sample data. Any changes are kept temporarily in this browser and discarded when you exit the demo. Your live database is not affected.',
    'Mode demo aktif · data contoh': 'Demo mode on · sample data',
    'Kembali ke data asli': 'Back to live data',

    // layar masuk
    'Menghubungkan ke database butik…': 'Connecting to the store database…',
    'Masuk untuk membuka dashboard': 'Sign in to access the dashboard', 'Akun ini belum punya akses': 'This account does not have access',
    'Data pesanan, pelanggan, dan keuangan butik hanya bisa dibuka oleh admin yang diundang.': 'Order, customer, and financial data is restricted to invited admins.',
    'Akun Claude Anda sudah masuk, tetapi belum diundang untuk mengelola dashboard ini.': 'You are signed in to Claude, but this account has not been invited to manage this dashboard.',
    'Masuk ke akun Claude': 'Sign in to Claude', 'Gunakan tombol': 'Use the', 'dari claude.ai di halaman ini, dengan akun pemilik atau akun admin yang diundang.': "button from claude.ai on this page with the owner's account or an invited admin account.",
    'Belum diundang?': 'Not invited yet?', 'Minta pemilik dashboard menambahkan email Anda sebagai': 'Ask the dashboard owner to add your email as an', 'lewat menu Share.': 'via the Share menu.',
    'Muat ulang halaman': 'Reload page', 'Foto koleksi, pesanan, dan semua data akan tampil.': 'Collection photos, orders, and all other data will load.',
    'Minta akses Editor': 'Request Editor access', 'Pemilik dashboard menambahkan email Anda sebagai': 'The dashboard owner adds your email as an',
    'Sudah punya akses di akun lain?': 'Have access on a different account?', 'Keluar, lalu masuk dengan akun yang diundang.': 'Sign out, then sign in with the invited account.',
    'Setelah akses diberikan, dashboard langsung terbuka.': 'The dashboard opens as soon as access is granted.',

    // status & istilah sewa
    'Booking': 'Reserved', 'Fitting': 'Fitting', 'Siap diambil': 'Ready for pickup', 'Disewa': 'On rent', 'Terlambat': 'Overdue',
    'Dikembalikan': 'Returned', 'Selesai': 'Completed', 'Batal': 'Cancelled', 'Dipesan': 'Reserved', 'Tersedia': 'Available',
    'Loyal': 'Loyal', 'Kembali': 'Returning', 'Baru': 'New', 'Telat': 'Late', 'terlambat': 'returned late', 'dikembalikan': 'returned',
    'Wisuda': 'Graduation', 'Lamaran': 'Engagement', 'Kondangan': 'Wedding guest',
    'WhatsApp': 'WhatsApp', 'Instagram': 'Instagram', 'TikTok': 'TikTok', 'Google Maps': 'Google Maps',
    'Website katalog': 'Website', 'Datang ke butik': 'Walk-in',
    'Tunai': 'Cash', 'Transfer': 'Bank transfer', 'QRIS': 'QRIS',
    'Sewa tempat': 'Rent', 'Gaji': 'Payroll', 'Laundry': 'Laundry', 'Perbaikan': 'Repairs', 'Marketing': 'Marketing',
    'Utilitas': 'Utilities', 'Perlengkapan': 'Supplies', 'Koleksi baru': 'New collection', 'Lainnya': 'Other',
    'Antre laundry': 'Laundry queue', 'Laundry / dry clean': 'Laundry / dry cleaning', 'Cek kualitas': 'Quality inspection',
    'Menunggu': 'Pending', 'Sedang disewa': 'On rent', 'Kosong': 'No items', 'Diarsipkan': 'Archived',
    'KTM (kartu mahasiswa)': 'KTM (student ID card)', 'KTP (kartu identitas)': 'KTP (national ID card)',
    'Uang jaminan': 'Security deposit', 'Uang jaminan (Rp)': 'Security deposit (Rp)', 'Jaminan': 'Collateral', 'Jaminan ditahan': 'Collateral held',
    'DP': 'Down payment', 'Lunas': 'Paid in full', 'Belum bayar': 'Unpaid', 'Sisa': 'Balance due', 'Rp': 'Rp',

    // umum
    'Semua': 'All', 'Semua acara': 'All occasions', 'Semua kebaya': 'All kebayas', 'Semua koleksi': 'All items',
    'Semua pesanan': 'All orders', 'Semua ukuran': 'All sizes', 'Semua warna': 'All colours', 'Semua data (JSON)': 'Full dataset (JSON)',
    'Edit': 'Edit', 'Ubah': 'Edit', 'Ubah data': 'Edit details', 'Ubah pesanan': 'Edit order', 'Detail': 'Details',
    'Simpan': 'Save', 'Simpan perubahan': 'Save changes', 'Simpan pesanan': 'Save order', 'Simpan pengeluaran': 'Save expense',
    'Simpan aturan': 'Save policies', 'Simpan & kunci unit': 'Save & block unit', 'Batalkan': 'Cancel order',
    'Hapus': 'Delete', 'Hapus?': 'Confirm delete?', 'Hapus permanen': 'Delete permanently', 'Hapus permanen?': 'Confirm permanent deletion?',
    'Hapus pesanan': 'Delete order', 'Hapus koleksi': 'Delete item', 'Hapus pengeluaran': 'Delete expense', 'Hapus foto': 'Remove photo',
    'Yakin batalkan?': 'Confirm cancellation?',
    'Berikutnya': 'Next', 'Sebelumnya': 'Previous', 'Grafik': 'Chart', 'Tabel': 'Table', 'Ekspor CSV': 'Export CSV',
    'Status': 'Status', 'Total': 'Total', 'Tanggal': 'Date', 'Jumlah': 'Amount', 'Jumlah (Rp)': 'Amount (Rp)', 'Kategori': 'Category',
    'Keterangan': 'Description', 'Deskripsi': 'Description', 'Catatan': 'Notes', 'Kode': 'SKU', 'Label': 'Label', 'Nama': 'Name',
    'Metode': 'Method', 'Metode bayar': 'Payment method', 'Periode': 'Period', 'Bulan': 'Month', 'Porsi': 'Share',
    'Rata-rata': 'Avg.', 'Tertinggi': 'Peak', 'Kontak': 'Contact', 'Profil': 'Profile', 'Segmen': 'Segment',
    'Masuk': 'Inflow', 'Keluar': 'Outflow', 'Hari ini': 'Today', 'hari ini': 'today', 'besok': 'tomorrow', 'kemarin': 'yesterday',
    '(opsional)': '(optional)', '(contoh)': '(example)', '(pisahkan dengan koma)': '(comma-separated)',
    'unit': 'units', 'pelanggan': 'customers', 'pesanan': 'orders', 'tiket': 'tickets', 'kebaya disewa': 'kebayas rented',
    'Ketik': 'Type', 'untuk mengonfirmasi': 'to confirm', 'dari total': 'of total',
    'belum ada pembanding': 'no prior-period data', 'tepat waktu': 'on time', 'estimasi selesai': 'est. completion',
    'laundry & cek kualitas': 'laundry & quality inspection', 'pembayaran dicatat di detail pesanan': 'record payments in the order details',
    'hari yang sama': 'same day', 'perhatian: butik tutup hari Minggu': 'note: the store is closed on Sundays',
    'semua unit terisi': 'all units are booked', 'Tidak ada alternatif sewarna yang kosong. Coba tanggal lain.': 'No alternatives are available in the same colour family. Please try different dates.',
    '/ hari': '/ day', '/ pelanggan': '/ customer', 'margin': 'margin',

    // ringkasan
    'Pendapatan': 'Revenue', 'Pendapatan sewa': 'Rental revenue', 'Pendapatan per acara': 'Revenue by occasion',
    'Pendapatan vs pengeluaran': 'Revenue vs. expenses', 'Pendapatan vs pengeluaran per bulan': 'Monthly revenue vs. expenses',
    'Pengeluaran': 'Expenses', 'Pengeluaran per kategori': 'Expenses by category', 'Pengeluaran terbaru': 'Recent expenses',
    'Laba bersih': 'Net profit', 'Nilai rata-rata': 'Average order value', 'Rata-rata nilai sewa': 'Average order value',
    'Pelanggan baru': 'New customers', 'Utilisasi koleksi': 'Inventory utilisation', 'Operasional hari ini': "Today's operations",
    'Pengambilan': 'Pickups', 'Pengembalian': 'Returns', 'Tidak ada pengembalian': 'No returns scheduled',
    'Tidak ada pengambilan': 'No pickups scheduled', 'Tidak ada jadwal fitting': 'No fittings scheduled',
    'Fitting terjadwal': 'Scheduled fittings', 'Siap diambil hari ini': 'Ready for pickup today', 'Tindak lanjut': 'Follow up',
    'Kanal pemesanan': 'Sales channels', 'Dari mana pesanan datang': 'Order sources',
    'Dari WhatsApp, Instagram, website & butik': 'WhatsApp, Instagram, website, and walk-in',
    'Warna paling dicari': 'Top colour families', 'Kebaya terlaris': 'Best sellers',
    'Paling sering disewa pada periode ini': 'Most rented in this period', 'Jumlah kebaya disewa per keluarga warna': 'Rentals by colour family',
    'Per bulan': 'Monthly', 'Per minggu': 'Weekly', 'Per hari': 'Daily',
    'berdasarkan tanggal pengambilan kebaya': 'by pickup date', 'pendapatan dicatat saat kebaya diambil': 'revenue recognised at pickup',
    'semua angka di bawah mengikuti periode ini': 'all figures below reflect this period', 'Semua angka di bawah mengikuti periode ini': 'All figures below reflect this period', 'Semua angka di halaman ini mengikuti periode ini': 'All figures on this page follow this period', 'termasuk pesanan terjadwal': 'including scheduled orders',
    'Kebaya disewa': 'Kebayas rented', 'Pesanan terbaru': 'Recent orders', 'Sisa tagihan': 'Balance due',
    'Tagihan belum lunas': 'Outstanding receivables', 'Sisa tagihan pelanggan': 'Accounts receivable', 'Kembali terlambat': 'Late returns',
    'target promo & kerja sama': 'targets for promotions & partnerships', 'sewa wisuda': 'graduation rentals', 'Asal kampus (wisuda)': 'Top campuses (graduation)',
    'Repeat customer': 'Repeat customers', 'Semua beres untuk hari ini ✨': 'All clear for today ✨',

    // pesanan
    'Pesanan': 'Orders', 'Pesanan sewa': 'Rental order', 'Status pesanan': 'Order status', 'Cari pesanan': 'Search orders',
    'No. pesanan, nama, kebaya…': 'Order no., name, or kebaya…', 'Filter acara': 'Filter by occasion', 'Filter kebaya': 'Filter by kebaya',
    'Filter ukuran': 'Filter by size', 'Filter warna': 'Filter by colour', 'Filter status koleksi': 'Filter by item status',
    'Kebaya & acara': 'Kebaya & occasion', 'Jadwal sewa': 'Rental period', 'Pilih semua di halaman ini': 'Select all on this page',
    'Ketuk pesanan untuk memilih': 'Tap orders to select them', 'pesanan dipilih': 'selected',
    // tampilan minimal
    'Belum ada data.': 'No data yet.', 'Tidak ada hasil.': 'No results.', 'Belum cukup data.': 'Not enough data yet.',
    'Tidak ada yang tersedia.': 'Nothing available.', 'Belum ada pelanggan.': 'No customers yet.', 'Cari…': 'Search…',
    'Cari tanggal': 'Find a date', 'Libur': 'Closed', 'Dibatalkan': 'Cancelled', 's.d. 18.00': 'by 6 PM', 'Aktif': 'Active',
    '0 dipilih': '0 selected',
    'Pesanan, jadwal, dan riwayatnya hilang dari semua menu dan kalender.': 'The order, its schedule, and its history will be removed from all modules and the calendar.',
    'Data pelanggan tetap tersimpan.': 'Customer records will be retained.',
    'Tindakan ini tidak bisa dibatalkan. Unduh cadangan di Pengaturan bila perlu.': 'This action cannot be undone. Download a backup from Settings if needed.',
    'Tindakan ini tidak bisa dibatalkan dari dashboard.': 'This action cannot be undone from the dashboard.',
    'Yakin menghapus pesanan ini?': 'Delete this order?',
    'Tidak ada pesanan yang cocok dengan filter ini.': 'No orders match the current filters.',
    'Belum ada pesanan. Klik “Pesanan baru” untuk mencatat yang pertama.': 'No orders yet. Click “New order” to create your first order.',

    // form pesanan
    'Nama pelanggan': 'Customer name', 'Nama lengkap': 'Full name',
    'No. WhatsApp': 'WhatsApp number', 'Kampus / domisili': 'Campus / city', 'Kebaya & jadwal': 'Kebaya & schedule', 'Kebaya': 'Kebaya',
    'Ukuran': 'Size', 'Acara': 'Occasion', 'Tanggal fitting': 'Fitting date', 'Tanggal ambil': 'Pickup date',
    'Tanggal dikembalikan': 'Return date', 'Pembayaran & jaminan': 'Payment & collateral', 'Pembayaran awal': 'Initial payment',
    'Jaminan & catatan': 'Collateral & notes', 'Pembayaran': 'Payments', 'Kanal': 'Channel', 'Dibayar lunas': 'Paid in full',
    'DP dibayar sekarang': 'Down payment collected now', 'Belum ada pembayaran': 'No payment collected',
    'Pilih tanggal ambil untuk cek ketersediaan unit.': 'Select a pickup date to check unit availability.',
    'Tanggal ambil sudah lewat': 'Pickup date is in the past', 'Tanggal dikembalikan sebelum tanggal ambil': 'Return date is before the pickup date',
    'Tanggal fitting setelah tanggal ambil': 'Fitting date is after the pickup date', 'Tanggal fitting sudah lewat': 'Fitting date is in the past',
    'Lengkapi nama, nomor WhatsApp, tanggal ambil & tanggal dikembalikan': 'Please complete the name, WhatsApp number, pickup date, and return date.',
    'Nama, no. WA, kampus…': 'Name, WhatsApp number, campus…', 'mis. Universitas Brawijaya': 'e.g. Universitas Brawijaya',
    'mis. minta dipendekkan 2 cm': 'e.g. hem shortened by 2 cm',

    // detail pesanan
    'Alur sewa': 'Rental timeline', 'Kebaya diambil': 'Checked out', 'Selesai & siap disewa': 'Completed & available',
    'belum dijadwalkan': 'not scheduled', 'Tandai sudah fitting': 'Mark fitting complete', 'Serahkan kebaya': 'Check out kebaya',
    'Terima pengembalian': 'Check in return', 'Selesai perawatan': 'Complete maintenance', 'Catat pembayaran': 'Record payment',
    'Jumlah diterima': 'Amount received', 'Total sewa': 'Rental total', 'Sudah dibayar': 'Amount paid',
    'Klik untuk mencatat pembayaran': 'Click to record a payment', 'Salin pesan WA': 'Copy WhatsApp message',
    'Ingatkan fitting': 'Send fitting reminder', 'Kabari siap diambil': 'Send pickup notice', 'Ingatkan pengembalian': 'Send return reminder',
    'Tagih pengembalian': 'Follow up on return', 'Kirim terima kasih': 'Send thank-you note', 'Riwayat': 'Activity log', 'Riwayat sewa': 'Rental history',
    'Pesanan ini dibatalkan. Unit kebaya sudah dilepas dari kalender.': 'This order has been cancelled. The kebaya unit has been released from the calendar.',
    'Termasuk dalam paket': 'Package includes', 'Paket': 'Package', 'Ada kerusakan': 'Report damage', 'Pesanan dibuat': 'Order created',
    'Pesanan diubah': 'Order updated', 'Fitting selesai': 'Fitting completed', 'Kebaya diserahkan': 'Kebaya checked out',
    'Pesanan dibatalkan': 'Order cancelled', 'Sudah diambil': 'Checked out',

    // kalender
    'Jadwal per unit': 'Unit schedule', 'Jadwal': 'Schedule', 'Ketersediaan unit': 'Unit availability',
    'Maju satu minggu': 'Next week', 'Mundur satu minggu': 'Previous week',
    'Klik slot kosong untuk membuat pesanan pada tanggal itu': 'Click an open slot to create an order for that date',
    'klik jadwal untuk detail': 'click a booking to view details', 'Cari kebaya': 'Find a kebaya',
    'Klik nama model untuk melihat tiap ukuran': 'Click a model to see each size', 'angka = unit terisi': 'numbers = units booked',
    'klik slot kosong untuk membuat pesanan': 'click an open slot to create an order',
    'Tampilkan semua': 'Show all', 'Sembunyikan semua': 'Hide all',
    'Cari berdasarkan tanggal': 'Search by date', 'Tanggal yang dicari': 'Date to search', 'Cari': 'Search', 'Reset': 'Clear',
    'Lihat unit yang kosong pada tanggal tertentu, lalu buat pesanan langsung.': 'See which units are available on a specific date and create an order right away.',
    'Bulan sebelumnya': 'Previous month', 'Bulan berikutnya': 'Next month', 'Bulan ini': 'This month',
    'butik tutup hari Minggu': 'The store is closed on Sundays', 'Tersedia per model': 'Available by model',
    'Tanggal sudah lewat, hanya untuk melihat riwayat.': 'This date is in the past (view only).',
    'Ketuk ukuran untuk membuat pesanan dengan tanggal ambil ini.': 'Tap a size to create an order with this pickup date.',
    'Tidak ada unit yang kosong pada tanggal ini.': 'No units are available on this date.',
    // 1 koleksi = 1 pcs, all size (disesuaikan saat fitting)
    '(all size, disesuaikan saat fitting)': '(all size, adjusted at fitting)', 'Satu baris = satu koleksi': 'One row = one item',
    'Belum ada koleksi aktif. Tambahkan koleksi di Inventaris dulu.': 'No active items yet. Add an item in Inventory first.',
    'Koleksi tersedia': 'Available items', 'Kanal teratas': 'Top channel', 'Paling dicari': 'Most wanted', 'Permintaan tinggi — pertimbangkan menambah koleksi serupa.': 'High demand — consider adding a similar item.',
    'Tidak ada koleksi lain yang kosong. Coba tanggal lain.': 'No other items are available. Please try different dates.',
    'Disewa hari ini': 'On rent today', 'Perawatan hari ini': 'In maintenance today',
    'Ukuran belum diatur': 'Size not set', 'ukuran belum diatur': 'size not set', 'belum diatur': 'not set',
    'Ukuran koleksi ini belum diatur': 'This item has no size set',
    'Atur ukurannya di Inventaris lewat tombol Edit atau Atur ukuran.': 'Set its size in Inventory via Edit or Set sizes.',
    'Ukuran koleksi ini belum diatur. Atur dulu di Inventaris.': 'This item has no size yet. Set it in Inventory first.',
    'Belum ada koleksi dengan ukuran. Atur ukuran di Inventaris dulu.': 'No items have a size yet. Set sizes in Inventory first.',
    'koleksi sedang tidak tersedia': 'item unavailable', 'Satu baris = satu koleksi (1 ukuran, 1 pcs)': 'One row = one item (1 size, 1 piece)',
    'Tidak ada koleksi dengan filter ini.': 'No items match the current filters.', 'Tersedia per ukuran': 'Available by size',
    'Ketuk koleksi untuk membuat pesanan dengan tanggal ambil ini.': 'Tap an item to create an order with this pickup date.',
    'Tidak ada koleksi yang kosong pada tanggal ini.': 'No items are available on this date.',
    'Setiap koleksi hanya 1 ukuran dan 1 pcs. Pilih ukurannya supaya koleksi bisa dipesan.': 'Each item comes in exactly 1 size and 1 piece. Choose its size so it can be booked.',
    'Setiap koleksi hanya 1 ukuran dan 1 pcs.': 'Each item comes in exactly 1 size and 1 piece.',
    'Ukuran belum diatur. Setiap koleksi hanya 1 ukuran dan 1 pcs.': 'Size not set. Each item comes in exactly 1 size and 1 piece.',
    'Setiap koleksi hanya 1 ukuran dan 1 pcs. Pilih ukuran sesuai kebaya fisiknya.': 'Each item comes in exactly 1 size and 1 piece. Select the size that matches the physical kebaya.',
    'Atur ukuran': 'Set sizes', 'Atur ukuran koleksi': 'Set item sizes', 'Simpan ukuran': 'Save sizes', 'Ukuran koleksi': 'Item size',
    'Pilih ukuran koleksi': 'Select the item size', 'Tidak ada ukuran yang berubah': 'No size changes to save', 'Belum ada koleksi aktif': 'No active items',
    'pcs · 1 ukuran per koleksi': 'pcs · 1 size per item', 'Koleksi per ukuran:': 'Items per size:', '1 pcs': '1 piece',

    // inventaris
    'Koleksi kebaya': 'Kebaya collection', 'Katalog kebaya': 'Kebaya catalogue', 'Tambah koleksi': 'Add item',
    'Koleksi aktif': 'Active items', 'Total koleksi': 'Total inventory', 'Status koleksi': 'Inventory status',
    'Keluarga warna': 'Colour family', 'Warna': 'Colour', 'Bahan': 'Fabric', 'Pesan': 'Book', 'Koleksi': 'Item',
    'Stok per ukuran': 'Stock by size', 'Ukuran / unit': 'Size / units', 'Permintaan per ukuran': 'Demand by size',
    'Rekomendasi stok': 'Stock recommendations', 'Tersedia hari ini': 'Available today', 'Disewa / siap diambil': 'On rent / ready for pickup',
    'Unit dalam perawatan': 'Units in maintenance', 'ukuran': 'size', 'Nama koleksi': 'Item name', 'Cari nama atau kode…': 'Search by name or SKU…',
    'Aktif — bisa dipesan & tampil di kalender': 'Active — available for booking and shown on the calendar',
    'Arsipkan model yang tidak lagi disewakan. Riwayat pesanannya tetap tersimpan.': 'Archive models that are no longer offered. Their order history is retained.',
    'Belum ada koleksi yang diarsipkan.': 'No archived items.', 'Unggah foto': 'Upload photo', 'Ilustrasi': 'Illustration',
    'Nuansa (Style Finder)': 'Style mood (Style Finder)', 'Isi nama koleksi': 'Please enter an item name', 'Kembali ke edit': 'Back to edit',
    'Koleksi ini belum bisa dihapus': 'This item cannot be deleted yet', 'Koleksi ini belum pernah dipesan.': 'This item has never been booked.',
    'Koleksi hilang dari Inventaris, kalender, dan form pesanan.': 'The item will be removed from Inventory, the calendar, and the order form.',
    'Koleksi ini berasal dari katalog website dan tetap tampil di website publik sampai katalognya diperbarui.': 'This item comes from the website catalogueue and will remain on the public website until the catalogue is updated.',
    'mis. Brokat Prancis dengan payet halus': 'e.g. French brocade with fine sequins', 'mis. Rose Gold': 'e.g. Rose Gold', 'mis. Rose Gold Glam': 'e.g. Rose Gold Glam',
    'Biru': 'Blue', 'Merah': 'Red', 'Hijau': 'Green', 'Kuning': 'Yellow', 'Ungu': 'Purple', 'Putih': 'White', 'Hitam': 'Black', 'Coklat': 'Brown', 'Abu-abu': 'Grey',

    // perawatan
    'Perawatan & perbaikan': 'Maintenance & repairs', 'Laundry & perbaikan': 'Laundry & repairs', 'Perbaikan aktif': 'Open repairs',
    'Catat kerusakan': 'Log damage', 'Kerusakan': 'Damage', 'Tulis kerusakannya': 'Please describe the damage', 'Mulai laundry': 'Start laundry',
    'Selesai perbaikan': 'Complete repair', 'Perkiraan biaya (Rp)': 'Estimated cost (Rp)', 'Perkiraan selesai': 'Estimated completion',
    'Koleksi · ukuran': 'Item · size', 'mis. Payet lepas di lengan kiri': 'e.g. Loose sequins on the left sleeve',
    'Unit dikunci di kalender sampai perbaikan ditandai selesai. Biaya otomatis masuk pengeluaran saat selesai.': 'The unit remains blocked on the calendar until the repair is marked complete. The repair cost is posted to expenses automatically on completion.',
    'Biaya laundry & perbaikan': 'Laundry & repair costs', 'Perbaikan lewat estimasi': 'Repair overdue',
    'Tidak ada kebaya di tahap ini': 'No kebayas at this stage', 'Belum ada perbaikan': 'No repairs',
    'Siap disewa': 'Available',

    // pelanggan
    'Cari pelanggan': 'Search customers', 'Segmen pelanggan': 'Customer segments', 'Total pelanggan': 'Total customers',
    'Pelanggan sejak': 'Customer since', 'Total belanja': 'Lifetime value', 'Acara favorit': 'Top occasion', 'Acara terakhir': 'Most recent occasion',
    'Berdasarkan jumlah sewa': 'Based on rental frequency', 'Asal': 'Location', 'Sewa': 'Rentals',

    // keuangan
    'Catat pengeluaran': 'Record expense', 'Sewa tempat, gaji, laundry, perbaikan, dan lainnya': 'Rent, payroll, laundry, repairs, and other costs',
    'Isi tanggal dan jumlah': 'Please enter a date and amount',

    // pengaturan
    'Aturan sewa': 'Rental policies', 'Dipakai untuk pesanan baru, denda, dan jadwal laundry': 'Applied to new orders, late fees, and laundry scheduling',
    'DP minimal (% dari harga)': 'Minimum down payment (% of price)', 'Denda keterlambatan': 'Late fee', 'Denda keterlambatan per hari (Rp)': 'Late fee per day (Rp)',
    'Lama laundry setelah kembali (hari)': 'Laundry turnaround after return (days)', 'Akses & penyimpanan': 'Access & storage',
    'Cadangan data': 'Data backup', 'Unduh salinan minimal sebulan sekali': 'Download a backup at least once a month',
    'Pesanan (CSV)': 'Orders (CSV)', 'Katalog (JSON)': 'Catalogue (JSON)',
    'Tambah model, ubah harga, stok, atau arsipkan koleksi lewat tombol Tambah koleksi dan Edit di Inventaris. Perubahan belum otomatis tampil di website publik. Unduh katalog di bawah, atau minta Claude menyalinnya ke katalog website.': 'Add models, update pricing and stock, or archive items using the Add item and Edit buttons in Inventory. Changes are not published to the public website automatically. Download the catalogue below, or ask Claude to sync it to the website catalogue.',

    // notifikasi (toast) & pesan galat
    'Gagal menyimpan': 'Unable to save', 'Unduhan tidak tersedia di tampilan ini': 'Downloads are unavailable in this view',
    'Berkas gagal disiapkan': 'The file could not be generated', 'Tidak ada pesanan untuk diekspor': 'No orders to export',
    'Pesanan tidak ditemukan': 'Order not found', 'Isi jumlah pembayaran': 'Please enter the payment amount',
    'Isi pesan WhatsApp disalin': 'WhatsApp message copied', 'Browser menolak akses clipboard': 'Clipboard access was blocked by the browser',
    'Belum ada unit di stok. Atur stok di Inventaris dulu.': 'No units in stock. Set up stock in Inventory first.',
    'Seret berkas gambar (JPG atau PNG)': 'Drop an image file (JPG or PNG)', 'Pilih berkas gambar (JPG atau PNG).': 'Select an image file (JPG or PNG).',
    'Pilih minimal satu acara': 'Select at least one occasion', 'Tanggal itu sudah lewat untuk pesanan baru': 'New orders cannot start on a past date',
    'Aturan sewa disimpan': 'Rental policies saved', 'Data pelanggan disimpan': 'Customer details saved', 'Kerusakan dicatat': 'Damage logged',
    'unit dikunci': 'unit blocked', 'Pengeluaran dihapus': 'Expense deleted', 'Kebaya dikembalikan': 'Kebaya checked in',
    'Kebaya diterima': 'Kebaya checked in', 'masuk antre laundry': 'added to the laundry queue',
    'Kode hanya boleh huruf, angka, dan tanda minus (mis. EA-15)': 'SKUs may contain only letters, numbers, and hyphens (e.g. EA-15)',
    'Isi harga sewa': 'Please enter the rental price', 'Isi stok minimal satu ukuran, atau arsipkan koleksi ini': 'Add stock for at least one size, or archive this item',
    'Ganti foto': 'Replace photo', 'Menyiapkan foto…': 'Processing photo…', 'Kebaya baru': 'New kebaya', 'lihat jadwal': 'view schedule',
    'Foto terlalu detail untuk disimpan. Coba foto lain atau potong dulu.': 'This photo is too large to save. Try a different photo or crop it first.',
    'Kebaya ini sudah terisi pada tanggal itu. Pilih tanggal lain.': 'This kebaya is already booked for those dates. Please choose another date.',
    'Database penuh. Hapus data lama yang tidak diperlukan.': 'Database storage is full. Delete outdated records you no longer need.',
    'Terlalu banyak perubahan sekaligus. Tunggu sebentar lalu coba lagi.': 'Too many changes at once. Please wait a moment and try again.',
    'Perubahan ditolak. Pastikan akun Anda diundang sebagai Editor.': 'Change rejected. Make sure your account has been invited as an Editor.',
    'Akun ini hanya bisa melihat. Minta pemilik mengundang Anda sebagai Editor.': 'This account has view-only access. Ask the owner to invite you as an Editor.',
    'Gagal menyimpan. Periksa koneksi internet lalu coba lagi.': 'Unable to save. Check your internet connection and try again.',
    'Data tersimpan di database bersama Artifact ini dan langsung terlihat oleh semua admin.': "Data is stored in this Artifact's shared database and synced to all admins in real time.",
    'Database tidak tersedia di tampilan ini. Buka link lewat akun Claude yang diundang sebagai Editor.': 'The database is unavailable in this view. Open the link with a Claude account that has been invited as an Editor.',
    'pemilik': 'Owner', 'editor': 'Editor', 'hanya lihat': 'View only',
    'Akun Anda saat ini hanya bisa melihat data. Kalau Anda diundang sebagai Editor, minta pemilik mematikan "Anyone with the link" di menu Share, lalu muat ulang halaman. Selama link publik aktif, Editor dari luar organisasi hanya bisa melihat.': 'Your account can currently only view data. If you were invited as an Editor, ask the owner to turn off "Anyone with the link" in the Share menu, then reload the page. While the public link is on, Editors from outside the organization can only view.',
    'Admin yang diundang lewat email sebagai': 'Admins invited by email as',
    'bisa melihat dan mengubah semua data, sama persis dengan pemilik. Syaratnya, "Anyone with the link" di menu Share dimatikan: selama link publik aktif, akun dari luar organisasi Anda, termasuk Editor undangan email, hanya bisa melihat.': 'can view and edit all data, exactly like the owner. This requires "Anyone with the link" to be turned off in the Share menu: while the public link is on, accounts from outside your organization, including email-invited Editors, can only view.',
    'Siapa pun yang membuka link dashboard ini dan sudah masuk ke akun Claude bisa melihat dan mengubah semua data, sama persis dengan pemilik. Bagikan link hanya ke admin butik, dan unduh cadangan secara rutin.': 'Anyone who opens this dashboard link while signed in to a Claude account can view and edit all data, exactly like the owner. Share the link only with store admins, and download backups regularly.',
    'Akun Anda hanya bisa melihat data. Buka dashboard lewat link yang dibagikan pemilik (bukan undangan lihat saja) supaya bisa mengubah data.': 'Your account can only view data. Open the dashboard via the link shared by the owner (not a view-only invite) to edit data.',
    'Admin lain perlu akun Claude. Undang lewat menu': 'Other admins need a Claude account. Invite them via the',
    'di halaman ini dengan akses': 'menu on this page with', 'Editor': 'Editor',
    '. Editor bisa melihat dan mengubah semua data, sama persis dengan pemilik. Akun lain, termasuk yang membuka lewat link publik, tidak bisa membaca data.': ' access. Editors can view and edit all data, exactly like the owner. Other accounts, including anyone opening the public link, cannot read the data.',
    'Editor bisa melihat dan mengubah semua data, sama persis dengan pemilik. Akun lain, termasuk yang membuka lewat link publik, tidak bisa membaca data.': 'access. Editors can view and edit all data, exactly like the owner. Other accounts, including anyone opening the public link, cannot read the data.',

    // keadaan kosong
    'Belum ada pesanan.': 'No orders yet.', 'Belum ada kebaya yang disewa pada periode ini.': 'No rentals in this period.',
    'Tidak ada unit dengan filter ini.': 'No units match the current filters.', 'Stok kosong': 'Out of stock', 'Belum ada unit di stok': 'No units in stock',
    'Tidak ada kebaya yang cocok.': 'No matching kebayas.', 'Semua tagihan sudah lunas.': 'No outstanding receivables.',
    'Belum ada pengeluaran tercatat.': 'No expenses recorded.', 'Belum ada sewa.': 'No rentals yet.',
    'Acara & model': 'Occasion & model', 'Harga sewa': 'Rental price',
    // AI Agent
    'Tanya data butik, minta laporan, atau suruh mencatat pesanan. Setiap perubahan menunggu persetujuanmu.': 'Ask about the boutique, request reports, or have it record orders. Every change waits for your approval.',
    'Percakapan baru': 'New chat', 'Kirim': 'Send', 'Tulis pertanyaan atau perintah…': 'Ask a question or give an instruction…',
    'Apa yang bisa dibantu hari ini?': 'How can I help today?',
    'Ringkas kondisi butik hari ini': "Summarise today's boutique status",
    'Siapa saja yang ambil & kembalikan kebaya minggu ini?': 'Who is picking up or returning kebayas this week?',
    'Kebaya apa yang tersedia untuk wisuda tanggal 20–21 bulan depan?': 'Which kebayas are free for a graduation on the 20th–21st next month?',
    'Siapa yang masih punya sisa tagihan?': 'Who still has an outstanding balance?',
    'Buat laporan keuangan bulan ini dalam file CSV': "Create this month's finance report as a CSV file",
    'Memeriksa…': 'Checking…', 'Claude aktif': 'Claude active', 'Claude belum aktif': 'Claude not set up', 'Tidak terhubung': 'Offline',
    'WhatsApp tersambung': 'WhatsApp connected', 'WhatsApp belum tersambung': 'WhatsApp not connected',
    'Berpikir…': 'Thinking…', 'Melanjutkan…': 'Continuing…', 'Membaca data dashboard…': 'Reading dashboard data…',
    'Menunggu persetujuan': 'Awaiting approval', 'Setujui': 'Approve', 'Tolak': 'Decline', 'Disetujui': 'Approved', 'Ditolak': 'Declined',
    'Berhasil': 'Done', 'Gagal': 'Failed', 'Unduh lagi': 'Download again',
    'Membaca ringkasan bisnis': 'Reading overview', 'Mencari pesanan': 'Searching orders', 'Membaca jadwal': 'Reading schedule',
    'Mengecek ketersediaan': 'Checking availability', 'Membaca koleksi kebaya': 'Reading collection', 'Mencari pelanggan': 'Searching customers',
    'Membaca laporan keuangan': 'Reading finance report', 'Membaca WhatsApp': 'Reading WhatsApp',
    'Tambah pesanan sewa': 'Add rental order', 'Catat pembayaran': 'Record payment', 'Catat pengeluaran': 'Record expense',
    'Catat kerusakan': 'Record damage', 'Buat file': 'Create file', 'Kirim pesan WhatsApp': 'Send WhatsApp message',
    'Terkirim': 'Sent', 'Kepada': 'To', 'Jadwal': 'Schedule', 'Pembayaran': 'Payment', 'Kanal': 'Channel', 'Nama file': 'File name', 'Jenis': 'Type', 'Estimasi selesai': 'Estimated done', 'Masalah': 'Issue',
    // AI Agent: kantor virtual
    'Menyiapkan butik…': 'Setting up the boutique…',
    'Kantor virtual gagal dimuat. Command Center tetap bisa dipakai.': 'The virtual office could not load. The Command Center still works.',
    'Tampilan 3D tidak tersedia di perangkat ini. Command Center tetap bisa dipakai.': '3D view is not available on this device. The Command Center still works.',
    'Ruangan': 'Rooms', 'Ruang': 'Room', 'Seluruh butik': 'Whole boutique', 'Agen aktif': 'Agents active', 'Tugas berjalan': 'Tasks running', 'Tugas': 'Tasks',
    'AI Agent belum aktif: ANTHROPIC_API_KEY belum diisi di server': 'AI Agent is not set up: ANTHROPIC_API_KEY is missing on the server', 'Tidak terhubung ke server': 'Cannot reach the server',
    'Butik siap menerima perintah': 'The boutique is ready for your command', 'Setiap perubahan menunggu persetujuanmu.': 'Every change waits for your approval.',
    'Tim sedang mengerjakan…': 'The team is on it…', 'Percakapan': 'Conversation', 'Meja Asisten': 'Assistant\'s desk', 'Pesanan & Jadwal': 'Orders & Schedule',
    'Layanan Pelanggan': 'Customer Care', 'Ruang Fitting': 'Fitting Room', 'Asisten': 'Assistant', 'Berkas': 'Files', 'Pelanggan & WhatsApp': 'Customers & WhatsApp',
    'Menerima perintah, membagi tugas ke tim, lalu merangkum jawabannya': 'Takes your command, hands tasks to the team, then sums up the answer',
    'Pesanan sewa, pembayaran, jadwal, dan ketersediaan tanggal': 'Rental orders, payments, schedule, and date availability',
    'Katalog kebaya, unit yang tersedia, dan perawatan': 'Kebaya catalogue, available units, and care',
    'Uang masuk, pengeluaran, dan file laporan untuk diunduh': 'Money in, expenses, and report files to download', 'Keuangan & Laporan': 'Finance & Reports',
    'Data pelanggan serta membaca dan mengirim chat WhatsApp': 'Customer records, plus reading and sending WhatsApp chats',
    'Siapa saja yang ambil dan kembalikan kebaya minggu ini?': 'Who is picking up or returning kebayas this week?',
    'Kebaya apa yang tersedia untuk wisuda tanggal 20 sampai 21 bulan depan?': 'Which kebayas are free for a graduation on the 20th to 21st next month?',
    'Berapa uang masuk dan pengeluaran bulan ini?': 'How much came in and went out this month?',
    'Tampilkan chat WhatsApp terbaru dari pelanggan': 'Show the latest WhatsApp chats from customers', 'siaga': 'ready', 'berjalan': 'walking', 'bekerja': 'working',
    'tanpa akses': 'no access', 'nonaktif': 'inactive', 'Menyeduh teh melati': 'Brewing jasmine tea', 'Merapikan tirai fitting': 'Tidying the fitting curtain', 
    'Ngaca sebentar': 'Quick mirror check', 'Regangkan badan': 'Stretching', 'Lihat papan butik': 'Checking the board', 'Mengemas pesanan': 'Wrapping an order',
    'Merapikan manekin': 'Tidying the mannequin', 'Menata bunga': 'Arranging flowers', 'Ngobrol sebentar': 'Quick chat',
    'Siap menerima perintah': 'Ready for your command', 'Saya belum aktif': 'I\'m not active yet',
    'Maaf, data saya terkunci untuk Anda': 'Sorry, my data is locked for you', 'Jawaban siap': 'Answer ready', 'Maaf, gagal menjawab': 'Sorry, that failed',
    'Gagal menjawab': 'Could not answer', 'Memikirkan perintah…': 'Thinking it over…',
  };

  /* ---------- pola: teks yang memuat angka / nama ---------- */
  const pl = (n, one, many) => (String(n) === '1' ? one : many);
  const days = (n) => `${n} ${pl(n, 'day', 'days')}`;
  const cap = (x) => x.charAt(0).toUpperCase() + x.slice(1);
  /** jam "10.00" → "10:00" */
  const jam = (x) => x.replace(/\b(\d{1,2})\.(\d{2})\b/g, '$1:$2');
  /** "diambil …": hari ini / besok / 3 hari lagi / tanggal */
  const pickup = (x) => {
    if (x === 'hari ini') return 'pickup today';
    if (x === 'besok') return 'pickup tomorrow';
    if (x === 'kemarin') return 'checked out yesterday';
    let m = /^(\d+) hari lagi$/.exec(x);
    if (m) return `pickup in ${days(m[1])}`;
    m = /^(\d+) hari lalu$/.exec(x);
    if (m) return `checked out ${days(m[1])} ago`;
    return `pickup ${x}`;
  };
  /** "kembali …": ke depan = jatuh tempo, ke belakang = sudah kembali */
  const back = (x) => {
    if (x === 'hari ini') return 'due back today';
    if (x === 'besok') return 'due back tomorrow';
    if (x === 'kemarin') return 'returned yesterday';
    let m = /^(\d+) hari lagi$/.exec(x);
    if (m) return `due back in ${days(m[1])}`;
    m = /^(\d+) hari lalu$/.exec(x);
    if (m) return `returned ${days(m[1])} ago`;
    return `return ${x}`;
  };
  const PATTERNS = [
    [/^Halo! Saya (.+), bagian (.+)$/, (_, a, b) => `Hi! I'm ${a}, I look after ${b === 'Koleksi' ? 'the collection' : (EN[b] || b).toLowerCase()}`],
    [/^Minta bantuan (.+)…$/, (_, a) => `Asking ${a} for help…`],
    [/^(Oyen|Mochi|Cimol) manja banget$/, (_, a) => `${a} is such a cuddler`],
    [/^Sini, (Oyen|Mochi|Cimol)$/, (_, a) => `Come here, ${a}`],
    [/^Nanti ya, (Oyen|Mochi|Cimol)$/, (_, a) => `In a bit, ${a}`],
    [/^(.+) — Ethania ERP$/, (_, v) => `${TITLE[v] || v} — Ethania ERP`],
    [/^(\d+) hari$/, (_, n) => days(n)],
    [/^\/ (\d+) hari$/, (_, n) => `/ ${n}-day rental`],
    [/^(\d+) hari terakhir$/, (_, n) => `last ${days(n)}`],
    [/^(\d+) bulan$/, (_, n) => `${n} ${pl(n, 'month', 'months')}`],
    [/^(\d+) bulan terakhir$/, (_, n) => `last ${n} ${pl(n, 'month', 'months')}`],
    [/^(\d+) hari lagi$/, (_, n) => `in ${days(n)}`],
    [/^(\d+) hari lalu$/, (_, n) => `${days(n)} ago`],
    [/^(.+) \(berjalan\)$/, (_, x) => `${x} (month to date)`],
    [/^([\d.,]+) pesanan$/, (_, n) => `${n} ${pl(n, 'order', 'orders')}`],
    [/^dari ([\d.,]+) pesanan$/, (_, n) => `across ${n} ${pl(n, 'order', 'orders')}`],
    [/^([\d.,]+) pelanggan$/, (_, n) => `${n} ${pl(n, 'customer', 'customers')}`],
    [/^([\d.,]+) pengeluaran$/, (_, n) => `${n} ${pl(n, 'expense', 'expenses')}`],
    [/^\/ ([\d.,]+) tersedia$/, (_, n) => `/ ${n} available`],
    [/^([\d.,]+) pengeluaran tersimpan\.$/, (_, n) => `${n} expense ${pl(n, 'record', 'records')} stored.`],
    [/^([\d.,]+) unit$/, (_, n) => `${n} ${pl(n, 'unit', 'units')}`],
    [/^([\d.,]+) model$/, (_, n) => `${n} ${pl(n, 'model', 'models')}`],
    [/^([\d.,]+) orang$/, (_, n) => `${n} ${pl(n, 'customer', 'customers')}`],
    [/^([\d.,]+) telat$/, (_, n) => `${n} overdue`],
    [/^([\d.,]+) kebaya keluar$/, (_, n) => `${n} ${pl(n, 'unit', 'units')} rented out`],
    [/^([\d.,]+) kebaya terlambat dikembalikan$/, (_, n) => `${n} ${pl(n, 'rental is', 'rentals are')} overdue for return`],
    [/^([\d.,]+) model aktif$/, (_, n) => `${n} active ${pl(n, 'model', 'models')}`],
    [/^([\d.,]+) diarsipkan$/, (_, n) => `${n} archived`],
    [/^\+([\d.,]+) tagihan lain$/, (_, n) => `+${n} more ${pl(n, 'receivable', 'receivables')}`],
    [/^([+−][\d.,]+) poin$/, (_, n) => `${n} pp`],
    [/^\(otomatis \+(\d+) hari, bisa diubah\)$/, (_, n) => `(defaults to +${days(n)}; editable)`],
    [/^([\d.,]+%) order dari pelanggan lama$/, (_, n) => `${n} of orders from repeat customers`],
    [/^Arus kas (\d+) hari$/, (_, n) => `Cash flow · last ${days(n)}`],
    [/^Utilisasi (\d+) hari$/, (_, n) => `${n}-day utilisation`],
    [/^Pendapatan (\d+) bulan$/, (_, n) => `Revenue · ${n} ${pl(n, 'month', 'months')}`],
    [/^Pengeluaran (\d+) bulan$/, (_, n) => `Expenses · ${n} ${pl(n, 'month', 'months')}`],
    [/^Diambil (\d+) hari ke depan$/, (_, n) => `Pickups in the next ${days(n)}`],
    [/^Berdasarkan utilisasi (\d+) hari terakhir$/, (_, n) => `Based on utilisation over the last ${days(n)}`],
    [/^vs (\d+) hari sebelumnya$/, (_, n) => `vs. prior ${days(n)}`],
    [/^Harga sewa \((\d+) hari\)$/, (_, n) => `Rental price (${days(n)})`],
    [/^Harga sewa \/ (\d+) hari \(Rp\)$/, (_, n) => `Rental price per ${n}-day rental (Rp)`],
    [/^Posisi ([\d.,]+) unit kebaya hari ini$/, (_, n) => `Current status of ${n} kebaya ${pl(n, 'unit', 'units')}`],
    [/^Menampilkan 0–0 dari 0$/, () => 'Showing 0 results'],
    [/^Menampilkan (.+)–(.+) dari (.+)$/, (_, a, b, c) => `Showing ${a}–${b} of ${c}`],
    [/^DP ([\d.,]+%)$/, (_, n) => `${n} down payment`],
    [/^Ukuran (\S+)$/, (_, u) => `Size ${u}`],
    [/^Hari ini: (.+)$/, (_, x) => `Today: ${tr1(x)}`],
    [/^(Baru|Kembali) \((\d+)×\)$/, (_, s, n) => `${EN[s]} (${n}×)`],
    [/^Loyal \((\d+)× atau lebih\)$/, (_, n) => `Loyal (${n}×+)`],
    [/^Disewa (\d+) hr$/, (_, n) => `Rentals (${n}d)`],
    [/^Pendapatan (\d+) hr$/, (_, n) => `Revenue (${n}d)`],
    [/^Sejak (.+)$/, (_, x) => `Since ${x}`],
    [/^s\.d\. (.+)$/, (_, x) => `through ${x}`],
    [/^laundry s\.d\. (.+)$/, (_, x) => `laundry through ${x}`],
    [/^estimasi (.+)$/, (_, x) => `ETA ${x}`],
    [/^pukul (.+)$/, (_, x) => `at ${jam(x)}`],
    [/^paling lambat pukul (.+)$/, (_, x) => `due by ${jam(x)}`],
    [/^jaminan (.+)$/, (_, x) => `collateral: ${tr1(x)}`],
    [/^[Uu]ang (Rp.+)$/, (_, x) => `security deposit ${x}`],
    [/^Uang jaminan (Rp.+)$/, (_, x) => `Security deposit ${x}`],
    [/^denda (.+)$/, (_, x) => `late fee ${x}`],
    [/^terima (.+)$/, (_, x) => `collect ${x}`],
    [/^pelunasan (Rp.+) \((.+)\)$/, (_, x, m) => `balance settled ${x} (${tr1(m)})`],
    [/^Masuk (Rp.+)$/, (_, x) => `Inflow ${x}`],
    [/^keluar (Rp.+)$/, (_, x) => `outflow ${x}`],
    [/^via (.+)$/, (_, x) => (x === 'Datang ke butik' ? 'Walk-in' : `via ${tr1(x)}`)],
    [/^Ambil (.+)$/, (_, x) => `Pickup ${x}`],
    [/^ambil (.+)$/, (_, x) => `pickup ${x}`],
    [/^diambil (.+)$/, (_, x) => pickup(x)],
    [/^kembali (.+)$/, (_, x) => back(x)],
    [/^telat (\d+) hari$/, (_, n) => `${days(n)} overdue`],
    [/^Terlambat (\d+) hari$/, (_, n) => `${days(n)} overdue`],
    [/^terlambat (\d+) hari dari jadwal$/, (_, n) => `${days(n)} past due`],
    [/^margin (.+)$/, (_, x) => `${x} margin`],
    [/^utilisasi (.+)$/, (_, x) => `${x} utilisation`],
    [/^hanya terpakai (.+)$/, (_, x) => `only ${x} utilised`],
    [/^terpakai (.+) dari kapasitas$/, (_, x) => `${x} capacity utilisation`],
    [/^unit siap disewa \((.+)\)$/, (_, x) => `units available (${x})`],
    [/^([a-z]+) ini$/, (_, m) => `${cap(m)} to date`],
    [/^butik buka (.+)$/, (_, x) => `store hours ${jam(x).replace(' – ', '–')}`],
    [/^(Tampilkan|Sembunyikan) ukuran (.+)$/, (_, a, x) => `${a === 'Tampilkan' ? 'Show' : 'Hide'} sizes for ${x}`],
    [/^(\d+)\/(\d+) unit terisi$/, (_, a, b) => `${a} of ${b} ${pl(b, 'unit', 'units')} booked`],
    [/^([\d.,]+) koleksi belum punya ukuran$/, (_, n) => `${n} ${pl(n, 'item has', 'items have')} no size yet`],
    [/^([\d.,]+) belum diatur\.$/, (_, n) => `${n} not set yet.`],
    [/^([\d.,]+%) kebaya disewa$/, (_, x) => `${x} of rentals`],
    [/^([\d.,]+%) pesanan$/, (_, x) => `${x} of orders`],
    [/^dari ([\d.,]+) koleksi tersedia$/, (_, n) => `of ${n} ${pl(n, 'item', 'items')} available`],
    [/^Ukuran ([\d.,]+) koleksi disimpan$/, (_, n) => `Sizes saved for ${n} ${pl(n, 'item', 'items')}`],
    [/^Tidak ada koleksi lain ukuran (\S+) yang kosong\. Coba tanggal lain\.$/, (_, u) => `No other size ${u} items are available. Please try different dates.`],
    [/^Permintaan tinggi — pertimbangkan menambah koleksi serupa ukuran (\S+)\.$/, (_, u) => `High demand — consider adding a similar item in size ${u}.`],
    [/^Ukuran (.{4,})$/, (_, x) => `Size for ${x}`],
    [/^Lihat jadwal (.+)$/, (_, x) => `View schedule for ${x}`],
    [/^Pesan (.+) ukuran (\S+)$/, (_, x, u) => `Book ${x} in size ${u}`],
    [/^dari ([\d.,]+) unit tersedia$/, (_, n) => `of ${n} ${pl(n, 'unit', 'units')} available`],
    [/^Pesan (.+)$/, (_, x) => `Book ${x}`],
    [/^Pilih ((?:ET|EA)-.+)$/, (_, x) => `Select ${x}`],
    [/^Pembayaran (ET-.+)$/, (_, x) => `Payment for ${x}`],
    [/^Pembayaran Rp ([\d.,]+) \((.+)\)$/, (_, n, m) => `Payment received: Rp ${n} (${tr1(m)})`],
    [/^Ilustrasi (.+)$/, (_, x) => `Illustration of ${x}`],
    [/^Foto (.+)$/, (_, x) => `Photo of ${x}`],
    [/^Pesanan baru untuk (.+)$/, (_, x) => `New order for ${x}`],
    [/^Hapus ([\d.,]+) pesanan$/, (_, n) => `Delete ${n} ${pl(n, 'order', 'orders')}`],
    [/^Yakin menghapus ([\d.,]+) pesanan ini\?$/, (_, n) => `Delete these ${n} orders?`],
    [/^Yakin menghapus (.+)\?$/, (_, x) => `Delete ${x}?`],
    [/^dan ([\d.,]+) pesanan lainnya$/, (_, n) => `and ${n} more ${pl(n, 'order', 'orders')}`],
    [/^Pembayaran (Rp.+) ikut hilang dari laporan Keuangan\.$/, (_, x) => `Payments totalling ${x} will also be removed from the Finance report.`],
    [/^([\d.,]+) pesanan masih aktif\.$/, (_, n) => `${n} ${pl(n, 'order is', 'orders are')} still active.`],
    [/^Jadwal unitnya akan kosong dan bisa dipesan orang lain\.$/, () => 'The reserved units will be released and become available to other customers.'],
    [/^Masih ada ([\d.,]+) pesanan aktif: (.+)\. Selesaikan atau batalkan pesanan tersebut dulu\.$/, (_, n, ids) => `There ${pl(n, 'is', 'are')} still ${n} active ${pl(n, 'order', 'orders')}: ${ids}. Complete or cancel ${pl(n, 'it', 'them')} first.`],
    [/^Stok ([\d.,]+) unit( dan fotonya)? ikut dihapus\.$/, (_, n, f) => `All ${n} ${pl(n, 'unit', 'units')}${f ? ' and the photo' : ''} will also be deleted.`],
    [/^Riwayat ([\d.,]+) pesanan lama tetap tersimpan dengan nama koleksi ini\.$/, (_, n) => `The history of ${n} past ${pl(n, 'order', 'orders')} will be retained under this item name.`],
    [/^Ketik (.+) untuk mengonfirmasi$/, (_, x) => `Type ${x} to confirm`],
    [/^Hapus koleksi (.+)$/, (_, x) => `Delete item ${x}`],
    [/^Koleksi (.+) dihapus$/, (_, x) => `${x} deleted`],
    [/^Bentrok dengan jadwal \((\d+) unit terisi\) (.+)$/, (_, n, x) => `Scheduling conflict (${n} units booked): ${clash(x)}`],
    [/^Bentrok dengan jadwal (.+)$/, (_, x) => `Scheduling conflict: ${clash(x)}`],
    [/^(.+) tersedia \(unit (\d+) dari (\d+)\)$/, (_, k, a, b) => `${k} is available (unit ${a} of ${b})`],
    [/^(.+) tersedia$/, (_, k) => `${k} is available`],
    [/^Fitting paling lambat di hari pengambilan \((.+)\)\.$/, (_, d) => `The fitting must take place on or before the pickup date (${d}).`],
    [/^Pengambilan paling cepat hari ini \((.+)\)\.$/, (_, d) => `The earliest possible pickup is today (${d}).`],
    [/^Pilih mulai hari ini \((.+)\) atau kosongkan\.$/, (_, d) => `Select today (${d}) or a later date, or leave it blank.`],
    [/^Pilih tanggal dikembalikan mulai (.+)\.$/, (_, d) => `Select a return date on or after ${d}.`],
    [/^dari total (.+) \/ (\d+) hari$/, (_, x, n) => `of ${x} total · ${n}-day rental`],
    [/^— (.+)$/, (_, x) => `— ${x.replace(/\((\d+) hari\)/g, (__, n) => `(${days(n)})`)}`],
    [/^Masa sewa (\d+) hari: kebaya diambil sehari sebelum acara dan kembali sehari sesudahnya\. Butik tutup hari Minggu, jadi pengambilan maju ke Sabtu dan pengembalian mundur ke Senin\.$/, (_, n) => `Standard rental period: ${days(n)}. Kebayas are picked up the day before the event and returned the day after. The store is closed on Sundays, so Sunday pickups move to Saturday and Sunday returns move to Monday.`],
    [/^Alur: kebaya kembali → antre laundry → dry clean → cek kualitas \(payet, kait, noda\) → siap disewa\. Jadwal (\d+) hari setelah pengembalian otomatis dikunci di kalender\.$/, (_, n) => `Workflow: return → laundry queue → dry cleaning → quality inspection (sequins, hooks, stains) → available. Each unit is automatically blocked on the calendar for ${days(n)} after its return.`],
    [/^Jumlah unit fisik per ukuran\. Isi (\d+) bila ukuran itu tidak tersedia\.$/, (_, n) => `Physical units per size. Enter ${n} if a size is not stocked.`],
    [/^Pilih foto dari galeri atau kamera, atau seret gambar ke sini\. Foto dikecilkan otomatis \(potret (.+) paling pas\)\. Tanpa foto, kartu memakai ilustrasi otomatis\.$/, (_, r) => `Select a photo from your gallery or camera, or drag an image here. Photos are resized automatically (${r} portrait works best). Items without a photo display an auto-generated illustration.`],
    [/^Permintaan tinggi — pertimbangkan menambah unit ukuran (\S+) \(paling sering disewa\)\.$/, (_, u) => `High demand — consider adding stock in size ${u} (the most-rented size).`],
    [/^Tidak ditemukan “(.*)”$/, (_, q) => `No results for “${q}”`],
    [/^Anda masuk sebagai (.+), tetapi akun ini belum diundang untuk mengelola dashboard ini\.$/, (_, n) => `You are signed in as ${n}, but this account has not been invited to manage this dashboard.`],
    [/^Belum ada transaksi (\d+) hari terakhir\.$/, (_, n) => `No transactions in the last ${days(n)}.`],
    [/^\((\d+) hari\)$/, (_, n) => `(${days(n)})`],
    [/^Stok tidak bisa dikurangi: (.+) masih punya jadwal$/, (_, x) => `Stock cannot be reduced: ${x} still has upcoming bookings`],
    [/^Belum bisa diarsipkan: masih ada pesanan aktif (.+)$/, (_, x) => `Cannot archive yet: order ${x} is still active`],
    [/^Masih ada pesanan aktif (.+)\. Selesaikan atau batalkan dulu\.$/, (_, x) => `Order ${x} is still active. Complete or cancel it first.`],
    [/^(.+) siap disewa kembali$/, (_, x) => `${x} is available for rent again`],
    [/^(.+) selesai diperbaiki$/, (_, x) => `${x} repair completed`],
    [/^Pesanan (ET-\S+) dihapus permanen$/, (_, x) => `Order ${x} permanently deleted`],
    [/^([\d.,]+) pesanan dihapus permanen$/, (_, n) => `${n} ${pl(n, 'order', 'orders')} permanently deleted`],
    [/^(ET-\S+) dihapus$/, (_, x) => `${x} deleted`],
    [/^(ET-\S+) dibatalkan$/, (_, x) => `${x} cancelled`],
    [/^(ET-\S+) diperbarui$/, (_, x) => `${x} updated`],
    [/^(ET-\S+) → (.+)$/, (_, x, l) => `${x} → ${tr1(l)}`],
    [/^Pesanan (ET-\S+) tersimpan$/, (_, x) => `Order ${x} saved`],
    [/^Pesanan (ET-\S+)$/, (_, x) => `Order ${x}`],
    [/^Pembayaran (Rp.+) dicatat$/, (_, x) => `Payment of ${x} recorded`],
    [/^Pengeluaran (Rp.+) dicatat$/, (_, x) => `Expense of ${x} recorded`],
    [/^Fitting (ET-\S+) dicatat$/, (_, x) => `Fitting recorded for ${x}`],
    [/^(.+) diserahkan ke (.+)$/, (_, x, n) => `${x} checked out to ${n}`],
    [/^Diterima dengan denda (.+)$/, (_, x) => `Checked in with a late fee of ${x}`],
    [/^Foto siap \((.+) px\)\. Tersimpan saat Anda menekan Simpan\.$/, (_, x) => `Photo ready (${x} px). It will be saved when you click Save.`],
    [/^Kode (.+) sudah dipakai$/, (_, x) => `SKU ${x} is already in use`],
    [/^Masuk perbaikan: (.+)$/, (_, x) => `Sent for repair: ${x}`],
    [/^Dari (ET-\S+)$/, (_, x) => `From ${x}`],
    [/^Masuk sebagai (.+)$/, (_, x) => `Signed in as ${x}`],
    [/^(.+) disimpan$/, (_, x) => `${x} saved`],
    [/^mis\. Dry clean (\d+) kebaya$/, (_, n) => `e.g. Dry cleaning for ${n} kebayas`],
  ];
  /** "ET-2608-066 (Adinda, 2 Oct – 6 Oct)", "perbaikan hingga 3 Oct", "semua unit terisi" */
  const clash = (x) => {
    if (EN[x]) return EN[x];
    const m = /^perbaikan hingga (.+)$/.exec(x);
    return m ? `under repair through ${m[1]}` : x;
  };
  const TITLE = { 'Ringkasan': 'Overview', 'Pesanan Sewa': 'Rental Orders', 'Kalender': 'Calendar', 'Inventaris': 'Inventory', 'Perawatan': 'Maintenance', 'Pelanggan': 'Customers', 'Keuangan': 'Finance', 'Pengaturan': 'Settings', 'AI Agent': 'AI Agent' };

  /* kata yang artinya bergantung tempat: selector pertama yang cocok menang */
  const CTX = [
    ['.ag-kv dt', { 'Pelanggan': 'Customer', 'Pesan': 'Message', 'Pesanan': 'Order', 'Biaya': 'Cost' }],
    ['.vo', { 'Koleksi': 'Collection', 'Pesanan': 'Orders', 'Dibatalkan': 'Cancelled' }],
    ['.tile-label', { 'Pesanan sewa': 'Rental orders' }],
    ['.g-corner', { 'Koleksi': 'Items' }],
    ['#pesEdit', { 'Selesai': 'Done' }],
    ['.field', { 'Kanal pemesanan': 'Sales channel' }],
    ['[data-close]', { 'Batal': 'Cancel' }],
    ['[data-care]', { 'Siap disewa': 'Mark available' }],
    ['th', { 'Pelanggan': 'Customer', 'Pesanan': 'Order', 'Kebaya': 'Kebaya', 'Koleksi': 'Items' }],
  ];

  /* teks "a · b" yang harus dibaca utuh sebelum dipecah per bagian */
  const WHOLE = [
    [/^[Uu]ang (Rp.+) · dikembalikan$/, (_, x) => `Security deposit ${x} · refunded`],
    [/^(KTM|KTP) · dikembalikan$/, (_, x) => `${x} · returned to customer`],
  ];

  /* ---------- mesin ---------- */
  const ATTRS = ['placeholder', 'aria-label', 'title'];
  const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'CODE']);
  const textRec = new WeakMap();   // text node → { id, en }
  const attrRec = new WeakMap();   // element → { [attr]: { id, en } }
  const missing = new Set();

  function core(s) {
    const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s);
    return [m[1], m[2], m[3]];
  }

  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

  /** satu potong teks: kamus → pola; null bila tidak dikenal */
  function trOne(s, el, exactOnly = false) {
    if (el && el.closest) {
      for (const [sel, map] of CTX) if (has(map, s) && el.closest(sel)) return map[s];
    }
    if (has(EN, s)) return EN[s];
    if (exactOnly) return null;
    for (const [re, rep] of PATTERNS) {
      if (re.test(s)) return s.replace(re, rep);
    }
    return null;
  }
  /** untuk dipakai di dalam pola: terjemahkan bila dikenal, selain itu biarkan */
  const tr1 = (s) => { const o = trOne(s); return o == null ? s : o; };

  /** terjemahkan teks utuh; teks "a · b · c" diterjemahkan per bagian dulu, baru pola untuk keseluruhan */
  function trCore(s, el) {
    if (!s.includes(' · ')) return trOne(s, el);
    const whole = trOne(s, el, true);
    if (whole != null) return whole;
    for (const [re, rep] of WHOLE) if (re.test(s)) return s.replace(re, rep);
    let hit = false;
    const out = s.split(' · ').map((part) => {
      const o = trOne(part, el);
      if (o == null) return part;
      hit = true;
      return o;
    }).join(' · ');
    return hit ? out : trOne(s, el);
  }

  function tr(s, el) {
    const [a, c, b] = core(s);
    if (!c || !/[A-Za-z]/.test(c)) return s;
    const out = trCore(c, el);
    if (out == null) { missing.add(c); return s; }
    return a + out + b;
  }

  const skipped = (el) => !!(el && el.closest && el.closest('[translate="no"]'));

  function doText(n) {
    const p = n.parentElement;
    if (!p || SKIP.has(p.tagName) || skipped(p)) return;
    const cur = n.data;
    const rec = textRec.get(n);
    if (rec && cur === rec.en) return;
    const en = tr(cur, p);
    if (en === cur) { textRec.delete(n); return; }
    textRec.set(n, { id: cur, en });
    n.data = en;
  }

  function doAttr(el, name) {
    if (!el.hasAttribute(name) || skipped(el)) return;
    const cur = el.getAttribute(name);
    const recs = attrRec.get(el) || {};
    if (recs[name] && cur === recs[name].en) return;
    const en = tr(cur, el);
    if (en === cur) { delete recs[name]; return; }
    recs[name] = { id: cur, en };
    attrRec.set(el, recs);
    el.setAttribute(name, en);
  }

  function walk(root) {
    if (root.nodeType === 3) { doText(root); return; }
    if (root.nodeType !== 1 || SKIP.has(root.tagName) || skipped(root)) return;
    for (const a of ATTRS) doAttr(root, a);
    const w = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => (n.nodeType === 1 && (SKIP.has(n.tagName) || n.getAttribute('translate') === 'no') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
    });
    let n = w.nextNode();
    while (n) {
      if (n.nodeType === 3) doText(n);
      else for (const a of ATTRS) doAttr(n, a);
      n = w.nextNode();
    }
  }

  /** kembali ke bahasa Indonesia: pulihkan teks asli yang pernah diterjemahkan */
  function restore(root) {
    const w = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    let n = w.currentNode;
    while (n) {
      if (n.nodeType === 3) {
        const rec = textRec.get(n);
        if (rec && n.data === rec.en) n.data = rec.id;
        textRec.delete(n);
      } else {
        const recs = attrRec.get(n);
        if (recs) {
          for (const [a, r] of Object.entries(recs)) if (n.getAttribute(a) === r.en) n.setAttribute(a, r.id);
          attrRec.delete(n);
        }
      }
      n = w.nextNode();
    }
  }

  const mo = new MutationObserver((muts) => {
    if (lang !== 'en') return;
    for (const m of muts) {
      if (m.type === 'characterData') doText(m.target);
      else if (m.type === 'attributes') doAttr(m.target, m.attributeName);
      else m.addedNodes.forEach(walk);
    }
  });

  const listeners = new Set();

  function apply() {
    document.documentElement.lang = lang;
    if (lang === 'en') walk(document.documentElement);
    else restore(document.documentElement);
  }

  function start() {
    mo.observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    apply();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();

  window.ERPBahasa = {
    get lang() { return lang; },
    /** locale untuk tanggal & angka */
    locale: () => (lang === 'en' ? 'en-GB' : 'id-ID'),
    /** terjemahkan teks di kode (mis. dokumen unduhan) */
    t: (s) => (lang === 'en' ? tr(s) : s),
    set(next) {
      if (next !== 'id' && next !== 'en') return;
      if (next === lang) return;
      lang = next;
      try { localStorage.setItem(KEY, lang); } catch (e) { /* hanya berlaku di sesi ini */ }
      listeners.forEach((fn) => fn(lang));
      apply();
    },
    onChange(fn) { listeners.add(fn); },
    /** alat bantu pengembangan: teks yang belum ada di kamus */
    missing: () => [...missing].sort(),
    _EN: EN,
    _PATTERNS: PATTERNS,
  };
})();
