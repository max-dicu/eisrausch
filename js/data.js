'use strict';
// EISRAUSCH – alle Spieldaten werden hier aus Regeln erzeugt (datengetrieben).
// Neue Fahrzeuge/Strecken = neue Einträge in den Tabellen, kein neuer Code nötig.
(function () {
  const ER = window.ER = window.ER || {};
  // kleiner deterministischer Zufall (gleiche Seeds = gleiche Welt)
  ER.rng = function (seed) { let a = seed >>> 0; return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  ER.hash = hash;

  // ================= FAHRZEUGE =================
  // Grundtypen: jede Familie fühlt sich anders an (Werte = Physik-Parameter, siehe physics in main.js)
  // vmax m/s · drag Luftwiderstand · mu Gleitreibung · grip Seitenhalt (g) · turn Lenkrate rad/s · inertia Lenkträgheit
  // tuck Hocke-Bonus · brake Bremse · air Luftsteuerung · stab Landetoleranz m/s · hit Aufpralltoleranz m/s · camH Augenhöhe · ollie Sprungkraft · slide Driftanteil
  const FAM = {
    schlitten: { n: 'Schlitten', ico: '🛷' }, ski: { n: 'Ski', ico: '🎿' }, board: { n: 'Snowboard', ico: '🏂' }
  };
  const BASES = [
    { id: 'holz', fam: 'schlitten', n: 'Holzschlitten', vmax: 30, drag: .0042, mu: .05, grip: .9, turn: .75, inertia: .25, tuck: .1, brake: 5, air: .1, stab: 6, hit: 7, camH: .95, ollie: 0, slide: .1, mass: 70 },
    { id: 'rodel', fam: 'schlitten', n: 'Rennrodel', vmax: 42, drag: .0026, mu: .03, grip: 1.05, turn: .7, inertia: .12, tuck: .25, brake: 4, air: .1, stab: 5, hit: 6, camH: .55, ollie: 0, slide: .05, mass: 75 },
    { id: 'skeleton', fam: 'schlitten', n: 'Skeleton', vmax: 44, drag: .0022, mu: .028, grip: .95, turn: .6, inertia: .1, tuck: .3, brake: 3, air: .05, stab: 4.5, hit: 5.5, camH: .35, ollie: 0, slide: .05, mass: 80 },
    { id: 'bob', fam: 'schlitten', n: 'Bob', vmax: 46, drag: .002, mu: .025, grip: 1.25, turn: .45, inertia: .3, tuck: .15, brake: 3, air: .05, stab: 7, hit: 9, camH: .85, ollie: 0, slide: .02, mass: 160 },
    { id: 'plastik', fam: 'schlitten', n: 'Plastikbob', vmax: 26, drag: .005, mu: .06, grip: .6, turn: 1.1, inertia: .05, tuck: 0, brake: 6, air: .2, stab: 7, hit: 8, camH: .8, ollie: 0, slide: .4, mass: 45 },
    { id: 'carving', fam: 'ski', n: 'Carving-Ski', vmax: 36, drag: .0036, mu: .04, grip: 1.15, turn: 1.25, inertia: .15, tuck: .35, brake: 8, air: .5, stab: 5.5, hit: 6.5, camH: 1.55, ollie: 3.2, slide: .1, mass: 75 },
    { id: 'abfahrt', fam: 'ski', n: 'Abfahrtsski', vmax: 44, drag: .003, mu: .032, grip: .95, turn: .9, inertia: .22, tuck: .45, brake: 7, air: .4, stab: 6, hit: 6.5, camH: 1.45, ollie: 2.8, slide: .08, mass: 80 },
    { id: 'freeride', fam: 'ski', n: 'Freeride-Ski', vmax: 34, drag: .0038, mu: .045, grip: 1.0, turn: 1.15, inertia: .18, tuck: .3, brake: 8, air: .7, stab: 7.5, hit: 7, camH: 1.6, ollie: 3.8, slide: .2, mass: 78 },
    { id: 'telemark', fam: 'ski', n: 'Telemark', vmax: 31, drag: .004, mu: .045, grip: 1.05, turn: 1.35, inertia: .1, tuck: .25, brake: 9, air: .6, stab: 6.5, hit: 6.5, camH: 1.5, ollie: 3.4, slide: .15, mass: 72 },
    { id: 'freestyle', fam: 'board', n: 'Freestyle-Board', vmax: 32, drag: .004, mu: .045, grip: .9, turn: 1.4, inertia: .3, tuck: .25, brake: 9, air: .9, stab: 7.5, hit: 7, camH: 1.5, ollie: 4.4, slide: .45, mass: 72 },
    { id: 'alpin', fam: 'board', n: 'Alpin-Raceboard', vmax: 40, drag: .0032, mu: .035, grip: 1.1, turn: 1.0, inertia: .35, tuck: .35, brake: 8, air: .5, stab: 6, hit: 6.5, camH: 1.45, ollie: 3.4, slide: .25, mass: 76 },
    { id: 'powder', fam: 'board', n: 'Powder-Board', vmax: 35, drag: .0038, mu: .038, grip: .85, turn: 1.15, inertia: .4, tuck: .3, brake: 8, air: .75, stab: 8, hit: 7.5, camH: 1.5, ollie: 4.0, slide: .5, mass: 74 }
  ];
  // Hersteller verschieben die Werte (Charakter), Stufen machen schneller und teurer
  const BRANDS = [
    { n: 'Frostline', d: 'ausgewogen', m: {} },
    { n: 'Nordkante', d: 'mehr Halt', m: { grip: 1.12, vmax: .97, turn: 1.05 } },
    { n: 'Gletscherwerk', d: 'Höchsttempo', m: { vmax: 1.08, drag: .9, grip: .92, stab: .9 } },
    { n: 'Polarfuchs', d: 'wendig', m: { turn: 1.2, inertia: .7, vmax: .95 } },
    { n: 'Lawinenbau', d: 'robust', m: { hit: 1.25, stab: 1.25, mass: 1.15, vmax: .97 } },
    { n: 'Eisfalke', d: 'Luftkünstler', m: { air: 1.4, ollie: 1.2, stab: 1.1, grip: .95 } },
    { n: 'Kufenwerk', d: 'Gleiter', m: { mu: .8, drag: .95, brake: .8 } },
    { n: 'Schneesturm', d: 'wild', m: { vmax: 1.06, turn: 1.1, stab: .85, hit: .9, slide: 1.3 } }
  ];
  const TIERS = [{ n: 'I', k: 1, p: 1 }, { n: 'II', k: 1.06, p: 3 }, { n: 'III', k: 1.12, p: 8 }, { n: 'X', k: 1.2, p: 20 }];
  const COLORS = ['#e8f0ff', '#ff3b3b', '#ffb020', '#2fd07a', '#2f8cff', '#9b5cff', '#ff4fb0', '#1a1d24', '#00d4d4', '#c0c8d8'];
  ER.FAM = FAM; ER.COLORS = COLORS;
  ER.VEH = [];
  for (const b of BASES) for (const br of BRANDS) for (const t of TIERS) {
    const v = Object.assign({}, b), m = br.m;
    for (const k in m) v[k] = +(v[k] * m[k]).toFixed(4);
    v.vmax = +(v.vmax * t.k).toFixed(2); v.grip = +(v.grip * (1 + (t.k - 1) * .5)).toFixed(3); v.drag = +(v.drag / (1 + (t.k - 1) * .6)).toFixed(5);
    v.id = b.id + '_' + br.n.toLowerCase() + '_' + t.n; v.base = b.id; v.brand = br.n; v.trait = br.d; v.tier = t.n; v.tierI = TIERS.indexOf(t);
    v.n = br.n + ' ' + b.n + ' ' + t.n;
    v.price = Math.round((b.vmax * 9 + b.grip * 120) * t.p / 10) * 10 * (b.id === 'holz' || b.id === 'carving' || b.id === 'freestyle' ? (t.n === 'I' && br.n === 'Frostline' ? 0 : 1) : 1);
    v.lvl = t.n === 'I' ? 1 : t.n === 'II' ? 4 : t.n === 'III' ? 10 : 18;
    ER.VEH.push(v);
  }
  // Advents-Fahrzeuge: nur aus dem Adventskalender oder mit Geheimcode
  const ADV = [
    ['rentier', 'holz', 'Rentier-Schlitten', { vmax: 1.12, grip: 1.1 }, '#8a4a22', '#e8343a'],
    ['zuckerstange', 'carving', 'Zuckerstangen-Ski', { vmax: 1.1, turn: 1.1 }, '#ffffff', '#e8343a'],
    ['lebkuchen', 'freestyle', 'Lebkuchen-Board', { air: 1.3, ollie: 1.2 }, '#b8753e', '#ffffff'],
    ['nordlicht', 'bob', 'Nordlicht-Bob', { vmax: 1.12, drag: .9 }, '#5ad0a0', '#9a6aff'],
    ['christkind', 'rodel', 'Christkind-Rodel', { vmax: 1.14, stab: 1.3 }, '#ffd23a', '#ffffff'],
    ['schneemann', 'powder', 'Schneemann-Board', { hit: 1.4, stab: 1.4 }, '#ffffff', '#ff9a1a'],
    ['sternschnuppe', 'abfahrt', 'Sternschnuppen-Ski', { vmax: 1.18, drag: .85 }, '#1a2a6a', '#ffd23a'],
    ['eiszapfen', 'skeleton', 'Eiszapfen-Skeleton', { vmax: 1.15, grip: 1.1 }, '#9ae0ff', '#ffffff'],
    ['krampus', 'alpin', 'Krampus-Board', { turn: 1.25, vmax: 1.1 }, '#1a1a1a', '#e8343a'],
    ['goldschlitten', 'bob', 'Goldener Weihnachtsschlitten', { vmax: 1.22, grip: 1.15, hit: 1.3 }, '#ffd23a', '#e8343a']
  ];
  ER.ADV = ADV.map(([id, base, n, m, c1, c2]) => { const b = ER.VEH.find((v) => v.base === base && v.tier === 'III'); const v = Object.assign({}, b); for (const k in m) v[k] = +(v[k] * m[k]).toFixed(4); Object.assign(v, { id: 'adv_' + id, n: '🎄 ' + n, brand: 'Advent', trait: 'Adventskalender-Exklusiv', tier: '★', tierI: 3, price: -1, lvl: 1, adv: true, c1, c2 }); ER.VEH.push(v); return v; });
  ER.vehById = (id) => ER.VEH.find((v) => v.id === id) || ER.VEH[0];

  // ================= STRECKEN =================
  // Gruppen mit eigenem Look und eigener Physik der Strecke
  const GROUPS = {
    alpin: { n: 'Alpin', ico: '🏔️', slope: [.14, .26], curvy: [.5, 1], width: [11, 18], len: [1400, 2600], jumps: [2, 6], obst: [.2, .6], surf: ['schnee', 'eis'], walls: ['schnee', 'klippe'], sky: 0x9cc8ff },
    wald: { n: 'Wald', ico: '🌲', slope: [.09, .17], curvy: [.7, 1.3], width: [8, 12], len: [1200, 2200], jumps: [1, 4], obst: [.5, 1], surf: ['schnee', 'pulver'], walls: ['baeume'], sky: 0x8fb0c8 },
    stadt: { n: 'Stadt', ico: '🏙️', slope: [.06, .13], curvy: [.4, 1.1], width: [9, 14], len: [1100, 2000], jumps: [2, 7], obst: [.4, .9], surf: ['schnee', 'eis', 'matsch'], walls: ['haus'], sky: 0x5a6a88 },
    spezial: { n: 'Spezial', ico: '✨', slope: [.1, .24], curvy: [.6, 1.4], width: [8, 15], len: [1300, 2800], jumps: [3, 8], obst: [.3, .9], surf: ['eis', 'schnee', 'kristall'], walls: ['klippe', 'eiswand'], sky: 0x101830 }
  };
  const SPECIAL = [
    { k: 'hoehle', n: 'Gletscherhöhle', sky: 0x0a1828, dark: 1 }, { k: 'nordlicht', n: 'Nordlicht-Rinne', sky: 0x050a1a, aurora: 1, dark: 1 },
    { k: 'vulkan', n: 'Vulkaneis', sky: 0x2a0a08, lava: 1 }, { k: 'ruinen', n: 'Eisstadt-Ruinen', sky: 0x303848 },
    { k: 'kristall', n: 'Kristallschlucht', sky: 0x1a2a4a, crystal: 1 }, { k: 'mond', n: 'Mondpiste', sky: 0x000000, moon: 1, dark: 1 }
  ];
  const NAMES = {
    alpin: [['Matterspitz', 'Gamsgrat', 'Adlerhorn', 'Eiger-Nord', 'Wolkenkamm', 'Teufelsjoch', 'Silberhang', 'Sturmkogel', 'Firnzacken', 'Graupelgrat'], ['Abfahrt', 'Steilhang', 'Rinne', 'Couloir', 'Direttissima', 'Todeskante']],
    wald: [['Tannenschlund', 'Fichtenhohl', 'Wolfsgraben', 'Hexenforst', 'Mooswald', 'Elchpfad', 'Rabenschlucht', 'Nebelhain', 'Harzweg', 'Bärentann'], ['Trail', 'Schneise', 'Hohlweg', 'Slalom', 'Gasse', 'Pfad']],
    stadt: [['Altstadt', 'Hafenviertel', 'Kirchberg', 'Bahnhofsplatz', 'Marktgassen', 'Brückenstadt', 'Neonviertel', 'Rathaushügel', 'Fabrikhof', 'Turmstraße'], ['Treppenrausch', 'Gassenjagd', 'Dächerlauf', 'Straßenrodel', 'Eiskanal', 'Kopfsteinsturz']]
  };
  const WEATHER = ['klar', 'leichter Schnee', 'Schneefall', 'Nebel', 'Schneesturm', 'Föhn'];
  const TOD = ['Morgen', 'Mittag', 'Abend', 'Nacht'];
  const lerp = (a, b, t) => a + (b - a) * t;
  ER.GROUPS = GROUPS; ER.WEATHER = WEATHER; ER.TOD = TOD;
  ER.TRACKS = [];
  const order = ['alpin', 'wald', 'stadt', 'spezial'];
  for (let i = 0; i < 120; i++) {
    // Cups: je 5 Strecken, die Gruppen wechseln sich ab, Schwierigkeit steigt
    const cup = Math.floor(i / 5), gi = order[cup % 4], G = GROUPS[gi];
    const r = ER.rng(hash('eisrausch-' + i)), diff = Math.min(5, 1 + Math.floor(cup / 5) + (i % 5 === 4 ? 1 : 0));
    const dk = (diff - 1) / 4;
    let name, sp = null;
    if (gi === 'spezial') { sp = SPECIAL[(Math.floor(cup / 4) + i) % SPECIAL.length]; name = sp.n + ' ' + ['I', 'II', 'III', 'IV', 'V', 'VI'][i % 5 + (cup % 2)]; }
    else { const N = NAMES[gi]; name = N[0][Math.floor(r() * N[0].length)] + '-' + N[1][Math.floor(r() * N[1].length)]; }
    const t = {
      i, id: 't' + i, name, group: gi, cup, diff, special: sp ? sp.k : null, spec: sp,
      seed: hash(name + i),
      len: Math.round(lerp(G.len[0], G.len[1], r() * .6 + dk * .4) / 10) * 10,
      slope: lerp(G.slope[0], G.slope[1], r() * .5 + dk * .5),
      curvy: lerp(G.curvy[0], G.curvy[1], r() * .6 + dk * .4),
      width: lerp(G.width[1], G.width[0], r() * .5 + dk * .5),
      jumps: Math.round(lerp(G.jumps[0], G.jumps[1], r() * .5 + dk * .5)),
      obst: lerp(G.obst[0], G.obst[1], r() * .5 + dk * .5),
      surf: G.surf, walls: G.walls,
      weather: sp && sp.k === 'hoehle' ? 'klar' : WEATHER[Math.floor(r() * (diff > 2 ? 6 : 4))],
      tod: sp && sp.dark ? 'Nacht' : TOD[Math.floor(r() * 4)],
      sky: sp ? sp.sky : G.sky,
      reward: 60 + diff * 40 + Math.round(r() * 30)
    };
    // Zielzeiten für Medaillen grob aus Länge und Gefälle
    const vRef = 11 + t.slope * 75;
    t.gold = Math.round(t.len / vRef * 1.02); t.silver = Math.round(t.gold * 1.12); t.bronze = Math.round(t.gold * 1.25);
    ER.TRACKS.push(t);
  }
  ER.CUPS = []; for (let c = 0; c < 24; c++) ER.CUPS.push({ i: c, group: order[c % 4], n: GROUPS[order[c % 4]].n + '-Cup ' + (Math.floor(c / 4) + 1), tracks: ER.TRACKS.slice(c * 5, c * 5 + 5) });
})();
