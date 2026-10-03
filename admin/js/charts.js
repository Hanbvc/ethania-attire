/* ==========================================================================
   ETHANIA ERP — grafik ringan (SVG/HTML, tanpa library)
   Warna seri lewat kelas .s1–.s4 (kategori) dan .o1–.o5 (urutan ukuran),
   sehingga ikut berganti saat tema terang/gelap tanpa render ulang.
   ========================================================================== */
(function () {
  'use strict';

  const tip = document.getElementById('tip');
  let tipOwner = null;

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const r1 = (n) => Math.round(n * 10) / 10;

  /* ---------- tooltip (isi selalu lewat textContent) ---------- */
  function showTip(owner, box, title, rows) {
    tip.replaceChildren();
    const t = document.createElement('p');
    t.className = 'tip-title';
    t.textContent = title;
    tip.append(t);
    for (const row of rows) {
      const el = document.createElement('div');
      el.className = 'tip-row' + (row.total ? ' tip-total' : '');
      const key = document.createElement('i');
      key.className = 'tip-key ' + (row.cls || 'none');
      const v = document.createElement('b');
      v.textContent = row.value;
      const l = document.createElement('span');
      l.textContent = row.label || '';
      el.append(key, v, l);
      tip.append(el);
    }
    tip.classList.add('show');
    tipOwner = owner;
    const a = box || owner.getBoundingClientRect();
    const tw = tip.offsetWidth;
    const th = tip.offsetHeight;
    let x = a.left + a.width / 2 - tw / 2;
    let y = a.top - th - 10;
    if (y < 8) y = a.bottom + 10;
    x = Math.max(8, Math.min(x, innerWidth - tw - 8));
    tip.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  }
  function hideTip(owner) {
    if (owner && owner !== tipOwner) return;
    tip.classList.remove('show');
    tipOwner = null;
  }

  // elemen HTML dengan data-tip='{"t":"judul","r":[["nilai","label","kelas"]]}'
  function tipFromAttr(el) {
    try {
      const d = JSON.parse(el.dataset.tip);
      showTip(el, null, d.t, (d.r || []).map(([value, label, cls]) => ({ value, label, cls })));
    } catch (e) { /* abaikan */ }
  }
  document.addEventListener('pointerover', (e) => { const el = e.target.closest('[data-tip]'); if (el && el !== tipOwner) tipFromAttr(el); });
  document.addEventListener('pointerout', (e) => { const el = e.target.closest('[data-tip]'); if (el && !el.contains(e.relatedTarget)) hideTip(el); });
  document.addEventListener('focusin', (e) => { const el = e.target.closest('[data-tip]'); if (el) tipFromAttr(el); });
  document.addEventListener('focusout', (e) => { const el = e.target.closest('[data-tip]'); if (el) hideTip(el); });
  addEventListener('scroll', () => hideTip(), { passive: true, capture: true });

  const tipAttr = (title, rows) => esc(JSON.stringify({ t: title, r: rows }));

  /* ---------- skala ---------- */
  function nice(max, { count = 4, integer = false } = {}) {
    if (max <= 0) return { max: 1, step: 1 };
    const raw = max / count;
    const mag = 10 ** Math.floor(Math.log10(raw));
    const f = raw / mag;
    let step = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * mag;
    if (integer) step = Math.max(1, Math.ceil(step));
    return { step, max: Math.ceil(max / step - 1e-9) * step };
  }

  /* ---------- gambar ulang saat lebar berubah ---------- */
  const ro = new ResizeObserver((entries) => {
    for (const e of entries) if (e.target._draw) e.target._draw();
  });
  function mount(el, draw) {
    el._draw = draw;
    draw();
    ro.observe(el);
  }

  /* bar dengan ujung data membulat 4px, persegi di garis dasar */
  function barPath(x, y, w, h, round, cls) {
    const r = round ? Math.min(4, h, w / 2) : 0;
    const d = `M${r1(x)} ${r1(y + h)}V${r1(y + r)}` +
      (r ? `Q${r1(x)} ${r1(y)} ${r1(x + r)} ${r1(y)}` : '') +
      `H${r1(x + w - r)}` +
      (r ? `Q${r1(x + w)} ${r1(y)} ${r1(x + w)} ${r1(y + r)}` : '') +
      `V${r1(y + h)}Z`;
    return `<path class="mark ${cls}" d="${d}"/>`;
  }

  /**
   * Kolom bertumpuk / berkelompok.
   * cfg: { buckets:[{label, full, values:[...]}], series:[{label, cls}], stacked, height,
   *        fmt, fmtAxis, integer, capLabels, barCls(i), label }
   */
  function columns(el, cfg) {
    const { buckets, series, stacked = true, fmt, fmtAxis = fmt, integer = false, capLabels = false, barCls } = cfg;
    // .chart-fill: tinggi mengikuti ruang kartu (svg absolut, jadi tidak ikut mendorong tinggi)
    const fill = el.classList.contains('chart-fill');
    let last = '';

    const draw = () => {
      const W = Math.round(el.clientWidth);
      const height = fill ? Math.max(220, Math.round(el.clientHeight)) : cfg.height || 250;
      if (!W || last === W + 'x' + height) return;
      last = W + 'x' + height;
      const m = { t: capLabels ? 24 : 12, r: 4, b: 28, l: capLabels ? 4 : 50 };
      const pw = W - m.l - m.r;
      const ph = height - m.t - m.b;
      const n = buckets.length;
      const S = series.length;
      const totals = buckets.map((b) => (stacked ? b.values.reduce((s, v) => s + v, 0) : Math.max(...b.values)));
      if (!totals.some((v) => v > 0)) {
        el.innerHTML = '<p class="chart-empty">Belum ada data pada periode ini.</p>';
        return;
      }
      const sc = nice(Math.max(...totals, integer ? 1 : 0.0001), { integer });
      const y = (v) => m.t + ph - (v / sc.max) * ph;
      const band = pw / n;
      const bw = stacked
        ? Math.min(24, Math.max(3, band * 0.62))
        : Math.min(16, Math.max(3, (band * 0.72 - (S - 1) * 2) / S));

      const out = [`<svg class="chart-svg" width="${W}" height="${height}" role="img" aria-label="${esc(cfg.label || '')}">`];
      if (!capLabels) {
        for (let v = 0; v <= sc.max + 1e-9; v += sc.step) {
          out.push(`<line class="grid${v === 0 ? ' base' : ''}" x1="${m.l}" x2="${W - m.r}" y1="${r1(y(v))}" y2="${r1(y(v))}"/>`);
          out.push(`<text class="tick" x="${m.l - 8}" y="${r1(y(v))}" dy=".32em" text-anchor="end">${esc(fmtAxis(v))}</text>`);
        }
      } else {
        out.push(`<line class="grid base" x1="${m.l}" x2="${W - m.r}" y1="${y(0)}" y2="${y(0)}"/>`);
      }
      buckets.forEach((b, i) => out.push(`<rect class="wash" x="${r1(m.l + band * i)}" y="${m.t}" width="${r1(band)}" height="${ph}" data-i="${i}"/>`));

      buckets.forEach((b, i) => {
        const cx = m.l + band * i + band / 2;
        if (stacked) {
          let acc = 0;
          let last = -1;
          b.values.forEach((v, j) => { if (v > 0) last = j; });
          b.values.forEach((v, j) => {
            if (!(v > 0)) return;
            const top = y(acc + v);
            const bottom = y(acc) - (acc > 0 ? 2 : 0); // celah 2px antar segmen
            acc += v;
            if (bottom - top > 0.5) out.push(barPath(cx - bw / 2, top, bw, bottom - top, j === last, series[j].cls));
          });
        } else {
          const gw = S * bw + (S - 1) * 2;
          let x = cx - gw / 2;
          b.values.forEach((v, j) => {
            const top = y(v);
            if (y(0) - top > 0.5) out.push(barPath(x, top, bw, y(0) - top, true, barCls ? barCls(i) : series[j].cls));
            x += bw + 2;
          });
          if (capLabels && S === 1) out.push(`<text class="cap" x="${r1(cx)}" y="${r1(y(b.values[0]) - 7)}" text-anchor="middle">${esc(fmt(b.values[0]))}</text>`);
        }
      });

      const every = Math.max(1, Math.ceil(n / Math.max(1, Math.floor(pw / (cfg.labelW || 46)))));
      buckets.forEach((b, i) => {
        if ((n - 1 - i) % every) return;
        out.push(`<text class="tick" x="${r1(m.l + band * i + band / 2)}" y="${height - 8}" text-anchor="middle">${esc(b.label)}</text>`);
      });
      buckets.forEach((b, i) => out.push(`<rect class="hit" x="${r1(m.l + band * i)}" y="${m.t}" width="${r1(band)}" height="${ph}" data-i="${i}" tabindex="0" aria-label="${esc(b.full || b.label)}"/>`));
      out.push('</svg>');
      el.innerHTML = out.join('');

      const svg = el.firstElementChild;
      const washes = svg.querySelectorAll('.wash');
      const on = (e) => {
        const i = +e.currentTarget.dataset.i;
        const b = buckets[i];
        washes.forEach((w) => w.classList.toggle('on', +w.dataset.i === i));
        const rows = series.map((s, j) => ({ cls: barCls ? barCls(i) : s.cls, value: fmt(b.values[j]), label: s.label }));
        if (stacked && S > 1) rows.push({ total: true, value: fmt(totals[i]), label: 'Total' });
        const sr = svg.getBoundingClientRect();
        const top = sr.top + y(totals[i]);
        showTip(e.currentTarget, { left: sr.left + m.l + band * i, width: band, top, bottom: sr.top + y(0) }, b.full || b.label, rows);
      };
      const off = (e) => { washes.forEach((w) => w.classList.remove('on')); hideTip(e.currentTarget); };
      svg.querySelectorAll('.hit').forEach((h) => {
        h.addEventListener('pointerenter', on);
        h.addEventListener('focus', on);
        h.addEventListener('pointerleave', off);
        h.addEventListener('blur', off);
      });
    };
    mount(el, draw);
  }

  /* ---------- garis tren kecil (tanpa sumbu) ---------- */
  function spark(values, cls = '') {
    const n = values.length;
    const max = Math.max(...values, 1);
    const pts = values.map((v, i) => [n === 1 ? 50 : (i / (n - 1)) * 100, 100 - (v / max) * 86 - 7]);
    const line = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(2) + ' ' + p[1].toFixed(2)).join('');
    const last = pts[n - 1];
    return `<div class="spark ${cls}" aria-hidden="true"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><path class="spark-area" d="${line}L100 100L0 100Z"/><path class="spark-line" d="${line}"/></svg><i class="spark-dot" style="left:${last[0]}%;top:${last[1]}%"></i></div>`;
  }

  /* ---------- bar horizontal (satu seri) ---------- */
  function hbars(rows, { fmt, cls = 's1', max } = {}) {
    const mx = max ?? Math.max(1, ...rows.map((r) => r.value));
    return `<ul class="hbars">${rows.map((r) => `
      <li class="hb" tabindex="0" data-tip="${tipAttr(r.label, r.tip || [[fmt(r.value), r.unit || '', cls]])}">
        <span class="hb-label">${r.pre || ''}<span class="hb-name">${esc(r.label)}</span>${r.sub ? `<small>${esc(r.sub)}</small>` : ''}</span>
        <span class="hb-track"><i class="${cls}" style="width:${Math.max(0.6, (r.value / mx) * 100).toFixed(1)}%"></i></span>
        <b class="hb-val">${esc(fmt(r.value))}</b>
      </li>`).join('')}</ul>`;
  }

  /* ---------- bar 100% (bagian dari keseluruhan) ---------- */
  function stack100(parts, { fmt, unit = '', pct }) {
    const tot = parts.reduce((s, p) => s + p.value, 0) || 1;
    return `<div class="s100">${parts.filter((p) => p.value > 0).map((p) => `<span class="s100-seg ${p.cls}" style="flex-grow:${p.value}" tabindex="0" data-tip="${tipAttr(p.label, [[pct(p.value / tot), 'dari total', p.cls], [fmt(p.value), unit, 'none']])}"></span>`).join('')}</div>
      <ul class="s100-legend">${parts.map((p) => `<li><i class="key ${p.cls}"></i><span>${esc(p.label)}</span><b>${pct(p.value / tot)}</b><small>${esc(fmt(p.value))}</small></li>`).join('')}</ul>`;
  }

  function legend(series, shape = 'rect') {
    return `<ul class="legend">${series.map((s) => `<li><i class="key key-${shape} ${s.cls}"></i>${esc(s.label)}</li>`).join('')}</ul>`;
  }

  window.ERPCharts = { columns, spark, hbars, stack100, legend, nice, showTip, hideTip, tipAttr, esc };
})();
