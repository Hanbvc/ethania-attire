#!/usr/bin/env bash
# Kirim situs + API ke VPS. Dari folder repo:
#   vps/deploy.sh            kirim kode saja
#   vps/deploy.sh --setup    sekaligus menyiapkan / memperbarui server
# Ubah tujuan lewat env: VPS, KEY, HOSTS.
set -euo pipefail
cd "$(dirname "$0")/.."
VPS="${VPS:-ubuntu@43.152.67.236}"
KEY="${KEY:-$HOME/.ssh/ethania_vps}"
HOSTS="${HOSTS:-afifnashan.site, www.afifnashan.site, 43-152-67-236.sslip.io}"
SSH=(ssh -i "$KEY" -o BatchMode=yes -o ConnectTimeout=20)
REL="$(date +%Y%m%d-%H%M%S)"
OUT="$(mktemp -d)"; trap 'rm -rf "$OUT"' EXIT

mkdir -p "$OUT"/{site,app,kit}
cp -R index.html css js images assets admin "$OUT/site/"
cp -R worker package.json package-lock.json vps/server.mjs vps/erp-data.mjs "$OUT/app/"
cp vps/* "$OUT/kit/"
find "$OUT" -name .DS_Store -delete
(cd "$OUT/app" && npm ci --omit=dev --ignore-scripts --no-audit --no-fund --silent)

echo "Mengirim rilis $REL ke $VPS"
chmod -R u=rwX,go=rX "$OUT"
COPYFILE_DISABLE=1 tar --no-xattrs -czf - -C "$OUT" site app kit | "${SSH[@]}" "$VPS" 'rm -rf ~/ethania-upload && mkdir ~/ethania-upload && tar -xzf - -C ~/ethania-upload'
[ "${1:-}" != --setup ] || "${SSH[@]}" "$VPS" "sudo bash ~/ethania-upload/kit/setup.sh '$HOSTS'"
"${SSH[@]}" "$VPS" "sudo bash -euc '
  R=/srv/ethania/releases/$REL
  mkdir -p \$R && cp -R ~ubuntu/ethania-upload/site ~ubuntu/ethania-upload/app \$R/ && chown -R root:root \$R
  ln -sfn \$R /srv/ethania/next && mv -T /srv/ethania/next /srv/ethania/current
  systemctl restart ethania-web
  ${1:+systemctl restart caddy}
  ls -1d /srv/ethania/releases/* | sort | head -n -5 | xargs -r rm -rf
  sleep 2; curl -fsS http://127.0.0.1:8787/healthz && echo
'"
echo "Rilis $REL aktif."
