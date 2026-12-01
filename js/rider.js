'use strict';
// EISRAUSCH – Fahrer & Fahrzeuge: Ego-Körper (Arme, Beine, Handschuhe), Gegner-Figuren, Ragdoll beim Sturz,
// Schneespray, Kufenspuren, Himmel. Lokales Fahrzeug-System: x rechts, y oben, vorne = -z.
(function () {
  const ER = window.ER, T = THREE;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
  const std = (c, r, m) => new T.MeshStandardMaterial({ color: c, roughness: r == null ? .75 : r, metalness: m || 0 });
  const V3 = (x, y, z) => new T.Vector3(x, y, z);

  // ---------- Texturen ----------
  function ctex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; return t; }
  const WOOD = ctex(128, 32, (g, w, h) => { g.fillStyle = '#a9713c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 30; i++) { g.strokeStyle = `rgba(${70 + Math.random() * 40},${40 + Math.random() * 20},15,${.25 + Math.random() * .3})`; g.lineWidth = .6 + Math.random() * 1.4; g.beginPath(); const y = Math.random() * h; g.moveTo(0, y); g.bezierCurveTo(w * .3, y + (Math.random() - .5) * 6, w * .7, y + (Math.random() - .5) * 6, w, y); g.stroke(); } g.fillStyle = 'rgba(255,230,180,.12)'; g.fillRect(0, 0, w, 4); });
  const KNIT = ctex(32, 32, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,.18)'; for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 4) { g.beginPath(); g.ellipse(x + 2, y + 2, 1.2, 1.8, (x / 4) % 2 ? .5 : -.5, 0, 6.3); g.fill(); } });
  const DOT = ctex(64, 64, (g, w, h) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.45, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); });

  // ---------- Glied zwischen zwei Punkten ----------
  const UP = V3(0, 1, 0), tq = new T.Quaternion(), tv = new T.Vector3();
  function limb(parent, r0, r1, mat, seg) {
    const m = new T.Mesh(new T.CylinderGeometry(r1, r0, 1, seg || 10, 1), mat); parent.add(m);
    const capA = new T.Mesh(new T.SphereGeometry(r0, 10, 8), mat), capB = new T.Mesh(new T.SphereGeometry(r1, 10, 8), mat); parent.add(capA); parent.add(capB);
    m.set = (a, b) => { tv.subVectors(b, a); const L = Math.max(.001, tv.length()); m.position.copy(a).addScaledVector(tv, .5); m.scale.set(1, L, 1); tq.setFromUnitVectors(UP, tv.multiplyScalar(1 / L)); m.quaternion.copy(tq); capA.position.copy(a); capB.position.copy(b); };
    m.vis = (v) => { m.visible = capA.visible = capB.visible = v; };
    return m;
  }
  // 2-Knochen-IK: Gelenk zwischen a und Ziel b, gebeugt Richtung pole
  const ikT = new T.Vector3(), ikP = new T.Vector3();
  function ik(a, b, l1, l2, pole, out) {
    ikT.subVectors(b, a); let d = ikT.length(); d = clamp(d, .01, l1 + l2 - .001); ikT.normalize();
    const x = (d * d + l1 * l1 - l2 * l2) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    ikP.copy(pole).addScaledVector(ikT, -pole.dot(ikT)).normalize();
    return out.copy(a).addScaledVector(ikT, x).addScaledVector(ikP, h);
  }
  function mitten(parent, mat, side) {
    const g = new T.Group(); parent.add(g);
    const palm = new T.Mesh(new T.SphereGeometry(.05, 12, 10), mat); palm.scale.set(1.05, .8, 1.45); g.add(palm);
    const th = new T.Mesh(new T.SphereGeometry(.022, 8, 6), mat); th.scale.set(1, 1, 1.7); th.position.set(-side * .045, .012, -.02); th.rotation.y = side * .5; g.add(th);
    const cuff = new T.Mesh(new T.CylinderGeometry(.052, .056, .06, 12), mat); cuff.rotation.x = Math.PI / 2; cuff.position.z = .07; g.add(cuff);
    return g;
  }
  function boot(parent, mat, sole) {
    const g = new T.Group(); parent.add(g);
    const b = new T.Mesh(new T.CylinderGeometry(.05, .055, .14, 12), mat); b.position.set(0, .08, .02); g.add(b);
    const toe = new T.Mesh(new T.SphereGeometry(.055, 12, 10), mat); toe.scale.set(1, .75, 1.6); toe.position.set(0, .04, -.06); g.add(toe);
    const fur = new T.Mesh(new T.TorusGeometry(.052, .018, 6, 14), std(0xeee6d8, 1)); fur.rotation.x = Math.PI / 2; fur.position.set(0, .15, .02); g.add(fur);
    const s = new T.Mesh(new T.BoxGeometry(.1, .02, .22), sole); s.position.set(0, .006, -.03); g.add(s);
    return g;
  }

  // ---------- Mini-Plüsch-Walross (Zubehör) ----------
  ER.miniWalrus = function () {
    const g = new T.Group(), fur = std(0x9a7454, .95), light = std(0xc8a888, .95), tusk = std(0xfff8ec, .5), eye = std(0x111111, .3), pink = std(0xff8ab0, .8);
    const b = new T.Mesh(new T.SphereGeometry(.12, 14, 10), fur); b.scale.set(1, .85, 1.3); b.position.y = .1; g.add(b);
    const h = new T.Mesh(new T.SphereGeometry(.085, 14, 10), fur); h.position.set(0, .19, .1); g.add(h);
    const sn = new T.Mesh(new T.SphereGeometry(.05, 10, 8), light); sn.scale.set(1.3, .8, .9); sn.position.set(0, .165, .17); g.add(sn);
    for (const s2 of [-1, 1]) { const e = new T.Mesh(new T.SphereGeometry(.013, 6, 4), eye); e.position.set(s2 * .035, .215, .17); g.add(e); const t2 = new T.Mesh(new T.ConeGeometry(.009, .07, 6), tusk); t2.rotation.x = Math.PI; t2.position.set(s2 * .02, .12, .2); g.add(t2); const ch = new T.Mesh(new T.SphereGeometry(.014, 6, 4), pink); ch.position.set(s2 * .06, .18, .15); g.add(ch); const fl = new T.Mesh(new T.SphereGeometry(.05, 8, 6), fur); fl.scale.set(1.4, .3, .7); fl.position.set(s2 * .12, .04, .05); g.add(fl); }
    const bow = new T.Mesh(new T.TorusGeometry(.025, .01, 6, 10), pink); bow.position.set(0, .27, .08); g.add(bow);
    return g;
  };

  // ---------- Fahrzeug (Welt/AI/Ego) ----------
  ER.makeVehicle = function (v, c1, c2, walrus) {
    const g = new T.Group(), m1 = std(c1, .45, .1), m2 = std(c2, .6), metal = std(0xc8d0da, .3, .8), wood = new T.MeshStandardMaterial({ map: WOOD, roughness: .8 }), dark = std(0x1b1e25, .6);
    g.userData = { fam: v.fam, base: v.base };
    if (v.fam === 'ski') {
      for (const sx of [-.13, .13]) {
        const ski = new T.Group(); ski.position.x = sx; g.add(ski);
        const b = new T.Mesh(new T.BoxGeometry(.08, .022, 1.7), m1); b.position.set(0, .011, .05); ski.add(b);
        const tip = new T.Mesh(new T.CylinderGeometry(.04, .04, .08, 12, 1, false, 0, Math.PI), m1); tip.rotation.set(0, 0, Math.PI / 2); tip.scale.set(1, 1, 1.6); tip.position.set(0, .05, -.82); ski.add(tip);
        const st = new T.Mesh(new T.BoxGeometry(.03, .024, 1.4), m2); st.position.set(0, .013, .05); ski.add(st);
        const bd = new T.Mesh(new T.BoxGeometry(.09, .05, .3), dark); bd.position.set(0, .045, .05); ski.add(bd);
        (g.userData.skis = g.userData.skis || []).push(ski);
      }
    } else if (v.fam === 'board') {
      const b = new T.Group(); b.rotation.y = 1.15; g.add(b);
      const deck = new T.Mesh(new T.BoxGeometry(.28, .025, 1.3), m1); deck.position.y = .015; b.add(deck);
      for (const z of [-.68, .68]) { const n = new T.Mesh(new T.CylinderGeometry(.14, .14, .025, 16, 1, false, z < 0 ? 0 : Math.PI, Math.PI), m1); n.position.set(0, .03, z * .97); n.rotation.x = z < 0 ? -.25 : .25; b.add(n); }
      const strip = new T.Mesh(new T.BoxGeometry(.08, .027, 1.2), m2); strip.position.y = .016; b.add(strip);
      for (const z of [-.24, .24]) { const bd = new T.Mesh(new T.BoxGeometry(.22, .06, .14), dark); bd.position.set(0, .05, z); b.add(bd); }
      g.userData.board = b;
    } else if (v.base === 'bob') {
      const sh = new T.Mesh(new T.CylinderGeometry(.48, .42, 2.1, 18, 1, true, -Math.PI * .65, Math.PI * 1.3), new T.MeshStandardMaterial({ color: c1, roughness: .35, metalness: .3, side: T.DoubleSide })); sh.rotation.x = Math.PI / 2; sh.rotation.y = Math.PI; sh.position.set(0, .42, .05); g.add(sh);
      const nose = new T.Mesh(new T.SphereGeometry(.47, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), m1); nose.scale.set(.95, .85, 1.3); nose.rotation.x = -Math.PI / 2; nose.position.set(0, .42, -1); g.add(nose);
      const stripe = new T.Mesh(new T.BoxGeometry(.06, .02, 2.6), m2); stripe.position.set(0, .9, -.2); g.add(stripe);
      for (const sx of [-.32, .32]) for (const z of [-.75, .75]) { const r = new T.Mesh(new T.BoxGeometry(.04, .07, .5), metal); r.position.set(sx, .04, z); g.add(r); }
    } else if (v.base === 'plastik') {
      const pts = []; for (let i = 0; i <= 8; i++) { const a = i / 8; pts.push(new T.Vector2(.08 + Math.sin(a * Math.PI / 2) * .45, .02 + (1 - Math.cos(a * Math.PI / 2)) * .22)); }
      const bowl = new T.Mesh(new T.LatheGeometry(pts, 24), new T.MeshStandardMaterial({ color: c1, roughness: .3, side: T.DoubleSide })); bowl.scale.set(1, 1, 1.25); g.add(bowl);
      const rim = new T.Mesh(new T.TorusGeometry(.53, .03, 8, 28), m2); rim.rotation.x = Math.PI / 2; rim.scale.set(1, 1.25, 1); rim.position.y = .24; g.add(rim);
    } else {
      // Kufenschlitten (Holz, Rodel, Skeleton)
      const L = v.base === 'skeleton' ? 1.05 : v.base === 'rodel' ? 1.15 : 1.1, W = v.base === 'skeleton' ? .46 : .5, H = v.base === 'holz' ? .26 : .16;
      const rm = v.base === 'holz' ? wood : metal;
      for (const sx of [-1, 1]) {
        const path = new T.CurvePath();
        path.add(new T.LineCurve3(V3(0, 0, L * .55), V3(0, 0, -L * .45)));
        path.add(new T.QuadraticBezierCurve3(V3(0, 0, -L * .45), V3(0, 0, -L * .62), V3(0, H * .95, -L * .6)));
        const tube = new T.Mesh(new T.TubeGeometry(path, 24, v.base === 'holz' ? .022 : .014, 8, false), rm); tube.position.x = sx * W / 2; g.add(tube);
        for (const z of [-L * .3, L * .05, L * .4]) { const p = new T.Mesh(new T.CylinderGeometry(.018, .018, H, 8), rm); p.position.set(sx * W / 2, H / 2, z); g.add(p); }
        if (v.base !== 'holz') { const blade = new T.Mesh(new T.BoxGeometry(.012, .012, L), std(0x8a96a8, .2, 1)); blade.position.set(sx * W / 2, -.008, 0); g.add(blade); }
      }
      if (v.base === 'holz') {
        for (let i = 0; i < 5; i++) { const sl = new T.Mesh(new T.BoxGeometry(W + .1, .03, .14), wood); sl.position.set(0, H + .015, -L * .32 + i * L * .17); g.add(sl); }
        const front = new T.Mesh(new T.BoxGeometry(W + .04, .03, .05), wood); front.position.set(0, H * .95, -L * .6); g.add(front);
      } else {
        const seat = new T.Mesh(new T.BoxGeometry(W - .04, .03, L * (v.base === 'skeleton' ? .95 : .8)), v.base === 'skeleton' ? m2 : m1); seat.position.set(0, H, v.base === 'skeleton' ? 0 : .08); g.add(seat);
        if (v.base === 'rodel') for (const sx of [-1, 1]) { const hd = new T.Mesh(new T.TorusGeometry(.05, .012, 6, 12, Math.PI), m2); hd.position.set(sx * (W / 2 + .03), H + .04, .1); hd.rotation.y = Math.PI / 2; g.add(hd); }
      }
      g.userData.front = V3(0, H, -L * .6); g.userData.H = H; g.userData.L = L; g.userData.W = W;
    }
    if (walrus) { const w = ER.miniWalrus(); w.scale.setScalar(v.fam === 'schlitten' ? 1.6 : 1.2); if (v.fam === 'ski') w.position.set(0, .03, -.75); else if (v.fam === 'board') w.position.set(0, .04, -.55); else w.position.set(0, (g.userData.H || .3) + .02, -(g.userData.L || 1) * .38); if (v.fam === 'board') g.userData.board.add(w); else g.add(w); g.userData.walrus = w; }
    return g;
  };

  // ---------- Figur (Gegner / Ragdoll) ----------
  // Gelenke als Gruppen; Glieder hängen nach -y. rot.x > 0 schwingt nach vorne (-z).
  ER.makeRider = function (cJ, cP, cH) {
    const R = new T.Group(), jacket = std(cJ, .7), pants = std(cP, .8), helm = std(cH, .3, .1), skin = std(0xe9c4a6, .8), dark = std(0x16181d, .5), visor = std(0x223040, .1, .6);
    const J = {};
    const pel = new T.Group(); R.add(pel); J.pel = pel;
    const hip = new T.Mesh(new T.BoxGeometry(.3, .14, .18), pants); pel.add(hip);
    const spine = new T.Group(); spine.position.y = .05; pel.add(spine); J.spine = spine;
    const torso = new T.Mesh(new T.CylinderGeometry(.17, .14, .48, 12), jacket); torso.position.y = .25; torso.scale.z = .75; spine.add(torso);
    const neck = new T.Group(); neck.position.y = .5; spine.add(neck); J.neck = neck;
    const head = new T.Mesh(new T.SphereGeometry(.13, 14, 12), helm); head.position.y = .14; neck.add(head);
    const face = new T.Mesh(new T.SphereGeometry(.105, 12, 10, 0, Math.PI * 2, Math.PI * .35, Math.PI * .4), skin); face.position.set(0, .12, -.03); face.rotation.x = -Math.PI / 2 + .2; neck.add(face);
    const gog = new T.Mesh(new T.BoxGeometry(.22, .06, .08), visor); gog.position.set(0, .16, -.1); neck.add(gog);
    const arm = (sx) => { const sh = new T.Group(); sh.position.set(sx * .2, .44, 0); spine.add(sh); const u = new T.Mesh(new T.CylinderGeometry(.055, .05, .3, 8), jacket); u.position.y = -.15; sh.add(u); const el = new T.Group(); el.position.y = -.3; sh.add(el); const f = new T.Mesh(new T.CylinderGeometry(.05, .045, .27, 8), jacket); f.position.y = -.135; el.add(f); const h = new T.Mesh(new T.SphereGeometry(.05, 8, 6), dark); h.position.y = -.29; el.add(h); return [sh, el]; };
    const leg = (sx) => { const hp = new T.Group(); hp.position.set(sx * .1, -.04, 0); pel.add(hp); const u = new T.Mesh(new T.CylinderGeometry(.075, .065, .42, 8), pants); u.position.y = -.21; hp.add(u); const kn = new T.Group(); kn.position.y = -.42; hp.add(kn); const s = new T.Mesh(new T.CylinderGeometry(.06, .055, .4, 8), pants); s.position.y = -.2; kn.add(s); const b = new T.Mesh(new T.BoxGeometry(.11, .1, .24), dark); b.position.set(0, -.42, -.05); kn.add(b); return [hp, kn]; };
    [J.shL, J.elL] = arm(-1); [J.shR, J.elR] = arm(1); [J.hipL, J.knL] = leg(-1); [J.hipR, J.knR] = leg(1);
    R.userData.J = J;
    return R;
  };
  // Posen: [pelY, pel.x, spine.x, sh.x, sh.z, el.x, hip.x, hip.z, kn.x]
  const POSE = {
    sit: [.3, 0, .25, .9, .15, .5, 1.45, .08, -1.15],
    lie: [.22, 0, 1.25, .2, .25, .2, 1.5, .05, -.05],
    prone: [.28, -1.5, 0, 2.6, .2, .3, -.05, .05, .1],
    stand: [.95, 0, -.35, .45, .25, .9, .55, .06, -.95],
    tuck: [.72, 0, -1.0, 1.2, .1, 1.2, 1.1, .05, -1.7],
    board: [.9, 0, -.2, .1, 1.1, .3, .45, .2, -.8],
    sprawl: [.12, -1.5, 0, .1, 1.4, .2, .05, .35, -.2]
  };
  ER.poseRider = function (R, name, k, flail, t) {
    const P = typeof name === 'string' ? POSE[name] : name, J = R.userData.J, f = flail || 0, tt = t || 0;
    const w = (i, a) => Math.sin(tt * (7 + i * 1.3) + i * 2.1) * a * f;
    const s = (o, x, z, i) => { o.rotation.x = lerp(o.rotation.x, x + w(i, 1.6), k); o.rotation.z = lerp(o.rotation.z, z + w(i + 5, 1.1), k); };
    J.pel.position.y = lerp(J.pel.position.y, P[0], k); J.pel.rotation.x = lerp(J.pel.rotation.x, P[1], k);
    s(J.spine, P[2], 0, 0); s(J.shL, P[3], -P[4], 1); s(J.shR, P[3], P[4], 2); s(J.elL, P[5], 0, 3); s(J.elR, P[5], 0, 4);
    s(J.hipL, P[6], -P[7], 6); s(J.hipR, P[6], P[7], 7); s(J.knL, P[8], 0, 8); s(J.knR, P[8], 0, 9); s(J.neck, 0, 0, 10);
  };
  ER.riderPose = (v) => (v.fam === 'ski' ? 'stand' : v.fam === 'board' ? 'board' : v.base === 'rodel' ? 'lie' : v.base === 'skeleton' ? 'prone' : 'sit');
  // Gegner: Fahrzeug + Figur
  ER.makeRacer = function (v, col) {
    const g = new T.Group(), veh = ER.makeVehicle(v, col, '#20242c'), r = ER.makeRider(col, '#22262e', col);
    g.add(veh); g.add(r);
    const ps = ER.riderPose(v); ER.poseRider(r, ps, 1);
    if (v.fam === 'board') r.rotation.y = 1.15;
    if (v.base === 'bob') { r.position.set(0, .1, .25); }
    if (v.base === 'plastik') { r.position.y = -.05; }
    const sh = new T.Mesh(new T.CircleGeometry(.7, 20), new T.MeshBasicMaterial({ color: 0x0a1428, transparent: true, opacity: .22, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.y = .02; sh.scale.set(.8, 1.4, 1); g.add(sh);
    g.userData = { veh, rider: r, pose: ps, v };
    return g;
  };

  // ---------- Ego-Körper ----------
  // Kamera-Raum: x rechts, y oben, -z vorne. Liefert Gruppe + anim(state).
  ER.buildFP = function (VM, v, cust) {
    while (VM.children.length) VM.remove(VM.children[0]);
    const c1 = v.adv ? v.c1 : cust.c1, c2 = v.adv ? v.c2 : cust.c2;
    const jacket = std(c1, .7), sleeveDark = std(c2, .8), pants = std(new T.Color(c2).lerp(new T.Color(0x6a7488), .45), .85), glove = new T.MeshStandardMaterial({ color: cust.helm, roughness: .9, map: KNIT }), bootM = std(0x5a3a22, .7), sole = std(0x1a1410, .9), poleM = std(0xd0d6de, .25, .9);
    const veh = ER.makeVehicle(v, c1, c2, cust.walrus === 'on'); VM.add(veh);
    const camH = v.camH;
    const st = { v, veh, t: 0, off: v.fam === 'ski' ? V3(0, .72, -.72) : v.fam === 'board' ? V3(0, .9, -1.05) : v.base === 'holz' ? V3(0, .3, -.3) : v.base === 'plastik' ? V3(0, .25, -.3) : v.base === 'bob' ? V3(0, .2, -.25) : V3(0, 0, 0) };
    // Grundpositionen je Fahrzeug
    let hipY, hipZ, feet, hands, shoulders = [V3(-.2, -.3, .12), V3(.2, -.3, .12)], legLen = [.44, .44], armLen = [.3, .3];
    if (v.fam === 'ski') {
      veh.position.set(0, -camH, -.05); hipY = -camH + .85; hipZ = .08;
      feet = [V3(-.13, -camH + .06, -.02), V3(.13, -camH + .06, -.02)]; hands = [V3(-.31, -.34, -.62), V3(.31, -.34, -.62)]; shoulders = [V3(-.24, -.36, .1), V3(.24, -.36, .1)];
    } else if (v.fam === 'board') {
      veh.position.set(0, -camH, -.1); hipY = -camH + .82; hipZ = .02;
      feet = [V3(-.21, -camH + .07, .07), V3(.21, -camH + .07, -.23)]; hands = [V3(-.46, -.32, -.55), V3(.46, -.36, -.66)]; shoulders = [V3(-.24, -.36, .1), V3(.24, -.36, .1)];
    } else if (v.base === 'bob') {
      veh.position.set(0, -camH, -.65); hipY = -camH + .28; hipZ = .1;
      feet = [V3(-.16, -camH + .2, -1.0), V3(.16, -camH + .2, -1.0)]; hands = [V3(-.2, -.48, -.52), V3(.2, -.48, -.52)];
    } else if (v.base === 'plastik') {
      veh.position.set(0, -camH, -.2); hipY = -camH + .2; hipZ = .02;
      feet = [V3(-.14, -camH + .16, -.55), V3(.14, -camH + .16, -.55)]; hands = [V3(-.42, -.6, -.32), V3(.42, -.6, -.32)];
    } else if (v.base === 'skeleton') {
      veh.position.set(0, -camH, .55); hipY = -camH + .3; hipZ = 1.1;
      feet = [V3(-.12, -camH + .25, 1.9), V3(.12, -camH + .25, 1.9)]; hands = [V3(-.27, -camH + .16, .12), V3(.27, -camH + .16, .12)];
      shoulders = [V3(-.2, -.2, .25), V3(.2, -.2, .25)];
    } else if (v.base === 'rodel') {
      veh.position.set(0, -camH, -.15); hipY = -camH + .24; hipZ = .3;
      feet = [V3(-.12, -camH + .26, -.62), V3(.12, -camH + .26, -.62)]; hands = [V3(-.29, -camH + .22, .02), V3(.29, -camH + .22, .02)];
      shoulders = [V3(-.2, -.22, .2), V3(.2, -.22, .2)];
    } else { // Holzschlitten: sitzend, Hände an der Lenkschnur
      veh.position.set(0, -camH, -.42); hipY = -camH + .32; hipZ = .05;
      feet = [V3(-.17, -camH + .29, -.96), V3(.17, -camH + .29, -.96)]; hands = [V3(-.22, -.36, -.66), V3(.22, -.36, -.66)];
    }
    st.base = { feet: feet.map((p) => p.clone()), hands: hands.map((p) => p.clone()), hipY, hipZ, shoulders };
    // Beine
    st.legs = [-1, 1].map((sx, i) => {
      const hip = V3(sx * .11, hipY, hipZ);
      const th = limb(VM, .085, .07, pants), sh = limb(VM, .068, .055, pants), b = boot(VM, bootM, sole);
      return { hip, th, sh, b, knee: new T.Vector3(), foot: feet[i].clone() };
    });
    // Arme
    st.arms = [-1, 1].map((sx, i) => {
      const u = limb(VM, .065, .058, jacket), f = limb(VM, .058, .05, jacket), cuff = limb(VM, .056, .056, sleeveDark), m = mitten(VM, glove, sx);
      let pole = null;
      if (v.fam === 'ski') { pole = new T.Group(); VM.add(pole); const sh = new T.Mesh(new T.CylinderGeometry(.011, .008, 1.25, 6), poleM); sh.position.y = -.62; pole.add(sh); const grip = new T.Mesh(new T.CylinderGeometry(.022, .02, .13, 8), bootM); grip.position.y = -.03; pole.add(grip); const bas = new T.Mesh(new T.TorusGeometry(.04, .006, 4, 12), bootM); bas.rotation.x = Math.PI / 2; bas.position.y = -1.14; pole.add(bas); }
      return { sx, sh: shoulders[i].clone().sub(st.off), u, f, cuff, m, pole, el: new T.Vector3(), hand: hands[i].clone().sub(st.off), drag: 0 };
    });
    // Lenkschnur
    if (v.base === 'holz' && veh.userData.front) { st.rope = [limb(VM, .008, .008, std(0xd8c8a0, .9), 5), limb(VM, .008, .008, std(0xd8c8a0, .9), 5)]; }
    return st;
  };
  const pT = new T.Vector3(), pE = new T.Vector3(), pW = new T.Vector3(), poleD = new T.Vector3(), qq = new T.Quaternion();
  // a: { steer, tuck, brake, air, v, slide, start (Anschieben), dt, lean }
  ER.animFP = function (st, a) {
    if (!st) return;
    st.t += a.dt; const t = st.t, v = st.v, B = st.base, spd = clamp(a.v / 30, 0, 1.2);
    const vib = a.air ? 0 : Math.sin(t * 38) * .003 * spd;
    // Fahrzeug
    const veh = st.veh, ud = veh.userData;
    if (ud.skis) ud.skis.forEach((s, i) => { s.rotation.y = -a.steer * .16; s.position.x = (i ? .13 : -.13) + (a.brake && a.v > 1 ? (i ? .06 : -.06) : 0); s.rotation.z = a.steer * .25 * (a.air ? 0 : 1); });
    if (ud.board) { ud.board.rotation.z = a.steer * .18; }
    veh.rotation.z = a.steer * (v.fam === 'schlitten' ? .06 : 0) + vib * 4; veh.position.y = (veh.position.y) + (vib - (st.pv || 0)); st.pv = vib;
    // Beine
    st.legs.forEach((L, i) => {
      const f = B.feet[i], sx = i ? 1 : -1;
      pT.copy(f);
      if (v.fam === 'ski') { pT.x += (a.brake && a.v > 1 ? sx * .06 : 0); pT.y += a.air ? .08 : 0; }
      if (v.fam === 'schlitten' && v.base === 'holz') { // Bremsen/Lenken mit dem Fuß im Schnee
        const dragF = Math.max(a.brake ? 1 : 0, (a.steer * sx > .4 ? (a.steer * sx - .4) * 1.6 : 0)); L.dr = lerp(L.dr || 0, dragF, Math.min(1, a.dt * 8));
        pT.x += sx * .18 * L.dr; pT.y -= .3 * L.dr; pT.z += .25 * L.dr;
      }
      const tuckK = a.tuck && v.fam !== 'schlitten' ? 1 : 0; L.tk = lerp(L.tk || 0, tuckK, Math.min(1, a.dt * 6));
      const hip = pE.copy(L.hip); hip.y -= L.tk * .28 + (a.air ? .05 : 0); hip.z -= L.tk * .05;
      const lenA = v.fam === 'schlitten' ? .46 : .44, lenB = v.fam === 'schlitten' ? .46 : .46;
      const pole = v.fam === 'schlitten' ? V3(sx * .2, 1, -.4) : V3(sx * .1, 0, -1);
      ik(hip, pT, lenA, lenB, pole, L.knee);
      L.th.set(hip, L.knee); L.sh.set(L.knee, pT); L.b.position.copy(pT); L.b.position.y -= .06;
      L.b.rotation.set(v.fam === 'schlitten' && v.base !== 'bob' && v.base !== 'plastik' ? -.45 : 0, v.fam === 'board' ? 1.15 : 0, 0);
      const vis = v.base !== 'skeleton' && v.fam === 'schlitten'; L.th.vis(vis); L.sh.vis(vis); L.b.visible = v.base !== 'skeleton';
      L.foot.copy(pT);
    });
    // Arme
    st.arms.forEach((A, i) => {
      const sx = A.sx, h = B.hands[i];
      pT.copy(h);
      if (v.fam === 'ski') {
        if (a.tuck && a.v > 4) { pT.set(sx * .14, -.5, -.64); }
        else if (a.start && a.v < 9) { const ph = (t * 2.4) % 1; pT.set(sx * .32, -.42 + Math.sin(ph * 6.28) * .07, -.68 + ph * .45); }
        else { pT.x += a.steer * .05; pT.y += Math.sin(t * 2 + i) * .006; }
        if (a.air) pT.y += .1;
      } else if (v.fam === 'board') {
        pT.y += -a.steer * sx * .12 + Math.sin(t * 1.6 + i * 2) * .01; pT.x += sx * Math.abs(a.steer) * .05; if (a.tuck) { pT.y -= .15; pT.z -= .08; }
        if (a.air) { pT.y += .12; pT.x += sx * .08; }
      } else if (v.base === 'holz') {
        // Schnur: Lenken = an einer Seite ziehen; Anschieben = Hände in den Schnee
        pT.z += a.steer * sx * .1; pT.y += a.steer * sx * .04;
        if (a.start && a.v < 9) { const ph = (t * 2.2 + i * .5) % 1; pT.set(sx * .48, -camYish(v) + .05 + Math.max(0, Math.sin(ph * 6.28)) * .25, -.35 + ph * .6); }
      } else if (v.base === 'plastik' || v.base === 'bob') {
        pT.y += a.steer * sx * .05;
        if (a.start && a.v < 9 && v.base === 'plastik') { const ph = (t * 2.2 + i * .5) % 1; pT.set(sx * .55, -v.camH + .05 + Math.max(0, Math.sin(ph * 6.28)) * .25, -.25 + ph * .5); }
      } else if (v.base === 'rodel' || v.base === 'skeleton') {
        // Hand im Schnee lenkt: Kurve zur Seite = Hand schleift
        const dr = clamp(a.steer * sx * 1.4 - .3, 0, 1); A.drag = lerp(A.drag, dr, Math.min(1, a.dt * 7));
        pT.x += sx * .14 * A.drag; pT.y -= .1 * A.drag;
        if (a.start && a.v < 9) { const ph = (t * 2.6 + i * .5) % 1; pT.set(sx * .4, -v.camH + .03 + Math.max(0, Math.sin(ph * 6.28)) * .12, -.5 + ph * .8); }
      }
      pT.sub(st.off); A.hand.lerp(pT, Math.min(1, a.dt * 14));
      const pole = V3(sx * .9, -.6, .6).normalize();
      ik(A.sh, A.hand, armLenOf(v)[0], armLenOf(v)[1], pole, A.el);
      A.u.set(A.sh, A.el);
      pW.subVectors(A.hand, A.el).normalize();
      const cuffA = pE.copy(A.hand).addScaledVector(pW, -.09);
      A.f.set(A.el, cuffA); A.cuff.set(cuffA, pT.copy(A.hand).addScaledVector(pW, -.05));
      A.m.position.copy(A.hand); qq.setFromUnitVectors(V3(0, 0, -1), pW); A.m.quaternion.copy(qq);
      if (A.pole) {
        // Stock zeigt schräg nach hinten unten; in der Hocke unter dem Arm nach hinten
        if (a.tuck && a.v > 4) poleD.set(sx * .12, -.35, 1).normalize();
        else if (a.start && a.v < 9) poleD.set(sx * .1, -1, -.25 + ((t * 2.4) % 1) * .9).normalize();
        else poleD.set(sx * .25, -1, .45).normalize();
        A.pd = A.pd ? A.pd.lerp(poleD, Math.min(1, a.dt * 10)) : poleD.clone();
        A.pole.position.copy(A.hand); qq.setFromUnitVectors(V3(0, -1, 0), A.pd.clone().normalize()); A.pole.quaternion.copy(qq);
      }
    });
    if (st.rope && ud.front) {
      const fr = pW.copy(ud.front).add(veh.position);
      for (let i = 0; i < 2; i++) { const p0 = V3(fr.x + (i ? .2 : -.2), fr.y, fr.z); st.rope[i].set(p0, st.arms[i].hand); }
    }
  };
  const armLenOf = (v) => (v.fam === 'schlitten' && (v.base === 'rodel' || v.base === 'skeleton') ? [.33, .32] : [.3, .3]);
  const camYish = (v) => v.camH;

  // ---------- Ragdoll ----------
  // Bewegt sich im Pisten-System (s, d, y). Körper + Fahrzeug fliegen getrennt.
  ER.Ragdoll = function (scene, Ln, v, colors, P, opt) {
    const rid = ER.makeRider(colors.c1, colors.c2, colors.helm), veh = ER.makeVehicle(v, colors.c1, colors.c2, colors.walrus === 'on');
    ER.poseRider(rid, ER.riderPose(v), 1);
    scene.add(rid); scene.add(veh);
    const fwd = P.v * Math.cos(P.yr), side = -P.v * Math.sin(P.yr);
    const rnd = (a) => (Math.random() - .5) * a;
    const mk = (o, k) => ({ o, s: P.s, d: P.d, y: P.y + (k ? .3 : .6), vs: fwd * (k ? .9 : .72) + rnd(2), vd: side + rnd(4) + (opt.side || 0) * 3, vy: Math.max(2.5, P.v * .16) + Math.random() * 2 + (opt.up || 0), rx: 0, ry: 0, rz: 0, wx: (opt.spin || 0) + rnd(12) + (k ? 0 : 8), wy: rnd(6), wz: rnd(10), rest: 0, bounces: 0 });
    const R = { rid, veh, bodies: [mk(rid, 0), mk(veh, 1)], t: 0, cliff: opt.cliff, spray: null };
    R.update = function (dt, spray) {
      R.t += dt;
      for (const b of R.bodies) {
        const A = ER.at(Ln, b.s), hw = A.hw;
        b.vy -= (opt.g || 9.81) * dt; b.s += b.vs * dt; b.d += b.vd * dt; b.y += b.vy * dt;
        const wt = b.d < 0 ? A.wl : A.wr;
        if (Math.abs(b.d) > hw + .4 && wt !== 1) { b.d = Math.sign(b.d) * (hw + .4); b.vd *= -.35; b.wz += rnd(6); }
        let gy = ER.surfY(Ln, b.s, b.d); if (wt === 1 && Math.abs(b.d) > hw + 1.2) gy -= 30 * clamp((Math.abs(b.d) - hw - 1.2) / 6, 0, 1);
        const rad = b.o === rid ? .2 : .12;
        if (b.y < gy + rad) {
          const imp = -b.vy; b.y = gy + rad;
          if (imp > 1.6) { b.vy = imp * .38; b.bounces++; b.wx += rnd(8) + Math.sign(b.vs) * 3; b.wz += rnd(6); if (spray) spray.burst(ER.world(Ln, b.s, b.d, .1), Math.min(60, 10 + imp * 6), 2 + imp * .4); if (R.onHit) R.onHit(Math.min(1, imp / 9)); }
          else { b.vy = 0; b.rest += dt; }
          const fr = Math.pow(.08, dt); b.vs *= fr; b.vd *= fr; b.wx *= Math.pow(.25, dt); b.wy *= Math.pow(.25, dt); b.wz *= Math.pow(.25, dt);
          if (spray && Math.abs(b.vs) > 3 && Math.random() < .6) spray.burst(ER.world(Ln, b.s, b.d, .05), 3, 1.5);
        }
        b.rx += b.wx * dt; b.ry += b.wy * dt; b.rz += b.wz * dt;
        const slow = b.rest > .15 && Math.abs(b.vs) < 2.5;
        if (slow) { // legt sich hin
          const tx = b.o === rid ? Math.round((b.rx - Math.PI / 2) / Math.PI) * Math.PI + Math.PI / 2 : Math.round(b.rx / Math.PI) * Math.PI, tz = Math.round(b.rz / Math.PI) * Math.PI;
          b.rx = lerp(b.rx, tx, Math.min(1, dt * 4)); b.rz = lerp(b.rz, tz, Math.min(1, dt * 4)); b.wx *= .9; b.wz *= .9;
        }
        ER.world(Ln, b.s, b.d, 0, b.o.position); b.o.position.y = b.y - (b.o === rid ? .15 : 0);
        b.o.rotation.set(b.rx, A.h + Math.PI + b.ry, b.rz, 'YXZ');
      }
      const b0 = R.bodies[0], sp = Math.hypot(b0.vs, b0.vd, b0.vy);
      const fl = clamp(sp / 8, 0, 1) * (b0.rest > .3 ? .2 : 1);
      ER.poseRider(rid, b0.rest > .3 ? 'sprawl' : POSE.sit, Math.min(1, dt * (b0.rest > .3 ? 3 : 6)), fl, R.t);
    };
    R.pos = (out) => R.bodies[0].o.getWorldPosition(out || new T.Vector3());
    R.dispose = () => { scene.remove(rid); scene.remove(veh); };
    return R;
  };

  // ---------- Schneespray ----------
  ER.Spray = function (scene, N) {
    const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), vel = new Float32Array(N * 3), life = new Float32Array(N);
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('color', new T.BufferAttribute(col, 3));
    const mat = new T.PointsMaterial({ size: .2, map: DOT, transparent: true, opacity: .85, depthWrite: false, vertexColors: true, sizeAttenuation: true });
    const pts = new T.Points(geo, mat); pts.frustumCulled = false; scene.add(pts);
    let head = 0;
    for (let i = 0; i < N; i++) pos[i * 3 + 1] = -1e5;
    const S = {
      tint: [1, 1, 1],
      emit(p, vx, vy, vz, sp) {
        const i = head; head = (head + 1) % N;
        pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z;
        vel[i * 3] = vx + (Math.random() - .5) * sp; vel[i * 3 + 1] = vy + Math.random() * sp * .7; vel[i * 3 + 2] = vz + (Math.random() - .5) * sp;
        life[i] = .6 + Math.random() * .7;
      },
      burst(p, n, sp) { for (let k = 0; k < n; k++) S.emit(p, 0, sp * .5, 0, sp); },
      update(dt) {
        for (let i = 0; i < N; i++) {
          if (life[i] <= 0) continue; life[i] -= dt; const o = i * 3;
          vel[o + 1] -= 6 * dt; const dr = Math.pow(.2, dt); vel[o] *= dr; vel[o + 2] *= dr;
          pos[o] += vel[o] * dt; pos[o + 1] += vel[o + 1] * dt; pos[o + 2] += vel[o + 2] * dt;
          const a = .82 + .18 * Math.max(0, Math.min(1, life[i] * 1.6)); col[o] = S.tint[0] * a; col[o + 1] = S.tint[1] * a; col[o + 2] = S.tint[2] * a;
          if (life[i] <= 0) pos[o + 1] = -1e5;
        }
        geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
      },
      clear() { for (let i = 0; i < N; i++) { life[i] = 0; pos[i * 3 + 1] = -1e5; } geo.attributes.position.needsUpdate = true; }
    };
    mat.blending = T.NormalBlending;
    return S;
  };

  // ---------- Kufen-/Skispuren ----------
  ER.Trail = function (scene, N) {
    const pos = new Float32Array(N * 2 * 2 * 3), geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3));
    const idx = []; for (let k = 0; k < 2; k++) for (let i = 0; i < N - 1; i++) { const a = (k * N + i) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    geo.setIndex(idx);
    const mesh = new T.Mesh(geo, new T.MeshBasicMaterial({ color: 0x8aa2c4, transparent: true, opacity: .45, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); mesh.frustumCulled = false; scene.add(mesh);
    let fresh = true;
    const put = (o, q) => { pos[o] = q.x; pos[o + 1] = q.y; pos[o + 2] = q.z; };
    const Tr = {
      reset() { fresh = true; pos.fill(0); geo.attributes.position.needsUpdate = true; mesh.visible = false; },
      add(Ln, s, d, gap, w) {
        mesh.visible = true;
        for (let k = 0; k < 2; k++) {
          const base = k * N * 6, dd = d + (k ? gap : -gap);
          const q0 = ER.world(Ln, s, dd - w, .03).clone(), q1 = ER.world(Ln, s, dd + w, .03);
          if (fresh) { for (let i = 0; i < N; i++) { put(base + i * 6, q0); put(base + i * 6 + 3, q1); } }
          else { pos.copyWithin(base, base + 6, base + N * 6); put(base + (N - 1) * 6, q0); put(base + (N - 1) * 6 + 3, q1); }
        }
        fresh = false; geo.attributes.position.needsUpdate = true;
      },
      mesh
    };
    return Tr;
  };

  // ---------- Himmel ----------
  ER.Sky = function (scene) {
    const mat = new T.ShaderMaterial({
      uniforms: { top: { value: new T.Color(0x3a78d8) }, hor: { value: new T.Color(0xcfe2ff) }, sun: { value: new T.Vector3(-.5, .45, .3).normalize() }, sunC: { value: new T.Color(0xfff2d8) }, sunK: { value: 1 } },
      vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform vec3 top; uniform vec3 hor; uniform vec3 sun; uniform vec3 sunC; uniform float sunK; varying vec3 vD; void main(){ float h = clamp(vD.y,0.0,1.0); vec3 c = mix(hor, top, pow(h, 0.55)); float s = max(dot(normalize(vD), sun), 0.0); c += sunC * (pow(s, 600.0) * 1.2 + pow(s, 12.0) * 0.28) * sunK; gl_FragColor = vec4(c,1.0); }',
      side: T.BackSide, depthWrite: false, fog: false
    });
    const m = new T.Mesh(new T.SphereGeometry(1900, 32, 16), mat); m.renderOrder = -10; m.frustumCulled = false; scene.add(m);
    return { mesh: m, set(topC, horC, sunK) { mat.uniforms.top.value.copy(topC); mat.uniforms.hor.value.copy(horC); mat.uniforms.sunK.value = sunK; } };
  };
})();
