/* ==========================================================================
   ETHANIA ATTIRE — interaksi halaman
   ========================================================================== */
(() => {
  'use strict';

  const { CONFIG, ACARA, KELUARGA_WARNA, VIBE, KATALOG, CERITA_WARNA, FAQ, PANDUAN_UKURAN } = window.ETHANIA;
  const Art = window.EthaniaArt;

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const isMobile = () => matchMedia('(max-width: 960px)').matches;

  const byId = Object.fromEntries(KATALOG.map((k) => [k.id, k]));
  const acaraLabel = Object.fromEntries(ACARA.map((a) => [a.id, a.label]));

  const store = {
    get(key, fallback) {
      try {
        const v = localStorage.getItem(key);
        return v ? JSON.parse(v) : fallback;
      } catch {
        return fallback;
      }
    },
    set(key, value) {
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch { /* mode privat — abaikan */ }
    },
  };

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const rupiah = (n) => 'Rp ' + n.toLocaleString('id-ID');
  const rupiahK = (n) => (n % 1000 === 0 ? `Rp ${n / 1000}K` : rupiah(n));
  const ukuranRange = (u) => (u.length > 1 ? `${u[0]}–${u[u.length - 1]}` : u[0]);

  /* ---------- Waktu Malang (WIB) ---------- */
  function nowWIB() {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Jakarta', weekday: 'short', hour: 'numeric', minute: 'numeric', hour12: false,
      year: 'numeric', month: '2-digit', day: '2-digit',
    }).formatToParts(new Date());
    const get = (t) => parts.find((p) => p.type === t).value;
    const days = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    return {
      day: days[get('weekday')],
      hour: Number(get('hour')) % 24,
      minute: Number(get('minute')),
      iso: `${get('year')}-${get('month')}-${get('day')}`,
    };
  }

  function fmtTanggal(iso) {
    if (!iso) return '';
    const d = new Date(iso + 'T00:00:00');
    return d.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  }

  /* ---------- WhatsApp ---------- */
  const waLink = (text) => `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(text)}`;
  const itemUrl = (id) => (location.protocol.startsWith('http') && !/^(localhost|127\.)/.test(location.hostname)
    ? `${location.origin}${location.pathname}#kebaya/${id}` : '');

  const PESAN = {
    umum: `Halo ${CONFIG.nama} 🤍\nAku mau tanya-tanya soal sewa kebaya.`,
    tanggal: `Halo ${CONFIG.nama} 🤍\nAku mau cek ketersediaan kebaya untuk tanggal: `,
    harga: `Halo ${CONFIG.nama} 🤍\nAku mau tanya harga & paket sewa kebaya.`,
    fitting: `Halo ${CONFIG.nama} 🤍\nAku mau jadwalkan fitting di butik. Kapan bisa datang ya?`,
  };

  function pesanSatu(item, { ukuran, tanggal } = {}) {
    const lines = [
      `Halo ${CONFIG.nama} 🤍`,
      'Aku mau tanya ketersediaan kebaya ini ya:',
      '',
      `✦ ${item.nama} (${item.id})`,
      `   Warna: ${item.warna}`,
      `   Ukuran: ${ukuran || 'belum tahu, mohon dibantu'}`,
      `   Tanggal acara: ${tanggal ? fmtTanggal(tanggal) : '-'}`,
    ];
    const url = itemUrl(item.id);
    if (url) lines.push('', url);
    lines.push('', 'Terima kasih!');
    return lines.join('\n');
  }

  function pesanBanyak(list, { tanggal, nama } = {}) {
    const lines = [`Halo ${CONFIG.nama} 🤍`];
    if (nama) lines.push(`Aku ${nama}.`);
    lines.push(`Aku mau tanya ketersediaan ${list.length > 1 ? 'beberapa kebaya' : 'kebaya'} ini:`, '');
    list.forEach((p, i) => {
      const it = byId[p.id];
      lines.push(`${i + 1}. ${it.nama} (${it.id}) — ukuran ${p.ukuran || 'belum tahu'}`);
    });
    lines.push('', `Tanggal acara: ${tanggal ? fmtTanggal(tanggal) : '-'}`, '', 'Terima kasih!');
    return lines.join('\n');
  }

  function bindStaticWA() {
    $$('[data-wa]').forEach((a) => {
      a.href = waLink(PESAN[a.dataset.wa] || PESAN.umum);
    });
    $$('[data-alamat]').forEach((el) => (el.textContent = CONFIG.alamat));
    $$('[data-wa-tampil]').forEach((el) => (el.textContent = CONFIG.whatsappTampil));
    $$('[data-ornamen]').forEach((el) => (el.innerHTML = Art.ornamen()));
    $('#year').textContent = new Date().getFullYear();

    const q = encodeURIComponent(CONFIG.mapsQuery);
    $$('[data-maps]').forEach((a) => (a.href = `https://www.google.com/maps/search/?api=1&query=${q}`));
    const map = $('#mapFrame');
    const loadMap = () => { if (!map.src) map.src = `https://www.google.com/maps?q=${q}&output=embed`; };
    new IntersectionObserver((entries, obs) => {
      if (entries.some((e) => e.isIntersecting)) { loadMap(); obs.disconnect(); }
    }, { rootMargin: '400px' }).observe(map);

    // pengumuman + promo
    let teks = CONFIG.pengumuman;
    if (CONFIG.promo && CONFIG.promo.teks && (!CONFIG.promo.sampai || nowWIB().iso <= CONFIG.promo.sampai)) {
      teks = `✦ ${CONFIG.promo.teks} ✦`;
    }
    $('#announceText').textContent = teks;
  }

  /* ---------- Status buka / tutup ---------- */
  function updateStatus() {
    const { buka, tutup, hariTutup } = CONFIG.jam;
    const w = nowWIB();
    const t = w.hour + w.minute / 60;
    const openToday = !hariTutup.includes(w.day);
    const isOpen = openToday && t >= buka && t < tutup;
    const hh = (h) => String(h).padStart(2, '0') + '.00';
    let text;
    if (isOpen) {
      text = `Buka sekarang · tutup ${hh(tutup)}`;
    } else if (openToday && t < buka) {
      text = `Tutup · buka hari ini ${hh(buka)}`;
    } else {
      let d = (w.day + 1) % 7;
      let n = 1;
      while (hariTutup.includes(d) && n < 7) { d = (d + 1) % 7; n++; }
      const nama = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'][d];
      text = `Tutup · buka ${n === 1 ? 'besok' : nama} ${hh(buka)}`;
    }
    $$('[data-status]').forEach((el) => {
      el.classList.toggle('is-open', isOpen);
      el.querySelector('span').textContent = text;
    });
  }

  /* ---------- Media (foto asli atau ilustrasi) ---------- */
  function views(item) {
    if (item.foto && item.foto.length) return item.foto.map((src) => ({ src }));
    return [
      { view: 'depan', label: 'Tampak depan' },
      { view: 'atas', label: 'Detail atasan' },
      { view: 'bawah', label: 'Detail bawahan' },
    ];
  }

  function mediaHTML(item, v = views(item)[0], cls = '') {
    if (v.src) {
      return `<img class="${cls}" src="${esc(v.src)}" alt="${esc(item.nama)}" loading="lazy" decoding="async" data-fallback="${item.id}">`;
    }
    return Art.kebaya(item, { view: v.view, className: cls });
  }

  // foto gagal dimuat → ganti ilustrasi
  document.addEventListener('error', (e) => {
    const img = e.target;
    if (img.tagName === 'IMG' && img.dataset.fallback && byId[img.dataset.fallback]) {
      const tmp = document.createElement('div');
      tmp.innerHTML = Art.kebaya(byId[img.dataset.fallback], { className: img.className });
      img.replaceWith(tmp.firstElementChild);
    }
  }, true);

  /* ---------- Pilihanku (shortlist) ---------- */
  const BAG_KEY = 'ethania-pilihanku';
  let bag = store.get(BAG_KEY, []).filter((p) => byId[p.id]);
  const inBag = (id) => bag.some((p) => p.id === id);

  function saveBag() {
    store.set(BAG_KEY, bag);
    const n = bag.length;
    $$('[data-bag-count]').forEach((el) => {
      el.textContent = n;
      el.hidden = n === 0;
    });
    $$(`.heart[data-id]`).forEach((h) => h.setAttribute('aria-pressed', inBag(h.dataset.id)));
    if ($('#bag').open) renderBag();
  }

  function addToBag(id, ukuran, fromEl) {
    if (inBag(id)) {
      const p = bag.find((b) => b.id === id);
      if (ukuran) p.ukuran = ukuran;
      saveBag();
      return;
    }
    bag.push({ id, ukuran: ukuran || '' });
    saveBag();
    if (fromEl) flyToBag(fromEl, byId[id]);
    toast(`${byId[id].nama} disimpan ke Pilihanku`, { label: 'Lihat', fn: openBag });
  }

  function removeFromBag(id) {
    bag = bag.filter((p) => p.id !== id);
    saveBag();
  }

  function toggleBag(id, fromEl, ukuran) {
    if (inBag(id)) {
      removeFromBag(id);
      toast(`${byId[id].nama} dihapus dari Pilihanku`, { label: 'Batal', fn: () => addToBag(id, ukuran) });
    } else {
      addToBag(id, ukuran, fromEl);
    }
  }

  function flyToBag(fromEl, item) {
    const target = $$('[data-open-bag]').find((b) => b.offsetParent !== null);
    if (!target || reduceMotion) return bumpBag();
    const a = fromEl.getBoundingClientRect();
    const b = target.getBoundingClientRect();
    const dot = document.createElement('span');
    dot.className = 'fly';
    dot.style.background = item.ilustrasi?.atas || '#B8924A';
    dot.style.left = a.left + a.width / 2 + 'px';
    dot.style.top = a.top + a.height / 2 + 'px';
    document.body.appendChild(dot);
    const dx = b.left + b.width / 2 - (a.left + a.width / 2);
    const dy = b.top + b.height / 2 - (a.top + a.height / 2);
    dot.animate([
      { transform: 'translate(0,0) scale(1)', opacity: 1 },
      { transform: `translate(${dx * 0.45}px, ${dy * 0.45 - 90}px) scale(1.3)`, opacity: 1, offset: 0.45 },
      { transform: `translate(${dx}px, ${dy}px) scale(.4)`, opacity: 0.4 },
    ], { duration: 850, easing: 'cubic-bezier(.5,0,.3,1)' }).onfinish = () => {
      dot.remove();
      bumpBag();
    };
  }

  function bumpBag() {
    $$('[data-bag-count]').forEach((el) => {
      el.classList.remove('bump');
      void el.offsetWidth;
      el.classList.add('bump');
    });
  }

  function renderBag() {
    const list = $('#bagList');
    const foot = $('#bagFoot');
    if (!bag.length) {
      list.innerHTML = `<div class="bag-empty">${Art.ornamen()}<h3>Belum ada pilihan</h3>
        <p>Ketuk ikon hati di katalog untuk menyimpan kebaya favoritmu, lalu tanyakan semuanya sekaligus.</p>
        <button class="btn btn-dark" data-go-catalog>Lihat Katalog</button></div>`;
      foot.hidden = true;
      return;
    }
    foot.hidden = false;
    list.innerHTML = bag.map((p, i) => {
      const it = byId[p.id];
      return `<div class="bag-item" data-id="${it.id}" style="animation-delay:${i * 50}ms">
        <button class="bag-thumb" data-detail="${it.id}" aria-label="Lihat ${esc(it.nama)}">${mediaHTML(it)}</button>
        <div>
          <button class="bag-name" data-detail="${it.id}">${esc(it.nama)}</button>
          <p class="bag-meta">${it.id} · ${rupiahK(it.harga)} / ${CONFIG.durasiSewa}</p>
          <div class="bag-sizes" role="radiogroup" aria-label="Ukuran ${esc(it.nama)}">
            ${it.ukuran.map((u) => `<button role="radio" aria-checked="${p.ukuran === u}" data-bag-size="${u}">${u}</button>`).join('')}
          </div>
        </div>
        <button class="icon-btn bag-remove" data-bag-remove aria-label="Hapus ${esc(it.nama)}"><svg class="ic"><use href="#i-close"/></svg></button>
      </div>`;
    }).join('');
    updateBagLink();
  }

  function updateBagLink() {
    $('#bagSend').href = waLink(pesanBanyak(bag, { tanggal: $('#bagDate').value, nama: $('#bagName').value.trim() }));
  }

  function openBag() {
    renderBag();
    openDialog($('#bag'));
  }

  function initBag() {
    $$('[data-open-bag]').forEach((b) => b.addEventListener('click', openBag));
    const list = $('#bagList');
    list.addEventListener('click', (e) => {
      const row = e.target.closest('.bag-item');
      const size = e.target.closest('[data-bag-size]');
      const detail = e.target.closest('[data-detail]');
      if (e.target.closest('[data-go-catalog]')) {
        closeDialog($('#bag'));
        $('#katalog').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
        return;
      }
      if (size && row) {
        const p = bag.find((b) => b.id === row.dataset.id);
        p.ukuran = p.ukuran === size.dataset.bagSize ? '' : size.dataset.bagSize;
        store.set(BAG_KEY, bag);
        $$('[data-bag-size]', row).forEach((b) => b.setAttribute('aria-checked', b.dataset.bagSize === p.ukuran));
        updateBagLink();
      } else if (e.target.closest('[data-bag-remove]') && row) {
        row.classList.add('out');
        setTimeout(() => removeFromBag(row.dataset.id), 350);
      } else if (detail) {
        closeDialog($('#bag'));
        openDetail(detail.dataset.detail);
      }
    });
    $('#bagDate').min = nowWIB().iso;
    const saved = store.get('ethania-form', {});
    if (saved.nama) $('#bagName').value = saved.nama;
    if (saved.tanggal && saved.tanggal >= nowWIB().iso) $('#bagDate').value = saved.tanggal;
    ['#bagDate', '#bagName'].forEach((s) => $(s).addEventListener('input', () => {
      store.set('ethania-form', { nama: $('#bagName').value.trim(), tanggal: $('#bagDate').value });
      updateBagLink();
    }));
    $('#bagSend').addEventListener('click', updateBagLink);
    $('#bagClear').addEventListener('click', () => {
      const old = bag.slice();
      bag = [];
      saveBag();
      toast('Pilihanku dikosongkan', { label: 'Batal', fn: () => { bag = old; saveBag(); } });
    });
    saveBag();
  }

  /* ---------- Dialog helper ---------- */
  function openDialog(d) {
    if (d.open) return;
    d.showModal();
    document.documentElement.classList.add('lock');
    void d.offsetWidth; // pastikan state awal ter-render agar transisi berjalan
    d.classList.add('show');
  }

  function closeDialog(d) {
    if (!d.open) return;
    d.classList.remove('show');
    const done = () => {
      d.close();
      if (!$$('dialog[open]').length) document.documentElement.classList.remove('lock');
    };
    reduceMotion ? done() : setTimeout(done, 420);
  }

  function initDialogs() {
    $$('dialog').forEach((d) => {
      d.addEventListener('cancel', (e) => {
        e.preventDefault();
        d.id === 'detail' ? closeDetail() : closeDialog(d);
      });
      d.addEventListener('click', (e) => {
        if (e.target === d) d.id === 'detail' ? closeDetail() : closeDialog(d);
        if (e.target.closest('[data-close]')) d.id === 'detail' ? closeDetail() : closeDialog(d);
      });
    });
  }

  /* ---------- Toast ---------- */
  let toastTimer;
  function toast(msg, action) {
    const t = $('#toast');
    t.innerHTML = `<span>${esc(msg)}</span>${action ? `<button>${esc(action.label)}</button>` : ''}`;
    if (action) t.querySelector('button').onclick = () => { action.fn(); t.classList.remove('show'); };
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 3600);
  }

  /* ---------- Katalog ---------- */
  const state = { acara: 'semua', warna: '', q: '', ukuran: '', hijab: false, sort: 'populer' };

  function cardHTML(item, i) {
    const v = views(item);
    const alt = v[1] && v[1].src ? mediaHTML(item, v[1], 'alt') : '';
    // acara kedua disembunyikan di HP agar kode tidak terpotong
    const acara = item.acara.slice(0, 2).map((a, i) => `<span class="acara-${i + 1}"> · ${acaraLabel[a]}</span>`).join('');
    return `<article class="card" data-id="${item.id}" style="--i:${i}">
      <div class="card-visual">
      <button class="card-media" data-detail="${item.id}" data-cursor="view" data-cursor-label="Lihat" aria-label="Lihat detail ${esc(item.nama)}">
        ${mediaHTML(item, v[0])}${alt}
        ${item.label ? `<span class="badge">${esc(item.label)}</span>` : ''}
        <span class="card-view">Lihat Detail</span>
      </button>
      <button class="heart" data-id="${item.id}" aria-pressed="${inBag(item.id)}" aria-label="Simpan ${esc(item.nama)} ke Pilihanku">
        <svg class="ic"><use href="#i-heart"/></svg>
      </button>
      </div>
      <div class="card-body">
        <p class="card-code">${item.id}${acara}</p>
        <h3 class="card-name"><button data-detail="${item.id}">${esc(item.nama)}</button></h3>
        <p class="card-meta">
          <i class="swatch" style="background:${item.ilustrasi?.atas || '#ddd'}"></i>${esc(item.warna)}
          <span class="sep sep-size"></span><span class="tag-size">${ukuranRange(item.ukuran)}</span>
          ${item.hijab ? '<span class="sep"></span><span class="tag-hijab">Hijab friendly</span>' : ''}
        </p>
        <div class="card-foot">
          <p class="price">${rupiahK(item.harga)} <small>/ ${CONFIG.durasiSewa}</small></p>
          <a class="wa-mini" href="${waLink(pesanSatu(item))}" target="_blank" rel="noopener" aria-label="Tanya ${esc(item.nama)} via WhatsApp">
            <svg class="ic"><use href="#i-wa"/></svg><span>Tanya</span>
          </a>
        </div>
      </div>
    </article>`;
  }

  function filtered() {
    const q = state.q.trim().toLowerCase();
    let list = KATALOG.filter((it) => {
      if (state.acara !== 'semua' && !it.acara.includes(state.acara)) return false;
      if (state.warna && it.keluarga !== state.warna) return false;
      if (state.ukuran && !it.ukuran.includes(state.ukuran)) return false;
      if (state.hijab && !it.hijab) return false;
      if (q) {
        const hay = [it.nama, it.warna, it.id, it.bahan, it.label || '', ...it.acara, it.hijab ? 'hijab' : ''].join(' ').toLowerCase();
        return q.split(/\s+/).every((w) => hay.includes(w));
      }
      return true;
    });
    const sorters = {
      populer: (a, b) => b.populer - a.populer,
      murah: (a, b) => a.harga - b.harga || b.populer - a.populer,
      mahal: (a, b) => b.harga - a.harga || b.populer - a.populer,
      nama: (a, b) => a.nama.localeCompare(b.nama),
    };
    return list.sort(sorters[state.sort]);
  }

  function isFiltered() {
    return state.acara !== 'semua' || state.warna || state.q || state.ukuran || state.hijab;
  }

  function renderGrid() {
    const list = filtered();
    const grid = $('#grid');
    const paint = () => {
      grid.innerHTML = list.map(cardHTML).join('');
      $('#empty').hidden = list.length > 0;
      $('#resultCount').textContent = list.length
        ? `Menampilkan ${list.length} dari ${KATALOG.length} kebaya`
        : '';
      $('#resetFilter').hidden = !isFiltered();
    };
    paint();
  }

  function initCatalog() {
    // tab acara
    const tabs = $('#acaraTabs');
    tabs.innerHTML = [{ id: 'semua', label: 'Semua' }, ...ACARA]
      .map((a) => `<button role="tab" data-acara="${a.id}" aria-selected="${a.id === state.acara}">${a.label}</button>`)
      .join('') + '<span class="tabs-indicator" aria-hidden="true"></span>';
    const moveIndicator = () => {
      const active = $('[aria-selected="true"]', tabs);
      const ind = $('.tabs-indicator', tabs);
      ind.style.width = active.offsetWidth + 'px';
      ind.style.transform = `translateX(${active.offsetLeft}px)`;
    };
    tabs.addEventListener('click', (e) => {
      const b = e.target.closest('[data-acara]');
      if (!b) return;
      state.acara = b.dataset.acara;
      $$('[data-acara]', tabs).forEach((x) => x.setAttribute('aria-selected', x === b));
      moveIndicator();
      renderGrid();
    });
    addEventListener('resize', moveIndicator);
    document.fonts?.ready.then(moveIndicator);
    moveIndicator();

    // swatch warna
    const sw = $('#swatches');
    sw.innerHTML = `<button class="sw sw-all" data-warna="" aria-pressed="true" data-label="Semua warna" aria-label="Semua warna"></button>`
      + KELUARGA_WARNA.map((k) => `<button class="sw" style="--c:${k.hex}" data-warna="${k.id}" aria-pressed="false" data-label="${k.label}" aria-label="${k.label}"></button>`).join('');
    sw.addEventListener('click', (e) => {
      const b = e.target.closest('[data-warna]');
      if (!b) return;
      state.warna = state.warna === b.dataset.warna ? '' : b.dataset.warna;
      syncSwatches();
      renderGrid();
    });

    $('#hijabToggle').addEventListener('click', (e) => {
      state.hijab = !state.hijab;
      e.currentTarget.setAttribute('aria-pressed', state.hijab);
      renderGrid();
    });
    $('#sizeSelect').addEventListener('change', (e) => { state.ukuran = e.target.value; renderGrid(); });
    $('#sortSelect').addEventListener('change', (e) => { state.sort = e.target.value; renderGrid(); });
    let t;
    $('#searchInput').addEventListener('input', (e) => {
      clearTimeout(t);
      t = setTimeout(() => { state.q = e.target.value; renderGrid(); }, 160);
    });

    const reset = () => {
      Object.assign(state, { acara: 'semua', warna: '', q: '', ukuran: '', hijab: false });
      $('#searchInput').value = '';
      $('#sizeSelect').value = '';
      $('#hijabToggle').setAttribute('aria-pressed', 'false');
      $$('[data-acara]', tabs).forEach((x) => x.setAttribute('aria-selected', x.dataset.acara === 'semua'));
      moveIndicator();
      syncSwatches();
      renderGrid();
    };
    $('#resetFilter').addEventListener('click', reset);
    $('#emptyReset').addEventListener('click', reset);

    // klik di grid (delegasi)
    $('#grid').addEventListener('click', (e) => {
      const heart = e.target.closest('.heart');
      if (heart) {
        const id = heart.dataset.id;
        toggleBag(id, heart);
        heart.classList.remove('pop');
        void heart.offsetWidth;
        heart.classList.add('pop');
        return;
      }
      const d = e.target.closest('[data-detail]');
      if (d) openDetail(d.dataset.detail);
    });

    renderGrid();
  }

  function syncSwatches() {
    $$('#swatches [data-warna]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.warna === state.warna));
  }

  /* ---------- Detail kebaya ---------- */
  const detail = { item: null, ukuran: '', slide: 0, pushed: false };

  function detailHTML(item) {
    const v = views(item);
    const related = KATALOG
      .filter((k) => k.id !== item.id)
      .map((k) => ({ k, s: (k.keluarga === item.keluarga ? 3 : 0) + (k.vibe === item.vibe ? 2 : 0) + k.acara.filter((a) => item.acara.includes(a)).length + (k.hijab === item.hijab ? 1 : 0) }))
      .sort((a, b) => b.s - a.s || b.k.populer - a.k.populer)
      .slice(0, 3)
      .map(({ k }) => k);
    const tanggal = store.get('ethania-form', {}).tanggal || '';

    return `
      <div class="grabber" aria-hidden="true"></div>
      <button class="icon-btn modal-close" data-close aria-label="Tutup"><svg class="ic"><use href="#i-close"/></svg></button>
      <div class="gallery">
        <div class="gallery-main" id="galleryMain" data-cursor="link">
          <div class="gallery-track" id="galleryTrack">
            ${v.map((x, i) => `<div class="gallery-slide ${i === 0 ? 'current' : ''}">${mediaHTML(item, x)}</div>`).join('')}
          </div>
        </div>
        ${v.length > 1 ? `<div class="thumbs" role="tablist" aria-label="Galeri">
          ${v.map((x, i) => `<button class="thumb ${i === 0 ? 'active' : ''}" data-slide="${i}" aria-label="${esc(x.label || 'Foto ' + (i + 1))}">${mediaHTML(item, x)}</button>`).join('')}
        </div>` : ''}
        <p class="gallery-hint">${finePointer ? 'Klik gambar untuk zoom' : 'Geser untuk melihat detail'}</p>
      </div>
      <div class="info" id="detailInfo">
        <div class="info-top">
          ${item.label ? `<span class="info-tag">${esc(item.label)}</span>` : ''}
          <span class="info-code">${item.id}</span>
        </div>
        <h2 id="detailName">${esc(item.nama)}</h2>
        <p class="info-color"><i class="swatch" style="background:${item.ilustrasi?.atas}"></i>${esc(item.warna)}${item.hijab ? ' · Hijab friendly' : ''}</p>
        <p class="info-price">${rupiah(item.harga)} <small>/ ${CONFIG.durasiSewa}</small></p>
        <p class="info-desc">${esc(item.deskripsi)}</p>
        <dl class="specs">
          <div><dt>Bahan</dt><dd>${esc(item.bahan)}</dd></div>
          <div><dt>Termasuk</dt><dd>${item.termasuk.map(esc).join(', ')}</dd></div>
          <div><dt>Cocok untuk</dt><dd>${item.acara.map((a) => acaraLabel[a]).join(', ')}</dd></div>
        </dl>

        <div class="field-label"><span>Pilih ukuran</span>
          <button type="button" data-size-guide><svg class="ic"><use href="#i-ruler"/></svg>Panduan ukuran</button>
        </div>
        <div class="sizes" role="radiogroup" aria-label="Ukuran">
          ${item.ukuran.map((u) => `<button class="size" role="radio" aria-checked="false" data-size="${u}">${u}</button>`).join('')}
        </div>
        <p class="size-flex">Belum yakin? Lewati saja — admin akan bantu saat fitting.</p>

        <label class="field-label" for="detailDate"><span>Tanggal acara</span></label>
        <input class="date-input" type="date" id="detailDate" min="${nowWIB().iso}" value="${tanggal >= nowWIB().iso ? tanggal : ''}">

        <div class="info-actions">
          <a class="btn btn-dark btn-lg magnetic" id="detailWA" href="#" target="_blank" rel="noopener">
            <svg class="ic"><use href="#i-wa"/></svg> Tanya via WhatsApp
          </a>
          <button class="square-btn" id="detailSave" aria-pressed="${inBag(item.id)}" aria-label="Simpan ke Pilihanku"><svg class="ic"><use href="#i-heart"/></svg></button>
          <button class="square-btn" id="detailShare" aria-label="Bagikan"><svg class="ic"><use href="#i-share"/></svg></button>
        </div>
        <p class="info-note"><svg class="ic"><use href="#i-spark"/></svg>Pesan otomatis berisi nama kebaya, ukuran & tanggal acaramu.</p>

        <div class="related">
          <h4>Kamu mungkin juga suka</h4>
          <div class="related-row">
            ${related.map((k) => `<button data-related="${k.id}"><div class="related-media">${mediaHTML(k)}</div><p>${esc(k.nama)}</p><span>${rupiahK(k.harga)}</span></button>`).join('')}
          </div>
        </div>
      </div>`;
  }

  function updateDetailWA() {
    if (!detail.item) return;
    $('#detailWA').href = waLink(pesanSatu(detail.item, { ukuran: detail.ukuran, tanggal: $('#detailDate').value }));
  }

  function goSlide(i) {
    const track = $('#galleryTrack');
    if (!track) return;
    const n = track.children.length;
    detail.slide = (i + n) % n;
    track.style.transform = `translateX(-${detail.slide * 100}%)`;
    [...track.children].forEach((s, k) => s.classList.toggle('current', k === detail.slide));
    $$('.thumb').forEach((t, k) => t.classList.toggle('active', k === detail.slide));
    $('#galleryMain').classList.remove('zoom');
  }

  function openDetail(id, { push = true } = {}) {
    const item = byId[id];
    if (!item) return;
    const dlg = $('#detail');
    const wasOpen = dlg.open;
    detail.item = item;
    detail.ukuran = (bag.find((b) => b.id === id) || {}).ukuran || '';
    detail.slide = 0;
    $('#detailBody').innerHTML = detailHTML(item);
    if (detail.ukuran) $(`.size[data-size="${detail.ukuran}"]`)?.setAttribute('aria-checked', 'true');
    updateDetailWA();
    bindDetail();
    $('#detailBody').scrollTop = 0;
    const info = $('#detailInfo');
    if (info) info.scrollTop = 0;

    if (push) {
      const hash = '#kebaya/' + id;
      if (wasOpen) history.replaceState({ modal: id }, '', hash);
      else if (location.hash !== hash) { history.pushState({ modal: id }, '', hash); detail.pushed = true; }
    }
    openDialog(dlg);
  }

  function closeDetail() {
    const dlg = $('#detail');
    if (detail.pushed) {
      detail.pushed = false;
      history.back(); // popstate akan menutup dialog
    } else {
      if (location.hash.startsWith('#kebaya/')) history.replaceState(null, '', location.pathname + location.search);
      closeDialog(dlg);
    }
  }

  function bindDetail() {
    const body = $('#detailBody');
    body.onclick = (e) => {
      const s = e.target.closest('[data-size]');
      if (s) {
        detail.ukuran = detail.ukuran === s.dataset.size ? '' : s.dataset.size;
        $$('.size', body).forEach((b) => b.setAttribute('aria-checked', b.dataset.size === detail.ukuran));
        if (inBag(detail.item.id)) addToBag(detail.item.id, detail.ukuran);
        updateDetailWA();
        return;
      }
      const th = e.target.closest('[data-slide]');
      if (th) return goSlide(Number(th.dataset.slide));
      const rel = e.target.closest('[data-related]');
      if (rel) return openDetail(rel.dataset.related);
      if (e.target.closest('[data-size-guide]')) return openDialog($('#sizeGuide'));
      if (e.target.closest('#detailSave')) {
        const btn = $('#detailSave');
        toggleBag(detail.item.id, btn, detail.ukuran);
        btn.setAttribute('aria-pressed', inBag(detail.item.id));
        return;
      }
      if (e.target.closest('#detailShare')) return share(detail.item);
    };
    $('#detailDate').addEventListener('input', (e) => {
      const f = store.get('ethania-form', {});
      store.set('ethania-form', { ...f, tanggal: e.target.value });
      if ($('#bagDate')) $('#bagDate').value = e.target.value;
      updateDetailWA();
    });

    // galeri: zoom (desktop) & swipe (mobile)
    const main = $('#galleryMain');
    main.addEventListener('click', (e) => {
      if (!finePointer) return;
      const r = main.getBoundingClientRect();
      main.style.setProperty('--zx', ((e.clientX - r.left) / r.width) * 100 + '%');
      main.style.setProperty('--zy', ((e.clientY - r.top) / r.height) * 100 + '%');
      main.classList.toggle('zoom');
    });
    main.addEventListener('mousemove', (e) => {
      if (!main.classList.contains('zoom')) return;
      const r = main.getBoundingClientRect();
      $$('.gallery-slide.current > *', main).forEach((el) => {
        el.style.transformOrigin = `${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`;
      });
    });
    main.addEventListener('mouseleave', () => main.classList.remove('zoom'));
    let x0 = null;
    main.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
    main.addEventListener('touchend', (e) => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 40) goSlide(detail.slide + (dx < 0 ? 1 : -1));
      x0 = null;
    });
  }

  async function share(item) {
    const url = `${location.origin}${location.pathname}#kebaya/${item.id}`;
    const data = { title: `${item.nama} — ${CONFIG.nama}`, text: `Lihat kebaya ${item.nama} di ${CONFIG.nama} 🤍`, url };
    try {
      if (navigator.share) return await navigator.share(data);
      await navigator.clipboard.writeText(url);
      toast('Link kebaya disalin');
    } catch { /* dibatalkan */ }
  }

  function initRouting() {
    addEventListener('popstate', () => {
      const m = location.hash.match(/^#kebaya\/(.+)$/);
      if (m && byId[m[1]]) {
        openDetail(m[1], { push: false });
      } else if ($('#detail').open) {
        detail.pushed = false;
        closeDialog($('#detail'));
      }
    });
    const m = location.hash.match(/^#kebaya\/(.+)$/);
    if (m && byId[m[1]]) setTimeout(() => openDetail(m[1], { push: false }), 500);
  }

  /* ---------- Hero ---------- */
  function initHero() {
    const ids = CONFIG.unggulan.filter((id) => byId[id]);
    const slides = $('#heroSlides');
    const dots = $('#heroDots');
    slides.innerHTML = ids.map((id, i) => `<div class="hero-slide ${i === 0 ? 'active' : ''}">${mediaHTML(byId[id])}</div>`).join('');
    dots.innerHTML = ids.map((id, i) => `<button role="tab" aria-label="${esc(byId[id].nama)}" class="${i === 0 ? 'active' : ''}"></button>`).join('');
    let cur = 0;
    let timer;
    const DUR = 4200;
    dots.style.setProperty('--dur', DUR + 'ms');

    const setCard = (item) => {
      $('#heroLabel').textContent = item.label || 'Ready to Rent';
      $('#heroName').textContent = item.nama;
      $('#heroSwatch').style.background = item.ilustrasi?.atas;
      $('#heroPrice').textContent = `${item.warna} · ${rupiahK(item.harga)}`;
    };

    const go = (i) => {
      cur = (i + ids.length) % ids.length;
      $$('.hero-slide', slides).forEach((s, k) => s.classList.toggle('active', k === cur));
      $$('button', dots).forEach((d, k) => {
        d.classList.remove('active');
        if (k === cur) { void d.offsetWidth; d.classList.add('active'); }
      });
      const card = $('#heroCard');
      card.classList.add('swap');
      setTimeout(() => { setCard(byId[ids[cur]]); card.classList.remove('swap'); }, 300);
      clearTimeout(timer);
      if (!reduceMotion) timer = setTimeout(() => go(cur + 1), DUR);
    };

    setCard(byId[ids[0]]);
    dots.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (b) go([...dots.children].indexOf(b));
    });
    $('#heroCard').addEventListener('click', () => openDetail(ids[cur]));
    $('.hero-arch').addEventListener('click', () => openDetail(ids[cur]));
    $('.hero-arch').setAttribute('data-cursor', 'view');
    $('.hero-arch').setAttribute('data-cursor-label', 'Lihat');
    if (!reduceMotion) timer = setTimeout(() => go(1), DUR);

    // parallax mouse
    const visual = $('#heroVisual');
    if (finePointer && !reduceMotion) {
      const layers = $$('[data-depth]', visual);
      $('.hero').addEventListener('mousemove', (e) => {
        const r = visual.getBoundingClientRect();
        const x = (e.clientX - (r.left + r.width / 2)) / r.width;
        const y = (e.clientY - (r.top + r.height / 2)) / r.height;
        layers.forEach((l) => {
          const d = Number(l.dataset.depth);
          l.style.transform = `translate3d(${x * d}px, ${y * d}px, 0)`;
        });
      });
    }

    // judul: pecah per kata untuk animasi
    const title = $('[data-split]');
    let i = 0;
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.append(' '); return; }
            const w = document.createElement('span');
            w.className = 'w';
            w.innerHTML = `<span style="--i:${i++}">${esc(part)}</span>`;
            frag.append(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) {
          walk(n);
        }
      });
    };
    walk(title);
  }

  /* ---------- Colour stories ---------- */
  function initStories() {
    const row = $('#stories');
    row.innerHTML = CERITA_WARNA.filter((c) => byId[c.id]).map((c, i) => {
      const it = byId[c.id];
      return `<button class="story ${i === 0 ? 'active' : ''}" data-story="${it.id}" style="--story:${it.ilustrasi?.atas}" data-cursor="view" data-cursor-label="Buka" aria-label="${esc(c.judul)} — buka ${esc(it.nama)}">
        <div class="story-art">${mediaHTML(it)}</div>
        <span class="story-title">${esc(c.judul)}</span>
        <div class="story-body">
          <p class="story-quote">“${esc(c.kutipan)}”</p>
          <p class="story-name">${esc(it.nama)}</p>
          <span class="story-link">Lihat kebaya <svg class="ic"><use href="#i-arrow"/></svg></span>
        </div>
      </button>`;
    }).join('');
    const activate = (el) => $$('.story', row).forEach((s) => s.classList.toggle('active', s === el));
    row.addEventListener('mouseover', (e) => {
      const s = e.target.closest('.story');
      if (s && finePointer) activate(s);
    });
    row.addEventListener('focusin', (e) => {
      const s = e.target.closest('.story');
      if (s) activate(s);
    });
    row.addEventListener('click', (e) => {
      const s = e.target.closest('.story');
      if (s) openDetail(s.dataset.story);
    });
  }

  /* ---------- Style finder ---------- */
  const KUIS = [
    {
      key: 'acara',
      q: 'Kebayanya untuk acara apa?',
      opsi: [
        { v: 'wisuda', label: 'Wisuda', sub: 'Graduation day', icon: 'i-cap' },
        { v: 'lamaran', label: 'Lamaran', sub: 'Engagement & tunangan', icon: 'i-ring' },
        { v: 'kondangan', label: 'Kondangan', sub: 'Wedding guest', icon: 'i-glass' },
        { v: 'semua', label: 'Belum pasti', sub: 'Tunjukkan semuanya', icon: 'i-spark' },
      ],
    },
    {
      key: 'hijab',
      q: 'Kamu berhijab?',
      opsi: [
        { v: true, label: 'Ya, berhijab', sub: 'Kerah tinggi & potongan panjang', icon: 'i-hijab' },
        { v: false, label: 'Tidak', sub: 'Semua model cocok', icon: 'i-bare' },
      ],
    },
    {
      key: 'vibe',
      q: 'Vibe warna favoritmu?',
      opsi: [
        { v: 'soft', label: VIBE.soft, sub: 'Manis & dreamy', sw: ['#EBB8C0', '#F2E3A4', '#B4C3A5'] },
        { v: 'bold', label: VIBE.bold, sub: 'Regal & dramatis', sw: ['#7A1F35', '#5C1624', '#6C1F2B'] },
        { v: 'netral', label: VIBE.netral, sub: 'Timeless & anggun', sw: ['#EFE5D3', '#A67B8B', '#C6A468'] },
        { v: 'cool', label: VIBE.cool, sub: 'Segar & modern', sw: ['#BCD1DE', '#1F2B4E', '#2E6E72'] },
      ],
    },
  ];

  function initFinder() {
    const stage = $('#finderStage');
    const prog = $$('#finderProgress li');
    const answers = {};
    let step = 0;

    const setProgress = () => prog.forEach((li, i) => {
      li.classList.toggle('done', i < step);
      li.classList.toggle('current', i === step);
    });

    const renderStep = () => {
      setProgress();
      const s = KUIS[step];
      stage.innerHTML = `<div class="finder-step">
        <p class="finder-count">Pertanyaan ${step + 1} dari ${KUIS.length}</p>
        <h3 class="finder-q">${s.q}</h3>
        <div class="opts">
          ${s.opsi.map((o, i) => `<button class="opt ${answers[s.key] === o.v ? 'picked' : ''}" data-opt="${i}">
            ${o.icon ? `<svg class="ic-lg"><use href="#${o.icon}"/></svg>` : ''}
            ${o.sw ? `<span class="opt-swatches">${o.sw.map((c) => `<i style="background:${c}"></i>`).join('')}</span>` : ''}
            <span class="opt-label">${o.label}</span>
            <span class="opt-sub">${o.sub}</span>
          </button>`).join('')}
        </div>
        ${step > 0 ? '<button class="link-btn finder-back" data-back>← Kembali</button>' : ''}
      </div>`;
    };

    const score = (it) => {
      let s = 0;
      const why = [];
      if (answers.acara === 'semua' || it.acara.includes(answers.acara)) {
        s += 3;
        if (answers.acara !== 'semua') why.push(`Cocok untuk ${acaraLabel[answers.acara].toLowerCase()}`);
      }
      if (answers.hijab) {
        if (it.hijab) { s += 4; why.push('Hijab friendly'); } else s -= 3;
      }
      if (it.vibe === answers.vibe) { s += 3; why.push(VIBE[answers.vibe]); }
      return { it, s: s + it.populer / 100, why };
    };

    const renderResult = () => {
      step = KUIS.length;
      setProgress();
      const top = KATALOG.map(score).sort((a, b) => b.s - a.s).slice(0, 3);
      const ids = top.map((t) => t.it.id);
      const pesan = pesanBanyak(ids.map((id) => ({ id, ukuran: '' })), { tanggal: store.get('ethania-form', {}).tanggal });
      stage.innerHTML = `<div class="finder-step finder-result">
        <p class="finder-count">Hasil untukmu</p>
        <h3>Kebaya yang paling <em>kamu banget</em></h3>
        <p>Ketuk untuk melihat detail, atau tanyakan ketiganya sekaligus.</p>
        <div class="picks">
          ${top.map((t, i) => `<button class="pick" data-detail="${t.it.id}" style="--i:${i}" data-cursor="view" data-cursor-label="Lihat">
            <div class="pick-media">${mediaHTML(t.it)}<span class="pick-rank">${i === 0 ? 'Top match' : '#' + (i + 1)}</span></div>
            <p class="pick-name">${esc(t.it.nama)}</p>
            <p class="pick-why">${t.why.join(' · ') || esc(t.it.warna)}</p>
          </button>`).join('')}
        </div>
        <div class="finder-actions">
          <a class="btn btn-dark magnetic" href="${waLink(pesan)}" target="_blank" rel="noopener"><svg class="ic"><use href="#i-wa"/></svg> Tanya ketiganya</a>
          <button class="btn btn-ghost" data-save-all>Simpan semua</button>
          <button class="link-btn" data-restart>Ulangi</button>
        </div>
      </div>`;
      stage.dataset.ids = ids.join(',');
    };

    stage.addEventListener('click', (e) => {
      const o = e.target.closest('[data-opt]');
      if (o) {
        const s = KUIS[step];
        answers[s.key] = s.opsi[Number(o.dataset.opt)].v;
        o.classList.add('picked');
        setTimeout(() => {
          step++;
          step < KUIS.length ? renderStep() : renderResult();
        }, 260);
        return;
      }
      if (e.target.closest('[data-back]')) { step--; renderStep(); return; }
      if (e.target.closest('[data-restart]')) { step = 0; Object.keys(answers).forEach((k) => delete answers[k]); renderStep(); return; }
      if (e.target.closest('[data-save-all]')) {
        const btn = e.target.closest('[data-save-all]');
        stage.dataset.ids.split(',').forEach((id) => { if (!inBag(id)) addToBag(id, '', btn); });
        toast('Tiga kebaya disimpan ke Pilihanku', { label: 'Lihat', fn: openBag });
        return;
      }
      const d = e.target.closest('[data-detail]');
      if (d) openDetail(d.dataset.detail);
    });

    renderStep();
  }

  /* ---------- FAQ ---------- */
  function initFAQ() {
    const list = $('#faqList');
    list.innerHTML = FAQ.map((f, i) => `<div class="faq-item" data-reveal style="--d:${i * 0.05}s">
      <button class="faq-q" aria-expanded="false" aria-controls="faq${i}" id="faqq${i}">${esc(f.q)}<span class="faq-icon" aria-hidden="true"></span></button>
      <div class="faq-a" id="faq${i}" role="region" aria-labelledby="faqq${i}"><div><p>${esc(f.a)}</p></div></div>
    </div>`).join('');
    list.addEventListener('click', (e) => {
      const q = e.target.closest('.faq-q');
      if (!q) return;
      const item = q.parentElement;
      const open = !item.classList.contains('open');
      $$('.faq-item.open', list).forEach((x) => { x.classList.remove('open'); $('.faq-q', x).setAttribute('aria-expanded', 'false'); });
      item.classList.toggle('open', open);
      q.setAttribute('aria-expanded', open);
    });
  }

  /* ---------- Panduan ukuran ---------- */
  function initSizeGuide() {
    const { kolom, baris } = PANDUAN_UKURAN;
    $('#sizeTable').innerHTML = `<thead><tr>${kolom.map((k) => `<th>${esc(k)}</th>`).join('')}</tr></thead>
      <tbody>${baris.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody>`;
  }

  /* ---------- Header, menu, dock, FAB ---------- */
  function initChrome() {
    const header = $('#header');
    let lastY = scrollY;
    let ticking = false;

    const onScroll = () => {
      const y = scrollY;
      header.classList.toggle('scrolled', y > 40);
      const down = y > lastY && y > 300;
      if (!$('#mobileMenu').classList.contains('show')) header.classList.toggle('hide', down);
      lastY = y;
      stepsProgress();
      ticking = false;
    };
    addEventListener('scroll', () => {
      if (!ticking) { requestAnimationFrame(onScroll); ticking = true; }
    }, { passive: true });

    // tandai menu sesuai section yang sedang dilihat
    const links = $$('.nav a');
    const navObserver = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          links.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === '#' + en.target.id));
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    links.forEach((a) => { const s = $(a.getAttribute('href')); if (s) navObserver.observe(s); });

    // menu mobile
    const btn = $('#menuBtn');
    const menu = $('#mobileMenu');
    const setMenu = (open) => {
      btn.setAttribute('aria-expanded', open);
      btn.innerHTML = `<svg class="ic"><use href="#${open ? 'i-close' : 'i-menu'}"/></svg>`;
      document.documentElement.classList.toggle('lock', open);
      if (open) {
        menu.hidden = false;
        header.classList.remove('hide');
        requestAnimationFrame(() => menu.classList.add('show'));
      } else {
        menu.classList.remove('show');
        setTimeout(() => { if (!menu.classList.contains('show')) menu.hidden = true; }, 400);
      }
    };
    btn.addEventListener('click', () => setMenu(btn.getAttribute('aria-expanded') !== 'true'));
    menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });

    // FAB
    const fab = $('#fab');
    const fabBtn = $('#fabBtn');
    const fabMenu = $('#fabMenu');
    fabBtn.addEventListener('click', () => {
      const open = !fab.classList.contains('open');
      fab.classList.toggle('open', open);
      fabMenu.hidden = !open;
      fabBtn.setAttribute('aria-expanded', open);
    });
    document.addEventListener('click', (e) => {
      if (fab.classList.contains('open') && !fab.contains(e.target)) {
        fab.classList.remove('open');
        fabMenu.hidden = true;
        fabBtn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  /* ---------- Langkah sewa: garis progres ---------- */
  function stepsProgress() {
    const wrap = $('#steps');
    if (!wrap) return;
    const vh = innerHeight;
    const r = wrap.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, (vh * 0.8 - r.top) / (r.height + vh * 0.25)));
    $('#stepsLine').style.setProperty('--p', p);
    $$('.step', wrap).forEach((s, i) => {
      const lit = isMobile() ? s.getBoundingClientRect().top < vh * 0.7 : p >= i / 4 + 0.02;
      s.classList.toggle('lit', lit);
    });
  }

  /* ---------- Reveal on scroll ---------- */
  function initReveal() {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add('in');
          io.unobserve(en.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    $$('[data-reveal], [data-split]').forEach((el) => io.observe(el));
  }

  /* ---------- Kursor & tombol magnetis ---------- */
  function initCursor() {
    if (!finePointer || reduceMotion) return;
    const c = $('#cursor');
    const label = $('span', c);
    let x = -100, y = -100, cx = -100, cy = -100;
    addEventListener('mousemove', (e) => { x = e.clientX; y = e.clientY; c.classList.add('on'); }, { passive: true });
    document.addEventListener('mouseleave', () => c.classList.remove('on'));
    const loop = () => {
      cx += (x - cx) * 0.2;
      cy += (y - cy) * 0.2;
      c.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
      requestAnimationFrame(loop);
    };
    loop();
    document.addEventListener('mouseover', (e) => {
      const t = e.target.closest('[data-cursor], a, button, select, input, label');
      if (!t) { c.dataset.mode = ''; return; }
      if (t.dataset.cursor === 'view') {
        c.dataset.mode = 'view';
        label.textContent = t.dataset.cursorLabel || 'Lihat';
      } else {
        c.dataset.mode = t.closest('dialog') ? '' : 'link';
        label.textContent = '';
      }
    });
  }

  function initMagnetic() {
    if (!finePointer || reduceMotion) return;
    document.addEventListener('mousemove', (e) => {
      const m = e.target.closest('.magnetic');
      $$('.magnetic.pull').forEach((el) => {
        if (el !== m) { el.classList.remove('pull'); el.style.transform = ''; }
      });
      if (!m) return;
      const r = m.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width / 2)) * 0.18;
      const dy = (e.clientY - (r.top + r.height / 2)) * 0.28;
      m.classList.add('pull');
      m.style.transform = `translate(${dx}px, ${dy}px)`;
    }, { passive: true });
  }

  /* ---------- Preloader ---------- */
  function initLoader() {
    const loader = $('#loader');
    let seen = false;
    try { seen = sessionStorage.getItem('ethania-seen') === '1'; sessionStorage.setItem('ethania-seen', '1'); } catch { /* abaikan */ }
    if (seen || reduceMotion) {
      loader.classList.add('skip');
      return;
    }
    const finish = () => loader.classList.add('done');
    Promise.race([
      Promise.all([document.fonts?.ready, new Promise((r) => setTimeout(r, 1500))]),
      new Promise((r) => setTimeout(r, 2600)),
    ]).then(finish);
  }

  /* ---------- Mulai ---------- */
  let started = false;
  document.addEventListener('DOMContentLoaded', init);
  if (document.readyState !== 'loading') init();

  function init() {
    if (started) return;
    started = true;
    bindStaticWA();
    initLoader();
    updateStatus();
    setInterval(updateStatus, 60 * 1000);
    initHero();
    initStories();
    initCatalog();
    initBag();
    initFinder();
    initFAQ();
    initSizeGuide();
    initDialogs();
    initChrome();
    initReveal();
    initCursor();
    initMagnetic();
    initRouting();
    stepsProgress();
  }
})();
