/* ==========================================================================
   ETHANIA ERP — Kantor virtual AI Agent: adegan 3D (three.js)
   --------------------------------------------------------------------------
   Butik Ethania sebagai kantor mungil: tiap agen punya meja dan tempat
   mengambil datanya. Halaman AI Agent (../agent.js) memanggil work()/rest()
   mengikuti alat yang sedang dijalankan, jadi yang terlihat di sini adalah
   pekerjaan yang benar-benar terjadi.
   Mesinnya (peta jalan, pose, label, lampu) dipindahkan dari AI Virtual Office
   RBC Group; isi ruangan, karakter, dan aksesorinya khas Ethania.
   Hemat daya: kantor yang diam digambar ±30 fps, berhenti saat tab tersembunyi,
   di luar layar, atau pengguna memilih "kurangi gerakan".
   ========================================================================== */
import {
  AmbientLight, BoxGeometry, CanvasTexture, Color, CylinderGeometry, DirectionalLight, Group, HemisphereLight, IcosahedronGeometry,
  Mesh, MeshBasicMaterial, MeshLambertMaterial, MOUSE, PCFSoftShadowMap, PerspectiveCamera, PlaneGeometry, PointLight, Raycaster, RepeatWrapping,
  RingGeometry, Scene, SRGBColorSpace, TOUCH, Vector2, Vector3, WebGLRenderer, OrbitControls,
} from '../../vendor/three.min.js';
import { NavGrid } from './nav.js';
import { AGENTS, ROOMS } from './agents.js';

const mq = (q) => typeof matchMedia === 'function' && matchMedia(q).matches;
/** HP entry level (RAM ≤ 4 GB / ≤ 4 inti di Android) atau mode hemat data: tanpa antialias, resolusi kanvas diturunkan. */
const liteDevice = () => {
    if (typeof navigator === 'undefined') return false;
    if (navigator.connection?.saveData === true) return true;
    if (!mq('(pointer: coarse)')) return false;
    if (typeof navigator.deviceMemory === 'number' && navigator.deviceMemory <= 4) return true;
    return /Android/i.test(navigator.userAgent) && typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 4;
};
const calmMotion = () => mq('(prefers-reduced-motion: reduce)') || liteDevice();

/** Tempat menunggu di Ruang Fitting untuk agen yang datanya tidak boleh dibaca penanya. */
const LOUNGE_SPOTS = [[-8.6, 3.9], [-6.7, 4.4], [-4.9, 3.9], [-5.6, 2.2], [-6.9, 2.4]];
/** Tempat singgah saat senggang. `staff` = hanya agen yang punya akses. */
/** Pusat pandangan bawaan: sedikit ke kiri gedung supaya lapangan tenis di sampingnya ikut terlihat. */
const HOME = new Vector3(-2.3, 0.4, 0.9);
const IDLE_SPOTS = [
    { id: 'teh', at: [8.5, 2.9], face: Math.PI / 2, text: 'Menyeduh teh melati', act: 'sip' },
    { id: 'tirai', at: [-8.25, 5.4], face: -Math.PI / 2, text: 'Merapikan tirai fitting', act: 'type' },
    { id: 'cermin', at: [-8.9, 4.1], face: -Math.PI / 2, text: 'Ngaca sebentar', act: 'look' },
    { id: 'regang', at: [-7.4, 3.6], face: 0.3, text: 'Regangkan badan', act: 'stretch' },
    { id: 'papan', at: [-1.3, 1.1], face: Math.PI, text: 'Lihat papan butik', act: 'look', staff: true },
    { id: 'kemas', at: [-3.85, -1.2], face: 0, text: 'Mengemas pesanan', act: 'type' },
    { id: 'manekin', at: [2.2, -1.1], face: Math.PI / 2, text: 'Merapikan manekin', act: 'type' },
    { id: 'bunga', at: [5.8, -0.9], face: -Math.PI / 2, text: 'Menata bunga', act: 'look' },
];
const LOOKS = {
    light: { sky: '#d9edf7', grass: '#9ccf7a', path: '#f1e5cf', win: '#b5dcf2', sunColor: '#fff4e0', hemiColor: '#ffffff', lamp: '#ffe2b0', sun: 2.3, hemi: 1.15, ambient: 0.35, night: false },
    dark: { sky: '#17121f', grass: '#2b4435', path: '#6b625a', win: '#2b2740', sunColor: '#b9c3ff', hemiColor: '#a9b0de', lamp: '#ffd9a0', sun: 0.6, hemi: 0.36, ambient: 0.16, night: true },
};
const TINTS = ['sky', 'grass', 'path', 'win', 'sunColor', 'hemiColor'];
const LEVELS = ['sun', 'hemi', 'ambient'];
const UNIT = new BoxGeometry(1, 1, 1);
/** Tinggi label di atas kepala (kepala besar + sanggul/mahkota). */
const HEAD_Y = 2.3;
/** Tanpa mouse/sentuhan/keyboard selama ini, gerak hiasan berhenti sampai ada masukan lagi. */
const NAP_MS = 5 * 60_000;
const SKIN = '#f3c7a2';
const GOLD = '#c9a45c';
const GOLD_L = '#e8d3a0';
const BROWN = '#2a211b';
const BURGUNDY = '#8e2f48';
/** Warna kebaya di rak, manekin, dan hiasan (urutan kategori dashboard). */
const KEBAYA = ['#c9a45c', '#9b2f48', '#7fa3d1', '#7fb08a', '#9b7cc4', '#e0926b', '#e08aa3', '#f6ebd9'];
/** Tinggi mata (dikecilkan sesaat saat berkedip). */
const EYE_H = 0.13;
/** Pinggul turun sebanyak ini saat duduk (satuan badan agen). */
const SIT_DROP = 0.2;
/** Tinggi mulut tertutup. */
const MOUTH_H = 0.03;
const TAU = Math.PI * 2;
/** Selisih sudut terpendek, hasil di (−π, π]. */
const wrap = (x) => ((((x + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
const smooth = (a, b, x) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
};
const rand = (a, b) => a + Math.random() * (b - a);
/** Lampu yang baru dinyalakan: berkedip dua kali lalu terang penuh (u = detik sejak dinyalakan). */
const flicker = (u) => (u < 0.07 ? 0.7 : u < 0.14 ? 0.08 : u < 0.24 ? 0.9 : u < 0.31 ? 0.25 : Math.min(1, 0.55 + (u - 0.31) * 0.9));
export class OfficeScene {
    host;
    events;
    renderer;
    scene = new Scene();
    camera = new PerspectiveCamera(32, 1, 0.5, 320);
    controls;
    labels;
    agents = new Map();
    mats = new Map();
    owned = [];
    glow = [];
    nav = new NavGrid(-10, -6, 10, 6);
    /** Tempat singgah yang sedang dipakai. */
    taken = new Set();
    lamps = [];
    /** Sasaran klik/sorot: kotak tak terlihat di tiap agen dan lampu. */
    picks = [];
    trees = [];
    /** Lapangan tenis: bola dari mesin pelontar dan Choco, anjing yang mengejarnya (lihat buildWorld dan breathe). */
    tennis = null;
    steam = [];
    /** Kucing butik yang manja: Oyen, Mochi, Cimol (lihat addPet). */
    pets = [];
    ray = new Raycaster();
    ndc = new Vector2();
    ring;
    ro;
    io;
    sun;
    hemi;
    ambient;
    grass;
    pathMat;
    winMat;
    hitMat;
    sky = new Color();
    tints;
    levels = { sun: { from: 0, to: 0 }, hemi: { from: 0, to: 0 }, ambient: { from: 0, to: 0 } };
    /** "Kurangi gerakan" atau mode hemat (HP entry level): kantor yang diam tidak digambar ulang, agen tidak berjalan-jalan. */
    reduced = calmMotion();
    coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
    theme = null;
    /** Kemajuan peralihan suasana 0..1 (1 = selesai). */
    fade = 1;
    lit = false;
    raf = 0;
    prev = 0;
    last = 0;
    time = 0;
    ticks = 0;
    selected = null;
    inset = 0;
    /** Agen yang jabatannya sedang ditampilkan di label: hanya yang diklik. */
    roleOf = null;
    hover = null;
    pointer = null;
    hoverDirty = false;
    attendAt = 0;
    lastInput = performance.now();
    /** Mikrofon sedang merekam: semua agen siaga duduk di mejanya dan memperhatikan (tidak jalan-jalan). */
    hold = false;
    /** Keras suara asisten saat menjelaskan (0–1), untuk gerak mulut; -1 = tidak sedang menjelaskan. */
    voiceLevel = -1;
    mode = '3d';
    fit = 1;
    tween = null;
    down = null;
    onScreen = true;
    disposed = false;
    /** Ada perubahan yang belum digambar (lihat frame()). */
    stale = true;
    /** Frame terakhir masih ada yang bergerak (agen, lampu, suasana): gambar dengan kecepatan penuh. */
    moving = false;
    constructor(host, events, theme) {
        this.host = host;
        this.events = events;
        // Melempar bila WebGL tidak tersedia: halaman menampilkan pesan pengganti.
        // Mode hemat: tanpa antialias dan resolusi kanvas paling banyak 1,25x (GPU HP entry level mengisi jauh lebih sedikit piksel).
        const lite = liteDevice();
        this.renderer = new WebGLRenderer({ antialias: !lite, powerPreference: 'low-power' });
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lite ? 1.25 : 2));
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = PCFSoftShadowMap;
        // Bayangan dihitung ulang hanya saat ada yang bergerak (lihat frame()).
        this.renderer.shadowMap.autoUpdate = false;
        const canvas = this.renderer.domElement;
        canvas.className = 'vo3-canvas';
        host.appendChild(canvas);
        this.labels = document.createElement('div');
        this.labels.className = 'vo3-labels';
        host.appendChild(this.labels);
        this.hemi = new HemisphereLight('#ffffff', '#8a9a7a', 1);
        this.ambient = new AmbientLight('#ffffff', 0.3);
        this.sun = new DirectionalLight('#fff4e0', 2);
        this.sun.position.set(-9, 20, 11);
        this.sun.castShadow = true;
        this.sun.shadow.mapSize.set(this.coarse ? 1024 : 2048, this.coarse ? 1024 : 2048);
        const sc = this.sun.shadow.camera;
        sc.left = -22;
        sc.right = 22;
        sc.top = 16;
        sc.bottom = -16;
        sc.near = 1;
        sc.far = 60;
        this.sun.shadow.bias = -0.0006;
        this.sun.shadow.normalBias = 0.03;
        this.scene.add(this.hemi, this.ambient, this.sun);
        this.scene.background = this.sky;
        this.grass = this.own(new MeshLambertMaterial({ color: '#8cc063' }));
        this.pathMat = this.own(new MeshLambertMaterial({ color: '#e7dcc4' }));
        this.winMat = this.own(new MeshLambertMaterial({ color: '#a9d6f2' }));
        this.hitMat = this.own(new MeshBasicMaterial({ visible: false }));
        const tint = (c) => ({ c, from: new Color(), to: new Color() });
        this.tints = { sky: tint(this.sky), grass: tint(this.grass.color), path: tint(this.pathMat.color), win: tint(this.winMat.color), sunColor: tint(this.sun.color), hemiColor: tint(this.hemi.color) };
        this.buildWorld();
        this.ring = new Mesh(this.own(new RingGeometry(0.42, 0.58, 28)), this.own(new MeshBasicMaterial({ color: '#f2b63c' })));
        this.ring.rotation.x = -Math.PI / 2;
        this.ring.visible = false;
        this.scene.add(this.ring);
        AGENTS.forEach((def, i) => this.addAgent(def, i));
        this.controls = new OrbitControls(this.camera, canvas);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.09;
        this.controls.enablePan = false;
        this.controls.minDistance = 9;
        this.controls.maxDistance = 150; // layar HP tegak perlu mundur jauh agar butik + lapangan tenis muat
        this.controls.maxPolarAngle = 1.32;
        this.controls.target.set(0, 0.4, 0.3);
        this.camera.position.copy(this.homePos());
        // HP: geser tegak tetap menggulir halaman (kanvas tidak "menjebak" jari); geser mendatar memutar, cubit = zoom.
        if (this.coarse)
            canvas.style.touchAction = 'pan-y';
        canvas.addEventListener('pointerdown', this.onDown);
        canvas.addEventListener('pointerup', this.onUp);
        canvas.addEventListener('pointermove', this.onMove);
        canvas.addEventListener('pointerleave', this.onLeave);
        document.addEventListener('visibilitychange', this.onVisible);
        for (const ev of ['pointermove', 'pointerdown', 'keydown'])
            window.addEventListener(ev, this.onInput, { passive: true });
        this.ro = new ResizeObserver(() => this.resize());
        this.ro.observe(host);
        // Kantor digulir keluar layar (HP): berhenti menggambar sampai terlihat lagi.
        this.io = typeof IntersectionObserver === 'function'
            ? new IntersectionObserver((e) => {
                this.onScreen = e[e.length - 1]?.isIntersecting ?? true;
                this.onVisible();
            })
            : null;
        this.io?.observe(host);
        this.resize(true);
        this.setTheme(theme);
        this.raf = requestAnimationFrame(this.frame);
    }
    /* ---------------------------------------------------------- API untuk halaman */
    /** Agen yang datanya tidak boleh dibaca penanya menunggu di Ruang Fitting (status "tanpa akses").
        `active` = asisten sudah dipasang di server; bila belum, semua agen di mejanya berstatus "nonaktif". */
    setAccess(access, active) {
        let i = 0;
        let n = 0;
        for (const a of this.agents.values()) {
            this.leave(a);
            a.access = access[a.def.id] ?? true;
            a.path = [];
            a.arrive = null;
            if (a.access) {
                a.base = { x: a.def.home[0], z: a.def.home[1], face: a.def.faceHome };
                this.place(a);
                this.setStatus(a, active ? 'siaga' : 'nonaktif');
            }
            else {
                const s = LOUNGE_SPOTS[i++ % LOUNGE_SPOTS.length];
                a.base = { x: s[0], z: s[1], face: 0.4 - i * 0.35 };
                this.place(a);
                this.setStatus(a, 'tanpa akses');
            }
            a.idleAt = this.time + 2.5 + n++ * 1.8 + rand(0, 4);
        }
    }
    /** Agen mulai mengerjakan sesuatu: berjalan ke tempat datanya (bila ada), lalu "bekerja" dengan balon `text`. */
    work(id, text) {
        const a = this.agents.get(id);
        if (!a || !a.access || a.status === 'nonaktif')
            return;
        this.leave(a);
        this.bubble(a, text);
        const [x, z] = a.def.spot ?? a.def.home;
        this.go(a, x, z, a.def.spot ? a.def.faceSpot ?? 0 : a.def.faceHome, { status: 'bekerja', speed: 3.2 });
    }
    /** Selesai: kembali ke meja, status siaga. */
    rest(id) {
        const a = this.agents.get(id);
        if (!a || !a.access)
            return;
        if (a.talk === 'work')
            this.bubble(a, '');
        if (a.status !== 'bekerja' && a.status !== 'berjalan')
            return;
        this.go(a, a.base.x, a.base.z, a.base.face, { status: 'siaga', speed: 2.6, done: () => (a.idleAt = this.time + rand(6, 16)) });
    }
    /** Balon ucapan sementara (hilang sendiri setelah `ms`). */
    say(id, text, ms = 2600) {
        const a = this.agents.get(id);
        if (a)
            this.speak(a, text, ms, 'work');
    }
    /** Kotak perintah mulai dipakai: Asisten kembali ke tempatnya, menghadap penanya, dan mengangguk siap. */
    attend() {
        const a = this.agents.get('asisten');
        if (!a || this.reduced || a.status !== 'siaga' || a.talk === 'work' || this.time < this.attendAt)
            return;
        this.attendAt = this.time + 12;
        this.leave(a);
        this.go(a, a.base.x, a.base.z, a.base.face, {
            speed: 3,
            done: () => {
                this.startAct(a, 'nod', 1.3);
                this.speak(a, 'Siap menerima perintah', 2200, 'work');
                a.idleAt = this.time + rand(14, 24);
            },
        });
    }
    /** Jawaban sudah jadi: Asisten melompat senang; agen yang baru selesai bekerja ikut melompat setibanya di meja. */
    cheer() {
        if (this.reduced)
            return;
        for (const a of this.agents.values()) {
            if (a.path.length && a.arrive?.status === 'siaga')
                a.arrive.hop = true;
            else if (a.def.id === 'asisten' && a.status === 'siaga' && !a.path.length)
                this.startAct(a, 'hop', 1.3);
        }
    }
    /** Rekam suara: on = semua agen yang siaga berhenti jalan-jalan, kembali duduk di mejanya dan menoleh
        ke penanya; off = bebas lagi, kegiatan senggang mulai beberapa detik kemudian. Agen yang sedang bekerja tidak diganggu. */
    standby(on) {
        this.lastInput = performance.now();
        if (this.hold === on)
            return;
        this.hold = on;
        for (const a of this.agents.values()) {
            if (a.status !== 'siaga' && a.status !== 'tanpa akses')
                continue;
            if (on) {
                this.leave(a);
                this.go(a, a.base.x, a.base.z, a.base.face, { speed: 3.4 });
            }
            else
                a.idleAt = this.time + rand(1.5, 6);
        }
        this.stale = true;
    }
    /** Asisten menjelaskan jawaban dengan suara: berdiri di tempatnya menghadap penanya, tangan bergerak, mulut mengikuti
        keras suara (`level` 0–1, dipanggil berulang selama berbicara). null = selesai. */
    explain(level) {
        const a = this.agents.get('asisten');
        if (!a)
            return;
        this.lastInput = performance.now();
        if (level === null) {
            if (this.voiceLevel < 0)
                return;
            this.voiceLevel = -1;
            if (a.act?.kind === 'explain') {
                a.act = null;
                a.yaw = a.restYaw;
            }
            a.mouth.scale.y = MOUTH_H;
            this.stale = true;
            return;
        }
        const first = this.voiceLevel < 0;
        this.voiceLevel = level;
        if (first) {
            this.leave(a);
            if (a.path.length || Math.hypot(a.root.position.x - a.base.x, a.root.position.z - a.base.z) > 0.05) {
                this.go(a, a.base.x, a.base.z, a.base.face, { speed: 3.4, done: () => this.voiceLevel >= 0 && this.startAct(a, 'explain', 3600) });
            }
            else
                this.startAct(a, 'explain', 3600);
        }
        this.stale = true;
    }
    /** Label hanya menulis nama panggilan; jabatan muncul di label agen yang diklik dan hilang saat klik di tempat lain. */
    showRole(id) {
        this.roleOf = id;
        for (const a of this.agents.values()) {
            const on = a.def.id === id;
            if (a.label.classList.contains('role') === on)
                continue;
            a.label.classList.toggle('role', on);
            a.dirty = true;
        }
        this.stale = true;
    }
    select(id) {
        this.selected = id && this.agents.has(id) ? id : null;
        if (this.roleOf !== this.selected)
            this.showRole(null); // pilihan bawaan (bukan klik) tidak membuka jabatan
        this.ring.visible = !!this.selected;
        for (const a of this.agents.values()) {
            a.label.classList.toggle('sel', a.def.id === this.selected);
            a.dirty = true;
        }
        this.stale = true;
    }
    /** Arahkan kamera ke satu ruangan; null = seluruh kantor. */
    focus(room) {
        const r = ROOMS.find((x) => x.id === room);
        const target = r ? new Vector3((r.x[0] + r.x[1]) / 2, 0.4, (r.z[0] + r.z[1]) / 2) : HOME.clone();
        const dist = r ? 24 : null;
        this.tween = { target, pos: this.viewPos(target, dist) };
    }
    /** 2D = denah dari atas (seret untuk menggeser); 3D = serong (seret untuk memutar). Selalu kembali ke tengah kantor. */
    setMode(mode) {
        if (mode === this.mode)
            return;
        this.mode = mode;
        const flat = mode === '2d';
        this.controls.enableRotate = !flat;
        this.controls.enablePan = flat;
        this.controls.mouseButtons.LEFT = flat ? MOUSE.PAN : MOUSE.ROTATE;
        this.controls.touches.ONE = flat ? TOUCH.PAN : TOUCH.ROTATE;
        this.controls.maxPolarAngle = flat ? 0.001 : 1.32;
        const target = HOME.clone();
        this.tween = { target, pos: this.viewPos(target, null) };
    }
    /** Ganti suasana mengikuti tema dashboard. Masuk ke tema gelap (juga saat halaman dibuka): lampu menyala satu per satu. */
    setTheme(theme) {
        if (theme === this.theme)
            return;
        const first = this.theme === null;
        const wasNight = !first && LOOKS[this.theme].night;
        this.theme = theme;
        const look = LOOKS[theme];
        for (const k of TINTS) {
            this.tints[k].from.copy(this.tints[k].c);
            this.tints[k].to.set(look[k]);
        }
        this.levels.sun.from = this.sun.intensity;
        this.levels.hemi.from = this.hemi.intensity;
        this.levels.ambient.from = this.ambient.intensity;
        for (const k of LEVELS)
            this.levels[k].to = look[k];
        this.fade = first || this.reduced ? 1 : 0;
        this.applyLook();
        this.lamps.forEach((l, i) => {
            l.light.color.set(look.lamp);
            l.shade.emissive.set(look.lamp);
            if (!look.night) {
                l.on = false;
                l.onAt = null;
            }
            else if (!wasNight) {
                l.on = false;
                l.onAt = this.reduced ? this.time : this.time + 0.6 + i * 0.28;
            }
        });
        this.stale = true;
    }
    dispose() {
        this.disposed = true;
        cancelAnimationFrame(this.raf);
        this.ro.disconnect();
        this.io?.disconnect();
        document.removeEventListener('visibilitychange', this.onVisible);
        for (const ev of ['pointermove', 'pointerdown', 'keydown'])
            window.removeEventListener(ev, this.onInput);
        const canvas = this.renderer.domElement;
        canvas.removeEventListener('pointerdown', this.onDown);
        canvas.removeEventListener('pointerup', this.onUp);
        canvas.removeEventListener('pointermove', this.onMove);
        canvas.removeEventListener('pointerleave', this.onLeave);
        for (const a of this.agents.values())
            if (a.sayTimer)
                clearTimeout(a.sayTimer);
        for (const c of this.pets)
            if (c.timer)
                clearTimeout(c.timer);
        this.controls.dispose();
        for (const m of this.mats.values())
            m.dispose();
        for (const o of this.owned)
            o.dispose();
        UNIT.dispose();
        this.renderer.dispose();
        canvas.remove();
        this.labels.remove();
    }
    /* ---------------------------------------------------------- kamera */
    /** Posisi kamera bawaan (3D: serong dari depan-kanan; 2D: tepat dari atas) untuk `target`. */
    viewPos(target, dist) {
        if (this.mode === '2d')
            return new Vector3(target.x, (dist ? dist * 1.2 : 38) * this.fit, target.z + 0.02);
        const dir = new Vector3(0.42, 0.62, 0.66).normalize();
        return target.clone().addScaledVector(dir, (dist ?? 43) * (dist ? Math.max(1, this.fit * 0.85) : this.fit));
    }
    homePos() {
        return this.viewPos(HOME.clone(), null);
    }
    /** Lebar (px) sisi kanan kanvas yang tertutup panel melayang: gedung digeser ke bagian yang masih terlihat. */
    setInset(right, snap = false) {
        const inset = Math.max(0, Math.round(right));
        if (inset === this.inset)
            return;
        this.inset = inset;
        this.resize(snap);
    }
    resize(first = false) {
        const w = this.host.clientWidth || 1;
        const h = this.host.clientHeight || 1;
        this.renderer.setSize(w, h, false);
        this.camera.aspect = w / h;
        // Panel melayang di kanan: pusat pandangan pindah ke tengah bagian yang tidak tertutup.
        const inset = Math.min(this.inset, w * 0.6);
        if (inset > 0)
            this.camera.setViewOffset(w, h, inset / 2, 0, w, h);
        else
            this.camera.clearViewOffset();
        // Layar sempit (HP) atau bagian terlihat yang sempit: mundur agar seluruh gedung tetap terlihat.
        const fit = Math.min(3.2, Math.max(1, 1.4 / ((w - inset) / h)));
        if (first || Math.abs(fit - this.fit) > 0.05) {
            this.fit = fit;
            const target = first ? HOME.clone() : this.controls.target.clone();
            if (first)
                this.camera.position.copy(this.viewPos(target, null));
            else
                this.tween = { target, pos: this.viewPos(target, null) };
        }
        this.camera.updateProjectionMatrix();
        this.stale = true;
    }
    /* ---------------------------------------------------------- interaksi */
    /** Agen atau lampu di bawah titik layar (x, y), bila ada. */
    pick(x, y) {
        const r = this.renderer.domElement.getBoundingClientRect();
        this.ray.setFromCamera(this.ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1), this.camera);
        return this.ray.intersectObjects(this.picks, false)[0]?.object.userData ?? null;
    }
    onDown = (e) => {
        this.down = { x: e.clientX, y: e.clientY };
        this.tween = null;
    };
    onUp = (e) => {
        const d = this.down;
        this.down = null;
        if (!d || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6)
            return; // seret = memutar kamera, bukan klik
        const hit = this.pick(e.clientX, e.clientY);
        if (hit?.lamp !== undefined) {
            this.toggleLamp(hit.lamp);
            return;
        }
        if (hit?.pet !== undefined) {
            this.meow(this.pets[hit.pet]);
            return;
        }
        const a = hit?.agent ? this.agents.get(hit.agent) : undefined;
        this.showRole(a?.def.id ?? null);
        this.events.onSelect(a?.def.id ?? null);
        if (a)
            this.greet(a);
    };
    /** Mouse di atas kanvas: sorotan dihitung di frame berikutnya (bukan di tiap gerakan mouse). */
    onMove = (e) => {
        if (e.pointerType !== 'mouse')
            return;
        this.pointer = this.down ? null : { x: e.clientX, y: e.clientY };
        this.hoverDirty = true;
    };
    onLeave = () => {
        this.pointer = null;
        this.hoverDirty = true;
    };
    updateHover() {
        this.hoverDirty = false;
        const hit = this.pointer ? this.pick(this.pointer.x, this.pointer.y) : null;
        this.renderer.domElement.style.cursor = hit ? 'pointer' : '';
        const id = hit?.agent ?? null;
        if (id === this.hover)
            return;
        this.hover = id;
        for (const a of this.agents.values())
            a.label.classList.toggle('hov', a.def.id === id);
        this.stale = true;
    }
    /** Agen yang diklik menghadap penanya, melambai, dan menyapa (kecuali sedang berjalan/bekerja). */
    greet(a) {
        if (a.path.length || a.status === 'bekerja' || a.status === 'berjalan')
            return;
        const text = a.status === 'nonaktif' ? 'Saya belum aktif' : a.status === 'tanpa akses' ? 'Maaf, data saya terkunci untuk Anda' : `Halo! Saya ${a.def.nick}, bagian ${a.def.name}`;
        this.speak(a, text, 2400, 'idle');
        if (this.reduced || a.status === 'nonaktif')
            return;
        a.yaw = Math.atan2(this.camera.position.x - a.root.position.x, this.camera.position.z - a.root.position.z);
        this.startAct(a, 'wave', 1.7);
    }
    toggleLamp(i) {
        const l = this.lamps[i];
        if (!l)
            return;
        l.onAt = null;
        l.on = !l.on;
        l.since = this.time;
        this.stale = true;
    }
    onInput = () => {
        this.lastInput = performance.now();
    };
    /** Lanjutkan / hentikan putaran gambar sesuai keadaan tab dan apakah kantor terlihat di layar. */
    onVisible = () => {
        cancelAnimationFrame(this.raf);
        this.raf = 0;
        if (this.disposed || document.hidden || !this.onScreen)
            return;
        this.prev = 0;
        this.last = 0;
        this.stale = true;
        this.raf = requestAnimationFrame(this.frame);
    };
    /* ---------------------------------------------------------- putaran gambar */
    /** Saat ada yang bergerak (kamera, agen berjalan/beraksi, lampu, peralihan tema) digambar tiap frame; selebihnya hanya
        gerak kecil (napas, daun, uap kopi) yang cukup digambar ±30 fps. Dengan "kurangi gerakan", atau setelah NAP_MS tanpa
        masukan, kantor yang diam tidak digambar sama sekali dan agen tidak memulai kegiatan senggang baru. */
    frame = (now) => {
        if (this.disposed)
            return;
        this.raf = requestAnimationFrame(this.frame);
        const fdt = this.prev ? Math.min(0.2, (now - this.prev) / 1000) : 0;
        this.prev = now;
        if (this.hoverDirty)
            this.updateHover();
        let live = this.stale || this.moving;
        if (this.tween) {
            const k = this.reduced ? 1 : 1 - Math.exp(-fdt * 6);
            this.camera.position.lerp(this.tween.pos, k);
            this.controls.target.lerp(this.tween.target, k);
            if (this.camera.position.distanceTo(this.tween.pos) < 0.05)
                this.tween = null;
            live = true;
        }
        if (this.controls.update())
            live = true;
        const nap = now - this.lastInput > NAP_MS;
        if (!live && (this.reduced || nap || now - this.last < (this.coarse ? 42 : 32)))
            return;
        const dt = this.last ? Math.min(0.2, (now - this.last) / 1000) : 0;
        this.last = now;
        this.time += dt;
        this.stale = false;
        let moving = false;
        if (this.fade < 1) {
            this.fade = Math.min(1, this.fade + dt / 0.9);
            this.applyLook();
            moving = true;
        }
        if (this.updateLamps(dt))
            moving = true;
        let walking = false;
        for (const a of this.agents.values()) {
            if (!nap)
                this.think(a);
            if (a.path.length)
                walking = true;
            if (this.step(a, dt))
                moving = true;
        }
        for (const c of this.pets) {
            if (this.reduced || nap)
                this.petHome(c); // kantor diam: kucing pulang tidur
            else
                this.thinkPet(c);
            if (this.stepPet(c, dt))
                moving = true;
        }
        if (!this.reduced)
            this.breathe(dt);
        for (const g of this.glow) {
            const busy = this.agents.get(g.agent)?.status === 'bekerja';
            g.mat.emissiveIntensity = busy ? (this.reduced ? 0.9 : 0.75 + Math.sin(this.time * 9) * 0.25) : 0.28;
        }
        const sel = this.selected ? this.agents.get(this.selected) : null;
        if (sel)
            this.ring.position.set(sel.root.position.x, 0.06, sel.root.position.z);
        // Bayangan: tiap frame saat ada yang berpindah, selain itu cukup sesekali (daun bergoyang pelan).
        if (this.reduced || walking || moving || this.ticks++ % 4 === 0)
            this.renderer.shadowMap.needsUpdate = true;
        this.moving = moving;
        this.renderer.render(this.scene, this.camera);
        this.layoutLabels();
    };
    /** Campur suasana lama → baru sesuai `fade`. */
    applyLook() {
        const e = smooth(0, 1, this.fade);
        for (const k of TINTS)
            this.tints[k].c.lerpColors(this.tints[k].from, this.tints[k].to, e);
        const mix = (k) => this.levels[k].from + (this.levels[k].to - this.levels[k].from) * e;
        this.sun.intensity = mix('sun');
        this.hemi.intensity = mix('hemi');
        this.ambient.intensity = mix('ambient');
    }
    /** Nyalakan lampu terjadwal, kedipkan yang baru menyala, redupkan yang dimatikan. true = masih ada yang berubah. */
    updateLamps(dt) {
        let changed = false;
        let any = false;
        const gain = this.theme && LOOKS[this.theme].night ? 1 : 0.35;
        for (const l of this.lamps) {
            if (l.onAt !== null && this.time >= l.onAt) {
                l.onAt = null;
                l.on = true;
                l.since = this.time;
            }
            const level = l.on ? (this.reduced ? 1 : flicker(this.time - l.since)) : this.reduced ? 0 : Math.max(0, l.level - dt * 3.5);
            if (level !== l.level || l.onAt !== null)
                changed = true;
            l.level = level;
            l.light.intensity = level * l.power * gain;
            l.shade.emissiveIntensity = 0.04 + level * 1.3;
            if (level > 0.001)
                any = true;
        }
        // Semua lampu titik dinyalakan/dimatikan bersama: jumlah lampu aktif menentukan shader, jadi hanya ada dua varian.
        if (any !== this.lit) {
            this.lit = any;
            for (const l of this.lamps)
                l.light.visible = any;
        }
        return changed;
    }
    /** Gerak kecil dunia: daun bergoyang, uap teh naik, bola tenis dilontarkan dan dikejar Choco. */
    breathe(dt) {
        const t = this.time;
        for (const tr of this.trees) {
            tr.g.rotation.z = Math.sin(t * 0.9 + tr.seed) * 0.022;
            tr.g.rotation.x = Math.cos(t * 0.7 + tr.seed * 1.3) * 0.016;
        }
        for (const p of this.steam) {
            const u = (t * 0.42 + p.off) % 1;
            p.m.visible = true;
            p.m.scale.setScalar(Math.sin(u * Math.PI) * 0.13);
            p.m.position.set(p.x + Math.sin(u * 5 + p.off * 9) * 0.06, p.y + u * 0.55, p.z);
            p.m.rotation.y = u * 2;
        }
        // Lapangan tenis: mesin melontarkan bola melewati net, Choco mengejarnya (melompati net), lalu membawanya pulang.
        const f = this.tennis;
        if (f) {
            const u = (t / 6.5) % 1;
            const W = [-1.4, 3.7]; // tempat Choco menunggu (koordinat lapangan)
            const B = [-0.05, -3.9]; // tempat bola berhenti
            const ease = (k) => k * k * (3 - 2 * k);
            let run = 0;
            let k = 0;
            if (u >= 0.08 && u < 0.45) { run = 1; k = ease((u - 0.08) / 0.37); }
            else if (u >= 0.45 && u < 0.52) k = 1;
            else if (u >= 0.52 && u < 0.9) { run = -1; k = 1 - ease((u - 0.52) / 0.38); }
            const dx = W[0] + (B[0] - W[0]) * k;
            const dz = W[1] + (B[1] - W[1]) * k;
            const over = Math.abs(dz) < 1 ? Math.cos((dz * Math.PI) / 2) ** 2 * 0.62 : 0; // lompat di atas net
            const c = f.dog;
            const hop = t - c.hopAt;
            const cheer = u >= 0.45 && u < 0.52 ? Math.abs(Math.sin((u - 0.45) * 90)) * 0.12 : 0;
            c.root.position.set(f.x + dx, 0.04 + over + cheer + (hop < 0.6 ? Math.abs(Math.sin(hop * 10.5)) * 0.16 * (1 - hop / 0.6) : 0), f.z + dz);
            const yaw = run ? Math.atan2((B[0] - W[0]) * run, (B[1] - W[1]) * run) : u < 0.3 || u >= 0.9 ? 0.25 : Math.PI;
            c.root.rotation.y += wrap(yaw - c.root.rotation.y) * (1 - Math.exp(-dt * 10));
            c.rig.rotation.x = over ? -0.35 * Math.sign(run * dz) * Math.sin(Math.min(1, Math.abs(dz)) * Math.PI) : 0; // moncong naik saat melompat, turun saat mendarat
            c.legs.forEach((l, i) => { l.rotation.x = run ? Math.sin(t * 17) * 0.85 * (i === 0 || i === 3 ? 1 : -1) : 0; });
            c.tail.rotation.set(-0.3, 0, Math.sin(t * 16) * 0.6);
            c.head.rotation.x = run ? 0 : -0.15 + Math.sin(t * 3) * 0.05;
            const b = f.ball;
            if (u < 0.2) {
                const q = u / 0.2;
                b.position.set(0.7 - q * 0.5, 0.55 + Math.sin(q * Math.PI) * 0.85 - q * 0.47, 4.5 - q * 7.1);
            }
            else if (u < 0.31) {
                const q = (u - 0.2) / 0.11;
                b.position.set(0.2 - q * 0.25, 0.08 + Math.sin(q * Math.PI) * 0.42, -2.6 - q * 1.3);
            }
            else if (u < 0.47) b.position.set(B[0], 0.08, B[1]);
            else if (u < 0.92) {
                // Di mulut Choco.
                const ry = c.root.rotation.y;
                b.position.set(dx + Math.sin(ry) * 0.42, c.root.position.y + 0.24, dz + Math.cos(ry) * 0.42);
            }
            else b.position.set(0.7, 0.84, 5.02); // kembali ke keranjang mesin
            b.rotation.x = t * 6;
        }
    }
    /* ---------------------------------------------------------- kegiatan senggang */
    /** Agen yang siaga (atau menunggu di Ruang Fitting) sesekali melakukan sesuatu: gerak kecil di tempat, atau singgah sebentar
        (paling banyak dua agen sekaligus). Statusnya tidak berubah, jadi hitungan "Tugas berjalan" tetap jujur. */
    think(a) {
        if (this.reduced || this.hold || a.path.length || (a.status !== 'siaga' && a.status !== 'tanpa akses'))
            return;
        const w = a.away;
        if (w) {
            if (w.phase === 'at' && this.time >= w.until)
                this.wanderHome(a);
            return;
        }
        if (a.act || a.guest || this.time < a.idleAt)
            return;
        let roaming = 0;
        for (const b of this.agents.values())
            if (b.away)
                roaming++;
        if (roaming < 2 && Math.random() < 0.6 && this.wander(a))
            return;
        const kinds = a.access && a.def.spot ? ['type', 'type', 'look', 'stretch'] : ['look', 'stretch'];
        const dur = rand(2.4, 4.4);
        this.startAct(a, kinds[Math.floor(Math.random() * kinds.length)], dur);
        a.idleAt = this.time + dur + rand(5, 14);
    }
    /** Pilih satu tujuan singgah yang kosong (pantry, rak buku, papan, atau meja rekan) dan berjalan ke sana. */
    wander(a) {
        const opts = IDLE_SPOTS.filter((s) => !this.taken.has(s.id) && (a.access || !s.staff));
        if (a.access) {
            for (const b of this.agents.values())
                if (b !== a && b.access && b.status === 'siaga' && !b.away && !b.guest && !b.path.length && !b.act)
                    opts.push(b);
        }
        const o = opts[Math.floor(Math.random() * opts.length)];
        if (!o)
            return false;
        if ('at' in o) {
            this.taken.add(o.id);
            a.away = { spot: o.id, host: null, phase: 'to', until: 0 };
            this.go(a, o.at[0], o.at[1], o.face, { done: () => this.settle(a, o.text, o.act) });
            return true;
        }
        // Mengobrol di samping meja rekan; rekan itu "dipesan" sejak berangkat agar tidak pergi atau didatangi agen lain.
        o.guest = a;
        const boss = !o.def.spot;
        // Di meja kerja: berdiri di samping kursi rekan (di belakang meja, menghadap kamera).
        const x = o.base.x + (boss ? 1.1 : o.base.x > 7 ? -0.8 : 0.8);
        const z = o.base.z + (boss ? -0.2 : 0);
        a.away = { spot: null, host: o, phase: 'to', until: 0 };
        this.go(a, x, z, Math.atan2(o.base.x - x, o.base.z - z), {
            done: () => {
                const dur = this.settle(a, 'Ngobrol sebentar', 'talk');
                if (o.guest !== a || o.status !== 'siaga' || o.path.length)
                    return;
                o.yaw = Math.atan2(x - o.base.x, z - o.base.z);
                this.startAct(o, 'talk', dur);
            },
        });
        return true;
    }
    /** Tiba di tempat singgah: lakukan kegiatannya beberapa detik. Mengembalikan lamanya. */
    settle(a, text, act) {
        const dur = rand(4.5, 7.5);
        if (!a.away)
            return dur;
        a.away.phase = 'at';
        a.away.until = this.time + dur;
        this.bubble(a, text, 'idle');
        this.startAct(a, act, dur);
        return dur;
    }
    /** Lepas tempat singgah / rekan mengobrol yang sedang dipakai agen ini. */
    release(a) {
        const w = a.away;
        if (!w)
            return;
        if (w.spot)
            this.taken.delete(w.spot);
        const h = w.host;
        if (h?.guest === a) {
            h.guest = null;
            h.idleAt = this.time + rand(4, 12);
            if (h.act?.kind === 'talk') {
                h.act = null;
                h.yaw = h.restYaw;
            }
        }
        w.spot = null;
        w.host = null;
    }
    wanderHome(a) {
        if (!a.away)
            return;
        this.release(a);
        a.away.phase = 'back';
        if (a.talk === 'idle')
            this.bubble(a, '');
        this.go(a, a.base.x, a.base.z, a.base.face, {
            done: () => {
                a.away = null;
                a.idleAt = this.time + rand(8, 22);
            },
        });
    }
    /** Hentikan kegiatan senggang seketika (ada pekerjaan nyata, atau hak akses berubah). */
    leave(a) {
        this.release(a);
        a.away = null;
        const v = a.guest;
        a.guest = null;
        if (v?.away)
            this.wanderHome(v);
        a.act = null;
        if (a.talk === 'idle')
            this.bubble(a, '');
    }
    /* ---------------------------------------------------------- gerak agen */
    /** Berjalan ke (x, z) lewat rute bebas halangan, lalu menghadap `face`. `status`: perjalanan kerja (label "berjalan",
        lalu `status` setibanya); tanpa `status` = jalan santai, label tidak berubah. */
    go(a, x, z, face, o = {}) {
        const p = a.root.position;
        a.arrive = { face, status: o.status, done: o.done };
        a.speed = o.speed ?? 1.9;
        a.act = null;
        a.path = Math.hypot(x - p.x, z - p.z) < 0.03 ? [] : this.reduced ? [[x, z]] : this.nav.path([p.x, p.z], [x, z]);
        this.stale = true;
        if (!a.path.length)
            this.arrived(a);
        else if (o.status)
            this.setStatus(a, 'berjalan');
    }
    arrived(a) {
        const ar = a.arrive;
        a.arrive = null;
        if (!ar)
            return;
        a.yaw = a.restYaw = ar.face;
        if (ar.status)
            this.setStatus(a, ar.status);
        if (ar.hop)
            this.startAct(a, 'hop', 0.9);
        ar.done?.();
    }
    /** Letakkan agen di tempat tetapnya seketika. */
    place(a) {
        a.root.position.set(a.base.x, 0, a.base.z);
        a.root.rotation.y = a.yaw = a.restYaw = a.base.face;
        this.stale = true;
    }
    startAct(a, kind, dur) {
        a.act = { kind, t0: this.time, dur };
        this.stale = true;
    }
    /** Majukan satu agen selama `dt`: langkah di rute, putaran badan, pose. true = masih bergerak nyata (gambar tiap frame). */
    step(a, dt) {
        const pos = a.root.position;
        let walking = false;
        if (a.path.length) {
            let budget = this.reduced ? Infinity : a.speed * dt;
            while (a.path.length && budget > 0) {
                const [tx, tz] = a.path[0];
                const dx = tx - pos.x;
                const dz = tz - pos.z;
                const dist = Math.hypot(dx, dz);
                if (dist <= budget) {
                    pos.x = tx;
                    pos.z = tz;
                    budget -= dist;
                    a.path.shift();
                }
                else {
                    pos.x += (dx / dist) * budget;
                    pos.z += (dz / dist) * budget;
                    a.yaw = Math.atan2(dx, dz);
                    budget = 0;
                }
            }
            a.phase += dt * a.speed * 4.6;
            walking = a.path.length > 0;
            if (!walking)
                this.arrived(a);
        }
        if (a.act && this.time - a.act.t0 >= a.act.dur) {
            a.act = null;
            a.yaw = a.restYaw;
        }
        const turn = wrap(a.yaw - a.root.rotation.y);
        const turning = Math.abs(turn) > 0.01;
        a.root.rotation.y = this.reduced || !turning ? a.yaw : a.root.rotation.y + turn * (1 - Math.exp(-dt * 11));
        const settling = this.pose(a, dt, walking);
        return walking || turning || settling || !!a.act || (a.status === 'bekerja' && !this.reduced);
    }
    /** Hitung pose tujuan (ayunan jalan, mengetik, melambai, …) lalu dekati dengan halus agar pergantian gerak tidak patah. */
    pose(a, dt, walking) {
        const t = this.time;
        const s = a.seed;
        // [kaki, lenganKiri.x, lenganKanan.x, lenganKiri.z, lenganKanan.z, kepala.y, kepala.x, condong badan, naik badan, lompat, duduk]
        let leg = 0, lx = 0, rx = 0, lz = 0, rz = 0, hy = 0, hx = 0, lean = 0, bob = 0, hop = 0;
        let cup = false;
        // Duduk di kursinya sendiri bila sedang diam di tempat tetapnya (meja sendiri, bukan Ruang Fitting) dan tidak sedang melompat.
        const pos = a.root.position;
        const sit = !walking && !a.path.length && a.act?.kind !== 'hop' && a.act?.kind !== 'explain' && a.base.x === a.def.home[0] && a.base.z === a.def.home[1] &&
            Math.hypot(pos.x - a.base.x, pos.z - a.base.z) < 0.05 ? 1 : 0;
        if (walking) {
            const sw = Math.sin(a.phase) * 0.8;
            leg = sw;
            lx = -sw * 0.8;
            rx = sw * 0.8;
            bob = Math.abs(Math.sin(a.phase)) * 0.05;
        }
        else if (this.reduced) {
            if (a.status === 'bekerja')
                lx = rx = -1.15 - 0.2 * sit;
        }
        else {
            bob = Math.sin(t * 1.6 + s) * 0.012;
            hy = a.status === 'nonaktif' ? 0 : Math.sin(t * 0.45 + s * 1.7) * 0.16;
            const u = a.act ? t - a.act.t0 : 0;
            const left = a.act ? a.act.dur - u : 0;
            switch (a.act?.kind ?? (a.status === 'bekerja' ? 'type' : null)) {
                case 'type': {
                    const k = Math.sin(t * 12 + s) * 0.16;
                    lx = -1.15 - 0.2 * sit + k;
                    rx = -1.15 - 0.2 * sit - k;
                    hx = 0.16;
                    hy *= 0.3;
                    break;
                }
                case 'look':
                    hy = Math.sin(u * 2.1) * 0.75;
                    hx = -0.06;
                    break;
                case 'stretch': {
                    const e = smooth(0, 0.6, u) * smooth(0, 0.5, left);
                    lx = rx = -2.9 * e;
                    lz = -0.25 * e;
                    rz = 0.25 * e;
                    lean = -0.1 * e;
                    hx = -0.25 * e;
                    break;
                }
                case 'wave':
                    rz = 2.55 + Math.sin(u * 13) * 0.35;
                    hy = 0;
                    hx = -0.08;
                    break;
                case 'hop':
                    hop = Math.abs(Math.sin(u * 7)) * 0.28 * smooth(0, 0.25, left);
                    lz = -2.6;
                    rz = 2.6;
                    hy = 0;
                    break;
                case 'sip': {
                    const p = (u % 2.4) / 2.4;
                    const up = smooth(0.05, 0.2, p) - smooth(0.45, 0.6, p);
                    rx = -0.55 - 1.45 * up;
                    hx = -0.18 * up;
                    cup = true;
                    break;
                }
                case 'talk':
                    rx = -0.9 + Math.sin(u * 5) * 0.25;
                    lx = -0.25 + Math.sin(u * 3.4 + 1) * 0.2;
                    hx = Math.sin(u * 6) * 0.08;
                    hy = 0;
                    break;
                case 'nod':
                    hx = 0.1 + Math.sin(u * 9) * 0.14;
                    hy = 0;
                    break;
                case 'explain': {
                    // Menjelaskan: kedua tangan bergantian menunjuk/membuka, kepala mengangguk kecil mengikuti suara.
                    const v = Math.max(0, this.voiceLevel);
                    const e = smooth(0, 0.4, u);
                    rx = (-0.95 + Math.sin(u * 3.1) * 0.35 - v * 0.3) * e;
                    lx = (-0.6 + Math.sin(u * 2.3 + 1.7) * 0.3) * e;
                    rz = (0.35 + Math.sin(u * 1.7) * 0.2) * e;
                    lz = (-0.3 - Math.sin(u * 2.1 + 0.6) * 0.15) * e;
                    hx = -0.05 + Math.sin(u * 4.2) * 0.05 + v * 0.06;
                    hy = Math.sin(u * 0.8) * 0.18;
                    lean = Math.sin(u * 1.3) * 0.03;
                    break;
                }
            }
            // Mikrofon merekam: agen yang duduk siaga menoleh ke penanya (kamera).
            if (this.hold && !a.act && (a.status === 'siaga' || a.status === 'tanpa akses')) {
                const to = Math.atan2(this.camera.position.x - a.root.position.x, this.camera.position.z - a.root.position.z);
                hy = Math.min(0.9, Math.max(-0.9, wrap(to - a.root.rotation.y)));
                hx = -0.08;
            }
            // Disorot mouse: kepala menoleh ke penanya.
            if (this.hover === a.def.id && a.act?.kind !== 'look' && a.status !== 'nonaktif') {
                const to = Math.atan2(this.camera.position.x - a.root.position.x, this.camera.position.z - a.root.position.z);
                hy = Math.min(1.1, Math.max(-1.1, wrap(to - a.root.rotation.y)));
                hx = Math.min(hx, -0.12);
            }
        }
        const k = this.reduced ? 1 : 1 - Math.exp(-dt * 16);
        const p = a.pose;
        [leg, lx, rx, lz, rz, hy, hx, lean, bob, hop, sit].forEach((v, i) => (p[i] = p[i] + (v - p[i]) * k));
        // Duduk: paha mendatar ke depan, betis tegak, pinggul turun ke dudukan. Berjalan: lutut menekuk saat kaki di belakang.
        const sat = p[10];
        const hip = 0.5 - SIT_DROP * sat;
        a.legL.position.y = a.legR.position.y = hip;
        a.legL.rotation.x = p[0] - 1.57 * sat;
        a.legR.rotation.x = -p[0] - 1.57 * sat;
        a.shinL.rotation.x = 1.57 * sat + Math.max(0, p[0]) * 0.8;
        a.shinR.rotation.x = 1.57 * sat + Math.max(0, -p[0]) * 0.8;
        // Kursi berputar mengikuti agen yang duduk (melambai ke kamera, menoleh ke rekan).
        if (sat > 0.5)
            a.chair.rotation.y += wrap(a.root.rotation.y - a.chair.rotation.y) * k;
        a.armL.rotation.set(p[1], 0, p[3]);
        a.armR.rotation.set(p[2], 0, p[4]);
        a.head.rotation.set(p[6], p[5], this.reduced || walking ? 0 : Math.sin(t * 0.9 + s) * 0.045); // kepala miring kecil
        a.body.rotation.x = p[7];
        a.body.position.y = hip + p[8];
        a.root.position.y = p[9];
        a.cup.visible = cup;
        const blink = !this.reduced && (t * 0.37 + s) % 1 > 0.965 ? 0.15 : 1;
        for (const e of a.eyes)
            e.scale.y = EYE_H * blink;
        for (const sh of a.shine)
            sh.visible = blink === 1;
        if (a.act?.kind === 'explain')
            a.mouth.scale.y = MOUTH_H * (1 + Math.max(0, this.voiceLevel) * 3.2 * (0.6 + 0.4 * Math.abs(Math.sin(t * 17))));
        // Masih berpindah antara duduk dan berdiri: terus digambar sampai posenya selesai.
        return Math.abs(sit - sat) > 0.01;
    }
    /** Letakkan label di atas kepala tiap agen. Label yang bertumpuk digeser ke atas (yang lebih dekat kamera tetap di tempat). */
    layoutLabels() {
        const w = this.host.clientWidth;
        const h = this.host.clientHeight;
        const v = new Vector3();
        const shown = [];
        for (const a of this.agents.values()) {
            v.set(a.root.position.x, HEAD_Y + a.root.position.y - SIT_DROP * a.root.scale.y * a.pose[10], a.root.position.z).project(this.camera);
            const out = v.z > 1 || v.x < -1.1 || v.x > 1.1 || v.y < -1.1 || v.y > 1.2;
            a.label.style.display = out ? 'none' : '';
            if (out) {
                a.dirty = true;
                continue;
            }
            if (a.dirty) {
                a.w = a.label.offsetWidth;
                a.h = a.label.offsetHeight;
                a.dirty = false;
            }
            shown.push({ a, x: ((v.x + 1) / 2) * w, y: ((1 - v.y) / 2) * h });
        }
        shown.sort((p, q) => q.y - p.y);
        for (let i = 0; i < shown.length; i++) {
            const p = shown[i];
            for (let n = 0; n < shown.length; n++) {
                const hit = shown.slice(0, i).find((o) => Math.abs(o.x - p.x) < (o.a.w + p.a.w) / 2 + 2 && p.y > o.y - o.a.h - 2 && p.y - p.a.h < o.y + 2);
                if (!hit)
                    break;
                p.y = hit.y - hit.a.h - 3;
            }
            p.a.label.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) translate(-50%, -100%)`;
        }
        for (const c of this.pets) {
            const on = this.time < c.sayUntil;
            c.label.style.display = on ? '' : 'none';
            if (on) {
                v.set(c.root.position.x, c.root.position.y + c.tall, c.root.position.z).project(this.camera);
                c.label.style.transform = `translate(${(((v.x + 1) / 2) * w).toFixed(1)}px, ${(((1 - v.y) / 2) * h).toFixed(1)}px) translate(-50%, -100%)`;
            }
        }
    }
    /* ---------------------------------------------------------- agen */
    setStatus(a, s) {
        if (a.status === s)
            return;
        a.status = s;
        a.tag.textContent = s;
        a.tag.className = `st ${s.replace(' ', '-')}`;
        a.dirty = true;
        this.stale = true;
        this.events.onStatus(a.def.id, s);
    }
    /** Balon di atas agen. `kind` 'work' = pekerjaan nyata (bingkai emas), 'idle' = obrolan senggang (polos). */
    bubble(a, text, kind = 'work') {
        if (a.sayTimer)
            clearTimeout(a.sayTimer);
        a.sayTimer = null;
        a.talk = text ? kind : null;
        a.bubble.textContent = text;
        a.bubble.hidden = !text;
        a.bubble.classList.toggle('idle', kind === 'idle');
        a.label.style.zIndex = text ? (kind === 'work' ? '2' : '1') : '';
        a.dirty = true;
        this.stale = true;
    }
    speak(a, text, ms, kind) {
        this.bubble(a, text, kind);
        a.sayTimer = setTimeout(() => this.bubble(a, ''), ms);
    }
    addAgent(def, i) {
        // Gaya chibi-voxel Ethania: kepala besar, mata berbinar, pipi merona, kebaya + kain batik, hiasan kepala per agen.
        const root = new Group();
        root.scale.setScalar(1.12);
        const kind = def.head.kind;
        const hc = def.head.color;
        const man = kind === 'blangkon';
        const acc = def.acc || [];
        const limb = (parent, color, w, h, d, x, top) => {
            // Poros di ujung atas (pinggul/bahu/lutut) agar bisa berayun.
            const m = new Mesh(UNIT, this.mat(color));
            m.scale.set(w, h, d);
            m.position.y = -h / 2;
            m.castShadow = true;
            const pivot = new Group();
            pivot.position.set(x, top, 0);
            pivot.add(m);
            parent.add(pivot);
            return pivot;
        };
        // Kain batik: kaki dua ruas yang rapat (paha 0,2 + betis 0,23 + selop 0,07 = tinggi pinggul 0,5), tepi bawah bergaris emas.
        const leg = (x) => {
            const thigh = limb(root, def.kain, 0.21, 0.2, 0.24, x, 0.5);
            const shin = limb(thigh, def.kain, 0.21, 0.23, 0.24, 0, -0.2);
            this.box(shin, 0.22, 0.04, 0.25, GOLD, 0, -0.23, 0, false);
            this.box(shin, 0.2, 0.07, 0.3, man ? '#2b2420' : GOLD_L, 0, -0.3, 0.04);
            return [thigh, shin];
        };
        const [legL, shinL] = leg(-0.11);
        const [legR, shinR] = leg(0.11);
        // Badan berporos di pinggul (bisa condong), kepala berporos di leher (bisa menoleh/mengangguk).
        const body = new Group();
        body.position.y = 0.5;
        root.add(body);
        this.box(body, 0.48, 0.5, 0.3, def.kebaya, 0, 0, 0);
        this.box(body, 0.54, 0.16, 0.34, def.kebaya, 0, -0.13, 0); // ujung kebaya menutup pinggul
        this.box(body, 0.55, 0.03, 0.345, GOLD_L, 0, -0.13, 0, false); // renda tepi
        if (man) {
            // Beskap: kerah tegak dan kancing emas.
            this.box(body, 0.22, 0.06, 0.02, GOLD_L, 0, 0.44, 0.152, false);
            for (const y of [0.1, 0.22, 0.34]) this.box(body, 0.045, 0.045, 0.03, GOLD, 0.07, y, 0.152, false);
        } else {
            // Kebaya: belahan dada krem dan bros emas.
            this.box(body, 0.12, 0.2, 0.02, '#fbf1e4', 0, 0.3, 0.152, false);
            this.box(body, 0.07, 0.07, 0.03, GOLD, 0, 0.24, 0.156, false);
        }
        if (acc.includes('selendang')) {
            const sash = this.box(body, 0.13, 0.66, 0.02, def.sash, 0, -0.06, 0.168, false);
            sash.rotation.z = 0.62;
            this.box(body, 0.14, 0.04, 0.33, def.sash, -0.19, 0.5, 0, false);
            this.box(body, 0.13, 0.3, 0.05, def.sash, 0.22, -0.27, 0.15, false);
        }
        if (acc.includes('meteran')) {
            // Meteran jahit dikalungkan di leher.
            this.box(body, 0.3, 0.04, 0.32, '#f2c94c', 0, 0.48, 0, false);
            for (const x of [-0.12, 0.12]) this.box(body, 0.05, 0.36, 0.02, '#f2c94c', x, 0.12, 0.158, false);
        }
        const head = new Group();
        head.position.y = 0.5;
        body.add(head);
        this.box(head, 0.64, 0.58, 0.58, SKIN, 0, 0, 0);
        const mouth = this.box(head, 0.09, MOUTH_H, 0.02, '#b5524a', 0, 0.1, 0.29, false);
        for (const x of [-0.06, 0.06]) this.box(head, 0.03, 0.03, 0.02, '#b5524a', x, 0.115, 0.29, false); // sudut senyum
        const eyes = [-0.14, 0.14].map((x) => this.box(head, 0.09, EYE_H, 0.03, '#2a1d17', x, 0.2, 0.29, false));
        const shine = [-0.14, 0.14].map((x) => this.box(head, 0.035, 0.045, 0.02, '#ffffff', x + 0.02, 0.275, 0.3, false));
        for (const x of [-0.23, 0.23]) this.box(head, 0.1, 0.05, 0.02, '#f29a9a', x, 0.13, 0.29, false); // pipi merona
        const hair = (w, h, d, x, y, z, shadow = true) => this.box(head, w, h, d, def.hair, x, y, z, shadow);
        /** Bunga kecil di rambut (kelopak + putik), menghadap depan. */
        const flower = (x, y, z, color) => {
            this.box(head, 0.15, 0.15, 0.07, color, x, y, z, false);
            this.box(head, 0.06, 0.06, 0.09, '#f2c94c', x, y + 0.045, z, false);
        };
        if (kind === 'hijab') {
            this.box(head, 0.72, 0.16, 0.66, hc, 0, 0.5, -0.01);
            this.box(head, 0.72, 0.68, 0.14, hc, 0, -0.1, -0.28);
            for (const x of [-0.335, 0.335]) this.box(head, 0.09, 0.56, 0.52, hc, x, -0.04, -0.02);
            this.box(head, 0.56, 0.08, 0.04, '#d9c7a8', 0, 0.46, 0.3, false); // ciput
            this.box(head, 0.6, 0.1, 0.5, hc, 0, -0.1, 0.03);
            this.box(body, 0.58, 0.1, 0.38, hc, 0, 0.42, 0);
            this.box(body, 0.4, 0.2, 0.04, hc, 0, 0.26, 0.165, false);
            flower(0.33, 0.34, 0.26, '#e08aa3');
        } else {
            for (const x of [-0.33, 0.33]) {
                this.box(head, 0.05, 0.12, 0.1, '#e8b58e', x, 0.2, 0, false);
                if (!man) this.box(head, 0.05, 0.07, 0.05, GOLD, x * 1.03, 0.11, 0, false); // anting
            }
            hair(0.68, 0.14, 0.62, 0, 0.5, 0);
            hair(0.68, man ? 0.3 : 0.44, 0.12, 0, man ? 0.26 : 0.12, -0.27);
            if (!man) {
                hair(0.68, 0.1, 0.06, 0, 0.5, 0.3, false); // poni
                for (const x of [-0.31, 0.31]) hair(0.08, 0.3, 0.16, x, 0.22, 0.2, false);
            }
        }
        if (kind === 'sanggul' || kind === 'mahkota' || kind === 'headset') {
            hair(0.3, 0.26, 0.22, 0, 0.3, -0.42); // sanggul
            this.box(head, 0.46, 0.035, 0.035, GOLD, 0, 0.42, -0.42, false); // tusuk konde
        }
        if (kind === 'sanggul') flower(0.24, 0.47, 0.33, hc);
        if (kind === 'mahkota') {
            this.box(head, 0.5, 0.06, 0.06, hc, 0, 0.6, 0.3, false);
            this.box(head, 0.1, 0.14, 0.05, hc, 0, 0.66, 0.3);
            for (const x of [-0.15, 0.15]) this.box(head, 0.07, 0.08, 0.05, hc, x, 0.66, 0.3, false);
            this.box(head, 0.05, 0.05, 0.03, '#c0314f', 0, 0.7, 0.33, false);
        }
        if (kind === 'headset') {
            this.box(head, 0.74, 0.06, 0.1, hc, 0, 0.64, 0.02);
            for (const x of [-0.37, 0.37]) {
                this.box(head, 0.04, 0.32, 0.06, hc, x * 0.97, 0.34, 0.02, false);
                this.box(head, 0.08, 0.22, 0.2, hc, x, 0.16, 0.02);
                this.box(head, 0.02, 0.08, 0.08, GOLD, x * 1.11, 0.23, 0.02, false);
            }
            this.box(head, 0.03, 0.03, 0.26, '#3d342d', -0.37, 0.14, 0.2, false);
            this.box(head, 0.06, 0.06, 0.06, '#3fb877', -0.33, 0.125, 0.34, false);
            flower(0.24, 0.47, 0.33, '#ffffff');
        }
        if (kind === 'pita') {
            for (const x of [-0.15, 0.15]) this.box(head, 0.2, 0.17, 0.09, hc, x, 0.64, 0.08);
            this.box(head, 0.09, 0.11, 0.11, '#6f2338', 0, 0.67, 0.08, false);
        }
        if (kind === 'cepol') {
            for (const x of [-0.25, 0.25]) {
                hair(0.22, 0.2, 0.22, x, 0.62, -0.05);
                this.box(head, 0.24, 0.04, 0.24, hc, x, 0.62, -0.05, false);
            }
            flower(-0.24, 0.47, 0.33, '#f7c6d3');
        }
        if (man) {
            this.box(head, 0.7, 0.2, 0.64, hc, 0, 0.46, 0);
            this.box(head, 0.6, 0.08, 0.54, hc, 0, 0.66, 0);
            this.box(head, 0.2, 0.1, 0.04, GOLD, 0, 0.5, 0.33, false);
            for (const x of [-0.2, 0.2]) this.box(head, 0.06, 0.06, 0.02, GOLD_L, x, 0.53, 0.325, false);
            this.box(head, 0.22, 0.16, 0.14, hc, 0, 0.4, -0.39); // mondolan
        }
        if (acc.includes('kacamata')) {
            for (const x of [-0.14, 0.14]) this.box(head, 0.18, 0.19, 0.01, '#dcecf2', x, 0.17, 0.292, false);
            this.box(head, 0.48, 0.025, 0.02, GOLD, 0, 0.36, 0.3, false);
        }
        const arm = (x) => {
            const pivot = limb(body, def.kebaya, 0.15, 0.34, 0.18, x, 0.48);
            this.box(pivot, 0.14, 0.12, 0.16, SKIN, 0, -0.46, 0);
            if (!man) this.box(pivot, 0.16, 0.03, 0.19, GOLD, 0, -0.37, 0, false); // gelang
            return pivot;
        };
        const armL = arm(-0.33);
        const armR = arm(0.33);
        const cup = this.box(armR, 0.11, 0.13, 0.11, '#ffffff', 0, -0.6, 0.08, false);
        cup.visible = false;
        // Kursi butik di tempat tetapnya. Bukan halangan peta jalan (hanya pemiliknya yang berdiri di titik ini).
        const chair = new Group();
        chair.position.set(def.home[0], 0, def.home[1]);
        chair.rotation.y = def.faceHome;
        chair.scale.setScalar(1.12);
        const seat = '#dba3a8';
        this.box(chair, 0.48, 0.07, 0.42, seat, 0, 0.13, 0.03);
        this.box(chair, 0.46, 0.38, 0.06, seat, 0, 0.3, -0.22);
        this.box(chair, 0.5, 0.03, 0.07, GOLD, 0, 0.68, -0.22, false);
        this.box(chair, 0.05, 0.14, 0.05, GOLD, 0, 0.17, -0.2, false);
        this.box(chair, 0.06, 0.1, 0.06, GOLD, 0, 0.03, 0.03, false);
        this.box(chair, 0.44, 0.03, 0.06, '#a8853f', 0, 0, 0.03, false);
        this.box(chair, 0.06, 0.03, 0.44, '#a8853f', 0, 0, 0.03, false);
        this.scene.add(chair);
        // Kotak tak terlihat yang lebih besar dari badan: sasaran klik yang mudah dikenai.
        const hit = new Mesh(UNIT, this.hitMat);
        hit.scale.set(1, 2, 1);
        hit.position.y = 1;
        hit.userData.agent = def.id;
        root.add(hit);
        this.picks.push(hit);
        this.scene.add(root);
        const label = document.createElement('div');
        label.className = 'vo3-label';
        const bubble = document.createElement('div');
        bubble.className = 'vo3-bubble';
        bubble.hidden = true;
        const tags = document.createElement('button');
        tags.type = 'button';
        tags.className = 'vo3-tags';
        const name = document.createElement('b');
        name.textContent = def.nick;
        name.setAttribute('translate', 'no');
        const job = document.createElement('span');
        job.textContent = def.name;
        const tag = document.createElement('i');
        tag.className = 'st siaga';
        tag.textContent = 'siaga';
        tags.append(name, job, tag);
        label.append(bubble, tags);
        this.labels.appendChild(label);
        const a = {
            def, root, body, head, legL, legR, shinL, shinR, armL, armR, eyes, shine, mouth, chair, cup, status: 'siaga', access: true,
            base: { x: def.home[0], z: def.home[1], face: def.faceHome }, path: [], arrive: null, speed: 1.9, yaw: 0, restYaw: 0,
            phase: def.home[0], seed: i * 2.39, act: null, idleAt: 3 + i * 1.8 + rand(0, 4), away: null, guest: null, pose: new Array(11).fill(0),
            label, tag, bubble, talk: null, w: 0, h: 0, dirty: true, sayTimer: null,
        };
        tags.addEventListener('click', () => {
            this.showRole(def.id);
            this.events.onSelect(def.id);
            this.greet(a);
        });
        this.place(a);
        this.agents.set(def.id, a);
    }
    /* ---------------------------------------------------------- dunia */
    own(o) {
        this.owned.push(o);
        return o;
    }
    mat(color) {
        let m = this.mats.get(color);
        if (!m) {
            m = new MeshLambertMaterial({ color });
            this.mats.set(color, m);
        }
        return m;
    }
    /** Kotak: (x, z) = pusat alas, y = tinggi alas. Kotak di lantai kantor setinggi badan (dinding, perabot) otomatis
        menjadi halangan di peta jalan agen; yang tipis (karpet) atau menggantung di atas (layar, AC) tidak. */
    box(parent, w, h, d, color, x, y, z, shadow = true) {
        if (parent === this.scene && y < 0.6 && y + h > 0.25)
            this.nav.block(x, z, w, d);
        const m = new Mesh(UNIT, typeof color === 'string' ? this.mat(color) : color);
        m.scale.set(w, h, d);
        m.position.set(x, y + h / 2, z);
        m.castShadow = shadow;
        m.receiveShadow = true;
        parent.add(m);
        return m;
    }
    woodTexture() {
        const c = document.createElement('canvas');
        c.width = 512;
        c.height = 512;
        const g = c.getContext('2d');
        const tones = ['#c98d55', '#c2854d', '#d19960', '#b97c46', '#cc9159', '#be8149'];
        let seed = 7;
        const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
        for (let row = 0; row < 16; row++) {
            let x = -rnd() * 120;
            while (x < 512) {
                const len = 90 + rnd() * 110;
                g.fillStyle = tones[Math.floor(rnd() * tones.length)];
                g.fillRect(x, row * 32, len, 32);
                g.fillStyle = 'rgba(70,40,15,.28)';
                g.fillRect(x, row * 32, 2, 32);
                x += len;
            }
            g.fillStyle = 'rgba(70,40,15,.22)';
            g.fillRect(0, row * 32, 512, 2);
        }
        const t = this.own(new CanvasTexture(c));
        t.wrapS = t.wrapT = RepeatWrapping;
        t.repeat.set(4, 2.4);
        t.colorSpace = SRGBColorSpace;
        return t;
    }
    /** Tulisan datar (nama ruangan di lantai, papan nama): tekstur kanvas di atas bidang. */
    text(text, w, h, color, weight = 600, font = 'Jost, Inter, system-ui, sans-serif') {
        const c = document.createElement('canvas');
        c.width = 512;
        c.height = Math.round((512 * h) / w);
        const g = c.getContext('2d');
        g.fillStyle = color;
        g.font = `${weight} ${Math.round(c.height * 0.62)}px ${font}`;
        if ('letterSpacing' in g)
            g.letterSpacing = `${Math.round(c.height * 0.07)}px`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(text, 256, c.height / 2, 492);
        const t = this.own(new CanvasTexture(c));
        t.colorSpace = SRGBColorSpace;
        return new Mesh(this.own(new PlaneGeometry(w, h)), this.own(new MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })));
    }
    /** Lantai ubin kotak-kotak dua warna (satu bidang bertekstur, `cols` × `rows` ubin). */
    checker(a, b, cols, rows) {
        const c = document.createElement('canvas');
        c.width = cols * 32;
        c.height = rows * 32;
        const g = c.getContext('2d');
        for (let r = 0; r < rows; r++) {
            for (let k = 0; k < cols; k++) {
                g.fillStyle = (r + k) % 2 ? b : a;
                g.fillRect(k * 32, r * 32, 32, 32);
            }
        }
        const t = this.own(new CanvasTexture(c));
        t.colorSpace = SRGBColorSpace;
        const m = new Mesh(this.own(new PlaneGeometry(cols, rows)), this.own(new MeshLambertMaterial({ map: t })));
        m.rotation.x = -Math.PI / 2;
        m.receiveShadow = true;
        return m;
    }
    buildWorld() {
        const s = this.scene;
        // Tanah, jalan setapak, gedung.
        const ground = new Mesh(this.own(new PlaneGeometry(160, 160)), this.grass);
        ground.rotation.x = -Math.PI / 2;
        ground.position.y = -0.02;
        ground.receiveShadow = true;
        s.add(ground);
        this.box(s, 60, 0.04, 3.4, this.pathMat, 0, -0.02, 9.6, false);
        this.box(s, 3.2, 0.04, 2.2, this.pathMat, 1, -0.02, 7.1, false);
        const floor = new Mesh(this.own(new PlaneGeometry(20, 12)), this.own(new MeshLambertMaterial({ map: this.woodTexture() })));
        floor.rotation.x = -Math.PI / 2;
        floor.position.y = 0.02;
        floor.receiveShadow = true;
        s.add(floor);
        this.box(s, 20.5, 0.2, 12.5, '#cdbfa8', 0, -0.2, 0, false);
        // Lantai tiap ruangan: pastel lembut; Ruang Fitting tetap kayu dengan karpet.
        this.box(s, 7, 0.02, 6, '#f8f2e7', 0.5, 0.02, 3, false); // Meja Asisten
        this.box(s, 6, 0.02, 6, '#e7f2ea', 7, 0.02, 3, false); // Layanan Pelanggan
        this.box(s, 8, 0.02, 6, '#f9ebe7', -6, 0.02, -3, false); // Pesanan & Jadwal
        this.box(s, 6, 0.02, 6, '#eef2e3', 1, 0.02, -3, false); // Koleksi
        const tiles = this.checker('#f8f0df', '#ecdbb6', 6, 6); // Keuangan
        tiles.position.set(7, 0.04, -3);
        s.add(tiles);

        // Dinding luar (depan rendah agar isi butik terlihat) dan sekat dalam, semuanya berlis emas.
        const WALL = '#f4ede3';
        const wall = (x1, z1, x2, z2, h, t = 0.24, color = WALL) => {
            const w = Math.abs(x2 - x1) || t;
            const d = Math.abs(z2 - z1) || t;
            this.box(s, w + (x1 === x2 ? 0 : t), h, d + (z1 === z2 ? 0 : t), color, (x1 + x2) / 2, 0, (z1 + z2) / 2);
            this.box(s, w + (x1 === x2 ? 0.04 : t + 0.04), 0.05, d + (z1 === z2 ? 0.04 : t + 0.04), GOLD_L, (x1 + x2) / 2, h, (z1 + z2) / 2, false);
        };
        wall(-10, -6, 10, -6, 1.7);
        wall(-10, -6, -10, 6, 1.7);
        wall(10, -6, 10, 6, 1.7);
        wall(-10, 6, 0, 6, 0.42);
        wall(2, 6, 10, 6, 0.42);
        const P = 1.05;
        for (const [a, b] of [[-10, -6.8], [-5.2, -2], [-2, 0.2], [1.8, 4], [4, 6.2], [7.8, 10]]) wall(a, 0, b, 0, P, 0.14);
        // Sekat antar-ruang kerja: bagian belakangnya lebih tinggi.
        const ACCENT = 1.6;
        wall(-2, -6, -2, -3.7, ACCENT, 0.14);
        wall(-2, -3.7, -2, 0, P, 0.14);
        wall(4, -6, 4, -3.4, ACCENT, 0.14);
        wall(4, -3.4, 4, 0, P, 0.14);
        // Sisi dalam dinding tiga ruang kerja berwarna pastel ruangannya (panel tipis; sisi luarnya tetap krem).
        const PINK = '#eccdd0';
        const SAGE = '#c9dcc4';
        const CHAMP = '#ead7a8';
        const skin = (color, x1, z1, x2, z2, h) => {
            this.box(s, Math.max(x2 - x1, 0.03), h, Math.max(z2 - z1, 0.03), color, (x1 + x2) / 2, 0, (z1 + z2) / 2);
        };
        for (const [c, x1, x2, door1, door2] of [[PINK, -9.88, -2.07, -6.73, -5.27], [SAGE, -1.93, 3.93, 0.27, 1.73], [CHAMP, 4.07, 9.88, 6.27, 7.73]]) {
            skin(c, x1, -5.88, x2, -5.85, 1.7);
            skin(c, x1, -0.1, door1, -0.07, P);
            skin(c, door2, -0.1, x2, -0.07, P);
        }
        skin(PINK, -9.88, -5.85, -9.85, -0.1, 1.7);
        for (const [west, east, x, mid] of [[PINK, SAGE, -2, -3.7], [SAGE, CHAMP, 4, -3.4]]) {
            for (const [z1, z2, h] of [[-5.85, mid, ACCENT], [mid, -0.1, P]]) {
                skin(west, x - 0.1, z1, x - 0.07, z2, h);
                skin(east, x + 0.07, z1, x + 0.1, z2, h);
            }
        }
        skin(CHAMP, 9.85, -5.85, 9.88, -0.1, 1.7);
        // Sekat kaca Meja Asisten.
        const glass = this.own(new MeshLambertMaterial({ color: '#f3dfe0', transparent: true, opacity: 0.4 }));
        for (const x of [-3, 4]) {
            this.box(s, 0.08, 1.1, 4.2, glass, x, 0.1, 2.1, false);
            this.box(s, 0.12, 0.1, 4.2, GOLD_L, x, 0, 2.1);
            this.box(s, 0.12, 0.06, 4.2, GOLD_L, x, 1.2, 2.1, false);
        }
        // Jendela bertirai di dinding belakang + AC.
        for (const x of [-8.6, -5.6, -0.6, 2.4, 5.6, 8.4]) {
            this.box(s, 1.5, 0.75, 0.06, '#b08a45', x, 0.7, -5.86, false);
            this.box(s, 0.68, 0.63, 0.08, this.winMat, x - 0.36, 0.76, -5.85, false);
            this.box(s, 0.68, 0.63, 0.08, this.winMat, x + 0.36, 0.76, -5.85, false);
            for (const dx of [-0.66, 0.66]) this.box(s, 0.2, 0.86, 0.06, BURGUNDY, x + dx, 0.64, -5.8, false);
            this.box(s, 1.66, 0.1, 0.1, BURGUNDY, x, 1.46, -5.8, false);
        }

        const plant = (x, z, k = 1) => {
            this.box(s, 0.34 * k, 0.32 * k, 0.34 * k, '#f1e3cf', x, 0, z);
            this.box(s, 0.36 * k, 0.04 * k, 0.36 * k, GOLD, x, 0.3 * k, z, false);
            const leaf = new Mesh(this.geo.leaf, this.mat('#4f9f63'));
            leaf.scale.setScalar(0.34 * k);
            leaf.position.set(x, 0.66 * k, z);
            leaf.castShadow = true;
            s.add(leaf);
        };
        /** Vas bunga kecil (di atas meja/lemari): y = tinggi alasnya. */
        const vase = (x, y, z, color = '#e08aa3', k = 1) => {
            this.box(s, 0.12 * k, 0.16 * k, 0.12 * k, '#fbf6ee', x, y, z, false);
            this.box(s, 0.13 * k, 0.025 * k, 0.13 * k, GOLD, x, y + 0.1 * k, z, false);
            const b = new Mesh(this.geo.leaf, this.mat(color));
            b.scale.setScalar(0.12 * k);
            b.position.set(x, y + 0.27 * k, z);
            s.add(b);
            const l = new Mesh(this.geo.leaf, this.mat('#5aa567'));
            l.scale.setScalar(0.07 * k);
            l.position.set(x + 0.09 * k, y + 0.2 * k, z + 0.04 * k);
            s.add(l);
        };
        /** Kotak kado berpita (pesanan yang siap diambil). */
        const gift = (x, y, z, k, color, ribbon = GOLD) => {
            this.box(s, k, k * 0.7, k, color, x, y, z, false);
            this.box(s, k * 1.03, k * 0.72, k * 0.2, ribbon, x, y, z, false);
            this.box(s, k * 0.2, k * 0.72, k * 1.03, ribbon, x, y, z, false);
            this.box(s, k * 0.32, k * 0.14, k * 0.16, ribbon, x, y + k * 0.7, z, false);
        };
        const desk = (x, z, agent, glow = '#f2c94c') => {
            this.nav.block(x, z, 1.7, 0.8);
            this.box(s, 1.7, 0.07, 0.8, '#fbf3e4', x, 0.68, z);
            this.box(s, 1.72, 0.02, 0.82, GOLD_L, x, 0.66, z, false);
            for (const dx of [-0.75, 0.75]) this.box(s, 0.08, 0.68, 0.7, GOLD, x + dx, 0, z);
            this.box(s, 0.5, 0.5, 0.6, '#f1e3cf', x + 0.5, 0.14, z);
            this.box(s, 0.2, 0.04, 0.03, GOLD, x + 0.5, 0.4, z + 0.31, false);
            // Laptop menghadap agen yang duduk di belakang meja; layar dan lambang di punggungnya berpendar saat agen bekerja.
            const scr = new MeshLambertMaterial({ color: glow, emissive: glow, emissiveIntensity: 0.28 });
            this.own(scr);
            this.glow.push({ mat: scr, agent });
            this.box(s, 0.54, 0.03, 0.36, '#f3d9dc', x - 0.15, 0.75, z - 0.16, false);
            this.box(s, 0.44, 0.01, 0.2, '#b98a92', x - 0.15, 0.78, z - 0.2, false);
            const lid = new Group();
            lid.position.set(x - 0.15, 0.77, z + 0.02);
            lid.rotation.x = 0.28;
            s.add(lid);
            this.box(lid, 0.54, 0.36, 0.025, '#f3d9dc', 0, 0, 0);
            this.box(lid, 0.46, 0.29, 0.01, scr, 0, 0.035, -0.016, false);
            this.box(lid, 0.08, 0.08, 0.01, scr, 0, 0.15, 0.016, false);
            // Vas bunga mungil dan cangkir teh di ujung meja.
            vase(x + 0.6, 0.75, z + 0.1, KEBAYA[(Math.abs(Math.round(x)) + 1) % KEBAYA.length]);
            this.box(s, 0.1, 0.09, 0.1, '#ffffff', x + 0.35, 0.75, z - 0.2, false);
            this.box(s, 0.14, 0.015, 0.14, GOLD_L, x + 0.35, 0.75, z - 0.2, false);
        };
        const cabinet = (x, z, color, face, rot = 0) => {
            const g = new Group();
            g.position.set(x, 0, z);
            g.rotation.y = rot;
            s.add(g);
            this.nav.block(x, z, 0.5, 0.9); // diputar 90°: lebar dan dalamnya bertukar
            this.box(g, 0.9, 1.25, 0.5, color, 0, 0, 0);
            this.box(g, 0.94, 0.04, 0.54, GOLD_L, 0, 1.25, 0, false);
            for (let i = 0; i < 3; i++) {
                this.box(g, 0.78, 0.32, 0.03, face, 0, 0.12 + i * 0.38, 0.26, false);
                this.box(g, 0.22, 0.05, 0.04, GOLD, 0, 0.26 + i * 0.38, 0.29, false);
            }
        };
        /** Manekin berkebaya di atas tatakan emas. `block` = jadi halangan peta jalan (yang di luar gedung tidak perlu). */
        const mannequin = (x, z, color, kain, o = {}) => {
            const g = new Group();
            g.position.set(x, o.y ?? 0, z);
            g.rotation.y = o.rot ?? 0;
            g.scale.setScalar(o.k ?? 1);
            s.add(g);
            if (o.block !== false) this.nav.block(x, z, 0.6, 0.6);
            const base = new Mesh(this.geo.disc, this.mat(GOLD));
            base.scale.set(0.26, 0.04, 0.26);
            base.position.y = 0.02;
            g.add(base);
            this.box(g, 0.05, 0.3, 0.05, GOLD, 0, 0.04, 0, false);
            const skirt = new Mesh(this.geo.skirt, this.mat(kain));
            skirt.scale.set(0.3, 0.62, 0.3);
            skirt.position.y = 0.51;
            skirt.castShadow = true;
            g.add(skirt);
            this.box(g, 0.34, 0.42, 0.22, color, 0, 0.8, 0);
            this.box(g, 0.4, 0.1, 0.26, color, 0, 0.76, 0, false);
            for (const dx of [-0.22, 0.22]) this.box(g, 0.1, 0.32, 0.14, color, dx, 0.88, 0);
            this.box(g, 0.1, 0.03, 0.03, '#fbf1e4', 0, 1.08, 0.115, false);
            this.box(g, 0.06, 0.06, 0.03, GOLD, 0, 1.0, 0.115, false);
            this.box(g, 0.1, 0.08, 0.1, '#eadfcd', 0, 1.22, 0, false);
            this.box(g, 0.08, 0.08, 0.08, GOLD, 0, 1.3, 0, false);
            if (o.sash) {
                const sash = this.box(g, 0.1, 0.5, 0.02, o.sash, 0, 0.74, 0.125, false);
                sash.rotation.z = 0.62;
            }
        };
        /** Rak gantungan kebaya. rot 0 = memanjang di sumbu x; Math.PI / 2 = memanjang di sumbu z. */
        const rack = (x, z, len, rot, colors) => {
            const g = new Group();
            g.position.set(x, 0, z);
            g.rotation.y = rot;
            s.add(g);
            this.nav.block(x, z, rot ? 0.5 : len, rot ? len : 0.5);
            for (const dx of [-len / 2, len / 2]) {
                this.box(g, 0.05, 1.5, 0.05, GOLD, dx, 0, 0);
                this.box(g, 0.06, 0.04, 0.46, GOLD, dx, 0, 0, false);
            }
            this.box(g, len + 0.1, 0.05, 0.05, GOLD, 0, 1.48, 0, false);
            colors.forEach((c, i) => {
                const dx = -len / 2 + ((i + 0.5) * len) / colors.length;
                this.box(g, 0.03, 0.08, 0.03, '#6b4a33', dx, 1.4, 0, false);
                this.box(g, 0.07, 0.42, 0.36, c, dx, 0.98, 0);
                this.box(g, 0.06, 0.14, 0.52, c, dx, 1.24, 0, false);
                this.box(g, 0.08, 0.56, 0.4, i % 2 ? '#4a2f27' : '#5a2333', dx, 0.42, 0);
                this.box(g, 0.085, 0.04, 0.41, GOLD, dx, 0.42, 0, false);
            });
        };
        /** Lampu yang bisa menyala: sumber cahaya + kap berpendar + kotak sasaran klik. */
        const lamp = (x, y, z, power, reach, shade, hit) => {
            const light = new PointLight('#ffd9a0', 0, reach, 1.5);
            light.position.set(x, y, z);
            light.visible = false;
            s.add(light);
            const mat = this.own(new MeshLambertMaterial({ color: '#fbf1e0', emissive: '#ffd9a0', emissiveIntensity: 0.04 }));
            this.box(s, shade[0], shade[1], shade[2], mat, shade[3], shade[4], shade[5], false);
            const target = new Mesh(UNIT, this.hitMat);
            target.scale.set(hit[0], hit[1], hit[2]);
            target.position.set(shade[3], hit[3] + hit[1] / 2, shade[5]);
            target.userData.lamp = this.lamps.length;
            s.add(target);
            this.picks.push(target);
            this.lamps.push({ light, shade: mat, power, on: false, level: 0, since: 0, onAt: null });
        };
        const floorLamp = (x, z) => {
            this.box(s, 0.32, 0.05, 0.32, GOLD, x, 0, z, false);
            this.box(s, 0.06, 1.3, 0.06, GOLD, x, 0, z);
            lamp(x, 1.5, z, 9, 11, [0.42, 0.34, 0.42, x, 1.28, z], [0.7, 1.7, 0.7, 0]);
            this.box(s, 0.46, 0.03, 0.46, GOLD_L, x, 1.27, z, false);
        };
        const puff = this.own(new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55, depthWrite: false }));
        const steamAt = (x, y, z) => {
            for (let i = 0; i < 3; i++) {
                const m = new Mesh(UNIT, puff);
                m.visible = false;
                s.add(m);
                this.steam.push({ m, x, y, z, off: i / 3 + this.steam.length * 0.11 });
            }
        };
        const glowMat = (color, agent) => {
            const m = this.own(new MeshLambertMaterial({ color, emissive: color, emissiveIntensity: 0.28 }));
            this.glow.push({ mat: m, agent });
            return m;
        };
        /** Karpet bertepi emas. */
        const rug = (w, d, color, x, z) => {
            this.box(s, w, 0.02, d, GOLD_L, x, 0.03, z, false);
            this.box(s, w - 0.24, 0.022, d - 0.24, color, x, 0.03, z, false);
        };

        // ---- Pesanan & Jadwal: meja Cinderella, lemari pesanan, kalender dinding, meja kemas, dan pojok kucing Mochi.
        desk(-4.4, -4.1, 'pesanan', '#f08aa8');
        cabinet(-2.42, -2.1, BURGUNDY, '#a8405c', -Math.PI / 2);
        cabinet(-2.42, -3.1, BURGUNDY, '#a8405c', -Math.PI / 2);
        gift(-2.42, 1.29, -2.1, 0.3, '#fbf1e4');
        gift(-2.42, 1.29, -3.15, 0.26, '#e08aa3', '#fbf6ee');
        // Kalender dinding: tanggal yang terisi berpendar saat Cinderella bekerja.
        this.box(s, 0.08, 1.05, 2.0, '#b08a45', -9.83, 0.45, -1.7, false);
        this.box(s, 0.06, 0.95, 1.9, '#fbf6ee', -9.8, 0.5, -1.7, false);
        this.box(s, 0.03, 0.16, 1.9, BURGUNDY, -9.76, 1.29, -1.7, false);
        const day = glowMat('#f2c94c', 'pesanan');
        const booked = new Set([1, 3, 7, 8, 12]);
        for (let r = 0; r < 3; r++) {
            for (let c = 0; c < 5; c++) this.box(s, 0.03, 0.2, 0.28, booked.has(r * 5 + c) ? day : '#ece3d3', -9.76, 0.58 + r * 0.235, -2.42 + c * 0.36, false);
        }
        rug(2.6, 1.7, '#e9b9c2', -6.4, -1.9);
        plant(-9.4, -5.3);
        plant(-2.6, -0.6, 0.8);
        floorLamp(-6.3, -5.35);
        // Meja kemas di sisi dalam sekat depan (kanan pintu ke Ruang Fitting): kado berpita dan tas kebaya.
        this.box(s, 1.5, 0.9, 0.55, '#f1e3cf', -3.85, 0, -0.42);
        this.box(s, 1.6, 0.06, 0.65, '#b98452', -3.85, 0.9, -0.42, false);
        gift(-4.3, 0.96, -0.42, 0.34, GOLD_L, BURGUNDY);
        gift(-3.85, 0.96, -0.4, 0.26, '#e08aa3', '#fbf6ee');
        gift(-3.85, 1.14, -0.4, 0.18, '#fbf6ee');
        this.box(s, 0.3, 0.4, 0.12, '#fbf6ee', -3.4, 0.96, -0.42, false);
        this.box(s, 0.14, 0.05, 0.03, GOLD, -3.4, 1.36, -0.42, false);

        // ---- Koleksi: meja, rak gantungan kebaya, manekin, gulungan kain, mesin jahit.
        desk(1, -4.1, 'koleksi', '#6fcf8a');
        rack(3.5, -2.3, 1.5, Math.PI / 2, [KEBAYA[0], KEBAYA[1], KEBAYA[2], KEBAYA[6], KEBAYA[4], KEBAYA[7]]);
        mannequin(-1.4, -1.4, KEBAYA[1], '#3d2a22', { rot: Math.PI / 2 - 0.3 });
        mannequin(-1.4, -2.6, KEBAYA[2], '#3b3f5c', { rot: Math.PI / 2 - 0.3 });
        mannequin(3.25, -0.7, KEBAYA[0], '#5a2333', { rot: -0.5, sash: BURGUNDY });
        rug(2.2, 1.5, '#cfe0c8', 0.8, -2);
        // Keranjang gulungan kain di pojok.
        this.box(s, 0.5, 0.3, 0.5, '#c79a62', -1.45, 0, -5.3);
        [['#9b2f48', -0.13, -0.1], ['#7fa3d1', 0.12, -0.12], ['#c9a45c', 0, 0.1], ['#7fb08a', -0.14, 0.13], ['#e08aa3', 0.14, 0.1]].forEach(([c, dx, dz], i) => {
            const roll = new Mesh(this.geo.disc, this.mat(c));
            roll.scale.set(0.075, 0.62 + (i % 3) * 0.09, 0.075);
            roll.position.set(-1.45 + dx, 0.2 + roll.scale.y / 2, -5.3 + dz);
            roll.castShadow = true;
            s.add(roll);
        });
        // Mesin jahit di meja samping.
        this.box(s, 0.8, 0.62, 0.55, '#f1e3cf', 3.3, 0, -4.3);
        this.box(s, 0.84, 0.04, 0.59, '#b98452', 3.3, 0.62, -4.3, false);
        this.box(s, 0.5, 0.05, 0.22, '#fbf6ee', 3.3, 0.66, -4.3, false);
        this.box(s, 0.12, 0.3, 0.2, '#fbf6ee', 3.5, 0.71, -4.3, false);
        this.box(s, 0.46, 0.1, 0.18, '#fbf6ee', 3.32, 0.93, -4.3, false);
        this.box(s, 0.08, 0.14, 0.12, '#e9dcc8', 3.12, 0.79, -4.3, false);
        this.box(s, 0.07, 0.1, 0.07, BURGUNDY, 3.4, 1.03, -4.3, false);
        this.box(s, 0.5, 0.012, 0.3, KEBAYA[6], 3.05, 0.662, -4.28, false);
        floorLamp(3.45, -5.35);
        plant(2.3, -0.45, 0.9);

        // ---- Keuangan: meja Belle, lemari arsip, mesin cetak, brankas, dan pojok kucing Cimol.
        desk(5.6, -4.1, 'keuangan', '#b79be0');
        cabinet(4.42, -1.8, '#5b4636', '#7a614c', Math.PI / 2);
        cabinet(4.42, -2.8, '#5b4636', '#7a614c', Math.PI / 2);
        vase(4.42, 1.29, -2.3, KEBAYA[4], 1.2);
        // Mesin cetak laporan (Belle): lampunya berpendar dan kertas keluar di depannya.
        this.box(s, 0.8, 0.5, 0.8, '#5b4636', 9.4, 0, -1.1);
        this.box(s, 0.74, 0.4, 0.72, '#f1ece3', 9.4, 0.5, -1.1);
        this.box(s, 0.5, 0.04, 0.5, '#d9d2c5', 9.4, 0.9, -1.1, false);
        this.box(s, 0.34, 0.02, 0.44, '#ffffff', 8.92, 0.6, -1.1, false);
        this.box(s, 0.02, 0.06, 0.3, glowMat('#f0b35a', 'keuangan'), 9.02, 0.76, -1.1, false);
        this.box(s, 0.3, 0.06, 0.4, '#ffffff', 9.4, 0.92, -1.1, false);
        rug(2.4, 1.5, '#e3cfee', 7, -2.2);
        plant(9.5, -5.45, 0.8);
        floorLamp(9.6, -2.6);
        // Brankas kecil di sudut depan-kiri, pintunya menghadap ruangan.
        this.box(s, 0.9, 0.86, 0.9, '#4a3d33', 4.68, 0, -0.62);
        this.box(s, 0.04, 0.66, 0.7, '#5f4f42', 5.14, 0.1, -0.62, false);
        this.box(s, 0.03, 0.7, 0.03, GOLD, 5.15, 0.08, -0.26, false);
        const dial = new Mesh(this.geo.disc, this.mat(GOLD));
        dial.rotation.z = Math.PI / 2;
        dial.scale.set(0.15, 0.05, 0.15);
        dial.position.set(5.17, 0.46, -0.62);
        s.add(dial);
        this.box(s, 0.03, 0.05, 0.2, GOLD, 5.17, 0.2, -0.62, false);
        vase(4.6, 0.86, -0.62, '#f7c6d3', 1.5);
        for (let i = 0; i < 3; i++) this.box(s, 0.12, 0.03, 0.12, GOLD, 4.95, 0.86 + i * 0.03, -0.42, false); // tumpukan koin

        // ---- Meja Asisten: meja bundar marmer, kursi tamu, papan butik.
        const table = new Mesh(this.geo.disc, this.mat('#fbf6ee'));
        table.scale.set(1.25, 0.08, 1.25);
        table.position.set(0.5, 0.71, 3.2);
        table.castShadow = true;
        table.receiveShadow = true;
        s.add(table);
        const rim = new Mesh(this.geo.disc, this.mat(GOLD));
        rim.scale.set(1.27, 0.03, 1.27);
        rim.position.set(0.5, 0.67, 3.2);
        s.add(rim);
        const leg = new Mesh(this.geo.disc, this.mat(GOLD));
        leg.scale.set(0.2, 0.66, 0.2);
        leg.position.set(0.5, 0.33, 3.2);
        s.add(leg);
        this.nav.block(0.5, 3.2, 2.2, 2.2);
        // Dua kursi saja: sisi depan meja dibiarkan kosong sebagai lorong Ruang Fitting ↔ Layanan Pelanggan.
        for (const [x, z] of [[-1.2, 3.2], [2.2, 3.2]]) {
            this.box(s, 0.5, 0.1, 0.5, '#dba3a8', x, 0.4, z);
            this.box(s, 0.08, 0.4, 0.08, GOLD, x, 0, z);
        }
        vase(0.5, 0.75, 3.2, '#e08aa3', 2);
        this.box(s, 0.42, 0.03, 0.3, '#f3d9dc', 0.5, 0.75, 2.5, false);
        // Papan butik di dinding, di samping pintu ke ruang Koleksi (bukan di depannya).
        this.box(s, 2.3, 0.85, 0.05, '#b08a45', -1.3, 0.2, 0.11, false);
        this.box(s, 2.2, 0.75, 0.06, BROWN, -1.3, 0.25, 0.12, false);
        const board = glowMat('#f2c94c', 'asisten');
        for (let i = 0; i < 4; i++) this.box(s, 1.9 - i * 0.35, 0.07, 0.02, board, -1.3 - i * 0.17, 0.38 + i * 0.14, 0.17, false);
        // Karpet merah marun dari pintu depan.
        this.box(s, 1.5, 0.02, 1.7, GOLD_L, 1, 0.03, 5.45, false);
        this.box(s, 1.26, 0.022, 1.7, BURGUNDY, 1, 0.03, 5.45, false);
        // Tanaman di luar, mengapit pintu depan (di dalam, celah sekat kaca harus tetap bisa dilewati).
        plant(-0.45, 6.55, 0.9);
        plant(2.45, 6.55, 0.9);
        floorLamp(3.45, 0.55);

        // ---- Ruang Fitting: sofa, karpet, cermin besar, bilik bertirai, dan Oyen si kucing butik.
        rug(4.2, 3, '#f0d6d3', -6.6, 2.9);
        // Sofa di kiri pintu ke Pesanan (pintunya sendiri harus tetap bebas).
        this.box(s, 2.6, 0.42, 0.9, '#e3aab0', -8.2, 0, 1);
        this.box(s, 2.6, 0.5, 0.24, '#d6959c', -8.2, 0.42, 0.62);
        for (const dx of [-1.38, 1.38]) this.box(s, 0.22, 0.62, 0.9, '#d6959c', -8.2 + dx, 0, 1);
        this.box(s, 0.4, 0.3, 0.14, GOLD_L, -9.1, 0.42, 0.84, false);
        this.box(s, 0.36, 0.28, 0.14, BURGUNDY, -8.6, 0.42, 0.86, false);
        this.box(s, 1.2, 0.34, 0.7, '#fbf6ee', -8.2, 0, 2.7);
        this.box(s, 1.24, 0.03, 0.74, GOLD, -8.2, 0.34, 2.7, false);
        vase(-8.45, 0.37, 2.7, '#f7c6d3', 1.5);
        this.box(s, 0.34, 0.04, 0.26, BURGUNDY, -7.9, 0.37, 2.72, false);
        this.box(s, 0.9, 0.42, 0.9, BURGUNDY, -4.3, 0, 2.9);
        this.box(s, 0.9, 0.5, 0.22, '#7a2640', -4.3, 0.42, 3.34);
        this.box(s, 0.34, 0.26, 0.12, GOLD_L, -4.3, 0.42, 3.15, false);
        // Cermin besar berbingkai emas di dinding kiri.
        this.box(s, 0.06, 1.5, 1.0, GOLD, -9.84, 0.12, 4.1, false);
        this.box(s, 0.03, 1.36, 0.86, '#d7edf5', -9.8, 0.19, 4.1, false);
        this.box(s, 0.02, 0.5, 0.06, '#ffffff', -9.78, 0.86, 3.86, false);
        // Bilik fitting bertirai di pojok.
        this.nav.block(-9.4, 5.4, 0.9, 0.9);
        for (const [x, z] of [[-9.82, 4.98], [-8.98, 4.98], [-8.98, 5.82]]) this.box(s, 0.05, 1.7, 0.05, GOLD, x, 0, z, false);
        this.box(s, 0.9, 0.05, 0.05, GOLD, -9.4, 1.68, 4.98, false);
        this.box(s, 0.05, 0.05, 0.9, GOLD, -8.98, 1.68, 5.4, false);
        this.box(s, 0.06, 1.42, 0.56, BURGUNDY, -8.98, 0.24, 5.22);
        this.box(s, 0.06, 1.42, 0.2, '#7a2640', -8.98, 0.24, 5.7);
        this.box(s, 0.6, 1.42, 0.06, BURGUNDY, -9.5, 0.24, 4.98);
        plant(-3.6, 0.6, 0.8);
        floorLamp(-4.5, 0.55);
        // ---- Tiga kucing butik: Oyen di sofa fitting, Mochi dan Cimol (gemoy) di kasurnya masing-masing.
        const catBed = (x, z, color) => {
            for (const [r, h, y, c] of [[0.46, 0.07, 0.02, GOLD_L], [0.4, 0.09, 0.05, color], [0.3, 0.02, 0.13, '#fff8ec']]) {
                const m = new Mesh(this.geo.disc, this.mat(c));
                m.scale.set(r, h, r);
                m.position.set(x, y + h / 2, z);
                m.receiveShadow = true;
                s.add(m);
            }
        };
        catBed(-8.2, -4.7, '#f7c6d3');
        // Tiang garukan dan bola benang Mochi.
        this.box(s, 0.5, 0.05, 0.5, GOLD_L, -9.25, 0.02, -5.3, false);
        this.box(s, 0.14, 0.78, 0.14, '#e3cfa6', -9.25, 0.07, -5.3);
        this.box(s, 0.44, 0.06, 0.44, '#f7c6d3', -9.25, 0.85, -5.3);
        for (const [x, z, c, k] of [[-7.35, -5.2, BURGUNDY, 0.1], [-7.05, -4.95, '#e6ef5a', 0.06]]) {
            const yarn = new Mesh(this.geo.leaf, this.mat(c));
            yarn.scale.setScalar(k);
            yarn.position.set(x, 0.03 + k, z);
            yarn.castShadow = true;
            s.add(yarn);
        }
        catBed(8.5, -4.7, '#cfe3d4');
        // Mangkuk makan dan minum Cimol.
        for (const [x, c] of [[7.55, '#b9824f'], [7.92, '#b5dcf2']]) {
            for (const [r, h, y, col] of [[0.13, 0.07, 0.02, GOLD], [0.1, 0.02, 0.085, c]]) {
                const m = new Mesh(this.geo.disc, this.mat(col));
                m.scale.set(r, h, r);
                m.position.set(x, y + h / 2, -5.4);
                s.add(m);
            }
        }
        // Bolu, anjing butik: kasurnya di sudut depan Meja Asisten, dengan tulang mainan.
        catBed(3.15, 5.25, '#e9d3a8');
        this.box(s, 0.22, 0.05, 0.06, '#fff8ec', 2.45, 0.03, 5.5, false);
        for (const dx of [-0.11, 0.11]) this.box(s, 0.07, 0.06, 0.1, '#fff8ec', 2.45 + dx, 0.03, 5.5, false);
        this.addPet(-7.5, 0.42, 1.02, { name: 'Oyen' });
        this.addPet(3.15, 0.14, 5.25, { kind: 'dog', name: 'Bolu', body: '#e7b267', stripe: '#c98a3e', white: '#fff6e6', collar: BURGUNDY, size: [1.2, 1.15, 1.15], yaw: -2.4, floor: [3.15, 0, 4.4], wake: 9, speed: 2.6, nap: [20, 34] });
        this.addPet(-8.2, 0.14, -4.7, { name: 'Mochi', body: '#fffaf2', stripe: '#f1dfc8', white: '#ffffff', collar: '#e08aa3', size: [1.5, 1.24, 1.14], yaw: 0.5, floor: [-8.2, 0, -3.8], wake: 13, speed: 1.6, nap: [18, 32] });
        this.addPet(8.5, 0.14, -4.7, { name: 'Cimol', body: '#a3a8b3', stripe: '#7b808c', white: '#f6f6f6', collar: GOLD, bell: BURGUNDY, size: [1.36, 1.18, 1.1], yaw: -0.5, floor: [8.5, 0, -3.8], wake: 22, speed: 1.8, nap: [16, 28] });

        // ---- Layanan Pelanggan: meja Ariel, layar chat WhatsApp, lemari aksesori, pojok teh melati.
        desk(6.6, 3.4, 'layanan', '#4fd18b');
        rug(2.6, 1.6, '#cfe6d6', 6.6, 2.9);
        this.box(s, 0.7, 1.35, 0.1, BROWN, 8.4, 0, 0.45);
        const chat = glowMat('#35c46a', 'layanan');
        this.box(s, 0.58, 1.1, 0.02, chat, 8.4, 0.14, 0.51, false);
        this.box(s, 0.34, 0.14, 0.02, '#ffffff', 8.3, 0.92, 0.525, false);
        this.box(s, 0.3, 0.14, 0.02, '#dff5e4', 8.52, 0.68, 0.525, false);
        this.box(s, 0.26, 0.14, 0.02, '#ffffff', 8.28, 0.44, 0.525, false);
        // Lemari aksesori (selendang, bros, kipas).
        this.box(s, 0.8, 1.6, 0.8, '#fbf3e4', 9.45, 0, 0.7);
        this.box(s, 0.84, 0.05, 0.84, GOLD, 9.45, 1.6, 0.7, false);
        for (let r = 0; r < 3; r++) {
            this.box(s, 0.03, 0.4, 0.66, '#e9dcc8', 9.04, 0.16 + r * 0.48, 0.7, false);
            for (let c = 0; c < 3; c++) this.box(s, 0.04, 0.16, 0.14, KEBAYA[(r * 3 + c) % KEBAYA.length], 9.03, 0.2 + r * 0.48, 0.48 + c * 0.22, false);
        }
        // Pojok teh melati: teko mengepul, cangkir, toples.
        this.box(s, 0.8, 0.9, 3.2, '#f1e3cf', 9.45, 0, 3.8);
        this.box(s, 0.86, 0.06, 3.3, '#b98452', 9.45, 0.9, 3.8, false);
        this.box(s, 0.26, 0.2, 0.26, '#fbf6ee', 9.4, 0.96, 2.9, false);
        this.box(s, 0.28, 0.03, 0.28, GOLD, 9.4, 1.03, 2.9, false);
        this.box(s, 0.1, 0.05, 0.1, GOLD, 9.4, 1.16, 2.9, false);
        this.box(s, 0.12, 0.06, 0.06, '#fbf6ee', 9.22, 1.04, 2.9, false);
        steamAt(9.36, 1.26, 2.9);
        for (let i = 0; i < 3; i++) {
            this.box(s, 0.12, 0.1, 0.12, '#ffffff', 9.4, 0.96, 3.5 + i * 0.28, false);
            this.box(s, 0.16, 0.015, 0.16, GOLD_L, 9.4, 0.96, 3.5 + i * 0.28, false);
        }
        vase(9.45, 0.96, 4.7, '#ffffff', 1.6);
        this.box(s, 0.2, 0.26, 0.2, '#e9f1dc', 9.45, 0.96, 5.1, false);
        this.box(s, 0.22, 0.04, 0.22, GOLD, 9.45, 1.22, 5.1, false);
        plant(9.4, 5.75, 0.8);
        floorLamp(4.6, 0.55);

        // ---- Nama ruangan di lantai + papan nama di pintu depan.
        for (const [name, x, z, w] of [['PESANAN & JADWAL', -6, -0.62, 3.3], ['KOLEKSI', 1, -0.62, 1.7], ['KEUANGAN', 7, -0.62, 2], ['RUANG FITTING', -6.4, 5.3, 2.8], ['ASISTEN', -1.3, 5.3, 1.7], ['LAYANAN PELANGGAN', 7, 5.3, 3.6]]) {
            const m = this.text(name, w, 0.4, 'rgba(96,66,34,.55)');
            m.rotation.x = -Math.PI / 2;
            m.position.set(x, 0.045, z);
            s.add(m);
        }
        this.box(s, 2.9, 0.62, 0.08, '#b08a45', -1.6, 0.42, 6.0, false);
        this.box(s, 2.8, 0.54, 0.1, BROWN, -1.6, 0.46, 6.0, false);
        const sign = this.text('ETHANIA ATTIRE', 2.6, 0.4, '#e8d3a0', 600, '"Cormorant Garamond", Georgia, serif');
        sign.position.set(-1.6, 0.73, 6.06);
        s.add(sign);

        // ---- Luar: etalase manekin, pohon berbunga, gerobak bunga, lampu jalan.
        this.box(s, 3.4, 0.16, 1, '#fbf6ee', 5.6, 0, 6.95, false);
        this.box(s, 3.46, 0.03, 1.06, GOLD, 5.6, 0.16, 6.95, false);
        mannequin(4.5, 6.95, KEBAYA[6], '#4a2f27', { y: 0.19, block: false, rot: 0.25 });
        mannequin(5.6, 6.95, KEBAYA[7], '#5a2333', { y: 0.19, block: false, k: 1.08, sash: GOLD });
        mannequin(6.7, 6.95, KEBAYA[3], '#3d2a22', { y: 0.19, block: false, rot: -0.25 });
        const tree = (x, z, k, bloom = false) => {
            const g = new Group(); // satu grup per pohon: bergoyang pelan dari pangkalnya
            g.position.set(x, 0, z);
            s.add(g);
            const trunk = new Mesh(this.geo.disc, this.mat('#8a6240'));
            trunk.scale.set(0.2 * k, 1.5 * k, 0.2 * k);
            trunk.position.y = 0.75 * k;
            trunk.castShadow = true;
            g.add(trunk);
            const tones = bloom ? ['#f3b9c6', '#f7cdd6', '#eaa1b4'] : ['#4fa35d', '#5cb26a', '#429150'];
            [[0, 2.1, 0, 1.25], [0.6, 2.7, 0.3, 0.85], [-0.5, 2.8, -0.3, 0.8]].forEach(([dx, dy, dz, r], i) => {
                const m = new Mesh(this.geo.leaf, this.mat(tones[i]));
                m.scale.setScalar(r * k);
                m.position.set(dx * k, dy * k, dz * k);
                m.castShadow = true;
                g.add(m);
            });
            this.trees.push({ g, seed: x * 1.3 + z });
        };
        tree(-18.5, -8.6, 1.25, true);
        tree(-4, -9.5, 1);
        tree(3.5, -10, 1.15, true);
        tree(13.5, -8, 1.3);
        tree(15.5, 1.5, 1, true);
        tree(-19.2, 7.4, 0.95);
        tree(-9, 12.5, 1.1, true);
        tree(12, 13, 1.2);
        // ---- Lapangan tenis mini di samping kiri butik, sejajar dengan gedung (hiasan; di luar peta jalan agen). Sumbu panjangnya = z.
        {
            const g = new Group();
            g.position.set(-13.8, 0, 0); // sejajar dengan gedung (pusat z = 0)
            s.add(g);
            const LINE = '#fff8ec';
            this.box(g, 5.6, 0.03, 11, '#86b78a', 0, -0.01, 0, false); // tepi hijau
            this.box(g, 4.2, 0.02, 9, '#e7a3b0', 0, 0.02, 0, false); // lapangan merah muda
            for (const z of [-4.465, 4.465]) this.box(g, 4.2, 0.012, 0.07, LINE, 0, 0.04, z, false); // garis belakang
            for (const x of [-2.065, 2.065]) this.box(g, 0.07, 0.012, 9, LINE, x, 0.04, 0, false); // garis samping ganda
            for (const x of [-1.55, 1.55]) this.box(g, 0.06, 0.012, 9, LINE, x, 0.04, 0, false); // garis samping tunggal
            for (const z of [-2.4, 2.4]) this.box(g, 3.1, 0.012, 0.06, LINE, 0, 0.04, z, false); // garis servis
            this.box(g, 0.06, 0.012, 4.8, LINE, 0, 0.04, 0, false);
            for (const z of [-4.36, 4.36]) this.box(g, 0.06, 0.012, 0.2, LINE, 0, 0.04, z, false);
            // Net: tiang emas, jaring tembus pandang, pita putih di atasnya.
            for (const x of [-2.35, 2.35]) this.box(g, 0.08, 0.62, 0.08, GOLD, x, 0.04, 0);
            const net = this.own(new MeshLambertMaterial({ color: '#fffaf0', transparent: true, opacity: 0.5, depthWrite: false }));
            this.box(g, 4.62, 0.44, 0.02, net, 0, 0.08, 0, false);
            this.box(g, 4.7, 0.06, 0.045, '#ffffff', 0, 0.52, 0, false);
            this.box(g, 0.05, 0.46, 0.03, '#ffffff', 0, 0.06, 0, false);
            // Pagar rendah di sisi jauh (belakang dan kiri) supaya tidak menutupi pandangan.
            for (let i = 0; i <= 6; i++) this.box(g, 0.08, 0.7, 0.08, '#fbf6ee', -2.76 + i * 0.92, 0.02, -5.46, false);
            for (let i = 1; i <= 12; i++) this.box(g, 0.08, 0.7, 0.08, '#fbf6ee', -2.76, 0.02, -5.46 + i * 0.91, false);
            for (const y of [0.3, 0.6]) {
                this.box(g, 5.6, 0.05, 0.05, GOLD, 0, y, -5.46, false);
                this.box(g, 0.05, 0.05, 11, GOLD, -2.76, y, 0, false);
            }
            /** Raket: gagang cokelat, kepala krem berbingkai emas. Rebah di bidang datar; `rz` memiringkannya. */
            const racket = (x, y, z, ry, rz = 0) => {
                const r = new Group();
                r.position.set(x, y, z);
                r.rotation.set(0, ry, rz);
                g.add(r);
                this.box(r, 0.045, 0.035, 0.3, '#7a5236', 0, -0.017, 0, false);
                for (const [k, c, dy] of [[1, GOLD, 0], [0.82, '#fff8ec', 0.004]]) {
                    const head = new Mesh(this.geo.disc, this.mat(c));
                    head.scale.set(0.15 * k, 0.03, 0.19 * k);
                    head.position.set(0, dy, 0.32);
                    r.add(head);
                }
            };
            const ball = (x, y, z, k = 1) => {
                const m = new Mesh(this.geo.leaf, this.mat('#e6ef5a'));
                m.scale.setScalar(0.06 * k);
                m.position.set(x, y, z);
                g.add(m);
                return m;
            };
            // Bangku pemain di sisi butik: handuk, botol minum, raket bersandar.
            this.box(g, 0.42, 0.06, 1.5, BURGUNDY, 2.5, 0.32, 2.3);
            for (const dz of [-0.6, 0.6]) this.box(g, 0.34, 0.3, 0.06, GOLD, 2.5, 0.02, 2.3 + dz, false);
            this.box(g, 0.3, 0.04, 0.4, '#f7c6d3', 2.5, 0.38, 2.75, false);
            this.box(g, 0.08, 0.2, 0.08, '#b5dcf2', 2.5, 0.38, 2.3, false);
            this.box(g, 0.085, 0.04, 0.085, GOLD, 2.5, 0.58, 2.3, false);
            racket(2.42, 0.42, 1.75, 0.5);
            racket(2.3, 0.22, 3.25, Math.PI, -1.15);
            // Kursi wasit tinggi dengan payung bergaris.
            for (const [dx, dz] of [[-0.2, -0.22], [0.2, -0.22], [-0.2, 0.22], [0.2, 0.22]]) this.box(g, 0.06, 1.05, 0.06, GOLD, -2.42 + dx, 0.02, dz, false);
            for (const y of [0.4, 0.75]) this.box(g, 0.44, 0.04, 0.04, GOLD, -2.42, y, 0.22, false);
            this.box(g, 0.5, 0.07, 0.52, BURGUNDY, -2.42, 1.07, 0);
            this.box(g, 0.07, 0.42, 0.52, BURGUNDY, -2.64, 1.14, 0, false);
            this.box(g, 0.04, 1.1, 0.04, '#7a5236', -2.62, 1.5, 0, false);
            const shade = new Mesh(this.geo.skirt, this.mat('#fbf1e4'));
            shade.scale.set(0.95, 0.32, 0.95);
            shade.position.set(-2.5, 2.62, 0);
            shade.castShadow = true;
            g.add(shade);
            const trim = new Mesh(this.geo.disc, this.mat(BURGUNDY));
            trim.scale.set(0.97, 0.05, 0.97);
            trim.position.set(-2.5, 2.47, 0);
            g.add(trim);
            // Mesin pelontar bola di garis belakang depan: melontarkan bola melewati net (lihat breathe).
            this.box(g, 0.5, 0.42, 0.56, BURGUNDY, 0.7, 0.14, 4.95);
            this.box(g, 0.54, 0.04, 0.6, GOLD, 0.7, 0.56, 4.95, false);
            this.box(g, 0.4, 0.2, 0.4, '#fbf6ee', 0.7, 0.6, 5.02, false);
            for (const dx of [-0.27, 0.27]) {
                const wheel = new Mesh(this.geo.disc, this.mat('#5b4636'));
                wheel.rotation.z = Math.PI / 2;
                wheel.scale.set(0.14, 0.05, 0.14);
                wheel.position.set(0.7 + dx, 0.16, 5.05);
                g.add(wheel);
            }
            const spout = new Mesh(this.geo.disc, this.mat(GOLD));
            spout.rotation.x = Math.PI / 2 - 0.45;
            spout.scale.set(0.09, 0.22, 0.09);
            spout.position.set(0.7, 0.5, 4.62);
            g.add(spout);
            [[-0.1, 0.02], [0.08, 0.1], [0.02, -0.08]].forEach(([dx, dz]) => ball(0.7 + dx, 0.84, 5.02 + dz));
            // Keranjang bola dan bola yang tercecer di seberang net.
            this.box(g, 0.36, 0.3, 0.36, GOLD_L, -0.9, 0.04, 4.95);
            [[-0.08, 0.06], [0.07, -0.05], [0.02, 0.09], [-0.03, -0.09]].forEach(([dx, dz]) => ball(-0.9 + dx, 0.38, 4.95 + dz));
            [[-1.5, -3.6], [1.2, -4.2], [0.3, -2.9], [-0.6, -4.7], [1.8, -1.6]].forEach(([x, z]) => ball(x, 0.1, z));
            const choco = this.addPet(-15.2, 0.04, 3.7, { kind: 'dog', court: true, name: 'Choco', body: '#8a5a3c', stripe: '#5f3b26', white: '#f3e2cc', collar: '#3fb877', size: [1.25, 1.2, 1.2], yaw: 0.25 });
            this.tennis = { ball: ball(-0.05, 0.08, -3.9, 1.15), dog: choco, x: -13.8, z: 0 };
            // Papan nama menghadap jalan.
            this.box(g, 2.5, 0.46, 0.07, GOLD, 0, 0.5, 5.42, false);
            this.box(g, 2.42, 0.38, 0.09, BROWN, 0, 0.54, 5.42, false);
            for (const dx of [-1, 1]) this.box(g, 0.07, 0.5, 0.07, GOLD, dx, 0.02, 5.42, false);
            const board = this.text('ETHANIA TENNIS CLUB', 2.3, 0.26, '#e8d3a0', 600, '"Cormorant Garamond", Georgia, serif');
            board.position.set(0, 0.73, 5.47);
            g.add(board);
            // Lampu lapangan (diklik untuk menyalakan/mematikan, menyala sendiri di tema gelap).
            this.box(s, 0.1, 3, 0.1, '#5b4636', -16.8, 0, 0, false);
            this.box(s, 0.9, 0.08, 0.14, '#5b4636', -16.4, 3, 0, false);
            lamp(-16, 2.8, 0, 22, 15, [0.4, 0.1, 0.26, -16.05, 2.9, 0], [1.2, 3.1, 0.7, 0]);
        }
        // Gerobak bunga di tepi jalan.
        this.box(s, 1.5, 0.75, 0.9, '#fbf6ee', -12.6, 0.25, 8.2);
        this.box(s, 1.54, 0.05, 0.94, GOLD, -12.6, 0.98, 8.2, false);
        this.box(s, 1.9, 0.12, 1.3, BURGUNDY, -12.6, 1.75, 8.2);
        for (const dx of [-0.57, 0, 0.57]) this.box(s, 0.38, 0.125, 1.32, '#fbf1e4', -12.6 + dx, 1.75, 8.2, false);
        for (const [dx, dz] of [[-0.7, -0.4], [0.7, -0.4], [-0.7, 0.4], [0.7, 0.4]]) this.box(s, 0.06, 0.75, 0.06, GOLD, -12.6 + dx, 1, 8.2 + dz, false);
        for (const dx of [-0.55, 0.55]) {
            const wheel = new Mesh(this.geo.disc, this.mat('#5b4636'));
            wheel.rotation.x = Math.PI / 2;
            wheel.scale.set(0.26, 0.08, 0.26);
            wheel.position.set(-12.6 + dx, 0.26, 8.7);
            s.add(wheel);
        }
        ['#e08aa3', '#ffffff', '#f2c94c', '#9b7cc4', '#f7c6d3'].forEach((c, i) => vase(-13.2 + i * 0.3, 1.0, 8.1 + (i % 2) * 0.22, c, 1.5));
        lamp(-12.3, 1.45, 8.3, 6, 8, [0.16, 0.18, 0.16, -12.3, 1.55, 8.2], [1.9, 1.9, 1.3, 0]);
        this.box(s, 0.12, 2.6, 0.12, '#5b4636', 13, 0, 8.4);
        this.box(s, 0.9, 0.1, 0.16, '#5b4636', 12.6, 2.6, 8.4);
        lamp(12.25, 2.3, 8.4, 20, 14, [0.34, 0.1, 0.24, 12.25, 2.5, 8.4], [1.3, 2.8, 0.7, 0]);
    }
    /** Kucing butik yang manja: tidur di tempatnya (x, y, z), lalu bangun mengikuti salah satu agen, menggesek-gesek minta
        dielus, berguling, dan ikut berjalan kalau agennya pergi bekerja. Diklik = mengeong dan melompat kecil.
        `o`: nama, warna (body/stripe/white/collar/bell), `size` = pengali lebar-tinggi-panjang (kucing gemoy lebih bulat),
        `floor` = titik turun di lantai, `wake` = detik sebelum bangun pertama, `speed`, `nap` = lama tidur [min, maks]. */
    addPet(x, y, z, o = {}) {
        const yaw0 = o.yaw ?? 0.6;
        const root = new Group();
        root.position.set(x, y, z);
        root.rotation.y = yaw0;
        this.scene.add(root);
        const rig = new Group(); // badan menghadap +z; berguling = berputar di sumbu ini
        if (o.size) rig.scale.set(o.size[0], o.size[1], o.size[2]);
        root.add(rig);
        const O = o.body ?? '#f0a04b';
        const D = o.stripe ?? '#d98433';
        const W = o.white ?? '#fff3e3';
        const dog = o.kind === 'dog';
        const head = new Group();
        let ears;
        if (dog) {
            // Anjing: badan lebih panjang dengan pelana gelap, moncong menonjol, lidah menjulur, telinga terkulai.
            this.box(rig, 0.24, 0.19, 0.44, O, 0, 0.1, 0);
            this.box(rig, 0.245, 0.1, 0.2, D, 0, 0.195, -0.05, false);
            head.position.set(0, 0.24, 0.25);
            rig.add(head);
            this.box(head, 0.25, 0.2, 0.2, O, 0, -0.04, 0);
            this.box(head, 0.13, 0.1, 0.12, W, 0, -0.05, 0.13, false); // moncong
            this.box(head, 0.05, 0.04, 0.03, '#2a1d17', 0, 0.02, 0.185, false); // hidung
            this.box(head, 0.04, 0.015, 0.05, '#e7798a', 0, -0.062, 0.17, false); // lidah
            this.box(head, 0.09, 0.06, 0.02, W, 0, 0.1, 0.1, false); // belang putih di dahi
            ears = [-0.15, 0.15].map((dx) => this.box(head, 0.055, 0.16, 0.11, D, dx, -0.01, -0.02, false));
        }
        else {
            this.box(rig, 0.22, 0.17, 0.38, O, 0, 0.1, 0);
            for (const dz of [-0.09, 0.05]) this.box(rig, 0.225, 0.173, 0.05, D, 0, 0.1, dz, false); // belang
            head.position.set(0, 0.2, 0.22);
            rig.add(head);
            this.box(head, 0.25, 0.2, 0.2, O, 0, -0.04, 0);
            this.box(head, 0.12, 0.07, 0.03, W, 0, -0.035, 0.1, false); // moncong
            this.box(head, 0.035, 0.025, 0.02, '#e7798a', 0, 0.02, 0.116, false); // hidung
            ears = [-0.085, 0.085].map((dx) => {
                const e = this.box(head, 0.07, 0.08, 0.05, O, dx, 0.15, -0.02, false);
                this.box(head, 0.035, 0.045, 0.052, '#f7c6d3', dx, 0.155, -0.016, false);
                return e;
            });
        }
        for (const dx of [-0.1, 0.1]) this.box(head, 0.04, 0.025, 0.02, '#f29a9a', dx, 0.012, 0.1, false); // pipi
        const eyesOpen = [-0.065, 0.065].map((dx) => this.box(head, 0.045, 0.055, 0.02, '#2a1d17', dx, 0.05, 0.1, false));
        const eyesShut = [-0.065, 0.065].map((dx) => this.box(head, 0.055, 0.016, 0.02, '#2a1d17', dx, 0.07, 0.1, false));
        for (const e of eyesShut) e.visible = false;
        this.box(rig, 0.23, 0.03, 0.045, o.collar ?? BURGUNDY, 0, 0.2, 0.14, false); // kalung
        this.box(rig, 0.045, 0.045, 0.03, o.bell ?? GOLD, 0, 0.165, 0.2, false); // lonceng
        const legs = [[-0.07, 0.13], [0.07, 0.13], [-0.07, -0.13], [0.07, -0.13]].map(([dx, dz]) => {
            const p = new Group();
            p.position.set(dx, 0.1, dz);
            rig.add(p);
            this.box(p, 0.065, 0.1, 0.065, O, 0, -0.1, 0, false);
            this.box(p, 0.07, 0.035, 0.07, W, 0, -0.1, 0, false); // kaus kaki putih
            return p;
        });
        const tail = new Group();
        tail.position.set(0, 0.24, -0.19);
        rig.add(tail);
        this.box(tail, 0.05, dog ? 0.17 : 0.26, 0.05, O, 0, 0, 0, false);
        this.box(tail, 0.056, 0.07, 0.056, W, 0, dog ? 0.13 : 0.22, 0, false);
        const hit = new Mesh(UNIT, this.hitMat);
        hit.scale.set(0.6, 0.6, 0.75);
        hit.position.set(0, 0.25, 0.05);
        hit.userData.pet = this.pets.length;
        root.add(hit);
        this.picks.push(hit);
        const label = document.createElement('div');
        label.className = 'vo3-label';
        label.style.display = 'none';
        label.setAttribute('translate', 'no');
        const bubble = document.createElement('div');
        bubble.className = 'vo3-bubble love';
        label.append(bubble);
        this.labels.appendChild(label);
        this.pets.push({
            dog, court: !!o.court, name: o.name ?? 'Oyen', speed: o.speed ?? 2.3, nap: o.nap ?? [14, 26], yaw0, tall: 0.62 * (o.size ? o.size[1] : 1),
            root, rig, head, legs, tail, ears, eyesOpen, eyesShut, label, bubble, sayUntil: 0, timer: null,
            home: [x, y, z], floor: o.floor ?? [x, 0, z + 0.9], mode: o.court ? 'court' : 'nap', onSofa: true, until: (o.wake ?? 5) + rand(0, 5), target: null, goal: [0, 0], side: 1,
            path: [], jump: null, yaw: yaw0, phase: 0, tuck: 1, repath: 0, giveUp: 0, rollAt: 0, purrAt: 0, hopAt: -9,
        });
        return this.pets[this.pets.length - 1];
    }
    /** Balon kecil di atas hewan `c`. */
    petSay(c, text, ms = 2200) {
        c.bubble.textContent = text;
        c.sayUntil = this.time + ms / 1000;
        if (c.timer) clearTimeout(c.timer);
        c.timer = setTimeout(() => { c.sayUntil = 0; this.stale = true; }, ms + 100);
        this.stale = true;
    }
    /** Oyen diklik: melompat kecil dan mengeong; kalau sedang tidur, bangun lalu mencari yang mau mengelus. */
    meow(c) {
        if (!c) return;
        const says = c.dog
            ? ['Guk!', 'Guk guk! ♥', c.court ? 'Lempar bolanya lagi!' : 'Ajak aku jalan-jalan ♥', 'Elus aku dong ♥', `Aku ${c.name} ♥`]
            : ['Meong~', '♥ Purr… purr…', 'Elus lagi dong ♥', 'Meong? Ada ikan?', 'Gendong aku ♥', `Aku ${c.name} ♥`];
        this.petSay(c, says[Math.floor(Math.random() * says.length)]);
        if (this.reduced) return;
        c.hopAt = this.time;
        if (c.mode === 'nap') c.until = this.time + 0.9;
        this.stale = true;
    }
    /** Lompat pendek (turun dari / naik ke sofa), lalu jalankan `then`. */
    petJump(c, to, then) {
        const p = c.root.position;
        c.path = [];
        c.jump = { from: [p.x, p.y, p.z], to, t0: this.time, dur: 0.5, then };
    }
    /** Jalan ke samping agen `a` (tujuan yang terhalang diganti sel bebas terdekat oleh peta jalan). */
    petGo(c, a) {
        const p = c.root.position;
        const ax = a.root.position.x;
        const az = a.root.position.z;
        c.goal = [ax, az];
        c.path = this.nav.path([p.x, p.z], [ax + 0.62 * c.side, az + 0.12]);
        c.repath = this.time + 1.2;
    }
    /** Pilih agen untuk ditempeli (bukan `skip`, bukan yang belum aktif) dan mulai mengikutinya. */
    petSeek(c, skip = null) {
        const taken = new Set(this.pets.filter((p) => p !== c && p.target).map((p) => p.target)); // satu agen, satu kucing
        const all = [...this.agents.values()].filter((a) => a !== skip && a.status !== 'nonaktif' && !taken.has(a));
        const a = all[Math.floor(Math.random() * all.length)];
        if (!a) {
            c.until = this.time + 10;
            return;
        }
        c.target = a;
        c.mode = 'follow';
        c.side = Math.random() < 0.5 ? -1 : 1;
        c.giveUp = this.time + 30;
        const start = () => {
            if (c.mode === 'follow') this.petGo(c, a);
        };
        if (c.onSofa) {
            c.onSofa = false;
            this.petJump(c, c.floor, start);
        }
        else start();
    }
    /** Pulang ke sofa untuk tidur lagi. */
    petHome(c) {
        if (c.court || c.onSofa || c.mode === 'home') return;
        const p = c.root.position;
        c.mode = 'home';
        c.target = null;
        c.path = this.nav.path([p.x, p.z], [c.floor[0], c.floor[2]]);
    }
    /** Keputusan Oyen tiap frame (tidak dipanggil saat "kurangi gerakan" atau kantor sedang istirahat). */
    thinkPet(c) {
        if (!c || c.jump || c.court) return;
        const t = this.time;
        if (c.mode === 'nap') {
            if (t >= c.until) this.petSeek(c);
            return;
        }
        const a = c.target;
        if (!a) return;
        const p = c.root.position;
        const d = Math.hypot(a.root.position.x - p.x, a.root.position.z - p.z);
        if (c.mode === 'follow') {
            if (!c.path.length && d < 1.2) {
                // Sampai di samping agen: mulai bermanja.
                c.mode = 'manja';
                c.until = t + rand(7, 11);
                c.rollAt = Math.random() < 0.6 ? t + rand(2.5, 4) : 0;
                c.purrAt = t + rand(2.6, 4);
                this.petSay(c, c.dog ? (Math.random() < 0.5 ? '♥ Guk guk!' : 'Guk! Elus dong ♥') : Math.random() < 0.5 ? '♥ Purr… purr…' : 'Meong~ elus dong ♥', 2400);
                if (a.status === 'siaga' && !a.act && !a.path.length && !a.away && !a.guest) {
                    const says = [`${c.name} manja banget`, `Sini, ${c.name}`, `Nanti ya, ${c.name}`];
                    this.startAct(a, 'nod', 1.8);
                    this.speak(a, says[Math.floor(Math.random() * says.length)], 2400, 'idle');
                    a.idleAt = Math.max(a.idleAt, t + rand(6, 10));
                }
            }
            else if (t > c.giveUp) this.petHome(c);
            else if (t >= c.repath && (!c.path.length || Math.hypot(a.root.position.x - c.goal[0], a.root.position.z - c.goal[1]) > 0.9)) this.petGo(c, a);
            return;
        }
        if (c.mode === 'manja') {
            if (d > 1.7) {
                // Agennya pergi bekerja: ikut!
                c.mode = 'follow';
                c.giveUp = t + 30;
                this.petSay(c, c.dog ? 'Guk! Tunggu aku' : 'Meong! Tunggu aku', 1800);
                this.petGo(c, a);
            }
            else if (t >= c.until) {
                if (Math.random() < 0.35) this.petHome(c);
                else this.petSeek(c, a);
            }
            else if (t >= c.purrAt) {
                c.purrAt = t + rand(3, 4.5);
                this.petSay(c, ['♥', '♥ ♥ ♥', c.dog ? 'Guk!' : 'Purr…', c.dog ? `Main yuk, ${a.def.nick} ♥` : `Elus aku, ${a.def.nick} ♥`][Math.floor(Math.random() * 4)], 1700);
            }
        }
    }
    /** Majukan Oyen selama `dt`: lompat, langkah di rute, lalu pose (jalan, bermanja, berguling, tidur). true = sedang bergerak. */
    stepPet(c, dt) {
        if (!c || c.court) return false; // anjing lapangan digerakkan breathe()
        const t = this.time;
        const pos = c.root.position;
        let walking = false;
        if (c.jump) {
            const j = c.jump;
            const u = Math.min(1, (t - j.t0) / j.dur);
            pos.set(j.from[0] + (j.to[0] - j.from[0]) * u, j.from[1] + (j.to[1] - j.from[1]) * u + Math.sin(u * Math.PI) * 0.3, j.from[2] + (j.to[2] - j.from[2]) * u);
            c.yaw = Math.atan2(j.to[0] - j.from[0], j.to[2] - j.from[2]);
            walking = true;
            if (u >= 1) {
                c.jump = null;
                j.then();
            }
        }
        else if (c.path.length) {
            let budget = c.speed * dt;
            while (c.path.length && budget > 0) {
                const [tx, tz] = c.path[0];
                const dx = tx - pos.x;
                const dz = tz - pos.z;
                const dist = Math.hypot(dx, dz);
                if (dist <= budget) {
                    pos.x = tx;
                    pos.z = tz;
                    budget -= dist;
                    c.path.shift();
                }
                else {
                    pos.x += (dx / dist) * budget;
                    pos.z += (dz / dist) * budget;
                    c.yaw = Math.atan2(dx, dz);
                    budget = 0;
                }
            }
            c.phase += dt * 15;
            walking = true;
            if (!c.path.length && c.mode === 'home') {
                this.petJump(c, c.home, () => {
                    c.mode = 'nap';
                    c.onSofa = true;
                    c.yaw = c.yaw0;
                    c.until = this.time + rand(c.nap[0], c.nap[1]);
                });
            }
        }
        else if (c.target && (c.mode === 'manja' || c.mode === 'follow')) {
            c.yaw = Math.atan2(c.target.root.position.x - pos.x, c.target.root.position.z - pos.z) + (c.mode === 'manja' ? 1.1 * c.side : 0); // menyamping: badan menggesek
        }
        const snap = this.reduced;
        c.root.rotation.y += wrap(c.yaw - c.root.rotation.y) * (snap ? 1 : 1 - Math.exp(-dt * 10));
        const nap = c.mode === 'nap' && !c.jump;
        const manja = c.mode === 'manja' && !snap;
        const roll = manja && c.rollAt && t >= c.rollAt && t < c.rollAt + 2.8 ? smooth(0, 0.45, t - c.rollAt) * smooth(0, 0.45, c.rollAt + 2.8 - t) : 0;
        const stride = walking && !c.jump;
        const hop = t - c.hopAt;
        c.tuck += ((nap ? 1 : 0) - c.tuck) * (snap ? 1 : 1 - Math.exp(-dt * 9));
        c.rig.position.y = -0.075 * c.tuck + (stride ? Math.abs(Math.sin(c.phase)) * 0.015 : 0) + roll * 0.1 + (hop < 0.6 ? Math.abs(Math.sin(hop * 10.5)) * 0.16 * (1 - hop / 0.6) : 0);
        c.rig.position.x = manja && !roll ? Math.sin(t * 5.5) * 0.05 : 0;
        c.rig.rotation.z = roll * 2.75 + (manja && !roll ? Math.sin(t * 5.5) * 0.13 : 0);
        c.legs.forEach((l, i) => {
            l.scale.y = 1 - 0.78 * c.tuck;
            l.rotation.x = roll ? Math.sin(t * 9 + i * 1.6) * 0.6 * roll : stride ? Math.sin(c.phase) * 0.75 * (i === 0 || i === 3 ? 1 : -1) : 0;
        });
        c.head.rotation.x = manja ? -0.32 + Math.sin(t * 3) * 0.08 : nap ? 0.22 : stride ? 0 : -0.12;
        c.head.rotation.z = manja ? Math.sin(t * 5.5 + 0.6) * 0.22 : 0;
        if (nap) c.tail.rotation.set(-1.4, 0, snap ? 0.3 : Math.sin(t * 1.7) * 0.4);
        else if (manja) c.tail.rotation.set(-0.05, 0, Math.sin(t * 16) * 0.12);
        else c.tail.rotation.set(-0.3, 0, Math.sin(t * 4.2) * 0.28);
        if (c.dog && !nap && !snap) c.tail.rotation.z = Math.sin(t * 15) * 0.55; // ekor anjing selalu bergoyang
        const shut = nap || manja || (!snap && (t * 0.31) % 1 > 0.96);
        for (const e of c.eyesOpen) e.visible = !shut;
        for (const e of c.eyesShut) e.visible = shut;
        const tw = !snap && (t * 0.23) % 1 > 0.94 ? 0.35 : 0;
        c.ears[0].rotation.z = tw;
        c.ears[1].rotation.z = -tw;
        return walking || manja || hop < 0.6;
    }
    geo = {
        leaf: this.own(new IcosahedronGeometry(1, 0)),
        disc: this.own(new CylinderGeometry(1, 1, 1, 20)),
        /** Rok manekin: silinder yang melebar ke bawah. */
        skirt: this.own(new CylinderGeometry(0.55, 1, 1, 14)),
    };
}
