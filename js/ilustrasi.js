/* ==========================================================================
   Ilustrasi kebaya (SVG) — placeholder elegan selama foto asli belum dipasang,
   plus ornamen bunga dari logo Ethania Attire.
   ========================================================================== */
(function () {
  'use strict';

  let uid = 0;
  const IVORY = '#FBF8F3';

  function hexToRgb(hex) {
    const h = hex.replace('#', '');
    const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function mix(a, b, t) {
    const x = hexToRgb(a);
    const y = hexToRgb(b);
    const c = x.map((v, i) => Math.round(v + (y[i] - v) * t));
    return '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
  }

  const darken = (hex, t) => mix(hex, '#1a1210', t);
  const lighten = (hex, t) => mix(hex, '#ffffff', t);

  function luminance(hex) {
    const [r, g, b] = hexToRgb(hex).map((v) => v / 255);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  /* ---------- pola kain ---------- */
  function lacePattern(id, color, opacity) {
    return `<pattern id="${id}" width="13" height="13" patternUnits="userSpaceOnUse" patternTransform="rotate(14)">
      <g fill="${color}" opacity="${opacity}">
        <circle cx="6.5" cy="6.5" r="1.3"/>
        <ellipse cx="6.5" cy="3.3" rx="1" ry="1.9"/>
        <ellipse cx="6.5" cy="9.7" rx="1" ry="1.9"/>
        <ellipse cx="3.3" cy="6.5" rx="1.9" ry="1"/>
        <ellipse cx="9.7" cy="6.5" rx="1.9" ry="1"/>
        <circle cx="0" cy="0" r=".75"/><circle cx="13" cy="0" r=".75"/>
        <circle cx="0" cy="13" r=".75"/><circle cx="13" cy="13" r=".75"/>
      </g>
    </pattern>`;
  }

  function skirtPattern(id, motif, base) {
    const ink = luminance(base) > 0.45 ? darken(base, 0.35) : lighten(base, 0.35);
    if (motif === 'parang') {
      return `<pattern id="${id}" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
        <path d="M0 6 Q3 1 6 6 T12 6" fill="none" stroke="${ink}" stroke-width="1.5" opacity=".55"/>
        <circle cx="6" cy="10" r=".9" fill="${ink}" opacity=".55"/>
      </pattern>`;
    }
    if (motif === 'kawung') {
      return `<pattern id="${id}" width="18" height="18" patternUnits="userSpaceOnUse">
        <g fill="none" stroke="${ink}" stroke-width="1" opacity=".55">
          <ellipse cx="9" cy="4.2" rx="2.4" ry="3.6"/><ellipse cx="9" cy="13.8" rx="2.4" ry="3.6"/>
          <ellipse cx="4.2" cy="9" rx="3.6" ry="2.4"/><ellipse cx="13.8" cy="9" rx="3.6" ry="2.4"/>
        </g>
        <circle cx="9" cy="9" r="1" fill="${ink}" opacity=".6"/>
      </pattern>`;
    }
    return '';
  }

  /* titik-titik di sepanjang kurva kuadratik (untuk scallop & payet) */
  function quadPoints(p0, p1, p2, n) {
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const a = (1 - t) * (1 - t);
      const b = 2 * (1 - t) * t;
      const c = t * t;
      pts.push([a * p0[0] + b * p1[0] + c * p2[0], a * p0[1] + b * p1[1] + c * p2[1]]);
    }
    return pts;
  }

  function linePoints(a, b, n) {
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
    return pts;
  }

  const dots = (pts, r, fill, op = 1) =>
    pts.map(([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="${fill}" opacity="${op}"/>`).join('');

  const VIEWS = {
    depan: '0 0 300 400',
    atas: '78 42 144 192',
    bawah: '84 200 132 176',
  };

  /**
   * @param {object} item  item katalog (pakai item.ilustrasi)
   * @param {object} opt   { view: 'depan'|'atas'|'bawah', className }
   */
  function kebaya(item, opt = {}) {
    const s = item.ilustrasi || {};
    const n = ++uid;
    const id = (k) => `k${n}${k}`;
    const view = VIEWS[opt.view] || VIEWS.depan;

    const atas = s.atas || '#EFE5D3';
    const aksen = s.aksen || '#C6A468';
    const bawah = s.bawah || '#6B5140';
    const velvet = s.kain === 'velvet';
    const neck = '#EFE5D8';
    const bg = mix(atas, IVORY, 0.88);
    const bg2 = mix(atas, IVORY, 0.76);
    const edge = darken(atas, 0.28);

    const hemY = s.panjang ? 262 : 232;
    const flare = s.panjang ? 8 : 4;
    const lx = 97 - flare;
    const rx = 203 + flare;

    const bodyD = `M134 80 C124 83 112 86 103 91 C99 95 98 101 99 108 C102 135 108 158 113 176
      C109 196 ${lx + 6} ${hemY - 18} ${lx} ${hemY} Q150 ${hemY + 14} ${rx} ${hemY}
      C${rx - 6} ${hemY - 18} 191 196 187 176 C192 158 198 135 201 108 C202 101 201 95 197 91
      C188 86 176 83 166 80 Z`;
    const sleeveD = 'M103 91 C94 96 89 108 87 124 L80 204 C86 209 94 209 100 206 L104 140 C105 124 104 108 101 99 Z';
    const puffD = 'M104 90 C92 86 83 96 85 111 C91 119 101 117 105 108 Z';
    const skirtD = 'M113 222 C110 280 107 330 104 372 Q150 380 196 372 C193 330 190 280 187 222 Z';

    // garis leher
    let neckCut = '';
    let neckTrim = [];
    let openTop = 124;
    if (s.leher === 'kotak') {
      neckCut = 'M137 80 L137 104 L163 104 L163 80 Z';
      neckTrim = [...linePoints([137, 81], [137, 104], 5), ...linePoints([137, 104], [163, 104], 6), ...linePoints([163, 104], [163, 81], 5)];
      openTop = 104;
    } else if (s.leher === 'bulat') {
      neckCut = 'M134 80 C136 104 164 104 166 80 Z';
      neckTrim = quadPoints([134, 81], [150, 116], [166, 81], 12);
      openTop = 98;
    } else if (s.leher === 'tinggi') {
      neckCut = '';
      neckTrim = linePoints([137, 58], [163, 58], 8);
      openTop = 60;
    } else {
      neckCut = 'M135 80 L150 124 L165 80 Z';
      neckTrim = [...linePoints([135, 81], [150, 124], 8), ...linePoints([150, 124], [165, 81], 8)].filter((p, i) => i !== 9);
      openTop = 124;
    }

    const shade = `<linearGradient id="${id('sh')}" x1="0" x2="1" y1="0" y2="0">
        <stop offset="0" stop-color="#000" stop-opacity="${velvet ? 0.42 : 0.2}"/>
        <stop offset=".24" stop-color="#000" stop-opacity="0"/>
        <stop offset=".5" stop-color="#fff" stop-opacity="${velvet ? 0.16 : 0.1}"/>
        <stop offset=".76" stop-color="#000" stop-opacity="0"/>
        <stop offset="1" stop-color="#000" stop-opacity="${velvet ? 0.46 : 0.24}"/>
      </linearGradient>`;
    const sheen = `<linearGradient id="${id('sn')}" x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stop-color="#fff" stop-opacity=".12"/>
        <stop offset=".55" stop-color="#fff" stop-opacity="0"/>
        <stop offset="1" stop-color="#000" stop-opacity=".12"/>
      </linearGradient>`;

    const laceColor = luminance(atas) > 0.6 ? darken(aksen, 0.05) : aksen;
    const lace = velvet ? '' : lacePattern(id('lc'), laceColor, luminance(atas) > 0.6 ? 0.5 : 0.38);
    const skirtPat = skirtPattern(id('sk'), s.motif, bawah);

    const scallopHem = s.panjang
      ? quadPoints([lx, hemY], [150, hemY + 14], [rx, hemY], 18)
      : quadPoints([lx, hemY], [150, hemY + 14], [rx, hemY], 15);
    const cuffPts = linePoints([80, 205], [100, 207], 5);

    const leftSleeve = `
      <path d="${sleeveD}" fill="${atas}"/>
      ${lace ? `<path d="${sleeveD}" fill="url(#${id('lc')})"/>` : ''}
      <path d="${sleeveD}" fill="url(#${id('sh')})"/>
      ${dots(cuffPts, 2.3, aksen, velvet ? 0.9 : 0.75)}
      ${s.lengan === 'puff' ? `<path d="${puffD}" fill="${atas}"/>${lace ? `<path d="${puffD}" fill="url(#${id('lc')})"/>` : ''}<path d="${puffD}" fill="url(#${id('sh')})"/>` : ''}`;

    const bordir = s.bordir
      ? `<g fill="none" stroke="${aksen}" stroke-width="1.1" stroke-linecap="round" opacity=".95">
          <path d="M128 172 C124 150 128 130 138 112"/>
          <path d="M131 150 C122 146 118 138 118 130"/>
          <path d="M133 136 C140 132 144 124 144 116"/>
          <path d="M129 160 C136 158 141 152 142 146"/>
        </g>
        <g fill="${aksen}" opacity=".95">
          <ellipse cx="118" cy="129" rx="2.2" ry="4" transform="rotate(-20 118 129)"/>
          <ellipse cx="144" cy="115" rx="2" ry="3.6" transform="rotate(18 144 115)"/>
          <ellipse cx="142" cy="145" rx="1.8" ry="3.2" transform="rotate(30 142 145)"/>
          <circle cx="138" cy="112" r="2"/><circle cx="124" cy="140" r="1.4"/><circle cx="130" cy="120" r="1.2"/>
        </g>`
      : '';

    const selendang = s.selendang
      ? `<path d="M106 89 C113 96 117 106 119 118 L124 ${hemY + 22} L109 ${hemY + 26} C106 200 104 150 100 104 C101 97 103 92 106 89 Z" fill="${s.selendang}" opacity=".93"/>
         <path d="M106 89 C113 96 117 106 119 118 L124 ${hemY + 22} L109 ${hemY + 26} C106 200 104 150 100 104 C101 97 103 92 106 89 Z" fill="url(#${id('sh')})"/>
         <path d="M112 ${hemY + 4} L115 ${hemY + 24}" stroke="${darken(s.selendang, 0.25)}" stroke-width=".7" opacity=".5"/>
         ${dots(linePoints([109, hemY + 27], [124, hemY + 23], 5), 1.3, darken(s.selendang, 0.15), 0.9)}`
      : '';

    const sparks = s.payet
      ? `<g class="spark" fill="#C9A45C">
          <path d="M226 118 l2 6 6 2 -6 2 -2 6 -2 -6 -6 -2 6 -2z"/>
          <path d="M70 236 l1.4 4 4 1.4 -4 1.4 -1.4 4 -1.4 -4 -4 -1.4 4 -1.4z"/>
          <path d="M236 290 l1.2 3.4 3.4 1.2 -3.4 1.2 -1.2 3.4 -1.2 -3.4 -3.4 -1.2 3.4 -1.2z"/>
        </g>`
      : '';

    const buttons = linePoints([150, openTop + 8], [150, (s.panjang ? hemY - 6 : 226)], s.panjang ? 11 : 8);

    return `<svg class="kebaya-art ${opt.className || ''}" viewBox="${view}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Ilustrasi ${item.nama}" xmlns="http://www.w3.org/2000/svg">
      <defs>${shade}${sheen}${lace}${skirtPat}</defs>
      <rect x="0" y="0" width="300" height="400" fill="${bg}"/>
      <path d="M34 400 V160 A116 116 0 0 1 266 160 V400 Z" fill="${bg2}"/>
      <path d="M46 400 V162 A104 104 0 0 1 254 162 V400" fill="none" stroke="#B8924A" stroke-opacity=".35" stroke-width=".8"/>
      ${sparks}
      <ellipse cx="150" cy="376" rx="66" ry="6" fill="#2a211b" opacity=".12"/>

      <!-- bawahan -->
      <path d="${skirtD}" fill="${bawah}"/>
      ${skirtPat ? `<path d="${skirtD}" fill="url(#${id('sk')})"/>` : ''}
      <path d="${skirtD}" fill="url(#${id('sh')})"/>
      <path d="${skirtD}" fill="url(#${id('sn')})"/>
      <path d="M170 228 C166 280 162 330 158 375" fill="none" stroke="${darken(bawah, 0.3)}" stroke-width="1" opacity=".55"/>
      <path d="M173 228 C169 280 165 330 161 375" fill="none" stroke="#fff" stroke-width=".7" opacity=".22"/>

      <!-- leher manekin -->
      <ellipse cx="150" cy="52" rx="15" ry="4.5" fill="#B89A78"/>
      <path d="M137 53 C137 64 136 74 134 82 L166 82 C164 74 163 64 163 53 Z" fill="${neck}"/>
      <path d="M137 53 C137 64 136 74 134 82 L166 82 C164 74 163 64 163 53 Z" fill="url(#${id('sh')})"/>

      <!-- lengan -->
      ${leftSleeve}
      <g transform="matrix(-1 0 0 1 300 0)">${leftSleeve}</g>

      <!-- badan kebaya -->
      <path d="${bodyD}" fill="${atas}"/>
      ${lace ? `<path d="${bodyD}" fill="url(#${id('lc')})"/>` : ''}
      <path d="${bodyD}" fill="url(#${id('sh')})"/>
      ${s.leher === 'tinggi' ? `<path d="M136 57 C136 67 135 75 133 83 L167 83 C165 75 164 67 164 57 Z" fill="${atas}"/>${lace ? `<path d="M136 57 C136 67 135 75 133 83 L167 83 C165 75 164 67 164 57 Z" fill="url(#${id('lc')})"/>` : ''}<path d="M136 57 C136 67 135 75 133 83 L167 83 C165 75 164 67 164 57 Z" fill="url(#${id('sh')})"/>` : ''}
      ${neckCut ? `<path d="${neckCut}" fill="${neck}"/><path d="${neckCut}" fill="url(#${id('sh')})" opacity=".6"/>` : ''}
      <path d="M150 ${openTop} L150 ${s.panjang ? hemY + 10 : 238}" stroke="${edge}" stroke-width=".8" opacity=".6"/>
      ${bordir}
      ${dots(buttons, 1.7, aksen, 0.95)}
      ${dots(neckTrim, s.payet ? 1.7 : 1.3, aksen, s.payet ? 1 : 0.8)}
      ${dots(scallopHem, 3, aksen, velvet ? 0.95 : 0.7)}
      ${selendang}
    </svg>`;
  }

  /* Ornamen bunga logo — garis emas, bisa dianimasikan (stroke draw) */
  function ornamen(opt = {}) {
    const stroke = opt.stroke || 'url(#ornGold)';
    const big = 'M50 50 C41 40 41 24 50 10 C59 24 59 40 50 50 Z';
    const bigIn = 'M50 44 C46 37 46 27 50 18 C54 27 54 37 50 44 Z';
    const small = 'M50 50 C44 43 44 33 50 25 C56 33 56 43 50 50 Z';
    const g = (d, rots) => rots.map((r) => `<path d="${d}" transform="rotate(${r} 50 50)"/>`).join('');
    // gradien #ornGold didefinisikan sekali di index.html
    return `<svg class="ornamen ${opt.className || ''}" viewBox="0 0 100 100" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
      <g fill="none" stroke="${stroke}" stroke-width="${opt.width || 2.4}" stroke-linejoin="round">
        ${g(small, [45, 135, 225, 315])}
        ${g(big, [0, 90, 180, 270])}
        ${g(bigIn, [0, 90, 180, 270])}
        <path d="M50 44 L56 50 L50 56 L44 50 Z"/>
      </g>
    </svg>`;
  }

  window.EthaniaArt = { kebaya, ornamen, mix };
})();
