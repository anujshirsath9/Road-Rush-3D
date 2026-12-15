(function () {
    var menu = document.getElementById('menu'), title = document.getElementById('title'), msg = document.getElementById('msg');
    if (!window.THREE) { msg.textContent = 'The 3D engine could not load. Check your connection and reload.'; document.getElementById('start').classList.add('hidden'); document.getElementById('scrLoad').classList.add('hidden'); return }
    var scoreEl = document.getElementById('score'), bestEl = document.getElementById('best'), fuelEl = document.getElementById('fuelFill'), coinEl = document.getElementById('coinTxt'), powBar = document.getElementById('powFill'), spdEl = document.getElementById('spdTxt');
    var wrap = document.getElementById('wrap');
    var best = 0; try { best = parseInt(localStorage.getItem('roadrush3d-best')) || 0 } catch (e) { }
    bestEl.textContent = 'Best ' + best;

    var renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    wrap.insertBefore(renderer.domElement, wrap.firstChild);
    var scene = new THREE.Scene();
    var SKY = 0x9fd3f0;
    scene.background = new THREE.Color(SKY); scene.fog = new THREE.Fog(SKY, 40, 140);
    var camera = new THREE.PerspectiveCamera(60, 2 / 3, 0.1, 300);
    camera.position.set(0, 4.4, 9);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x5a7a4a, 0.8));
    var sun = new THREE.DirectionalLight(0xffffff, 0.7); sun.position.set(-10, 20, 10); scene.add(sun);

    function resize() { var w = wrap.clientWidth, h = wrap.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix() }
    window.addEventListener('resize', resize); resize();

    // caches
    var gc = {}, mc = {};
    function G(w, h, d) { var k = w + ',' + h + ',' + d; return gc[k] || (gc[k] = new THREE.BoxGeometry(w, h, d)) }
    function M(c) { return mc[c] || (mc[c] = new THREE.MeshLambertMaterial({ color: c })) }
    var glass = new THREE.MeshLambertMaterial({ color: 0x16222e });
    var head = new THREE.MeshBasicMaterial({ color: 0xfff7c2 }), tail = new THREE.MeshBasicMaterial({ color: 0xff2d2d }), ptail = new THREE.MeshBasicMaterial({ color: 0x991111 });
    var flameG = new THREE.ConeGeometry(0.22, 1.6, 8); flameG.rotateX(Math.PI / 2); var flameM = new THREE.MeshBasicMaterial({ color: 0xffa31a });
    var wheelG = new THREE.CylinderGeometry(0.38, 0.38, 0.3, 14); wheelG.rotateZ(Math.PI / 2);
    var wheelM = new THREE.MeshLambertMaterial({ color: 0x111111 });
    function part(g, m, x, y, z) { var o = new THREE.Mesh(g, m); o.position.set(x, y, z); return o }

    function makeCar(col, kind) {
        var g = new THREE.Group(), truck = kind === 'truck', W = truck ? 2.2 : 1.8, L = truck ? 7 : 4;
        var sh = new THREE.Mesh(new THREE.PlaneGeometry(W + 0.7, L + 0.7), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.35 }));
        sh.rotation.x = -Math.PI / 2; sh.position.y = 0.03; g.add(sh);
        var wz = truck ? [-2.2, 1.2, 2.6] : [-L * 0.3, L * 0.3];
        wz.forEach(function (z) { g.add(part(wheelG, wheelM, -W / 2, 0.38, z)); g.add(part(wheelG, wheelM, W / 2, 0.38, z)) });
        if (truck) {
            g.add(part(G(W, 1.5, 2.2), M(col), 0, 1.15, -2.4));
            g.add(part(G(W * 0.9, 0.6, 0.1), glass, 0, 1.55, -3.52));
            g.add(part(G(W, 2.3, 4.5), M(0xf1f4f5), 0, 1.6, 1.25));
            g.add(part(G(W, 0.3, 6.8), M(0x555b60), 0, 0.55, 0));
        } else {
            g.add(part(G(W, 0.6, L), M(col), 0, 0.65, 0));
            g.add(part(G(W * 0.86, 0.55, L * 0.42), glass, 0, 1.2, L * 0.08));
            g.add(part(G(W * 0.8, 0.08, L * 0.36), M(col), 0, 1.52, L * 0.08));
        }
        var hy = truck ? 0.95 : 0.7;
        g.add(part(G(0.45, 0.2, 0.1), head, -W * 0.3, hy, -L / 2)); g.add(part(G(0.45, 0.2, 0.1), head, W * 0.3, hy, -L / 2));
        var tm = kind === 'player' ? ptail : tail;
        g.add(part(G(0.45, 0.2, 0.1), tm, -W * 0.3, hy, L / 2)); g.add(part(G(0.45, 0.2, 0.1), tm, W * 0.3, hy, L / 2));
        if (kind === 'player') {
            var wm = M(0xffffff);
            [-0.15, 0.15].forEach(function (sx) { g.add(part(G(0.14, 0.02, 1.2), wm, sx, 0.96, -1.2)); g.add(part(G(0.14, 0.02, 1.4), wm, sx, 1.57, 0.32)); g.add(part(G(0.14, 0.02, 0.9), wm, sx, 0.96, 1.4)) });
            var dk = M(0x1a1a1a);
            g.add(part(G(W, 0.08, 0.45), dk, 0, 1.3, L / 2 - 0.1));
            g.add(part(G(0.08, 0.35, 0.1), dk, -0.6, 1.12, L / 2 - 0.1)); g.add(part(G(0.08, 0.35, 0.1), dk, 0.6, 1.12, L / 2 - 0.1));
        }
        var fl = null;
        if (kind === 'player') { fl = new THREE.Group();[-0.4, 0.4].forEach(function (fx) { var c = new THREE.Mesh(flameG, flameM); c.position.set(fx, 0.7, L / 2 + 0.8); fl.add(c) }); fl.visible = false; g.add(fl) }
        g.userData = { w: W, l: L, flames: fl };
        return g;
    }

    // road
    function roadTex() {
        var c = document.createElement('canvas'); c.width = c.height = 256; var x = c.getContext('2d');
        x.fillStyle = '#3a3f44'; x.fillRect(0, 0, 256, 256);
        for (var i = 0; i < 900; i++) { x.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.12)'; x.fillRect(Math.random() * 256, Math.random() * 256, 2, 2) }
        x.fillStyle = '#f2c14e';[64, 128, 192].forEach(function (px) { x.fillRect(px - 3, 0, 6, 110) });
        x.fillStyle = '#fff'; x.fillRect(4, 0, 5, 256); x.fillRect(247, 0, 5, 256);
        var t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 40); t.anisotropy = 4; return t;
    }
    function curbTex() {
        var c = document.createElement('canvas'); c.width = 16; c.height = 64; var x = c.getContext('2d');
        x.fillStyle = '#e63946'; x.fillRect(0, 0, 16, 32); x.fillStyle = '#f1f1f1'; x.fillRect(0, 32, 16, 32);
        var t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 100); return t;
    }
    var roadT = roadTex(), curbT = curbTex();
    var road = new THREE.Mesh(new THREE.PlaneGeometry(12, 400), new THREE.MeshLambertMaterial({ map: roadT }));
    road.rotation.x = -Math.PI / 2; road.position.set(0, 0, -150); scene.add(road);
    [-6.35, 6.35].forEach(function (x) {
        var cb = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 400), new THREE.MeshLambertMaterial({ map: curbT }));
        cb.rotation.x = -Math.PI / 2; cb.position.set(x, 0.01, -150); scene.add(cb);
    });
    var grass = new THREE.Mesh(new THREE.PlaneGeometry(240, 400), new THREE.MeshLambertMaterial({ color: 0x5f9e4a }));
    grass.rotation.x = -Math.PI / 2; grass.position.set(0, -0.03, -150); scene.add(grass);

    // roadside scenery
    var scenery = [], SPAN = 210;
    function makeTree() {
        var g = new THREE.Group();
        g.add(part(new THREE.CylinderGeometry(0.2, 0.3, 1.6, 6), M(0x6b4a2b), 0, 0.8, 0));
        g.add(part(new THREE.ConeGeometry(1.5, 3.2, 8), M(0x2f7d3a), 0, 3.0, 0));
        g.add(part(new THREE.ConeGeometry(1.1, 2.4, 8), M(0x3b9348), 0, 4.4, 0));
        return g;
    }
    function makeLamp(side) {
        var g = new THREE.Group();
        g.add(part(new THREE.CylinderGeometry(0.1, 0.12, 5.5, 6), M(0x6c757d), 0, 2.75, 0));
        g.add(part(G(1.4, 0.15, 0.2), M(0x6c757d), -side * 0.6, 5.5, 0));
        g.add(part(G(0.5, 0.12, 0.35), head, -side * 1.2, 5.4, 0));
        return g;
    }
    for (var i = 0; i < 0; i++) {
        [-1, 1].forEach(function (side) {
            var tr = makeTree(); tr.userData = { side: side, tree: true };
            tr.position.set(side * (9 + Math.random() * 10), 0, -i * (SPAN / 14) - Math.random() * 6);
            scene.add(tr); scenery.push(tr);
        });
        if (i % 2 === 0) {
            [-1, 1].forEach(function (side) {
                var lp = makeLamp(side); lp.userData = { side: side, tree: false };
                lp.position.set(side * 7, 0, -i * (SPAN / 14)); scene.add(lp); scenery.push(lp);
            })
        }
    }
    function makeProp(k, side) {
        if (k === 'tree') return makeTree();
        var g = new THREE.Group();
        if (k === 'cactus') { var gm = M(0x3d8b4a); g.add(part(new THREE.CylinderGeometry(0.4, 0.45, 3.4, 8), gm, 0, 1.7, 0)); g.add(part(G(1.2, 0.35, 0.35), gm, 0.8, 2, 0)); g.add(part(G(0.35, 1, 0.35), gm, 1.35, 2.5, 0)); g.add(part(G(1.2, 0.35, 0.35), gm, -0.8, 1.4, 0)); g.add(part(G(0.35, 1, 0.35), gm, -1.35, 1.9, 0)) }
        else if (k === 'building') { var h = 8 + Math.random() * 14; g.add(part(G(5, h, 5), M([0x6c7a89, 0x8d99a6, 0xa1887f, 0x607d8b][Math.floor(Math.random() * 4)]), 0, h / 2, 0)); g.add(part(G(5.1, h * 0.9, 0.2), M(0xcfe8ff), 0, h / 2, 2.5)) }
        else if (k === 'pine') { g.add(part(new THREE.CylinderGeometry(0.2, 0.3, 1.6, 6), M(0x6b4a2b), 0, 0.8, 0)); g.add(part(new THREE.ConeGeometry(1.5, 3.2, 8), M(0xeef6fb), 0, 3, 0)); g.add(part(new THREE.ConeGeometry(1.1, 2.4, 8), M(0xffffff), 0, 4.4, 0)) }
        else { g.add(part(G(1.2, 7, 15), M(0x2a2d31), 0, 3.5, 0)); g.add(part(G(0.1, 0.3, 14), new THREE.MeshBasicMaterial({ color: 0xffa94d }), -side * 0.65, 5.2, 0)) }
        return g;
    }
    function buildScenery(m) {
        scenery.forEach(function (o) { scene.remove(o) }); scenery = [];
        var n = 14, off = m.prop === 'building' ? 13 : (m.prop === 'wall' ? 7.6 : 9), rng = m.prop === 'wall' ? 0 : 10;
        for (var i = 0; i < n; i++) {
            [-1, 1].forEach(function (side) {
                var p = makeProp(m.prop, side); p.userData = { side: side, tree: true, off: off, rng: rng };
                p.position.set(side * (off + Math.random() * rng), 0, -i * (SPAN / n) - (rng ? Math.random() * 6 : 0));
                scene.add(p); scenery.push(p)
            })
        }
        if (m.lamp) for (var j = 0; j < n; j += 2) [-1, 1].forEach(function (side) { var lp = makeLamp(side); lp.userData = { side: side, tree: false }; lp.position.set(side * 7, 0, -j * (SPAN / n)); scene.add(lp); scenery.push(lp) });
        if (m.tunnel) for (var q = 0; q < 7; q++) { var ls = part(G(3, 0.15, 0.6), new THREE.MeshBasicMaterial({ color: 0xffe2a8 }), 0, 6.35, -q * (SPAN / 7)); ls.userData = { tree: false }; scene.add(ls); scenery.push(ls) }
    }
    function scroll(dz) {
        roadT.offset.y += dz / 10; curbT.offset.y += dz / 2;
        marks.forEach(function (m) { if (m.visible) { m.position.z += dz; if (m.position.z > 20) m.visible = false } });
        scenery.forEach(function (o) {
            o.position.z += dz;
            if (o.position.z > 20) { o.position.z -= SPAN; if (o.userData.tree) o.position.x = o.userData.side * (o.userData.off + Math.random() * o.userData.rng) }
        });
    }

    // tyre marks
    var marks = [], mi = 0, skidT = 0;
    var markG = new THREE.PlaneGeometry(0.28, 1.6); markG.rotateX(-Math.PI / 2);
    var markM = new THREE.MeshBasicMaterial({ color: 0x0a0a0a, transparent: true, opacity: 0.6 });
    for (var k = 0; k < 90; k++) { var mk = new THREE.Mesh(markG, markM); mk.visible = false; mk.position.y = 0.025; scene.add(mk); marks.push(mk) }
    function dropMarks() { [-0.9, 0.9].forEach(function (o) { var m = marks[mi++ % marks.length]; m.visible = true; m.position.set(px + o, 0.025, 1.4) }) }

    // audio (all sounds are synthesised, no files)
    var A = null, master = null, NB = null, eng, engG, scrG, bgmT = null, step = 0, muted = false, musicBus = null;
    function initAudio() {
        if (A) { if (A.state === 'suspended') A.resume(); return }
        try {
            A = new (window.AudioContext || window.webkitAudioContext)();
            master = A.createGain(); master.gain.value = save.vol; master.connect(A.destination); musicBus = A.createGain(); musicBus.gain.value = muted ? 0 : 1; musicBus.connect(master);
            NB = A.createBuffer(1, A.sampleRate, A.sampleRate); var d = NB.getChannelData(0); for (var i = 0; i < d.length; i++)d[i] = Math.random() * 2 - 1;
            eng = A.createOscillator(); eng.type = 'sawtooth'; engG = A.createGain(); engG.gain.value = 0; eng.connect(engG); engG.connect(master); eng.start();
            var sc = A.createBufferSource(); sc.buffer = NB; sc.loop = true;
            var bp = A.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2200; bp.Q.value = 2;
            scrG = A.createGain(); scrG.gain.value = 0; sc.connect(bp); bp.connect(scrG); scrG.connect(master); sc.start();
        } catch (e) { A = null }
    }
    function tone(f, d, type, v, to, t0, bus) {
        if (!A) return; var t = A.currentTime + (t0 || 0), o = A.createOscillator(), g = A.createGain();
        o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
        g.gain.setValueAtTime(v || 0.15, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
        o.connect(g); g.connect(bus || master); o.start(t); o.stop(t + d + 0.02);
    }
    function noise(d, v, f0, f1, type) {
        if (!A) return; var t = A.currentTime, s = A.createBufferSource(), fl = A.createBiquadFilter(), g = A.createGain();
        s.buffer = NB; fl.type = type || 'bandpass'; fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(f1, t + d);
        g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
        s.connect(fl); fl.connect(g); g.connect(master); s.start(t); s.stop(t + d + 0.02);
    }
    var sfx = {
        coin: function () { tone(988, 0.08, 'square', 0.08); tone(1319, 0.18, 'square', 0.08, 0, 0.07) },
        fuel: function () { tone(330, 0.15, 'triangle', 0.18, 660); tone(495, 0.2, 'triangle', 0.18, 880, 0.12) },
        whoosh: function () { noise(0.7, 0.35, 400, 4000, 'bandpass'); tone(120, 0.5, 'sawtooth', 0.1, 400) },
        charged: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, 0.18, 'sine', 0.14, 0, i * 0.08) }) },
        crash: function () { noise(0.8, 0.7, 1800, 80, 'lowpass'); tone(160, 0.6, 'sawtooth', 0.25, 40) },
        down: function () { tone(400, 0.8, 'sawtooth', 0.15, 60) },
        record: function () { [523, 659, 784, 1047, 1319].forEach(function (f, i) { tone(f, 0.22, 'square', 0.09, 0, i * 0.09) }); tone(1047, 0.5, 'triangle', 0.12, 0, 0.5) }
    };
    var songs = {
        play: { ms: 150, w: 'square', bass: [0, null, 0, null, 5, null, 5, null, 7, null, 7, null, 5, null, 4, null], lead: [12, null, 16, 19, null, 16, 12, null, 14, null, 17, 21, null, 17, 14, null] },
        over: { ms: 340, w: 'triangle', bass: [0, null, null, null, -4, null, null, null, -2, null, null, null, -5, null, null, null], lead: [12, null, null, 15, null, null, 19, null, 17, null, null, 15, null, null, 12, null] }
    };
    function hz(n) { return 110 * Math.pow(2, n / 12) }
    function bgm(mode) {
        clearInterval(bgmT); bgmT = null; step = 0;
        if (!A || !mode) return;
        var s = songs[mode];
        bgmT = setInterval(function () {
            var i = step % 16, b = s.bass[i], l = s.lead[i];
            if (b != null) tone(hz(b), s.ms / 1000 * 1.6, 'triangle', 0.09, 0, 0, musicBus);
            if (l != null) tone(hz(l + 12), s.ms / 1000 * 1.5, s.w, 0.04, 0, 0, musicBus);
            step++;
        }, s.ms);
    }
    function audioTick(skid) {
        if (!A) return; var t = A.currentTime;
        eng.frequency.setTargetAtTime(55 + speed * 2.2 + (boosting ? 30 : 0), t, 0.1); engG.gain.setTargetAtTime(0.035, t, 0.1);
        scrG.gain.setTargetAtTime(skid ? Math.min(0.18, (speed - 12) / 150 + 0.06) : 0, t, 0.05);
    }
    function quiet() { if (!A) return; var t = A.currentTime; engG.gain.setTargetAtTime(0, t, 0.05); scrG.gain.setTargetAtTime(0, t, 0.05) }

    // game state
    var $ = function (i) { return document.getElementById(i) };
    var MAPS = [
        { id: 'highway', name: 'Sunny Highway', cost: 0, sky: 0x9fd3f0, ground: 0x5f9e4a, prop: 'tree', lamp: 1 },
        { id: 'desert', name: 'Desert Dunes', cost: 100, sky: 0xf3d9a4, ground: 0xdcb26a, prop: 'cactus', lamp: 0 },
        { id: 'city', name: 'Downtown City', cost: 250, sky: 0x8fa3b8, ground: 0x5d6268, prop: 'building', lamp: 1 },
        { id: 'snow', name: 'Snow Town', cost: 400, sky: 0xdfeaf3, ground: 0xf4f8fb, prop: 'pine', lamp: 1 },
        { id: 'tunnel', name: 'Night Tunnel', cost: 600, sky: 0x0b0e12, ground: 0x1b1d20, prop: 'wall', lamp: 0, tunnel: 1 }
    ];
    var CARS = [
        { id: 'hatch', name: 'City Hatch', cost: 0, top: 1, hand: 1, fuel: 1, sx: 1, sy: 1, sz: 1 },
        { id: 'sport', name: 'Sport Coupe', cost: 200, top: 1.1, hand: 1.15, fuel: 1.1, sx: 1.04, sy: 0.85, sz: 1.05 },
        { id: 'suv', name: 'Rugged SUV', cost: 400, top: 0.95, hand: 0.9, fuel: 0.8, sx: 1.1, sy: 1.25, sz: 1.08 },
        { id: 'muscle', name: 'Muscle V8', cost: 700, top: 1.2, hand: 1, fuel: 1.35, sx: 1.08, sy: 0.95, sz: 1.1 },
        { id: 'super', name: 'Hyper GT', cost: 1200, top: 1.3, hand: 1.25, fuel: 1.2, sx: 1.06, sy: 0.8, sz: 1.1 }
    ];
    var COLS = [['Red', 0xe4572e, 0], ['Blue', 0x1e88e5, 50], ['Teal', 0x2a9d8f, 50], ['Yellow', 0xf2c14e, 75], ['Purple', 0x8d5fd3, 75], ['Black', 0x23272b, 100], ['White', 0xf1f4f5, 100], ['Gold', 0xffc400, 200]];
    var save = { coins: 0, maps: ['highway'], cars: ['hatch'], cols: [0], map: 'highway', car: 'hatch', col: 0, vol: 0.8, music: true };
    try { var sv = JSON.parse(localStorage.getItem('rr3d-save')); if (sv) for (var k2 in sv) save[k2] = sv[k2] } catch (e) { }
    muted = !save.music;
    function persist() { try { localStorage.setItem('rr3d-save', JSON.stringify(save)) } catch (e) { } }
    function byId(a, id) { return a.filter(function (x) { return x.id === id })[0] || a[0] }
    function hex(n) { return '#' + ('000000' + n.toString(16)).slice(-6) }
    var ceil = new THREE.Mesh(new THREE.PlaneGeometry(14, 400), new THREE.MeshBasicMaterial({ color: 0x15171a })); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 6.5, -150); ceil.visible = false; scene.add(ceil);
    function applyMap(m) {
        scene.background.setHex(m.sky); scene.fog.color.setHex(m.sky); scene.fog.near = m.tunnel ? 15 : 40; scene.fog.far = m.tunnel ? 95 : 140;
        grass.material.color.setHex(m.ground); ceil.visible = !!m.tunnel; buildScenery(m);
    }
    var cs = CARS[0], player = null;
    function buildPlayer() {
        if (player) scene.remove(player);
        cs = byId(CARS, save.car); player = makeCar(COLS[save.col][1], 'player'); player.scale.set(cs.sx, cs.sy, cs.sz); scene.add(player);
    }
    var tr = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); tr.setSize(396, 225, false);
    var tcam = new THREE.PerspectiveCamera(55, 264 / 150, 0.1, 300), thumbs = {};
    var ps = new THREE.Scene(); ps.background = new THREE.Color(0xe3e9ec);
    ps.add(new THREE.HemisphereLight(0xffffff, 0x8a8f94, 0.9));
    var pl = new THREE.DirectionalLight(0xffffff, 0.8); pl.position.set(-6, 10, 8); ps.add(pl);
    var pg = new THREE.Mesh(new THREE.CircleGeometry(9, 32), new THREE.MeshLambertMaterial({ color: 0xc9d1d6 })); pg.rotation.x = -Math.PI / 2; ps.add(pg);
    function carThumb(c) {
        var key = c.id + save.col; if (thumbs[key]) return thumbs[key];
        var car = makeCar(COLS[save.col][1], 'player'); car.scale.set(c.sx, c.sy, c.sz); ps.add(car);
        tcam.position.set(4.6, 2.6, -6.6); tcam.lookAt(0, 0.8, 0); tr.render(ps, tcam);
        ps.remove(car); return thumbs[key] = tr.domElement.toDataURL('image/jpeg', 0.85);
    }
    function buildThumbs() {
        player.visible = false; MAPS.forEach(function (m) { applyMap(m); tcam.position.set(0, 4.4, 9); tcam.lookAt(0, 1, -14); tr.render(scene, tcam); thumbs[m.id] = tr.domElement.toDataURL('image/jpeg', 0.85) });
        applyMap(byId(MAPS, save.map)); player.visible = true; refreshUI();
    }
    var pv = null, pvOn = false, pvCar = null, pvTm = 0;
    function pvMsg(t) { var m = $('pvMsg'); m.textContent = t; m.classList.add('show'); clearTimeout(pvTm); pvTm = setTimeout(function () { m.classList.remove('show') }, 2200) }
    function pvBtn() {
        var own = (pv.kind === 'car' ? save.cars : save.maps).indexOf(pv.item.id) >= 0, sel = (pv.kind === 'car' ? save.car : save.map) === pv.item.id, b = $('pvBuy');
        b.textContent = sel ? 'Selected' : own ? 'Select' : 'Buy 🪙 ' + pv.item.cost; b.disabled = sel;
        $('pvInfo').innerHTML = (pv.kind === 'car' ? 'Speed ' + Math.round(pv.item.top * 10) + ' · Grip ' + Math.round(pv.item.hand * 10) + ' · Fuel ' + Math.round(10 / pv.item.fuel) + '<br>' : '') + 'You have 🪙 ' + save.coins;
    }
    function openPreview(kind, item, from) {
        pv = { kind: kind, item: item, from: from }; pvOn = true; $('pvName').textContent = item.name; $('pvMsg').classList.remove('show');
        $('pvBox').innerHTML = ''; $('pvBox').appendChild(tr.domElement);
        if (kind === 'car') { pvCar = makeCar(COLS[save.col][1], 'player'); pvCar.scale.set(item.sx, item.sy, item.sz); ps.add(pvCar); tcam.position.set(5, 2.8, -7); tcam.lookAt(0, 0.8, 0) }
        else { applyMap(item); player.visible = false; tcam.position.set(0, 4.4, 9); tcam.lookAt(0, 1, -14) }
        pvBtn(); show('scrPrev');
    }
    function pvClose() {
        pvOn = false; if (pvCar) { ps.remove(pvCar); pvCar = null }
        player.visible = true; applyMap(byId(MAPS, save.map)); show(pv.from); refreshUI();
    }
    function pvTick(dt) {
        if (pv.kind === 'car') { pvCar.rotation.y += dt * 0.6; tr.render(ps, tcam) }
        else { scroll(12 * dt); tr.render(scene, tcam) }
    }
    $('pvBack').onclick = pvClose;
    $('pvBuy').onclick = function () {
        var it = pv.item, list = pv.kind === 'car' ? save.cars : save.maps;
        if (list.indexOf(it.id) < 0) {
            if (save.coins < it.cost) { pvMsg('Not sufficient coins'); return }
            save.coins -= it.cost; list.push(it.id);
        }
        if (pv.kind === 'car') { save.car = it.id; buildPlayer() } else { save.map = it.id }
        persist(); pvClose();
    };
    var SCR = ['menu', 'scrMaps', 'scrCars', 'scrSet', 'scrConf', 'scrLoad', 'scrPrev'], cur = 'menu';
    function show(n) { cur = n; SCR.forEach(function (s) { $(s).classList.toggle('hidden', s !== n) }) }
    function buy(cost, owned, grant, el) {
        if (!owned) {
            if (save.coins < cost) { var sp = el.lastChild; sp.textContent = el.classList.contains('card') ? 'Not enough coins' : '✖'; setTimeout(refreshUI, 1200); return false }
            save.coins -= cost; grant();
        }
        return true;
    }
    function renderMaps() {
        var L = $('mapList'); L.innerHTML = '';
        MAPS.forEach(function (m) {
            var own = save.maps.indexOf(m.id) >= 0, b = document.createElement('button');
            b.className = 'card' + (save.map === m.id ? ' sel' : ''); b.style.setProperty('--c', hex(m.sky));
            b.innerHTML = '<img class="th" alt="" src="' + (thumbs[m.id] || '') + '"><b>' + m.name + '</b><span>' + (save.map === m.id ? 'Selected' : own ? 'Owned' : '🪙 ' + m.cost) + '</span>';
            b.onclick = function () { openPreview('map', m, 'scrMaps') };
            L.appendChild(b);
        });
    }
    function renderCars() {
        var L = $('carList'); L.innerHTML = '';
        CARS.forEach(function (c) {
            var own = save.cars.indexOf(c.id) >= 0, b = document.createElement('button');
            b.className = 'card' + (save.car === c.id ? ' sel' : ''); b.style.setProperty('--c', hex(COLS[save.col][1]));
            b.innerHTML = '<img class="th" alt="" src="' + carThumb(c) + '"><b>' + c.name + '</b><span>Speed ' + Math.round(c.top * 10) + ' · Grip ' + Math.round(c.hand * 10) + ' · Fuel ' + Math.round(10 / c.fuel) + '<br>' + (save.car === c.id ? 'Selected' : own ? 'Owned' : '🪙 ' + c.cost) + '</span>';
            b.onclick = function () { openPreview('car', c, 'scrCars') };
            L.appendChild(b);
        });
        var S = $('colList'); S.innerHTML = '';
        COLS.forEach(function (c, i) {
            var own = save.cols.indexOf(i) >= 0, b = document.createElement('button');
            b.className = save.col === i ? 'sel' : ''; b.style.background = hex(c[1]); b.setAttribute('aria-label', c[0] + (own ? '' : ', ' + c[2] + ' coins'));
            b.innerHTML = '<span>' + (own ? c[0] : c[2]) + '</span>';
            b.onclick = function () { if (!buy(c[2], own, function () { save.cols.push(i) }, b)) return; save.col = i; persist(); buildPlayer(); refreshUI() };
            S.appendChild(b);
        });
    }
    function refreshUI() {
        document.querySelectorAll('.wal').forEach(function (e) { e.textContent = '🪙 ' + save.coins + ' coins' });
        renderMaps(); renderCars();
        $('vol').value = save.vol * 100; $('musicBtn').textContent = 'Music: ' + (muted ? 'Off' : 'On'); $('mute').textContent = muted ? '🔇' : '🎵';
        $('confTxt').innerHTML = '🗺️ ' + byId(MAPS, save.map).name + '<br>🚗 ' + cs.name + ' · ' + COLS[save.col][0];
    }
    function toggleMusic() { muted = !muted; save.music = !muted; persist(); if (musicBus) musicBus.gain.value = muted ? 0 : 1; refreshUI() }
    function openConfirm() { refreshUI(); show('scrConf') }
    document.querySelectorAll('[data-back]').forEach(function (b) { b.onclick = function () { show('menu') } });
    $('bMaps').onclick = function () { refreshUI(); show('scrMaps') };
    $('bCars').onclick = function () { refreshUI(); show('scrCars') };
    $('bSet').onclick = function () { refreshUI(); show('scrSet') };
    $('musicBtn').onclick = toggleMusic;
    $('vol').oninput = function () { save.vol = this.value / 100; persist(); if (master) master.gain.value = save.vol };
    function boot() {
        show('scrLoad'); setTimeout(buildThumbs, 60); var p = 0, tx = ['Warming up the engine…', 'Building the road…', 'Painting the cars…', 'Ready!'];
        var iv = setInterval(function () {
            p = Math.min(100, p + 4 + Math.random() * 7); $('lbar').style.width = p + '%'; $('ltxt').textContent = tx[Math.min(3, Math.floor(p / 34))];
            if (p >= 100) { clearInterval(iv); setTimeout(function () { show('menu') }, 250) }
        }, 90);
    }
    applyMap(byId(MAPS, save.map)); buildPlayer(); refreshUI(); boot();
    var coinG = new THREE.CylinderGeometry(0.5, 0.5, 0.12, 18); coinG.rotateX(Math.PI / 2);
    var coinM = new THREE.MeshLambertMaterial({ color: 0xf2c14e, emissive: 0x6b4a00 });
    var colors = [0x2a9d8f, 0xe9c46a, 0x8d5fd3, 0x4a90e2, 0xf4a261, 0x7ac74f];
    var keys = {}, running = false, items = [], speed = 18, score = 0, fuel = 100, spawnT = 0, coins = 0, px = 1.5, vx = 0, spin = 0, last = 0;
    var power = 100, locked = false, baseSpd = 18, boosting = false, braking = false, wasBoost = false, prevPow = 100, recBroken = false;
    function laneX(i) { return -4.5 + i * 3 }

    function clearItems() { items.forEach(function (it) { scene.remove(it.m) }); items = [] }
    function reset() { clearItems(); px = 1.5; vx = 0; speed = 18; baseSpd = 18; score = 0; fuel = 100; power = 100; locked = false; spawnT = 0.5; coins = 0; wasBoost = false; prevPow = 100; marks.forEach(function (m) { m.visible = false }); recBroken = false }
    function spawn() {
        var lane = Math.floor(Math.random() * 4), r = Math.random(), it;
        if (r < 0.68) {
            var truck = Math.random() < 0.22, m = makeCar(colors[Math.floor(Math.random() * colors.length)], truck ? 'truck' : 'car');
            it = { type: 'car', m: m, w: m.userData.w, l: m.userData.l, v: baseSpd * (0.35 + Math.random() * 0.25) };
        } else if (r < 0.88) {
            var c = new THREE.Mesh(coinG, coinM); c.position.y = 1; it = { type: 'coin', m: c, w: 1.2, l: 1.2, v: 0 };
        } else {
            var f = new THREE.Group();
            f.add(part(G(0.8, 1, 0.5), M(0xe4572e), 0, 0, 0)); f.add(part(G(0.3, 0.2, 0.2), M(0xb83a16), -0.15, 0.6, 0)); f.add(part(G(0.5, 0.4, 0.52), M(0xffffff), 0, 0, 0));
            f.position.y = 0.9; it = { type: 'fuel', m: f, w: 1.2, l: 1.2, v: 0 };
        }
        it.m.position.x = laneX(lane); it.m.position.z = -150; scene.add(it.m); items.push(it);
    }

    function update(dt) {
        var dir = (keys.left ? -1 : 0) + (keys.right ? 1 : 0);
        vx += (dir * 9 * cs.hand - vx) * Math.min(1, 10 * dt);
        px = Math.max(-4.9, Math.min(4.9, px + vx * dt));
        baseSpd = Math.min(46 * cs.top, 18 + score / 80);
        if (power <= 0) locked = true; else if (power >= 25) locked = false;
        braking = !!keys.brake; boosting = !!keys.boost && !locked && !braking;
        var target = braking ? Math.max(10, baseSpd * 0.4) : (boosting ? baseSpd * 1.55 : baseSpd);
        speed += (target - speed) * Math.min(1, (braking ? 4 : 2.5) * dt);
        if (boosting) power = Math.max(0, power - dt * 28); else power = Math.min(100, power + dt * (braking ? 9 : 5));
        scroll(speed * dt);
        var skid = braking && speed > 13; skidT -= dt;
        if (skid && skidT <= 0) { dropMarks(); skidT = 0.035 }
        if (boosting && !wasBoost) sfx.whoosh(); wasBoost = boosting;
        if (prevPow < 100 && power >= 100) sfx.charged(); prevPow = power;
        audioTick(skid);
        score += speed * dt; fuel -= dt * cs.fuel * ((braking ? 0.5 : 0.9) + baseSpd / 40 + (boosting ? 1.2 : 0));
        spawnT -= dt;
        if (spawnT <= 0) { spawn(); spawnT = Math.max(0.42, 1.25 - speed / 46 * 0.75) * (0.7 + Math.random() * 0.6) }
        spin += dt * 4;
        for (var i = items.length - 1; i >= 0; i--) {
            var it = items[i];
            it.m.position.z += (speed - it.v) * dt;
            if (it.type !== 'car') it.m.rotation.y = spin;
            if (it.m.position.z > 14 || it.m.position.z < -220) { scene.remove(it.m); items.splice(i, 1); continue }
            if (Math.abs(it.m.position.x - px) < (it.w + 1.8) / 2 - 0.15 && Math.abs(it.m.position.z) < (it.l + 4) / 2 - 0.25) {
                if (it.type === 'car') return gameOver();
                if (it.type === 'coin') { score += 50; coins += 5; power = Math.min(100, power + 12); sfx.coin() } else { fuel = Math.min(100, fuel + 30); sfx.fuel() }
                scene.remove(it.m); items.splice(i, 1);
            }
        }
        if (fuel <= 0) { fuel = 0; fuelEl.style.width = '0%'; return gameOver('Out of fuel!') }
        scoreEl.textContent = 'Score ' + Math.floor(score);
        if (best > 0 && score > best) { if (!recBroken) { recBroken = true; celebrate() } bestEl.textContent = 'Best ' + Math.floor(score) }
        fuelEl.style.width = fuel + '%'; fuelEl.style.background = fuel > 50 ? '#4caf50' : (fuel > 25 ? '#f2c14e' : '#e63946'); fuelEl.parentNode.classList.toggle('low', fuel <= 20); coinEl.textContent = coins; powBar.style.width = power + '%'; powBar.style.background = locked ? '#8a97a3' : '#1e88e5';

        spdEl.textContent = Math.round(speed * 3.6) + ' km/h';
    }

    function celebrate() {
        sfx.record();
        var tEl = document.getElementById('toast'); tEl.textContent = '🏆 New best score!'; tEl.classList.add('show');
        setTimeout(function () { tEl.classList.remove('show') }, 2600);
        if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        var box = document.getElementById('confetti'), cols = ['#f2c14e', '#e4572e', '#4caf50', '#1e88e5', '#e63946', '#ffffff'];
        for (var i = 0; i < 36; i++) { var c = document.createElement('i'); c.className = 'conf'; c.style.left = Math.random() * 100 + '%'; c.style.background = cols[i % cols.length]; c.style.animationDelay = Math.random() * 0.6 + 's'; c.style.animationDuration = 1.6 + Math.random() * 1.2 + 's'; box.appendChild(c) }
        setTimeout(function () { box.innerHTML = '' }, 3400);
    }

    function frame(t) {
        var dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t;
        if (running) update(dt); else scroll(8 * dt);
        player.position.x = px; player.rotation.z = -vx * 0.02; player.rotation.y = -vx * 0.025;
        ptail.color.setHex(running && braking ? 0xff5555 : 0x991111);
        var fl = player.userData.flames; fl.visible = running && boosting; fl.scale.z = 0.8 + Math.random() * 0.6;
        camera.position.x += (px * 0.55 - camera.position.x) * Math.min(1, 6 * dt);
        camera.fov = 60 + (speed - 18) * 0.25; camera.updateProjectionMatrix();
        camera.lookAt(px * 0.4, 1, -14);
        renderer.render(scene, camera);
        if (pvOn) pvTick(dt);
        requestAnimationFrame(frame);
    }

    function gameOver(reason) {
        running = false; quiet(); bgm(null);
        if (reason) sfx.down(); else sfx.crash();
        setTimeout(function () { if (!running) bgm('over') }, 900);
        var sc = Math.floor(score);
        if (sc > best) { best = sc; try { localStorage.setItem('roadrush3d-best', String(best)) } catch (e) { } }
        bestEl.textContent = 'Best ' + best;
        title.textContent = (reason || 'Crash!') + (recBroken ? ' New record!' : '');
        msg.textContent = 'You scored ' + sc + ' and collected ' + coins + ' coins. Best: ' + best + '.';
        document.getElementById('start').textContent = 'Drive again';
        save.coins += coins; persist(); show('menu'); refreshUI();
    }
    function start() { initAudio(); reset(); show(null); running = true; bgm('play') }
    document.getElementById('start').onclick = openConfirm; $('go').onclick = start;
    window.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { keys.left = true; e.preventDefault() }
        if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { keys.right = true; e.preventDefault() }
        if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { keys.brake = true; e.preventDefault() }
        if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === 'Shift') { keys.boost = true; e.preventDefault() }
        if ((e.key === 'Enter' || e.key === ' ') && !running) { e.preventDefault(); if (cur === 'scrConf') start(); else if (cur === 'menu') openConfirm() }
    });
    window.addEventListener('keyup', function (e) {
        if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = false;
        if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = false;
        if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keys.brake = false;
        if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === 'Shift') keys.boost = false;
    });
    function bind(id, k) {
        var b = document.getElementById(id);
        b.addEventListener('pointerdown', function (e) { keys[k] = true; e.preventDefault() });
        ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) { b.addEventListener(ev, function () { keys[k] = false }) });
    }
    bind('L', 'left'); bind('R', 'right'); bind('B', 'brake'); bind('N', 'boost');
    $('mute').onclick = toggleMusic;
    requestAnimationFrame(frame);
})();