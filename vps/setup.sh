#!/usr/bin/env bash
# Menyiapkan VPS Ubuntu untuk Ethania. Dijalankan oleh deploy.sh sebagai root; aman diulang.
#   setup.sh "<host yang dilayani, dipisah koma>"
set -euo pipefail
HOSTS="$1"
KIT="$(cd "$(dirname "$0")" && pwd)"
NODE_V=24.24.0
GO_V=1.26.12
BRIDGE_BASE=7d6a06d   # commit lharries/whatsapp-mcp yang menjadi dasar whatsapp-bridge.patch
export DEBIAN_FRONTEND=noninteractive

case "$(uname -m)" in
  x86_64)  N=x64;   G=amd64; GO_SHA=625e6b3f7170876645a980a9c5813c1bba8b3182ba2d06f002b8dcbb599b9f1f ;;
  aarch64) N=arm64; G=arm64; GO_SHA=f9d17b1a3568a74cf5ff519f43de64dd6b90460fb0fc875324b3df8aba991428 ;;
  *) echo "Arsitektur $(uname -m) tidak didukung"; exit 1 ;;
esac

echo "== Paket sistem"
apt-get update -qq
apt-get install -y -qq git gcc libc6-dev curl ca-certificates xz-utils ufw debian-keyring debian-archive-keyring apt-transport-https gnupg >/dev/null
if ! command -v caddy >/dev/null; then
  curl -fsSL https://dl.cloudsmith.io/public/caddy/stable/gpg.key | gpg --dearmor --yes -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -fsSL https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt > /etc/apt/sources.list.d/caddy-stable.list
  chmod o+r /usr/share/keyrings/caddy-stable-archive-keyring.gpg /etc/apt/sources.list.d/caddy-stable.list
  apt-get update -qq && apt-get install -y -qq caddy >/dev/null
fi

# build bridge butuh ±1,5 GB; beri swap bila RAM kecil
if [ "$(awk '/MemTotal/{print int($2/1024)}' /proc/meminfo)" -lt 2500 ] && [ -z "$(swapon --noheadings)" ]; then
  fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile >/dev/null && swapon /swapfile
  grep -q '^/swapfile' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

echo "== Node $NODE_V & Go $GO_V"
T="$(mktemp -d)"; trap 'rm -rf "$T"' EXIT
if [ "$(/opt/node/bin/node -v 2>/dev/null || true)" != "v$NODE_V" ]; then
  F="node-v$NODE_V-linux-$N.tar.xz"
  curl -fsSL "https://nodejs.org/dist/v$NODE_V/$F" -o "$T/$F"
  curl -fsSL "https://nodejs.org/dist/v$NODE_V/SHASUMS256.txt" | grep " $F\$" | (cd "$T" && sha256sum -c --quiet)
  rm -rf /opt/node && mkdir -p /opt/node && tar -xJf "$T/$F" -C /opt/node --strip-components=1
fi
if [ "$(/usr/local/go/bin/go env GOVERSION 2>/dev/null || true)" != "go$GO_V" ]; then
  curl -fsSL "https://go.dev/dl/go$GO_V.linux-$G.tar.gz" -o "$T/go.tgz"
  echo "$GO_SHA  $T/go.tgz" | sha256sum -c --quiet
  rm -rf /usr/local/go && tar -xzf "$T/go.tgz" -C /usr/local
fi

echo "== Pengguna & rahasia"
id ethania >/dev/null 2>&1 || useradd --system --home-dir /srv/ethania --shell /usr/sbin/nologin ethania
id wa >/dev/null 2>&1 || useradd -m -s /bin/bash wa
chmod 750 /home/wa
mkdir -p /srv/ethania/releases && install -d -m 700 /etc/ethania
if [ ! -s /etc/ethania/wa.env ]; then
  (umask 077; echo "WA_MCP_TOKEN=$(openssl rand -hex 32)" > /etc/ethania/wa.env)
fi
[ -e /etc/ethania/web.env ] || (umask 077; : > /etc/ethania/web.env)
install -m 755 "$KIT/ethania-secret" /usr/local/sbin/ethania-secret

echo "== WhatsApp bridge & server MCP"
W=/home/wa/whatsapp-mcp
SUM="$(sha256sum "$KIT/whatsapp-bridge.patch" | cut -d' ' -f1)"
if [ "$(cat /home/wa/.bridge-build 2>/dev/null || true)" != "$SUM" ]; then
  [ -d "$W" ] || sudo -iu wa git clone -q https://github.com/lharries/whatsapp-mcp.git "$W"
  install -o wa -m 644 "$KIT/whatsapp-bridge.patch" /home/wa/whatsapp-bridge.patch
  # store/ (sesi & chat) tidak dilacak git, jadi tidak tersentuh
  sudo -iu wa bash -euc "cd $W && git fetch -q origin && git checkout -qf $BRIDGE_BASE && git clean -qfd -e store && git apply ~/whatsapp-bridge.patch \
    && cd whatsapp-bridge && CGO_ENABLED=1 /usr/local/go/bin/go build -o whatsapp-bridge.new . && mv whatsapp-bridge.new whatsapp-bridge"
  echo "$SUM" > /home/wa/.bridge-build
  RESTART_WA=1
fi
sudo -iu wa bash -euc 'command -v ~/.local/bin/uv >/dev/null || curl -LsSf https://astral.sh/uv/install.sh | sh >/dev/null 2>&1'
sudo -iu wa bash -euc "cd $W/whatsapp-mcp-server && [ -x .venv/bin/uvicorn ] || ~/.local/bin/uv add -q 'mcp[cli]>=1.12,<2' uvicorn"
install -o wa -m 644 "$KIT/serve_http.py" /home/wa/serve_http.py

echo "== Layanan"
install -m 644 "$KIT"/{ethania-web,whatsapp-bridge,whatsapp-mcp}.service /etc/systemd/system/
install -m 644 "$KIT/Caddyfile" /etc/caddy/Caddyfile
mkdir -p /etc/systemd/system/caddy.service.d
printf '[Service]\nEnvironment="ETHANIA_HOSTS=%s"\n' "$HOSTS" > /etc/systemd/system/caddy.service.d/ethania.conf
systemctl daemon-reload
systemctl enable -q ethania-web whatsapp-bridge whatsapp-mcp caddy
[ -z "${RESTART_WA:-}" ] || systemctl restart whatsapp-bridge
systemctl start whatsapp-bridge
systemctl restart whatsapp-mcp

echo "== Firewall"
ufw allow OpenSSH >/dev/null; ufw allow 80/tcp >/dev/null; ufw allow 443 >/dev/null
ufw --force enable >/dev/null
echo "Selesai."
