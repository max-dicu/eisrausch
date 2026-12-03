'use strict';
// EISRAUSCH – Spiel: Physik, Gegner, Kamera, Effekte, Crash, Fortschritt, Menüs
(function () {
  const ER = window.ER, T = THREE, $ = (id) => document.getElementById(id);
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
  const isTouch = (matchMedia('(pointer:coarse)').matches || (navigator.maxTouchPoints > 1 && /Macintosh|iPad/.test(navigator.userAgent)));
  const G0 = 9.81;

  // ================= SPEICHER =================
  const DEF = { coins: 150, xp: 0, owned: [], sel: null, custom: { c1: '#ff3b3b', c2: '#1a1d24', trail: '#2f8cff', helm: '#e8f0ff' }, best: {}, stats: { races: 0, crashes: 0, wins: 0, km: 0 }, set: { sens: 1, shake: 1, music: .5, sfx: .8, quality: isTouch ? 0 : 1 } };
  let SAVE;
  try { SAVE = Object.assign({}, DEF, JSON.parse(localStorage.getItem('eisrausch-v1') || '{}')); } catch (e) { SAVE = Object.assign({}, DEF); }
  SAVE.custom = Object.assign({}, DEF.custom, SAVE.custom); SAVE.set = Object.assign({}, DEF.set, SAVE.set); SAVE.stats = Object.assign({}, DEF.stats, SAVE.stats);
  const free = ER.VEH.filter((v) => v.price === 0).map((v) => v.id);
  for (const id of free) if (!SAVE.owned.includes(id)) SAVE.owned.push(id);
  if (!SAVE.sel || !SAVE.owned.includes(SAVE.sel)) SAVE.sel = SAVE.owned[0];
  const persist = () => { try { localStorage.setItem('eisrausch-v1', JSON.stringify(SAVE)); } catch (e) { /* voll/privat */ } };
  const level = () => Math.floor(Math.sqrt(SAVE.xp / 120)) + 1;
  const cupOpen = (c) => c === 0 || ER.CUPS[c - 1].tracks.filter((t) => SAVE.best[t.id] && SAVE.best[t.id].place <= 3).length >= 3 || level() >= 3 + c * 2;
  ER.SAVE = SAVE;

  // ================= RENDERER =================
  const canvas = $('c');
  const renderer = new T.WebGLRenderer({ canvas, antialias: !isTouch, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, SAVE.set.quality ? 1.6 : 1));
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(72, 1, .05, 2200); camera.rotation.order = 'YXZ'; scene.add(camera);
  const hemi = new T.HemisphereLight(0xdfefff, 0x5a6a90, .62); scene.add(hemi);
  const sun = new T.DirectionalLight(0xfff6e8, .62); sun.position.set(-.5, 1, .3); scene.add(sun);
  const headlamp = new T.SpotLight(0xfff4e0, 0, 70, .5, .5, 1.2); camera.add(headlamp); headlamp.position.set(0, .1, 0); const hlT = new T.Object3D(); hlT.position.set(0, -.3, -1); camera.add(hlT); headlamp.target = hlT;
  scene.fog = new T.Fog(0xcfe2ff, 30, 600);
  function resize() { const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); vmCam.aspect = w / h; vmCam.updateProjectionMatrix(); fx.width = Math.round(w / 2); fx.height = Math.round(h / 2); }
  const fx = $('fx'), fxg = fx.getContext('2d');
  addEventListener('resize', resize); if (window.visualViewport) visualViewport.addEventListener('resize', resize);

  // Schneeflocken um die Kamera
  const SNOWN = isTouch ? 900 : 1800, snowPos = new Float32Array(SNOWN * 3);
  for (let i = 0; i < SNOWN; i++) { snowPos[i * 3] = (Math.random() - .5) * 60; snowPos[i * 3 + 1] = (Math.random() - .5) * 30; snowPos[i * 3 + 2] = (Math.random() - .5) * 60; }
  const snowGeo = new T.BufferGeometry(); snowGeo.setAttribute('position', new T.BufferAttribute(snowPos, 3));
  const snow = new T.Points(snowGeo, new T.PointsMaterial({ color: 0xffffff, size: .09, transparent: true, opacity: .9, depthWrite: false })); snow.frustumCulled = false; scene.add(snow);
  // Nordlicht
  const aurora = new T.Group(); scene.add(aurora); aurora.visible = false;
  for (let i = 0; i < 4; i++) { const m = new T.Mesh(new T.PlaneGeometry(900, 160, 40, 1), new T.MeshBasicMaterial({ color: [0x40ffb0, 0x60a0ff, 0xb060ff, 0x30ffd0][i], transparent: true, opacity: .16, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending, fog: false })); m.position.set(0, 260 + i * 30, -500 - i * 80); m.rotation.y = i * .5; aurora.add(m); }
  const moonEarth = new T.Mesh(new T.SphereGeometry(80, 24, 16), new T.MeshBasicMaterial({ color: 0x3a7ad8, fog: false })); moonEarth.visible = false; scene.add(moonEarth);
  const lavaGlow = new T.PointLight(0xff5a20, 0, 300, 1); scene.add(lavaGlow);

  // ================= FAHRZEUG IN DER HAND (Ego-Sicht) =================
  const vmScene = new T.Scene(), vmCam = new T.PerspectiveCamera(64, 1, .01, 20), VM = new T.Group(); vmScene.add(VM);
  const vmHemi = new T.HemisphereLight(0xdfefff, 0x8a9ab8, .75), vmSun = new T.DirectionalLight(0xfff6e8, .7), vmLamp = new T.PointLight(0xfff4e0, 0, 6, 1.5); vmSun.position.set(-.4, 1, .6); vmScene.add(vmHemi); vmScene.add(vmSun); vmScene.add(vmLamp); vmLamp.position.set(0, .2, -.2);
  function draw() { renderer.autoClear = true; renderer.render(scene, camera); if (VM.visible && VM.children.length) { renderer.autoClear = false; renderer.clearDepth(); renderer.render(vmScene, vmCam); renderer.autoClear = true; } }
  let FPS = null;
  function buildVM(v) { FPS = ER.buildFP(VM, v, SAVE.custom); }
  const SKY = ER.Sky(scene), SPRAY = ER.Spray(scene, isTouch ? 700 : 1400), TRAIL = ER.Trail(scene, 160);
  let RAG = null, trailS = 0, goggle = [];

  // ================= TON =================
  let AC = null, master, musicBus, sfxBus, windG, windF, scrapeG, nbuf;
  function initAudio() {
    if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
    try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    master = AC.createGain(); master.connect(AC.destination);
    musicBus = AC.createGain(); musicBus.gain.value = SAVE.set.music * .5; musicBus.connect(master);
    sfxBus = AC.createGain(); sfxBus.gain.value = SAVE.set.sfx; sfxBus.connect(master);
    nbuf = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate); const d = nbuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const loop = (f, type, q) => { const s = AC.createBufferSource(); s.buffer = nbuf; s.loop = true; const fl = AC.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = AC.createGain(); g.gain.value = 0; s.connect(fl); fl.connect(g); g.connect(sfxBus); s.start(); return [g, fl]; };
    [windG, windF] = loop(500, 'bandpass', .6); [scrapeG] = loop(3200, 'highpass', .7);
  }
  function tone(f, dur, o = {}) { if (!AC) return; const t = AC.currentTime + (o.delay || 0), os = AC.createOscillator(), g = AC.createGain(); os.type = o.type || 'sine'; os.frequency.setValueAtTime(f, t); if (o.to) os.frequency.exponentialRampToValueAtTime(o.to, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.vol || .2, t + (o.a || .005)); g.gain.exponentialRampToValueAtTime(.0005, t + dur); os.connect(g); g.connect(o.bus || sfxBus); os.start(t); os.stop(t + dur + .05); }
  function burst(dur, f, vol, type) { if (!AC) return; const t = AC.currentTime, s = AC.createBufferSource(); s.buffer = nbuf; const fl = AC.createBiquadFilter(); fl.type = type || 'lowpass'; fl.frequency.value = f; const g = AC.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0005, t + dur); s.connect(fl); fl.connect(g); g.connect(sfxBus); s.start(t, Math.random()); s.stop(t + dur + .05); }
  const SFX = { beep: (hi) => tone(hi ? 1320 : 660, hi ? .5 : .18, { type: 'square', vol: .12 }), land: (k) => { burst(.25, 500, .3 * k + .1); tone(70, .25, { vol: .3 * k }); }, crash: () => { burst(1.2, 900, .8); burst(.6, 200, .9); tone(55, 1, { type: 'sawtooth', vol: .4, to: 30 }); }, whoosh: () => burst(.5, 1800, .25, 'bandpass'), finish: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, .5, { type: 'triangle', vol: .15, delay: i * .12 })), coin: () => tone(1400, .12, { type: 'triangle', vol: .1 }), click: () => tone(900, .05, { type: 'square', vol: .05 }) };
  // Musik: kalte Synth-Arpeggios, Tempo steigt mit der Geschwindigkeit
  const MU = { next: 0, step: 0, on: false };
  const SCALE = [0, 3, 7, 10, 12, 15, 19, 22];
  function music(speedK) {
    if (!AC || !MU.on || SAVE.set.music <= 0) return;
    const bpm = 118 + speedK * 30, st = 60 / bpm / 4;
    while (MU.next < AC.currentTime + .15) {
      if (MU.next < AC.currentTime - .2) MU.next = AC.currentTime;
      const s = MU.step++, bar = Math.floor(s / 16) % 4, root = [45, 41, 48, 43][bar];
      const hz = (n) => 440 * Math.pow(2, (n - 69) / 12);
      if (s % 4 === 0) tone(hz(root - 12), st * 3.5, { type: 'sawtooth', vol: .07, bus: musicBus });
      if (s % 2 === 0 || speedK > .5) tone(hz(root + 12 + SCALE[(s * 3 + bar) % SCALE.length]), st * 1.6, { type: 'triangle', vol: .035 + speedK * .02, bus: musicBus, delay: MU.next - AC.currentTime });
      if (s % 8 === 4) { const t0 = MU.next; tone(160, .1, { vol: .06, to: 60, bus: musicBus, delay: t0 - AC.currentTime }); }
      MU.next += st;
    }
  }

  // ================= EINGABE =================
  const K = {};
  addEventListener('keydown', (e) => { K[e.code] = true; if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); onKey(e.code); initAudio(); });
  addEventListener('keyup', (e) => { K[e.code] = false; });
  addEventListener('blur', () => { for (const k in K) K[k] = false; });
  const TI = { l: 0, r: 0, tuck: 0, brake: 0, jump: 0 };
  function bindTouch(id, key) { const b = $(id); if (!b) return; const on = (e) => { e.preventDefault(); TI[key] = 1; initAudio(); b.classList.add('on'); }, off = (e) => { e.preventDefault(); TI[key] = 0; b.classList.remove('on'); }; b.addEventListener('touchstart', on, { passive: false }); b.addEventListener('touchend', off, { passive: false }); b.addEventListener('touchcancel', off, { passive: false }); b.addEventListener('mousedown', on); b.addEventListener('mouseup', off); b.addEventListener('mouseleave', off); }
  bindTouch('tBrake', 'brake'); bindTouch('tJump', 'jump');
  { const pad = $('tSteer'), knob = $('tKnob'); let id = null, x0 = 0; TI.ax = 0;
    if (pad) { pad.addEventListener('touchstart', (e) => { const t = e.changedTouches[0]; id = t.identifier; x0 = t.clientX; initAudio(); knob.style.left = (t.clientX - 30) + 'px'; knob.style.top = (t.clientY - 30) + 'px'; knob.style.display = 'block'; e.preventDefault(); }, { passive: false });
      pad.addEventListener('touchmove', (e) => { for (const t of e.changedTouches) if (t.identifier === id) { TI.ax = clamp((t.clientX - x0) / 70, -1, 1); knob.style.transform = 'translateX(' + (TI.ax * 34) + 'px)'; } e.preventDefault(); }, { passive: false });
      const end = (e) => { for (const t of e.changedTouches) if (t.identifier === id) { id = null; TI.ax = 0; knob.style.display = 'none'; knob.style.transform = ''; } }; pad.addEventListener('touchend', end); pad.addEventListener('touchcancel', end); }
    const tk = $('tTuck'); if (tk) tk.addEventListener('touchstart', (e) => { e.preventDefault(); initAudio(); TI.tuckLock = !TI.tuckLock; tk.classList.toggle('on', TI.tuckLock); }, { passive: false }); }
  // Hocke: Antippen statt Halten
  function input() {
    let steer = 0, tuck = 0, brake = 0, jump = 0;
    if (K.KeyA || K.ArrowLeft) steer -= 1; if (K.KeyD || K.ArrowRight) steer += 1;
    if (K.KeyW || K.ArrowUp) tuck = 1; if (K.KeyS || K.ArrowDown) brake = 1; if (K.Space) jump = 1;
    steer += (TI.r || 0) - (TI.l || 0) + (TI.ax || 0); if (TI.tuck || TI.tuckLock) tuck = 1; if (TI.brake) brake = 1; if (TI.jump) jump = 1;
    const gp = navigator.getGamepads ? [...navigator.getGamepads()].find((g) => g) : null;
    if (gp) { if (Math.abs(gp.axes[0]) > .12) steer += gp.axes[0]; if (gp.buttons[7] && gp.buttons[7].value > .2) tuck = 1; if (gp.buttons[6] && gp.buttons[6].value > .2) brake = 1; if (gp.buttons[0] && gp.buttons[0].pressed) jump = 1; if (gp.buttons[9] && gp.buttons[9].pressed && S.state === 'race') pause(); }
    return { steer: clamp(steer * SAVE.set.sens, -1, 1), tuck, brake, jump };
  }

  // ================= RENNEN =================
  const S = ER.S = { state: 'menu', track: null, line: null, grp: null, t: 0, cd: 0, slow: 1 };
  const PL = { s: 0, d: 0, v: 0, yr: 0, y: 0, vy: 0, air: false, airT: 0, steerS: 0, lean: 0, veh: null, maxV: 0, crash: null, lastJump: 0, pitch: 0, shake: 0 };
  const AI = [];
  const AINAMES = ['Lina Frost', 'Jarek Kufe', 'Mia Gletscher', 'Tomasz Wind', 'Elif Schnee', 'Noah Eis', 'Sven Lawine', 'Ida Polar', 'Kasimir Firn', 'Yara Sturm'];
  function aiMesh(v, col) { const g = ER.makeRacer(v, col); scene.add(g); return g; }
  function clearRace() { if (S.grp) { scene.remove(S.grp); S.grp.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); S.grp = null; } AI.forEach((a) => scene.remove(a.g)); AI.length = 0; if (RAG) { RAG.dispose(); RAG = null; } SPRAY.clear(); TRAIL.reset(); goggle = []; }
  function loadTrack(t, forMenu) {
    clearRace();
    S.track = t; S.line = ER.buildLine(t); S.grp = ER.buildTrack(S.line, scene);
    // Licht und Wetter je nach Strecke
    if (!t.todFix) { t.todFix = t.special === 'hoehle' || t.tod === 'Nacht' && t.special ? t.tod : null; } if (!t.todFix) { let h = 12; try { h = parseInt(new Intl.DateTimeFormat('de-DE', { timeZone: 'Europe/Berlin', hour: 'numeric', hour12: false }).format(new Date()), 10) % 24; } catch (er) { /* egal */ } t.tod = h >= 5 && h < 10 ? 'Morgen' : h < 17 ? 'Mittag' : h < 21 ? 'Abend' : 'Nacht'; }
    const night = t.tod === 'Nacht', eve = t.tod === 'Abend', sky = new T.Color(t.sky);
    if (night) sky.multiplyScalar(.6).lerp(new T.Color(0x34466e), .3); else if (eve) sky.lerp(new T.Color(0xff9a70), .35);
    S.sky = sky; scene.background = sky.clone(); scene.fog.color.copy(sky); S.night = night; S.eve = eve;
    hemi.intensity = night ? .5 : .62; hemi.color.set(eve ? 0xffd8b8 : 0xdfefff); sun.intensity = night ? .26 : eve ? .5 : .62; if (night) sun.color.set(0xb0c4ff); sun.color.set(eve ? 0xffb080 : 0xffffff);
    headlamp.intensity = night || t.special === 'hoehle' ? 1.6 : 0; vmLamp.intensity = headlamp.intensity ? 1.2 : 0; vmHemi.intensity = night ? .4 : .75; vmSun.intensity = night ? .1 : eve ? .55 : .7; vmSun.color.set(eve ? 0xffb080 : 0xffffff);
    aurora.visible = t.special === 'nordlicht'; moonEarth.visible = t.special === 'mond';
    lavaGlow.intensity = t.special === 'vulkan' ? 2.2 : 0;
    S.wx = { base: t.weather, snow: 0, fog: 0, wind: 0, tSnow: 0, tFog: 0, tWind: 0, change: 10 };
    setWeather(t.weather, true);
    S.gravity = t.special === 'mond' ? 3.2 : G0;
    if (!forMenu) {
      const v = ER.vehById(SAVE.sel); PL.veh = v; buildVM(v); VM.visible = true;
      Object.assign(PL, { s: S.line.start + 16, d: 0, v: 0, yr: 0, y: ER.surfY(S.line, S.line.start + 16, 0), vy: 0, air: false, airT: 0, steerS: 0, lean: 0, maxV: 0, crash: null, pitch: 0, shake: 0, slide: 0 });
      // Gegner: Mischung aus Fahrzeugfamilien, Stärke wächst mit der Schwierigkeit
      const r = ER.rng(t.seed + 99), fam = v.fam;
      for (let n = 0; n < 5; n++) {
        let pool = ER.VEH.filter((x) => !x.adv && (r() < .6 ? x.fam === fam : true) && x.tierI <= Math.min(3, Math.floor(t.diff / 1.5)) && (t.diff >= 4 || x.vmax <= v.vmax * (t.diff < 2 ? .98 : 1.06))); if (!pool.length) pool = [v];
        const av = pool[Math.floor(r() * pool.length)];
        const skill = (t.diff < 2 ? .66 : t.diff < 4 ? .74 : .8) + t.diff * .03 + r() * .06 - n * .015;
        const a = { veh: av, name: AINAMES[(t.i + n * 3) % AINAMES.length], s: S.line.start + 16 + (n < 2 ? 3 + n * 3 : -3 - (n - 2) * 3), d: (n % 2 ? 1 : -1) * (1.6 + (n % 3) * .9), v: 0, skill, crashed: 0, ph: r() * 6, col: ['#ffb020', '#2fd07a', '#9b5cff', '#00d4d4', '#ff4fb0'][n] };
        a.g = aiMesh(av, a.col); AI.push(a);
      }
    }
  }
  function setWeather(w, now) {
    const X = S.wx; X.base = w;
    const m = { 'klar': [0, 0, 0], 'leichter Schnee': [.35, .15, .5], 'Schneefall': [.75, .35, 1], 'Nebel': [.15, .85, .3], 'Schneesturm': [1, .7, 2.8], 'Föhn': [0, .1, 2] }[w] || [0, 0, 0];
    X.tSnow = m[0]; X.tFog = m[1]; X.tWind = m[2] * (Math.random() < .5 ? -1 : 1);
    if (now) { X.snow = X.tSnow; X.fog = X.tFog; X.wind = X.tWind; }
  }
  function updateWeather(dt) {
    const X = S.wx; if (!X) return;
    X.change -= dt; if (X.change <= 0 && S.state === 'race') { X.change = 18 + Math.random() * 25; const opts = ER.WEATHER; const nw = Math.random() < .5 ? X.base : opts[Math.floor(Math.random() * opts.length)]; if (nw !== X.base) { setWeather(nw); toast('Wetter: ' + nw); } }
    X.snow = lerp(X.snow, X.tSnow, dt * .3); X.fog = lerp(X.fog, X.tFog, dt * .25); X.wind = lerp(X.wind, X.tWind, dt * .2);
    const cave = S.track && S.track.special === 'hoehle';
    scene.fog.near = cave ? 10 : lerp(60, 6, X.fog); scene.fog.far = cave ? 140 : lerp(700, 70, X.fog);
    snow.material.opacity = .25 + X.snow * .75; snow.visible = X.snow > .05 || (S.track && S.track.special === 'hoehle');
    const gray = new T.Color(0xb8c0cc); scene.background.copy(S.sky).lerp(gray, X.fog * .5); scene.fog.color.copy(scene.background);
    { const hor = scene.background.clone().lerp(new T.Color(S.eve ? 0xffc8a0 : 0xffffff), S.night ? .05 : .35 * (1 - X.fog)), top = S.sky.clone().multiplyScalar(S.night ? .5 : .78).lerp(gray, X.fog * .6); top.b = Math.min(1, top.b * 1.08); SKY.set(top, hor, (S.night ? 0 : 1) * (1 - X.fog * .9) * (1 - X.snow * .6)); SKY.mesh.position.copy(camera.position); }
  }

  // ---------- Spieler-Physik ----------
  // Bewegung im Pisten-System: s entlang, d seitlich (rechts +), yr = Kurs relativ zur Piste (links +)
  const SURF = [{ mu: 1, grip: 1 }, { mu: .45, grip: .5 }, { mu: 1.9, grip: .85 }, { mu: 1.5, grip: .8 }, { mu: .5, grip: .7 }];
  function physics(dt, inp) {
    const v = PL.veh, Ln = S.line, A = ER.at(Ln, PL.s), sf = SURF[Math.max(0, A.sf)], g = S.gravity;
    const racing = S.state === 'race';
    const steer = racing ? inp.steer : 0;
    // Lenkträgheit: Boards drehen weich ein, Rodel direkt
    PL.steerS += (steer - PL.steerS) * Math.min(1, dt / Math.max(.04, v.inertia));
    let vv = PL.v;
    if (!PL.air) {
      const slope = A.g; // dy/ds (negativ = bergab)
      const tuck = racing && inp.tuck && vv > 6 ? v.tuck : 0;
      let acc = -g * slope * Math.cos(PL.yr);
      acc -= v.drag * (1 - tuck) * vv * vv * (75 / v.mass);
      acc -= v.mu * sf.mu * g * .7 * Math.cos(Math.atan(slope));
      if (vv > v.vmax) acc -= (vv - v.vmax) * .9;
      if (racing && inp.brake) acc -= v.brake * (vv > .5 ? 1 : 0);
      if (racing && inp.tuck && vv < 9 && S.t < 6) acc += 3.2; // Anschieben am Start
      // Lenken mit Seitenhalt-Grenze; Querneigung der Piste hilft
      let w = -PL.steerS * v.turn * (1.25 - Math.min(.65, vv / 60));
      const bankHelp = Math.max(0, A.bs * Math.sign(w)) * 1.4;
      const maxLat = g * (v.grip * sf.grip + bankHelp);
      const need = Math.abs(w) * vv;
      PL.slide = 0;
      if (need > maxLat && vv > 1) { const lim = maxLat / vv; const ex = need - maxLat; w = Math.sign(w) * (lim + (Math.abs(w) - lim) * v.slide); acc -= ex * (.35 - v.slide * .25); PL.slide = Math.min(1, ex / 8); }
      // Kurve der Piste zieht den relativen Kurs nach außen
      PL.yr += (w - A.k * vv * Math.cos(PL.yr)) * dt;
      vv = Math.max(0, vv + acc * dt);
      // Seitenwind
      PL.d += (S.wx ? S.wx.wind : 0) * .15 * dt;
    } else {
      vv = Math.max(0, vv - v.drag * vv * vv * .6 * dt);
      PL.yr += (-PL.steerS * v.air * 1.6 - A.k * vv * Math.cos(PL.yr)) * dt;
    }
    PL.yr = clamp(PL.yr, -1.4, 1.4);
    PL.v = vv;
    const ds = vv * Math.cos(PL.yr) * dt / Math.max(.3, 1 - A.k * PL.d);
    PL.s += ds; PL.d += -vv * Math.sin(PL.yr) * dt;
    // Höhe: am Boden kleben – oder abheben, wenn der Boden schneller wegfällt als die Schwerkraft zieht
    const sy = ER.surfY(Ln, PL.s, PL.d);
    if (!PL.air) {
      const vyGround = (sy - PL.y) / dt;
      if (vyGround < PL.vy - g * dt - 1.2 && vv > 8) { PL.air = true; PL.airT = 0; PL.vy = clamp(PL.vy, -30, 30); PL.y += PL.vy * dt; SFX.whoosh(); }
      else { PL.vy = vyGround; PL.y = sy; }
      if (racing && inp.jump && v.ollie > 0 && S.t - PL.lastJump > .7) { PL.air = true; PL.airT = 0; PL.vy = Math.max(PL.vy, 0) + v.ollie; PL.lastJump = S.t; SFX.whoosh(); }
    } else {
      PL.airT += dt; PL.vy -= g * dt; PL.y += PL.vy * dt;
      if (PL.y <= sy) {
        const groundVy = ER.at(Ln, PL.s).g * vv * Math.cos(PL.yr);
        const slA = ER.at(Ln, PL.s).g, brace = racing && inp.brake ? .7 : 1;
        const impact = Math.max(0, groundVy - PL.vy) / Math.sqrt(1 + slA * slA) * brace;
        PL.air = false; PL.y = sy;
        if (impact > v.stab * 2.2 || (Math.abs(PL.yr) > .85 && PL.airT > .4)) return crash(Math.abs(PL.yr) > .85 ? 'Quer gelandet' : 'Harte Landung', impact);
        PL.v *= 1 - Math.min(.25, impact * .025); PL.vy = groundVy; PL.justLanded = Math.max(1, impact); PL.shake = Math.min(1.2, PL.shake + impact * .12); SFX.land(Math.min(1, impact / 8));
        if (PL.airT > 1.1) toast('Sprung: ' + PL.airT.toFixed(1) + ' s Flug');
      }
    }
    // Ränder: Bande, Bäume, Häuser, Eiswand – oder Abgrund
    const A2 = ER.at(Ln, PL.s), lim = A2.hw - .3;
    if (Math.abs(PL.d) > lim) {
      const sideT = PL.d < 0 ? A2.wl : A2.wr, out = Math.sign(PL.d);
      if (sideT === 1) { if (Math.abs(PL.d) > A2.hw + 1.4 && !PL.air) return crash('Abgestürzt', PL.v); }
      else {
        const vn = PL.v * Math.abs(Math.sin(PL.yr)) * (Math.sign(-Math.sin(PL.yr)) === out ? 1 : 0) + (PL.air ? 2 : 0);
        const tol = v.hit * (sideT === 0 ? 1.5 : 1);
        if (vn > tol) return crash(sideT === 2 ? 'Gegen einen Baum' : sideT === 3 ? 'Gegen eine Hauswand' : sideT === 4 ? 'Gegen die Eiswand' : 'In die Bande', PL.v);
        PL.d = out * lim; PL.yr = -PL.yr * .35 + out * .05; PL.v *= .93 - Math.min(.2, vn * .02); PL.shake = Math.min(1, PL.shake + vn * .08); if (vn > 2) SFX.land(.5);
      }
    }
    // Hindernisse
    const hy = PL.y - ER.surfY(Ln, PL.s, PL.d);
    for (const o of Ln.obst) { if (o.s < PL.s - 2) continue; if (o.s > PL.s + 2) break; if (Math.abs(o.d - PL.d) < o.r + .35 && Math.abs(o.s - PL.s) < o.r + .3 && hy < o.r * 1.6) { if (PL.v > 7) return crash(o.kind === 'wald' ? 'Gegen einen Baum' : o.kind === 'stadt' ? 'Gegen ein Hindernis' : o.kind === 'spezial' ? 'Gegen einen Eiszapfen' : 'Gegen einen Felsen', PL.v); PL.v = 0; PL.s = o.s - o.r - .5; } }
    // Gegner berühren
    for (const a of AI) { if (a.crashed > 0) continue; if (Math.abs(a.s - PL.s) < 1.3 && Math.abs(a.d - PL.d) < .9) { const rel = Math.abs(a.v - PL.v); if (rel > 11) return crash('Zusammenstoß mit ' + a.name, rel); const push = Math.sign(PL.d - a.d || 1); PL.d += push * .4; a.d -= push * .4; const tv = (a.v + PL.v) / 2; a.v = tv; PL.v = tv * .97; PL.shake = .6; SFX.land(.6); } }
    PL.maxV = Math.max(PL.maxV, PL.v);
    // Geräusche
    if (AC) { const k = PL.v / 40; windG.gain.setTargetAtTime(Math.min(.55, k * .5 + (PL.air ? .15 : 0)) * (1 + S.wx.snow * .3), AC.currentTime, .1); windF.frequency.setTargetAtTime(300 + PL.v * 28, AC.currentTime, .1); scrapeG.gain.setTargetAtTime(PL.air ? 0 : Math.min(.35, (Math.abs(PL.steerS) * k * .35 + PL.slide * .5) * (A.sf === 1 ? 1.6 : 1)), AC.currentTime, .05); }
  }

  // ---------- Gegner ----------
  function updateAI(dt) {
    const Ln = S.line;
    for (const a of AI) {
      if (S.state !== 'race' && S.state !== 'finish') { const p = ER.world(Ln, a.s, a.d, 0); a.g.position.copy(p); continue; }
      if (a.crashed > 0) { a.crashed -= dt; a.v = Math.max(0, a.v - 20 * dt); if (a.crashed <= 0) a.v = 4; }
      else if (S.t > 0) {
        // Ideallinie: innen in Kurven, langsamer vor engen Kurven
        let kMax = 0; for (let la = 5; la < 60; la += 8) kMax = Math.max(kMax, Math.abs(ER.at(Ln, a.s + la).k));
        const v = a.veh, A = ER.at(Ln, a.s);
        const vCurve = Math.sqrt((v.grip * 1.05 + .2) * S.gravity / Math.max(.002, kMax));
        const target = Math.min(v.vmax * a.skill, vCurve) * (a.s > Ln.finish ? .3 : 1);
        const acc = clamp(-S.gravity * A.g * .9 - v.drag * a.v * a.v * .7, -6, 9);
        a.v = a.v < target ? Math.min(target, a.v + Math.max(1.5, acc) * dt) : Math.max(target, a.v - 7 * dt);
        // Gummiband: Abstand zum Spieler nicht zu groß werden lassen
        const gap = a.s - PL.s; if (S.state === 'race') { if (gap > (S.track.diff < 3 ? 35 : 80)) a.v *= 1 - (S.track.diff < 3 ? .2 : .08) * dt; else if (gap < -60) a.v *= 1 + .06 * dt; }
        let dT = clamp(-Math.sign(ER.at(Ln, a.s + 15).k) * A.hw * .45 * Math.min(1, Math.abs(ER.at(Ln, a.s + 15).k) * 40), -A.hw + 1, A.hw - 1);
        for (const o of Ln.obst) { if (o.s < a.s) continue; if (o.s > a.s + 25) break; if (Math.abs(o.d - dT) < o.r + 1) dT = o.d + (o.d > 0 ? -1 : 1) * (o.r + 1.6); }
        for (const b of AI) if (b !== a && Math.abs(b.s - a.s) < 4 && Math.abs(b.d - a.d) < 1.2) dT += a.d > b.d ? 1 : -1;
        a.d += clamp(dT - a.d, -3 * dt, 3 * dt); a.d = clamp(a.d, -A.hw + .6, A.hw - .6);
        a.s += a.v * dt;
        // auf schweren Strecken stürzen auch Gegner mal
        for (const j of Ln.jumps) if (a.s - a.v * dt < j.s && a.s >= j.s && Math.random() < .03 * S.track.diff) { a.crashed = 3; toast(a.name + ' ist gestürzt!'); }
      }
      const p = ER.world(Ln, a.s, a.d, 0), A = ER.at(Ln, a.s);
      a.ph += dt * a.v * .4;
      a.g.position.copy(p); { const ud = a.g.userData; if (ud.rider) { const ps = a.crashed > 0 ? 'sprawl' : (ud.v.fam === 'ski' && a.v > 14 ? 'tuck' : ud.pose); ER.poseRider(ud.rider, ps, Math.min(1, dt * 5), a.crashed > 0 ? .8 : 0, S.t); } } if (a.crashed > 0) { a.g.rotation.set(1.2, A.h + Math.PI + a.crashed, .8); } else a.g.rotation.set(Math.atan(A.g) * .8, A.h + Math.PI + clamp((a.d - (a.pd || a.d)) * 6, -.5, .5), Math.sin(a.ph) * .08 + A.bs);
      a.pd = a.d;
    }
  }

  // ---------- Crash ----------
  function crash(why, speed) {
    if (PL.crash) return;
    PL.crash = { why, speed: Math.round((speed || PL.v) * 3.6), t: 0, spin: (Math.random() - .5) * 8, roll: (Math.random() < .5 ? -1 : 1) * (3 + Math.random() * 4), vx: PL.v };
    S.state = 'crash'; SAVE.stats.crashes++; persist();
    const cliff = why === 'Abgestürzt';
    RAG = ER.Ragdoll(scene, S.line, PL.veh, PL.veh.adv ? { c1: PL.veh.c1, c2: PL.veh.c2, helm: SAVE.custom.helm, walrus: SAVE.custom.walrus } : SAVE.custom, PL, { cliff, g: S.gravity, up: /Landung|gelandet/.test(why) ? 1 : 2.5, spin: /Baum|Felsen|Hindernis|Eiszapfen|Haus|Bande|Eiswand/.test(why) ? 10 : 4, side: cliff ? Math.sign(PL.d) : 0 });
    RAG.onHit = (k) => { SFX.land(k); };
    SPRAY.burst(ER.world(S.line, PL.s, PL.d, .3), 90, 7); VM.visible = false;
    PL.crash.cam = camera.position.clone(); PL.crash.look = new T.Vector3();
    SFX.crash();
    $('flash').classList.remove('hide'); $('flash').style.opacity = 1;
  }
  function drawCracks() {
    const c = $('crack'), w = c.width = innerWidth, h = c.height = innerHeight, g = c.getContext('2d');
    g.clearRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 1.6; g.shadowColor = '#000'; g.shadowBlur = 3;
    const cx = w * (.3 + Math.random() * .4), cy = h * (.3 + Math.random() * .4);
    for (let i = 0; i < 16; i++) { let x = cx, y = cy, a = Math.random() * 6.28; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 9; k++) { a += (Math.random() - .5) * .8; const l = 20 + Math.random() * 70; x += Math.cos(a) * l; y += Math.sin(a) * l; g.lineTo(x, y); } g.stroke(); }
    for (let r = 20; r < 110; r += 30) { g.beginPath(); for (let k = 0; k <= 14; k++) { const a = k / 14 * 6.28, rr = r + (Math.random() - .5) * 14; g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } g.stroke(); }
    c.classList.remove('hide');
  }
  function updateCrash(dt) {
    const C = PL.crash; C.t += dt; if (RAG) RAG.update(dt, SPRAY);
    // Kamera überschlägt sich
    C.vx = Math.max(0, C.vx - 14 * dt);
    PL.s += C.vx * dt * .6; PL.y = Math.max(ER.surfY(S.line, PL.s, PL.d) + .3, PL.y + (1.4 - C.t * 4) * dt);
    $('flash').style.opacity = Math.max(0, .85 - C.t * 7);
    if (C.t > 2.4 && $('crashScr').classList.contains('hide')) {
      $('crashWhy').textContent = C.why; $('crashStat').textContent = `${C.speed} km/h · ${Math.round(clamp((PL.s - S.line.start) / (S.line.finish - S.line.start), 0, 1) * 100)} % der Strecke`;
      $('crashScr').classList.remove('hide'); C.auto = 4;
    }
    if (C.auto !== undefined) { C.auto -= dt; $('crashCount').textContent = 'Neustart in ' + Math.max(0, Math.ceil(C.auto)) + ' …'; if (C.auto <= 0) restart(); }
  }

  // ---------- Kamera + Effekte ----------
  const CAM = { px: 0, py: 0, pz: 0, yaw: 0, pitch: 0, roll: 0, fov: 72 };
  const vTmp = new T.Vector3(), vTmp2 = new T.Vector3();
  function updateCamera(dt) {
    const Ln = S.line, v = PL.veh, A = ER.at(Ln, PL.s);
    const camH = v.camH + (PL.air ? .05 : 0);
    ER.world(Ln, PL.s, PL.d, 0, vTmp); vTmp.y = PL.y + camH * (1 - Math.min(.22, PL.v / 110));
    const heading = A.h + PL.yr;
    const ahead = ER.at(Ln, PL.s + 8 + PL.v * .3);
    const tp = PL.air ? -Math.atan2(-PL.vy, Math.max(4, PL.v)) * .6 : Math.atan(ahead.g) * .85;
    CAM.pitch = lerp(CAM.pitch, tp - .1 + (S.state === 'race' && v.fam === 'schlitten' ? -.02 : 0), Math.min(1, dt * 6));
    PL.lean = lerp(PL.lean, -PL.steerS * (v.fam === 'board' ? .22 : v.fam === 'ski' ? .16 : .1) * Math.min(1, PL.v / 15), Math.min(1, dt * 5));
    CAM.roll = lerp(CAM.roll, A.bs * .6 + PL.lean, Math.min(1, dt * 6));
    PL.shake = Math.max(0, PL.shake - dt * 2.2);
    const rough = A.sf === 2 ? .5 : A.sf === 3 ? .7 : .25;
    const sh = (PL.shake * .05 + (PL.air ? 0 : Math.max(0, PL.v - 5) * .0034 * (rough + .3))) * SAVE.set.shake;
    let px = vTmp.x + (Math.random() - .5) * sh, py = vTmp.y + (Math.random() - .5) * sh, pz = vTmp.z + (Math.random() - .5) * sh;
    let yaw = heading + Math.PI, pitch = CAM.pitch, roll = CAM.roll;
    if (PL.crash) { const c = PL.crash.t; roll += PL.crash.roll * Math.min(1.2, c); pitch += Math.sin(c * 5) * .8 * Math.max(0, 1 - c / 2); yaw += PL.crash.spin * Math.min(.6, c) * .3; py = Math.max(py - c * 1.2, ER.surfY(Ln, PL.s, PL.d) + .25); }
    camera.position.set(px, py, pz); camera.rotation.set(pitch, yaw, roll);
    if (PL.crash && RAG && PL.crash.t > .12) {
      const c = PL.crash, rp = RAG.pos(vTmp2), b0 = RAG.bodies[0], A0 = ER.at(Ln, b0.s);
      const k = Math.min(1, (c.t - .12) * 1.6), dir = A0.h, back = 5.5 + Math.min(3, c.t * 1.2);
      const want = new T.Vector3(rp.x - Math.sin(dir) * back + Math.cos(dir) * 2.2, Math.max(rp.y + 2.2, ER.surfY(Ln, b0.s - back, b0.d) + 1.4), rp.z - Math.cos(dir) * back - Math.sin(dir) * 2.2);
      c.cam.lerp(want, Math.min(1, dt * 4 * k + .02)); c.look.lerp(rp, c.t < .3 ? 1 : Math.min(1, dt * 8));
      camera.position.copy(c.cam); camera.lookAt(c.look); camera.rotation.z += Math.sin(c.t * 20) * .02 * Math.max(0, 1 - c.t);
    }
    const sp = clamp(PL.v / 45, 0, 1.2);
    CAM.fov = lerp(CAM.fov, 66 + Math.min(1.15, PL.v / 30) * 30 + (PL.air ? 4 : 0), Math.min(1, dt * 3)); void sp; camera.fov = CAM.fov; camera.updateProjectionMatrix();
    // Ego-Modell wippt
    const t = performance.now() / 1000, racing = S.state === 'race';
    const off = FPS ? FPS.off : vTmp2.set(0, 0, 0); VM.position.set(off.x + Math.sin(t * 1.7) * .004, off.y + (PL.air ? .04 : 0), off.z); VM.rotation.set(PL.air ? -.06 : 0, PL.yr * .08, PL.lean * .35);
    const tuckOn = racing && !!(K.KeyW || K.ArrowUp || TI.tuck), brakeOn = racing && !!(K.KeyS || K.ArrowDown || TI.brake);
    ER.animFP(FPS, { steer: PL.steerS, tuck: tuckOn, brake: brakeOn, air: PL.air, v: PL.v, slide: PL.slide || 0, start: racing && tuckOn && S.t < 6, dt });
    // Spray an Kufen/Kanten
    if (!PL.crash && !PL.air && (racing || S.state === 'finish') && PL.v > 3) {
      const hd = A.h + PL.yr, fx0 = Math.sin(hd), fz0 = Math.cos(hd), rx0 = -Math.cos(hd), rz0 = Math.sin(hd);
      const amt = (Math.abs(PL.steerS) * .8 + (PL.slide || 0) * 3 + (brakeOn ? 1.5 : 0)) * Math.min(1, PL.v / 20) + (A.sf === 2 ? .5 : 0);
      const n = Math.min(8, amt * 5 * dt * 60 * .2 + (Math.random() < .25 ? 1 : 0));
      const sideK = PL.steerS > 0 ? -1 : 1;
      for (let i = 0; i < n; i++) { const p = ER.world(Ln, PL.s - .2, PL.d + sideK * .3 * Math.random(), .08); SPRAY.emit(p, -fx0 * PL.v * .25 + rx0 * sideK * 3 * amt, 1.2 + amt, -fz0 * PL.v * .25 + rz0 * sideK * 3 * amt, 1.6); }
      if (PL.s - trailS > .6) { trailS = PL.s; const fam = v.fam; TRAIL.add(Ln, PL.s - 1.2, PL.d, fam === 'board' ? 0 : fam === 'ski' ? .13 : v.base === 'bob' ? .32 : .24, fam === 'board' ? .14 : .035); }
    }
    if (PL.justLanded) { SPRAY.burst(ER.world(Ln, PL.s, PL.d, .1), 20 + PL.justLanded * 6, 2 + PL.justLanded * .4); PL.justLanded = 0; }
    SPRAY.update(dt);
    // Schnee: weht an der Kamera vorbei (Geschwindigkeitsgefühl)
    const arr = snowGeo.attributes.position.array, fwdX = Math.sin(heading) * PL.v, fwdZ = Math.cos(heading) * PL.v, wind = S.wx ? S.wx.wind : 0;
    for (let i = 0; i < SNOWN; i++) { const o = i * 3; arr[o] -= (fwdX + -Math.cos(heading) * wind * 4) * dt; arr[o + 1] -= (1.4 + PL.vy * .3) * dt; arr[o + 2] -= (fwdZ + Math.sin(heading) * wind * 4) * dt;
      if (arr[o] > 30) arr[o] -= 60; else if (arr[o] < -30) arr[o] += 60; if (arr[o + 1] < -15) arr[o + 1] += 30; else if (arr[o + 1] > 15) arr[o + 1] -= 30; if (arr[o + 2] > 30) arr[o + 2] -= 60; else if (arr[o + 2] < -30) arr[o + 2] += 60; }
    snowGeo.attributes.position.needsUpdate = true; snow.position.copy(camera.position);
    if (aurora.visible) { aurora.position.set(camera.position.x, camera.position.y, camera.position.z); aurora.children.forEach((m, i) => { m.material.opacity = .1 + Math.sin(t * .4 + i) * .06; m.rotation.z = Math.sin(t * .2 + i) * .1; }); }
    if (moonEarth.visible) moonEarth.position.set(camera.position.x + 400, camera.position.y + 300, camera.position.z - 600);
    if (lavaGlow.intensity) lavaGlow.position.set(camera.position.x, camera.position.y - 40, camera.position.z);
    // Geschwindigkeitslinien
    fxg.clearRect(0, 0, fx.width, fx.height);
    const k = clamp((PL.v - 18) / 26, 0, 1) * (PL.crash ? 0 : 1);
    if (k > 0) { const w = fx.width, h = fx.height, cx = w / 2, cy = h * .45; fxg.strokeStyle = `rgba(255,255,255,${.06 + k * .22})`; fxg.lineWidth = 1;
      for (let i = 0; i < 24 * k + 4; i++) { const a = Math.random() * 6.28, r0 = (.35 + Math.random() * .3) * Math.max(w, h), l = 30 + k * 90; fxg.beginPath(); fxg.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); fxg.lineTo(cx + Math.cos(a) * (r0 + l), cy + Math.sin(a) * (r0 + l)); fxg.stroke(); } }
    if (!PL.crash && S.wx && S.wx.snow > .15 && Math.random() < S.wx.snow * dt * (6 + PL.v * .3)) goggle.push({ x: Math.random(), y: Math.random() * .8, r: 1.5 + Math.random() * 3, l: 1 + Math.random() * 1.5, a: 0 });
    for (let i = goggle.length - 1; i >= 0; i--) { const q = goggle[i]; q.a += dt; if (q.a > q.l) { goggle.splice(i, 1); continue; } const al = Math.min(1, q.a * 6) * (1 - q.a / q.l) * .8; fxg.fillStyle = 'rgba(235,245,255,' + al.toFixed(3) + ')'; fxg.beginPath(); fxg.arc(q.x * fx.width, q.y * fx.height, q.r * (1 + q.a / q.l * .5), 0, 6.283); fxg.fill(); }
    $('vig').style.opacity = .25 + k * .55;
  }

  // ---------- HUD ----------
  let hudT = 0;
  function place() { let p = 1; for (const a of AI) if (a.s > PL.s) p++; return p; }
  function hud(dt) {
    const kmh = Math.round(PL.v * 3.6);
    $('spd').textContent = kmh; $('spdBar').style.width = clamp(PL.v / 50, 0, 1) * 100 + '%';
    hudT -= dt; if (hudT > 0) return; hudT = .1;
    const Ln = S.line, prog = clamp((PL.s - Ln.start) / (Ln.finish - Ln.start), 0, 1);
    $('pos').innerHTML = place() + '<small>/' + (AI.length + 1) + '</small>';
    $('time').textContent = fmtT(Math.max(0, S.t));
    $('progI').style.width = prog * 100 + '%';
    $('progDots').innerHTML = AI.map((a) => `<i style="left:${clamp((a.s - Ln.start) / (Ln.finish - Ln.start), 0, 1) * 100}%;background:${a.col}"></i>`).join('');
    $('wx').textContent = S.wx ? (S.wx.base + (Math.abs(S.wx.wind) > .8 ? ' · Wind ' + (S.wx.wind > 0 ? '→' : '←') : '')) : '';
  }
  const fmtT = (t) => Math.floor(t / 60) + ':' + (t % 60).toFixed(2).padStart(5, '0');
  let toastT = 0; function toast(t) { const e = $('toast'); e.textContent = t; e.classList.add('on'); toastT = 2.2; }

  // ================= ABLAUF =================
  function startRace(t) {
    initAudio(); MU.on = true;
    loadTrack(t, false);
    S.state = 'count'; S.cd = 3.4; S.t = -3.4; S.lastBeep = 4;
    showOnly('hud'); $('crashScr').classList.add('hide'); $('crack').classList.add('hide'); $('flash').classList.add('hide'); $('finishScr').classList.add('hide');
    $('trackName').textContent = t.name; $('trackInfo').textContent = ER.GROUPS[t.group].ico + ' ' + ER.GROUPS[t.group].n + ' · ' + t.tod + ' · ' + t.weather + ' · ' + (t.len / 1000).toFixed(1) + ' km';
    $('touch').classList.toggle('hide', !isTouch);
  }
  function restart() { SAVE.stats.races++; persist(); startRace(S.track); }
  function finish() {
    S.state = 'finish'; const p = place(), t = S.t, tr = S.track;
    const medal = t <= tr.gold ? 'gold' : t <= tr.silver ? 'silber' : t <= tr.bronze ? 'bronze' : null;
    const coins = Math.round(tr.reward * [1, .75, .55, .4, .3, .2][p - 1] + (medal === 'gold' ? 60 : medal === 'silber' ? 35 : medal === 'bronze' ? 15 : 0));
    const xp = Math.round(40 + tr.diff * 25 * [1.5, 1.2, 1, .8, .6, .5][p - 1]);
    const lv0 = level();
    SAVE.coins += coins; SAVE.xp += xp; SAVE.stats.races++; if (p === 1) SAVE.stats.wins++; SAVE.stats.km += (tr.len / 1000);
    const b = SAVE.best[tr.id] || {}; const nb = !b.t || t < b.t; SAVE.best[tr.id] = { t: nb ? t : b.t, place: Math.min(p, b.place || 9), medal: medalBest(b.medal, medal) };
    persist(); SFX.finish();
    $('finPlace').textContent = p + '. Platz'; $('finPlace').className = 'p' + Math.min(p, 4);
    $('finTime').textContent = fmtT(t) + (nb ? '  · NEUE BESTZEIT' : '');
    $('finMedal').textContent = medal ? { gold: '🥇 Gold', silber: '🥈 Silber', bronze: '🥉 Bronze' }[medal] : 'Keine Medaille · Gold ab ' + fmtT(tr.gold);
    $('finRew').textContent = `+${coins} 🪙  ·  +${xp} XP  ·  Spitze ${Math.round(PL.maxV * 3.6)} km/h` + (level() > lv0 ? '  ·  LEVEL ' + level() + '!' : '');
    const nxt = ER.TRACKS[tr.i + 1];
    $('finNext').hidden = !(nxt && cupOpen(nxt.cup));
    setTimeout(() => { if (S.state === 'finish') $('finishScr').classList.remove('hide'); }, 1200);
  }
  const MED = { gold: 3, silber: 2, bronze: 1 };
  const medalBest = (a, b) => ((MED[a] || 0) >= (MED[b] || 0) ? a || null : b);
  function onKey(code) {
    if (code === 'Escape' || code === 'KeyP') { if (S.state === 'race' || S.state === 'count') pause(); else if (S.state === 'pause') resume(); }
    if (code === 'KeyR' && (S.state === 'race' || S.state === 'crash' || S.state === 'finish')) restart();
    if ((code === 'Enter' || code === 'Space') && S.state === 'crash' && PL.crash && PL.crash.auto !== undefined) restart();
  }
  function pause() { if (S.state !== 'race' && S.state !== 'count') return; S.prev = S.state; S.state = 'pause'; $('pauseScr').classList.remove('hide'); if (AC) AC.suspend(); }
  function resume() { if (S.state !== 'pause') return; S.state = S.prev; $('pauseScr').classList.add('hide'); if (AC) AC.resume(); last = performance.now(); }

  // ================= MENÜ-KAMERA =================
  let menuS = 0;
  function menuCam(dt) {
    if (!S.line) return;
    menuS += dt * 22; if (menuS > S.line.finish) menuS = S.line.start;
    const A = ER.at(S.line, menuS), p = ER.world(S.line, menuS, Math.sin(menuS / 60) * A.hw * .5, 2.2);
    camera.position.copy(p); const ah = ER.at(S.line, menuS + 10);
    camera.rotation.set(Math.atan(ah.g) * .8 - .08, A.h + Math.PI + Math.sin(menuS / 90) * .25, -A.bs * .5 + Math.sin(menuS / 40) * .05); camera.fov = 80; camera.updateProjectionMatrix();
    VM.visible = false; SKY.mesh.position.copy(camera.position);
    const arr = snowGeo.attributes.position.array; for (let i = 0; i < SNOWN; i++) { arr[i * 3 + 1] -= 1.5 * dt; if (arr[i * 3 + 1] < -15) arr[i * 3 + 1] += 30; } snowGeo.attributes.position.needsUpdate = true; snow.position.copy(camera.position);
    fxg.clearRect(0, 0, fx.width, fx.height);
  }

  // ================= HAUPTSCHLEIFE =================
  let last = performance.now();
  function loop(now) {
    requestAnimationFrame(loop);
    let dt = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now;
    if (S.state === 'pause') { draw(); return; }
    const inp = input();
    if (S.state === 'count') {
      S.cd -= dt; S.t += dt; const n = Math.ceil(S.cd);
      if (n !== S.lastBeep && n >= 0) { S.lastBeep = n; if (n > 0 && n <= 3) { SFX.beep(false); bigText(n); } }
      if (S.cd <= 0) { S.state = 'race'; S.t = 0; SFX.beep(true); bigText('LOS!'); }
      PL.v = 0; updateAI(dt); updateCamera(dt); hud(dt);
    } else if (S.state === 'race') {
      const sub = 3; for (let i = 0; i < sub && S.state === 'race'; i++) physics(dt / sub, inp);
      S.t += dt; updateAI(dt);
      if (S.state === 'race' && PL.s >= S.line.finish) finish();
      updateCamera(dt); hud(dt); updateWeather(dt);
      music(clamp(PL.v / 40, 0, 1));
    } else if (S.state === 'crash') {
      const sd = dt * (PL.crash.t < .25 ? .2 : PL.crash.t < 1.1 ? .4 : 1); updateCrash(sd); updateAI(sd); updateCamera(sd);
      if (AC) { windG.gain.setTargetAtTime(0, AC.currentTime, .2); scrapeG.gain.setTargetAtTime(0, AC.currentTime, .05); }
    } else if (S.state === 'finish') {
      physics(dt, { steer: 0, tuck: 0, brake: 1, jump: 0 }); PL.v = Math.max(0, PL.v - 8 * dt); updateAI(dt); updateCamera(dt); hud(dt); updateWeather(dt);
    } else { menuCam(dt); updateWeather(dt); if (AC) { windG.gain.setTargetAtTime(.04, AC.currentTime, .5); scrapeG.gain.setTargetAtTime(0, AC.currentTime, .1); } }
    if (toastT > 0) { toastT -= dt; if (toastT <= 0) $('toast').classList.remove('on'); }
    draw();
  }
  function bigText(t) { const e = $('big'); e.textContent = t; e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); }

  // ================= MENÜS =================
  const SCREENS = ['menu', 'cups', 'garage', 'profile', 'settings', 'hud'];
  function showOnly(id) { for (const s of SCREENS) $(s).classList.toggle('hide', s !== id); if (id !== 'hud') { $('touch').classList.add('hide'); $('finishScr').classList.add('hide'); $('crashScr').classList.add('hide'); $('pauseScr').classList.add('hide'); $('crack').classList.add('hide'); } updateTop(); }
  function updateTop() { $('topCoins').textContent = SAVE.coins.toLocaleString('de-DE'); $('topLvl').textContent = 'Level ' + level(); const lv = level(), a = (lv - 1) ** 2 * 120, b = lv ** 2 * 120; $('topXp').style.width = clamp((SAVE.xp - a) / (b - a), 0, 1) * 100 + '%'; $('top').classList.toggle('hide', S.state !== 'menu'); }
  function toMenu() { S.state = 'menu'; MU.on = false; clearRace(); loadTrack(ER.TRACKS[Math.floor(Math.random() * 8)], true); menuS = S.line.start; showOnly('menu'); }
  // Strecken-Auswahl
  let cupSel = 0;
  function renderCups() {
    const nav = $('cupNav'); nav.innerHTML = '';
    ER.CUPS.forEach((c) => { const open = cupOpen(c.i), done = c.tracks.filter((t) => SAVE.best[t.id]).length; const b = document.createElement('button'); b.className = 'cupB' + (c.i === cupSel ? ' on' : '') + (open ? '' : ' lock'); b.innerHTML = `<b>${ER.GROUPS[c.group].ico}</b><span>${c.n}</span><em>${open ? done + '/5' : '🔒'}</em>`; b.onclick = () => { cupSel = c.i; SFX.click(); renderCups(); }; nav.appendChild(b); });
    const c = ER.CUPS[cupSel], open = cupOpen(cupSel), list = $('trackList'); list.innerHTML = '';
    $('cupHead').textContent = c.n + (open ? '' : ' – gesperrt: 3 Podestplätze im vorigen Cup oder Level ' + (3 + cupSel * 2));
    c.tracks.forEach((t) => {
      const b = SAVE.best[t.id], el = document.createElement('button'); el.className = 'trk' + (open ? '' : ' lock');
      el.innerHTML = `<div class="tn">${t.name}</div><div class="tm">${'◆'.repeat(t.diff)}${'◇'.repeat(5 - t.diff)} · ${(t.len / 1000).toFixed(1)} km · ${t.tod} · ${t.weather}</div><div class="tb">${b ? (b.medal ? { gold: '🥇', silber: '🥈', bronze: '🥉' }[b.medal] + ' ' : '') + 'Bestzeit ' + fmtT(b.t) + ' · Platz ' + b.place : 'Gold: ' + fmtT(t.gold) + ' · ' + t.reward + ' 🪙'}</div>`;
      el.onclick = () => { if (!open) { SFX.click(); return; } startRace(t); };
      el.onmouseenter = () => { if (S.state === 'menu' && S.track !== t) { loadTrack(t, true); menuS = S.line.start + 20; } };
      list.appendChild(el);
    });
  }
  // Garage
  let famSel = null, baseSel = null;
  function statBar(n, v, max) { return `<div class="st"><span>${n}</span><i><b style="width:${clamp(v / max, 0, 1) * 100}%"></b></i></div>`; }
  function renderGarage() {
    const cur = ER.vehById(SAVE.sel); famSel = famSel || cur.fam; baseSel = baseSel || cur.base;
    $('famTabs').innerHTML = Object.entries(ER.FAM).map(([k, f]) => `<button class="tab${k === famSel ? ' on' : ''}" data-f="${k}">${f.ico} ${f.n}</button>`).join('');
    $('famTabs').querySelectorAll('button').forEach((b) => b.onclick = () => { famSel = b.dataset.f; baseSel = ER.VEH.find((v) => v.fam === famSel).base; SFX.click(); renderGarage(); });
    const bases = [...new Set(ER.VEH.filter((v) => v.fam === famSel).map((v) => v.base))];
    $('baseTabs').innerHTML = bases.map((b) => `<button class="tab sm${b === baseSel ? ' on' : ''}" data-b="${b}">${ER.VEH.find((v) => v.base === b).n.split(' ').slice(1, -1).join(' ')}</button>`).join('');
    $('baseTabs').querySelectorAll('button').forEach((b) => b.onclick = () => { baseSel = b.dataset.b; SFX.click(); renderGarage(); });
    const list = ER.VEH.filter((v) => v.base === baseSel && (!v.adv || SAVE.owned.includes(v.id))), lv = level();
    $('vehList').innerHTML = list.map((v) => { const own = SAVE.owned.includes(v.id), sel = SAVE.sel === v.id, lock = lv < v.lvl;
      return `<button class="veh${sel ? ' sel' : ''}${own ? ' own' : ''}${lock ? ' lock' : ''}" data-id="${v.id}"><div class="vn">${v.n}</div><div class="vt">${v.trait}</div>${statBar('Tempo', v.vmax, 55)}${statBar('Halt', v.grip, 1.5)}${statBar('Wendigkeit', v.turn, 1.8)}${statBar('Robust', v.hit + v.stab, 20)}${statBar('Luft', v.air, 1.3)}<div class="vp">${sel ? '✔ Ausgewählt' : own ? 'Auswählen' : lock ? '🔒 Level ' + v.lvl : v.price.toLocaleString('de-DE') + ' 🪙'}</div></button>`; }).join('');
    $('vehList').querySelectorAll('.veh').forEach((b) => b.onclick = () => { const v = ER.vehById(b.dataset.id);
      if (SAVE.owned.includes(v.id)) { SAVE.sel = v.id; persist(); SFX.click(); }
      else if (level() < v.lvl) toast('Erst ab Level ' + v.lvl);
      else if (SAVE.coins >= v.price) { SAVE.coins -= v.price; SAVE.owned.push(v.id); SAVE.sel = v.id; persist(); SFX.coin(); toast('Gekauft: ' + v.n); }
      else toast('Zu wenig Münzen'); renderGarage(); updateTop(); });
    // Farben
    const sw = (key, label) => `<div class="cRow"><span>${label}</span>${ER.COLORS.map((c) => `<button class="sw${SAVE.custom[key] === c ? ' on' : ''}" data-k="${key}" data-c="${c}" style="background:${c}"></button>`).join('')}</div>`;
    const wOwn = !!SAVE.walrusOwned, wOn = SAVE.custom.walrus === 'on';
    $('custom').innerHTML = sw('c1', 'Hauptfarbe') + sw('c2', 'Akzent') + sw('helm', 'Handschuhe & Helm') + `<div class="cRow"><span>🦭 Mini-Walross</span><button class="tab sm" id="bWal">${wOwn ? (wOn ? '✔ sitzt auf deinem Fahrzeug – abnehmen' : 'Draufsetzen') : 'Kaufen · 2500 🪙'}</button></div>`;
    $('bWal').onclick = () => { if (!SAVE.walrusOwned) { if (SAVE.coins < 2500) { toast('Zu wenig Münzen'); return; } SAVE.coins -= 2500; SAVE.walrusOwned = true; SAVE.custom.walrus = 'on'; SFX.coin(); toast('🦭 Das Mini-Walross fährt jetzt mit!'); } else { SAVE.custom.walrus = wOn ? 'off' : 'on'; SFX.click(); } persist(); updateTop(); renderGarage(); };
    $('custom').querySelectorAll('.sw').forEach((b) => b.onclick = () => { SAVE.custom[b.dataset.k] = b.dataset.c; persist(); SFX.click(); renderGarage(); });
    $('garInfo').textContent = `${SAVE.owned.length} von ${ER.VEH.length} Fahrzeugen in deiner Garage`;
  }
  function renderProfile() {
    const st = SAVE.stats, medals = { gold: 0, silber: 0, bronze: 0 }; for (const k in SAVE.best) if (SAVE.best[k].medal) medals[SAVE.best[k].medal]++;
    $('profBody').innerHTML = `<div class="pgrid"><div><b>${level()}</b><span>Level</span></div><div><b>${SAVE.xp}</b><span>XP</span></div><div><b>${st.races}</b><span>Rennen</span></div><div><b>${st.wins}</b><span>Siege</span></div><div><b>${st.crashes}</b><span>Crashs</span></div><div><b>${st.km.toFixed(1)}</b><span>km gefahren</span></div><div><b>${medals.gold}</b><span>🥇 Gold</span></div><div><b>${medals.silber}</b><span>🥈 Silber</span></div><div><b>${medals.bronze}</b><span>🥉 Bronze</span></div><div><b>${Object.keys(SAVE.best).length}/${ER.TRACKS.length}</b><span>Strecken</span></div></div>`;
  }
  function renderSettings() {
    const row = (k, n, min, max, step) => `<label class="set"><span>${n}</span><input type="range" min="${min}" max="${max}" step="${step}" value="${SAVE.set[k]}" data-k="${k}"></label>`;
    $('setBody').innerHTML = row('sens', 'Lenk-Empfindlichkeit', .5, 1.6, .05) + row('shake', 'Kamera-Wackeln', 0, 1.5, .05) + row('music', 'Musik', 0, 1, .05) + row('sfx', 'Effekte', 0, 1, .05) + `<label class="set"><span>Grafik</span><select data-k="quality"><option value="0"${SAVE.set.quality == 0 ? ' selected' : ''}>Schnell</option><option value="1"${SAVE.set.quality == 1 ? ' selected' : ''}>Schön</option></select></label>`;
    $('setBody').querySelectorAll('input,select').forEach((i) => i.oninput = i.onchange = () => { SAVE.set[i.dataset.k] = +i.value; persist(); if (musicBus) musicBus.gain.value = SAVE.set.music * .5; if (sfxBus) sfxBus.gain.value = SAVE.set.sfx; if (i.dataset.k === 'quality') { renderer.setPixelRatio(Math.min(devicePixelRatio || 1, SAVE.set.quality ? 1.6 : 1)); resize(); } });
  }
  $('bRace').onclick = () => { initAudio(); SFX.click(); const firstOpen = ER.CUPS.filter((c) => cupOpen(c.i)).pop(); cupSel = firstOpen ? firstOpen.i : 0; renderCups(); showOnly('cups'); };
  $('bQuick').onclick = () => { initAudio(); const open = ER.TRACKS.filter((t) => cupOpen(t.cup)); startRace(open[Math.floor(Math.random() * open.length)]); };
  $('bGarage').onclick = () => { initAudio(); SFX.click(); renderGarage(); showOnly('garage'); };
  $('bProfile').onclick = () => { SFX.click(); renderProfile(); showOnly('profile'); };
  $('bSettings').onclick = () => { SFX.click(); renderSettings(); showOnly('settings'); };
  document.querySelectorAll('[data-back]').forEach((b) => b.onclick = () => { SFX.click(); showOnly('menu'); });
  $('crashNow').onclick = restart; $('crashMenu').onclick = toMenu;
  $('finAgain').onclick = restart; $('finMenu').onclick = toMenu; $('finNext').onclick = () => startRace(ER.TRACKS[S.track.i + 1]);
  $('pRes').onclick = resume; $('pRestart').onclick = () => { $('pauseScr').classList.add('hide'); if (AC) AC.resume(); restart(); }; $('pMenu').onclick = () => { if (AC) AC.resume(); toMenu(); };
  $('tPause').onclick = () => (S.state === 'pause' ? resume() : pause());
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

  window.EISR = { getCoins: () => SAVE.coins, addCoins: (n) => { SAVE.coins += n; persist(); updateTop(); }, owns: (id) => SAVE.owned.includes(id), grant: (id) => { if (!SAVE.owned.includes(id)) SAVE.owned.push(id); persist(); }, equip: (id) => { if (SAVE.owned.includes(id)) { SAVE.sel = id; persist(); } }, equipped: () => SAVE.sel, pause: () => { if (S.state === 'race' || S.state === 'count') pause(); }, resume: () => {}, menu: $('menu') };
  resize(); toMenu();
  requestAnimationFrame(loop);
  if (/debug/.test(location.search)) window.ERD = { S, PL, AI, startRace, loadTrack, crash, finish, physics, input, place, SAVE, loop, updateCamera, hud };
})();
