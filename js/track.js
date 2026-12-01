'use strict';
// EISRAUSCH – Streckenbau: aus den Streckendaten wird eine 3D-Piste erzeugt.
// Koordinaten: s = Meter entlang der Piste, d = seitlicher Abstand (rechts positiv).
(function () {
  const ER = window.ER, T = THREE;
  const DS = 2, START = 40, RUNOUT = 120;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  ER.DS = DS;

  // ---------- Texturen ----------
  function ctex(w, h, draw, rx, ry) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; if (rx) t.repeat.set(rx, ry); t.anisotropy = 4; return t; }
  const TEX = ER.TEX = {};
  TEX.snow = ctex(256, 256, (g, w, h) => { g.fillStyle = '#f4f8ff'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { const v = 225 + Math.random() * 30 | 0; g.fillStyle = `rgba(${v - 12},${v - 4},${v + 10},${Math.random() * .35})`; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 2); }
    g.strokeStyle = 'rgba(170,190,220,.25)'; g.lineWidth = 1.5; for (let i = 0; i < 26; i++) { g.beginPath(); const x = Math.random() * w; g.moveTo(x, 0); g.bezierCurveTo(x + 20, h * .3, x - 20, h * .6, x + (Math.random() - .5) * 30, h); g.stroke(); }
    for (let i = 0; i < 160; i++) { g.fillStyle = 'rgba(255,255,255,.95)'; g.fillRect(Math.random() * w, Math.random() * h, 1, 1); } });
  TEX.bark = ctex(64, 64, (g) => { g.fillStyle = '#4a3624'; g.fillRect(0, 0, 64, 64); for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(Math.random() * 64, 0, 2, 64); } });
  TEX.win = ctex(64, 128, (g) => { g.fillStyle = '#2a2e38'; g.fillRect(0, 0, 64, 128); for (let y = 6; y < 128; y += 16) for (let x = 6; x < 64; x += 14) { const on = Math.random() < .45; g.fillStyle = on ? (Math.random() < .5 ? '#ffd890' : '#fff0c8') : '#151820'; g.fillRect(x, y, 8, 10); } });
  TEX.check = ctex(64, 16, (g) => { for (let x = 0; x < 16; x++) for (let y = 0; y < 4; y++) { g.fillStyle = (x + y) % 2 ? '#111' : '#fff'; g.fillRect(x * 4, y * 4, 4, 4); } });

  // ---------- Mittellinie erzeugen ----------
  ER.buildLine = function (t) {
    const r = ER.rng(t.seed);
    const L = t.len + START + RUNOUT, N = Math.ceil(L / DS) + 1;
    const k = new Float32Array(N), g = new Float32Array(N), hw = new Float32Array(N), bs = new Float32Array(N);
    const fr = [0, 0, 0].map(() => ({ f: (Math.PI * 2) / (120 + r() * 330), p: r() * 6.28, a: .4 + r() * .6 }));
    const events = [];
    for (let s = START + 60; s < t.len; s += 90 + r() * 220) if (r() < .55 * t.curvy) events.push({ s, len: 30 + r() * 50, a: (r() < .5 ? -1 : 1) * (.018 + r() * .03) * (t.group === 'alpin' ? 1.3 : 1) });
    const slopeW = [r() * 6.28, (Math.PI * 2) / (300 + r() * 400)];
    const jumps = [];
    for (let j = 0; j < t.jumps; j++) { const s = START + 120 + (j + .2 + r() * .6) * (t.len - 200) / Math.max(1, t.jumps); jumps.push({ s, h: .03 + r() * .06 + t.diff * .01, land: 30 + (11 + t.slope * 75) * (1.6 + r() * .5), ls: .32 + r() * .1 + t.diff * .015 }); }
    const stairs = [];
    if (t.group === 'stadt') for (let j = 0; j < 3 + t.diff; j++) stairs.push(START + 100 + r() * (t.len - 200));
    for (let i = 0; i < N; i++) {
      const s = i * DS;
      let kk = 0;
      if (s > START && s < t.len + START) { for (const f of fr) kk += Math.sin(s * f.f + f.p) * f.a; kk *= .011 * t.curvy; for (const e of events) { const u = (s - e.s) / e.len; if (u > 0 && u < 1) kk += e.a * Math.sin(u * Math.PI); } }
      const w0 = t.width / 2 * (1 + .18 * Math.sin(s / 95 + fr[0].p));
      kk = clamp(kk, -1 / (w0 * 2.2), 1 / (w0 * 2.2));
      k[i] = kk; hw[i] = w0;
      // Gefälle: Start fast flach, dann Strecke, am Ende Auslauf
      let sl = s < START ? .04 + (s / START) * (t.slope - .04) : s > t.len + START ? Math.max(-.02, t.slope * (1 - (s - t.len - START) / 40)) : t.slope * (1 + .4 * Math.sin(s * slopeW[1] + slopeW[0]));
      let dy = -sl;
      for (const j of jumps) { const u = s - j.s; if (u > -14 && u <= 0) dy += (j.h + sl) * (1 + u / 14) ** 2; else if (u > 0 && u < j.land) dy -= j.ls * Math.min(1, u / 5); else if (u >= j.land && u < j.land + 30) dy -= j.ls * (1 - (u - j.land) / 30); }
      for (const st of stairs) { const u = s - st; if (u > 0 && u < 24) dy += (u % 3 < 1.5 ? .35 : -.45); }
      g[i] = dy; bs[i] = clamp(kk * 13, -.32, .32);
    }
    // weich machen
    for (let it = 0; it < 2; it++) for (let i = 1; i < N - 1; i++) bs[i] = (bs[i - 1] + bs[i] * 2 + bs[i + 1]) / 4;
    const x = new Float32Array(N), y = new Float32Array(N), z = new Float32Array(N), h = new Float32Array(N);
    let hh = 0, px = 0, py = 0, pz = 0;
    for (let i = 0; i < N; i++) { x[i] = px; y[i] = py; z[i] = pz; h[i] = hh; hh += k[i] * DS; px += Math.sin(hh) * DS; pz += Math.cos(hh) * DS; py += g[i] * DS; }
    // Seiten: Wandtypen pro Abschnitt
    const wl = new Uint8Array(N), wr = new Uint8Array(N), sf = new Uint8Array(N);
    const WT = { schnee: 0, klippe: 1, baeume: 2, haus: 3, eiswand: 4 };
    let a = WT[t.walls[0]], b = a, sur = 0;
    for (let i = 0; i < N; i++) {
      if (i % 60 === 0) { a = WT[t.walls[Math.floor(r() * t.walls.length)]]; b = WT[t.walls[Math.floor(r() * t.walls.length)]]; if (a === 1 && b === 1) b = 0; if (i * DS < START + 40) a = b = (t.walls[0] === 'klippe' ? 0 : WT[t.walls[0]]); }
      if (i % 30 === 0) sur = t.surf.length > 1 && r() < .35 ? 1 + Math.floor(r() * (t.surf.length - 1)) : 0;
      const nearJ = jumps.some((j) => i * DS > j.s - 30 && i * DS < j.s + j.land + 40);
      wl[i] = nearJ && a === 1 ? 0 : a; wr[i] = nearJ && b === 1 ? 0 : b; sf[i] = ['schnee', 'eis', 'pulver', 'matsch', 'kristall'].indexOf(t.surf[sur]);
    }
    // Hindernisse
    const obst = [], rr = ER.rng(t.seed + 7);
    const nO = Math.round(t.len / 100 * t.obst * 2.2);
    for (let n = 0; n < nO; n++) {
      const s = START + 70 + rr() * (t.len - 120); const i = Math.round(s / DS);
      if (jumps.some((j) => s > j.s - 18 && s < j.s + j.land + 30)) continue;
      const w = hw[i] - 1.2; obst.push({ s, d: (rr() * 2 - 1) * w, r: .55 + rr() * .5, kind: t.group });
    }
    obst.sort((p, q) => p.s - q.s);
    return { t, N, L, x, y, z, h, k, g, hw, bs, wl, wr, sf, jumps, obst, stairs, finish: t.len + START, start: 6 };
  };

  // Position auf der Linie (interpoliert)
  ER.at = function (Ln, s) {
    const f = clamp(s / DS, 0, Ln.N - 1.001), i = Math.floor(f), u = f - i, j = i + 1;
    return { x: Ln.x[i] + (Ln.x[j] - Ln.x[i]) * u, y: Ln.y[i] + (Ln.y[j] - Ln.y[i]) * u, z: Ln.z[i] + (Ln.z[j] - Ln.z[i]) * u, h: Ln.h[i] + (Ln.h[j] - Ln.h[i]) * u, k: Ln.k[i], hw: Ln.hw[i] + (Ln.hw[j] - Ln.hw[i]) * u, bs: Ln.bs[i] + (Ln.bs[j] - Ln.bs[i]) * u, g: Ln.g[i] + (Ln.g[j] - Ln.g[i]) * u, wl: Ln.wl[i], wr: Ln.wr[i], sf: Ln.sf[i], i };
  };
  // Weltpunkt aus (s, d, Höhe über Oberfläche)
  ER.world = function (Ln, s, d, up, out) {
    const a = ER.at(Ln, s), rx = -Math.cos(a.h), rz = Math.sin(a.h);
    out = out || new T.Vector3();
    return out.set(a.x + rx * d, a.y + d * a.bs + (up || 0), a.z + rz * d);
  };
  ER.surfY = (Ln, s, d) => { const a = ER.at(Ln, s); return a.y + d * a.bs; };

  // zerklüfteter Berg mit Schneekappe (facettiert)
  const MG = {};
  ER.mountainGeo = function (spec) {
    const key = spec || 'n'; if (MG[key]) return MG[key];
    const R = ER.rng(77), SEG = 11, RINGS = 5, pos = [], col = [];
    const rock = spec === 'vulkan' ? [.25, .14, .12] : spec === 'mond' ? [.45, .45, .47] : [.42, .5, .62], snowC = spec === 'vulkan' ? [.3, .2, .18] : spec === 'mond' ? [.7, .7, .72] : [.96, .98, 1];
    const pt = []; for (let r = 0; r <= RINGS; r++) { const row = []; const h = r / RINGS; for (let i = 0; i < SEG; i++) { const a = i / SEG * 6.283 + (r % 2) * .2, rad = r === RINGS ? 0 : (1 - h) * (.75 + R() * .5); row.push([Math.cos(a) * rad, h - .5 + (r && r < RINGS ? (R() - .5) * .08 : 0), Math.sin(a) * rad]); } pt.push(row); }
    const tri = (a, b, c) => { const yc = (a[1] + b[1] + c[1]) / 3 + .5; const sn = yc > .55 + (R() - .5) * .15; const cl = sn ? snowC : rock.map((v) => v * (.85 + R() * .3)); for (const p of [a, b, c]) { pos.push(p[0], p[1], p[2]); col.push(cl[0], cl[1], cl[2]); } };
    for (let r = 0; r < RINGS; r++) for (let i = 0; i < SEG; i++) { const j = (i + 1) % SEG, a = pt[r][i], b = pt[r][j], c = pt[r + 1][i], d = pt[r + 1][j]; tri(a, c, b); if (r < RINGS - 1) tri(b, c, d); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
    return (MG[key] = g);
  };

  // ---------- Mesh bauen ----------
  const SURF_COL = [[1, 1, 1], [.72, .88, 1.08], [1.02, 1.02, 1.04], [.78, .74, .7], [.8, .95, 1.15]];
  ER.buildTrack = function (Ln, scene) {
    const t = Ln.t, grp = new T.Group();
    const spec = t.special;
    // Querschnitt: Bande (weich), Klippe (fällt ab), Bäume/Haus (niedriger Rand)
    const prof = (type, side) => {
      if (type === 1) return [[1.0, -.3], [4, -6], [9, -26]];
      if (type === 4) return [[.8, .6], [1.6, 3], [2.4, 7]];
      if (type === 3) return [[.6, .25], [1.4, .3], [4, .35]];
      if (type === 2) return [[1.2, .7], [3.5, 1.4], [9, 2.2]];
      return [[1.2, .8], [3, 2.6], [7, 4.6]];
    };
    const LAT = 8, SIDE = 3, COLS = LAT + 1 + SIDE * 2;
    const pos = new Float32Array(Ln.N * COLS * 3), col = new Float32Array(Ln.N * COLS * 3), uv = new Float32Array(Ln.N * COLS * 2);
    for (let i = 0; i < Ln.N; i++) {
      const h = Ln.h[i], rx = -Math.cos(h), rz = Math.sin(h), w = Ln.hw[i], b = Ln.bs[i];
      const pl = prof(Ln.wl[i]), pr = prof(Ln.wr[i]);
      const pts = [];
      for (let q = SIDE - 1; q >= 0; q--) pts.push([-w - pl[q][0], pl[q][1] + (-w) * b, 1]);
      for (let q = 0; q <= LAT; q++) { const d = -w + (2 * w * q) / LAT; pts.push([d, d * b, 0]); }
      for (let q = 0; q < SIDE; q++) pts.push([w + pr[q][0], pr[q][1] + w * b, 1]);
      const sc = SURF_COL[Math.max(0, Ln.sf[i])];
      pts.forEach((p, c) => {
        const o = (i * COLS + c) * 3;
        pos[o] = Ln.x[i] + rx * p[0]; pos[o + 1] = Ln.y[i] + p[1]; pos[o + 2] = Ln.z[i] + rz * p[0];
        const edge = p[2] ? .86 + (c % 2) * .05 : 1 - Math.abs(p[0] / w) * .06, cl = spec === 'mond' ? [.72, .72, .74] : spec === 'vulkan' && p[2] ? [.55, .45, .45] : p[2] ? [1, 1, 1] : sc;
        col[o] = cl[0] * edge; col[o + 1] = cl[1] * edge; col[o + 2] = cl[2] * edge;
        uv[(i * COLS + c) * 2] = p[0] / 6; uv[(i * COLS + c) * 2 + 1] = i * DS / 6;
      });
    }
    const idx = [];
    for (let i = 0; i < Ln.N - 1; i++) for (let c = 0; c < COLS - 1; c++) { const a = i * COLS + c, b2 = a + COLS; idx.push(a, b2, a + 1, a + 1, b2, b2 + 1); }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('color', new T.BufferAttribute(col, 3)); geo.setAttribute('uv', new T.BufferAttribute(uv, 2));
    geo.setIndex(idx); geo.computeVertexNormals();
    const mat = new T.MeshLambertMaterial({ map: TEX.snow, color: 0xdfe8f4, vertexColors: true, side: T.DoubleSide });
    const mesh = new T.Mesh(geo, mat); grp.add(mesh);

    const rnd = ER.rng(t.seed + 3);
    const inst = (geo2, mat2, list) => { if (!list.length) return null; const m = new T.InstancedMesh(geo2, mat2, list.length), M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(); list.forEach((p, n) => { E.set(p.rx || 0, p.ry || 0, p.rz || 0); Q.setFromEuler(E); M.compose(new T.Vector3(p.x, p.y, p.z), Q, new T.Vector3(p.sx, p.sy, p.sz)); m.setMatrixAt(n, M); if (p.c && m.setColorAt) m.setColorAt(n, new T.Color(p.c)); }); grp.add(m); return m; };
    const trees = [], caps = [], trunks = [], rocks = [], houses = [], poles = [], flags = [], crystals = [], lamps = [];
    const side = (i, sgn, d0, d1) => { const h = Ln.h[i], rx = -Math.cos(h), rz = Math.sin(h), d = sgn * (Ln.hw[i] + d0 + rnd() * (d1 - d0)); return { x: Ln.x[i] + rx * d, z: Ln.z[i] + rz * d, y: Ln.y[i] + (sgn < 0 ? prof(Ln.wl[i])[1][1] : prof(Ln.wr[i])[1][1]) * Math.min(1, (Math.abs(d) - Ln.hw[i]) / 3) + d * Ln.bs[i] * .3, h }; };
    const tree = (p, s) => { const ry = rnd() * 6.28, sq = .9 + rnd() * .2; for (let k = 0; k < 3; k++) { const r = (1.25 - k * .32) * s, hh = (1.7 - k * .25) * s, y = p.y + (.9 + k * 1.05) * s; trees.push({ x: p.x, y: y + hh / 2, z: p.z, sx: r * sq, sy: hh, sz: r, ry }); caps.push({ x: p.x, y: y + hh * .62, z: p.z, sx: r * .78 * sq, sy: hh * .55, sz: r * .78, ry }); } trunks.push({ x: p.x, y: p.y + .3 * s, z: p.z, sx: .2 * s, sy: 1.4 * s, sz: .2 * s }); };
    for (let i = 4; i < Ln.N - 2; i += 2) {
      for (const sgn of [-1, 1]) {
        const wt = sgn < 0 ? Ln.wl[i] : Ln.wr[i];
        if (wt === 2) { if (rnd() < .7) tree(side(i, sgn, 1.6, 5), .8 + rnd() * .7); if (rnd() < .5) tree(side(i, sgn, 6, 30), 1 + rnd()); }
        else if (wt === 0 || wt === 4) { if (t.group !== 'stadt' && spec !== 'mond' && spec !== 'hoehle' && rnd() < .14) tree(side(i, sgn, 8, 40), 1 + rnd() * 1.2); if (rnd() < .06) { const p = side(i, sgn, 4, 20); rocks.push({ x: p.x, y: p.y, z: p.z, sx: 1 + rnd() * 3, sy: .8 + rnd() * 2, sz: 1 + rnd() * 3, ry: rnd() * 6 }); } }
        else if (wt === 3 && i % 6 === 0) { const p = side(i, sgn, 3.5, 6), hgt = 6 + rnd() * 14, wd = 7 + rnd() * 5; houses.push({ x: p.x, y: p.y + hgt / 2 - .5, z: p.z, sx: wd, sy: hgt, sz: 8, ry: Ln.h[i], c: [0x8a7a6a, 0x6a6e78, 0x9a6a5a, 0x5a6a7a, 0xb0a090][Math.floor(rnd() * 5)] }); if (i % 18 === 0) { const q = side(i, sgn, 1.2, 1.3); lamps.push({ x: q.x, y: q.y + 2.2, z: q.z, sx: .12, sy: 4.4, sz: .12 }); } }
        else if (wt === 1 && i % 5 === 0) { const p = side(i, sgn, .6, .7); poles.push({ x: p.x, y: p.y + .6, z: p.z, sx: .08, sy: 1.4, sz: .08 }); }
        if (spec === 'kristall' && rnd() < .1) { const p = side(i, sgn, 1.5, 12); crystals.push({ x: p.x, y: p.y + 1, z: p.z, sx: .6 + rnd(), sy: 2 + rnd() * 4, sz: .6 + rnd(), rx: (rnd() - .5) * .6, rz: (rnd() - .5) * .6 }); }
      }
      // Slalom-Fahnen am Rand: zeigen die Geschwindigkeit
      if (i % 14 === 0 && Ln.wl[i] !== 1) { const p = side(i, -1, .15, .2); flags.push({ x: p.x, y: p.y + .9, z: p.z, sx: .5, sy: .45, sz: .03, ry: Ln.h[i] + Math.PI / 2, c: (i / 14) % 2 ? 0xff2a2a : 0x2a6aff }); }
      if (i % 14 === 7 && Ln.wr[i] !== 1) { const p = side(i, 1, .15, .2); flags.push({ x: p.x, y: p.y + .9, z: p.z, sx: .5, sy: .45, sz: .03, ry: Ln.h[i] + Math.PI / 2, c: (i / 14) % 2 ? 0x2a6aff : 0xff2a2a }); }
    }
    const lam = (o) => new T.MeshLambertMaterial(o);
    inst(new T.DodecahedronGeometry(.6, 0), lam({ color: spec === 'vulkan' ? 0x2a1a18 : 0x7a7e88 }), rocks);
    if (houses.length) { const hm = new T.MeshLambertMaterial({ map: TEX.win, emissive: 0x332a18, emissiveMap: TEX.win }); TEX.win.repeat.set(2, 2); inst(new T.BoxGeometry(1, 1, 1), hm, houses); inst(new T.ConeGeometry(.75, .35, 4), lam({ color: 0xeef3ff }), houses.map((p) => ({ x: p.x, y: p.y + p.sy / 2 + p.sx * .15, z: p.z, sx: p.sx * 1.05, sy: p.sx * .9, sz: 11, ry: p.ry + Math.PI / 4 }))); }
    inst(new T.CylinderGeometry(1, 1, 1, 5), lam({ color: 0xff7a1a }), poles);
    inst(new T.BoxGeometry(1, 1, 1), lam({ color: 0xffffff }), flags);
    inst(new T.CylinderGeometry(1, 1, 1, 5), lam({ color: 0x30343c }), lamps);
    if (lamps.length) inst(new T.SphereGeometry(.35, 8, 6), new T.MeshBasicMaterial({ color: 0xffe0a0 }), lamps.map((p) => ({ x: p.x, y: p.y + 2.3, z: p.z, sx: 1, sy: 1, sz: 1 })));
    if (crystals.length) inst(new T.OctahedronGeometry(1, 0), new T.MeshLambertMaterial({ color: 0x80e8ff, emissive: 0x1a6a9a, transparent: true, opacity: .85 }), crystals);
    // Hindernisse sichtbar machen
    const ob = { tree: [], rock: [], box: [], ice: [] };
    for (const o of Ln.obst) { const p = ER.world(Ln, o.s, o.d, 0); const a = { x: p.x, y: p.y, z: p.z, sx: o.r, sy: o.r, sz: o.r, ry: o.s };
      if (o.kind === 'wald') { ob.tree.push(a); } else if (o.kind === 'stadt') ob.box.push(Object.assign(a, { y: p.y + o.r * .6, sx: o.r * 1.6, sy: o.r * 1.2, sz: o.r * 1.6, c: [0xc03020, 0x2050c0, 0xd0a020, 0x40a050][Math.floor(o.s) % 4] })); else if (o.kind === 'spezial') ob.ice.push(Object.assign(a, { y: p.y + o.r, sy: o.r * 2.4 })); else ob.rock.push(Object.assign(a, { y: p.y + o.r * .3 })); }
    ob.tree.forEach((a) => tree({ x: a.x, y: a.y, z: a.z }, a.sx * 1.1));
    inst(new T.DodecahedronGeometry(1, 0), lam({ color: 0x6a6e76 }), ob.rock);
    inst(new T.BoxGeometry(1, 1, 1), lam({ color: 0xffffff }), ob.box);
    inst(new T.OctahedronGeometry(1, 0), new T.MeshLambertMaterial({ color: 0x9ae8ff, emissive: 0x1a5a8a }), ob.ice);
    // Baum-Hindernisse nachträglich ergänzen (tree() hat in die Listen geschrieben)
    inst(new T.ConeGeometry(1, 1, 9), lam({ color: spec === 'vulkan' ? 0x2a2420 : 0x24563a }), trees);
    inst(new T.ConeGeometry(1, 1, 9), lam({ color: 0xf6f9ff }), caps);
    inst(new T.CylinderGeometry(1, 1, 1, 6), lam({ color: 0x4a3624 }), trunks);
    // Sprungschanzen: orange Kante
    for (const j of Ln.jumps) { const a = ER.at(Ln, j.s), p = ER.world(Ln, j.s, 0, .05); const m = new T.Mesh(new T.BoxGeometry(a.hw * 2, .08, .5), new T.MeshBasicMaterial({ color: 0xff8a1a })); m.position.copy(p); m.rotation.y = a.h; grp.add(m); }
    // Start- und Zielbogen
    const arch = (s, txt, c) => { const a = ER.at(Ln, s), w = a.hw + 1.5, g2 = new T.Group(); const pm = new T.MeshLambertMaterial({ color: 0x20242c });
      for (const sg of [-1, 1]) { const p = new T.Mesh(new T.BoxGeometry(.4, 6, .4), pm); p.position.set(sg * w, 3, 0); g2.add(p); }
      const cv = document.createElement('canvas'); cv.width = 512; cv.height = 64; const gx = cv.getContext('2d'); gx.fillStyle = c; gx.fillRect(0, 0, 512, 64); gx.fillStyle = '#fff'; gx.font = 'bold 44px Rajdhani, Arial'; gx.textAlign = 'center'; gx.textBaseline = 'middle'; gx.fillText(txt, 256, 34);
      const ban = new T.Mesh(new T.BoxGeometry(w * 2 + .4, 1.2, .2), [pm, pm, pm, pm, new T.MeshBasicMaterial({ map: new T.CanvasTexture(cv) }), new T.MeshBasicMaterial({ map: new T.CanvasTexture(cv) })]); ban.position.y = 6; g2.add(ban);
      g2.position.set(a.x, a.y, a.z); g2.rotation.y = a.h; grp.add(g2); };
    arch(Ln.start + 26, 'START · ' + t.name.toUpperCase(), '#1a6aff'); arch(Ln.finish, 'ZIEL', '#ff2a4a');
    { const a = ER.at(Ln, Ln.finish), m = new T.Mesh(new T.PlaneGeometry(a.hw * 2, 1.2), new T.MeshBasicMaterial({ map: TEX.check })); TEX.check.repeat.set(a.hw, 1); m.rotation.x = -Math.PI / 2; m.rotation.z = a.h; const p = ER.world(Ln, Ln.finish, 0, .04); m.position.copy(p); grp.add(m); }
    // Höhlendecke
    if (spec === 'hoehle') {
      const cp = [], ci = [], CC = 9;
      for (let i = 0; i < Ln.N; i += 1) { const h = Ln.h[i], rx = -Math.cos(h), rz = Math.sin(h), w = Ln.hw[i] + 2.6; for (let c = 0; c < CC; c++) { const a = Math.PI * c / (CC - 1), d = -Math.cos(a) * w, hy = Math.sin(a) * 8 + 1; cp.push(Ln.x[i] + rx * d, Ln.y[i] + hy + d * Ln.bs[i], Ln.z[i] + rz * d); } }
      for (let i = 0; i < Ln.N - 1; i++) for (let c = 0; c < CC - 1; c++) { const a = i * CC + c, b2 = a + CC; ci.push(a, a + 1, b2, a + 1, b2 + 1, b2); }
      const g3 = new T.BufferGeometry(); g3.setAttribute('position', new T.Float32BufferAttribute(cp, 3)); g3.setIndex(ci); g3.computeVertexNormals();
      grp.add(new T.Mesh(g3, new T.MeshLambertMaterial({ color: 0x6ab0d8, emissive: 0x0a2a4a, side: T.DoubleSide })));
    }
    // Ferne Berge
    if (spec !== 'hoehle' && t.group !== 'stadt') {
      const mm = [], R = ER.rng(t.seed + 11), cx = (Ln.x[0] + Ln.x[Ln.N - 1]) / 2, cz = (Ln.z[0] + Ln.z[Ln.N - 1]) / 2, cy = (Ln.y[0] + Ln.y[Ln.N - 1]) / 2;
      for (let n = 0; n < 26; n++) { const a = R() * 6.28, d = 700 + R() * 700, hgt = 200 + R() * 500; mm.push({ x: cx + Math.sin(a) * d, y: cy + hgt / 2 - 120, z: cz + Math.cos(a) * d, sx: 250 + R() * 300, sy: hgt, sz: 250 + R() * 300 }); }
      inst(ER.mountainGeo(spec), new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), mm.map((m) => Object.assign(m, { ry: R() * 6.28 })));
    }
    scene.add(grp);
    return grp;
  };
})();
