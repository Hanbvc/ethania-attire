# Ethania di VPS

Satu VPS Ubuntu menjalankan situs, dashboard, API, dan WhatsApp untuk AI Agent. Data tetap di Neon Postgres.

```
Internet ──HTTPS──▶ Caddy ─┬─ file statis        /srv/ethania/current/site
                           └─ /api/* ▶ ethania-web (Node, 127.0.0.1:8787)
                                          └─ whatsapp-mcp (127.0.0.1:8090, token) ─▶ whatsapp-bridge (127.0.0.1:8080) ─▶ WhatsApp
```

Hanya port 22, 80, dan 443 yang dibuka. Server WhatsApp tidak bisa diakses dari internet.

## Pasang / perbarui

```bash
vps/deploy.sh --setup     # pertama kali, atau bila isi folder vps/ berubah
vps/deploy.sh             # hanya situs + API
```

`HOSTS` menentukan domain yang dilayani (default `afifnashan.site, www.afifnashan.site, 43-152-67-236.sslip.io`). Domain diarahkan lewat record A di Cloudflare (DNS only) ke IP VPS. Untuk menggantinya:
`HOSTS="domain.com, www.domain.com" vps/deploy.sh --setup`

## Rahasia (diisi langsung di VPS, tidak ditampilkan)

```bash
sudo ethania-secret DATABASE_URL        # string koneksi Neon
sudo ethania-secret ANTHROPIC_API_KEY   # untuk AI Agent
```

Tersimpan di `/etc/ethania/` (hanya root). Token WhatsApp dibuat otomatis oleh `setup.sh`.

## Menautkan nomor WhatsApp

Masuk dashboard sebagai **pemilik** atau **editor** → **Settings** → **AI Agent WhatsApp** → **Link number**, lalu scan QR dari
WhatsApp → Perangkat tertaut. Pakai nomor khusus Ethania, bukan nomor bot Lula RBC.
Mengganti nomor: **Unlink number**, lalu tautkan yang baru. Chat nomor lama diarsipkan di
`/home/wa/whatsapp-mcp/whatsapp-bridge/store/arsip-*.db`, tidak tercampur dengan nomor baru.

## Cek & perbaiki

```bash
systemctl status ethania-web whatsapp-bridge whatsapp-mcp caddy
journalctl -u whatsapp-bridge -n 50
```

- Kembali ke rilis lama: arahkan `/srv/ethania/current` ke folder lain di `/srv/ethania/releases/`, lalu restart `ethania-web`.
- `whatsapp-bridge.patch` memperbarui lharries/whatsapp-mcp: API hanya di localhost, whatsmeow baru, dan penautan dari dashboard (`link.go`).
