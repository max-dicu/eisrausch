'use strict';
// Adventskalender für Eisrausch: Münzen und 10 exklusive Advents-Fahrzeuge (5 davon auch per Geheimcode)
(function () {
  const E = window.EISR, ER = window.ER; if (!E || !window.Advent || !ER) return;
  const V = (id) => ER.vehById('adv_' + id);
  const CODES = {'1k2d40l':'krampus','1kzgtxt':'eiszapfen','1444ab4':'sternschnuppe','1takvxb':'schneemann','zng3ni':'goldschlitten'};
  function h(s) { let x = 5381; for (const ch of s) x = ((x * 33) ^ ch.charCodeAt(0)) >>> 0; return x.toString(36); }
  const ICON = { rentier: '🦌', zuckerstange: '🍬', lebkuchen: '🍪', nordlicht: '🌌', christkind: '👼', schneemann: '☃️', sternschnuppe: '🌠', eiszapfen: '🧊', krampus: '😈', goldschlitten: '🛷' };
  const ex = (id, desc) => ({ t: 'skin', kind: 'exklusiv', id: 'adv_' + id, icon: ICON[id], name: V(id).n.replace('🎄 ', ''), desc });
  const cd = (id) => ({ t: 'skin', kind: 'code', id: 'adv_' + id, icon: ICON[id], name: V(id).n.replace('🎄 ', ''), desc: 'Ein Code-Fahrzeug – sonst nur mit Geheimcode!' });
  const R = [
    { t: 'coins', n: 150 }, { t: 'coins', n: 250 }, ex('rentier', 'Holzschlitten mit Rentier-Farben – schneller und griffiger als jeder normale.'),
    { t: 'coins', n: 400 }, { t: 'coins', n: 600 }, { t: 'coins', n: 1500, icon: '💰', desc: 'Nikolaus! Ein Stiefel voller Münzen.' },
    ex('zuckerstange', 'Rot-weiße Carving-Ski mit extra Wendigkeit.'), cd('schneemann'), { t: 'coins', n: 1000 },
    ex('lebkuchen', 'Freestyle-Board, das höher springt.'), cd('eiszapfen'), ex('christkind', 'Goldener Rodel, sehr stabil bei Landungen.'),
    { t: 'coins', n: 2500 }, ex('nordlicht', 'Grün-lila Bob mit wenig Luftwiderstand.'), cd('sternschnuppe'),
    { t: 'coins', n: 3000 }, { t: 'coins', n: 4000 }, cd('krampus'), { t: 'coins', n: 5000 },
    { t: 'coins', n: 6000, icon: '💰' }, { t: 'coins', n: 7000 }, { t: 'coins', n: 8000 }, { t: 'coins', n: 10000, icon: '💰' },
    ex('goldschlitten', 'Das Hauptgeschenk: der Goldene Weihnachtsschlitten – das schnellste Fahrzeug im ganzen Spiel.')
  ];
  const css = document.createElement('style');
  css.textContent = `.adv-t-ice .adv-flap{border-radius:12px;border:1px solid rgba(190,230,255,.6);background-image:linear-gradient(135deg,rgba(255,255,255,.25),transparent 40%),var(--adv-door);box-shadow:inset 0 0 18px rgba(255,255,255,.25)}
.adv-t-ice .adv-door:nth-child(odd) .adv-flap{background-image:linear-gradient(135deg,rgba(255,255,255,.25),transparent 40%),var(--adv-door2)}
.adv-t-ice .adv-flap::after{content:"❄";position:absolute;right:8px;bottom:4px;font-size:16px;opacity:.5}
.adv-t-ice .adv-num{font-family:Rajdhani,sans-serif;font-weight:700;letter-spacing:.04em}`;
  document.head.appendChild(css);
  function bgFx(g, t, W, H) {
    g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 2;
    for (let i = 0; i < 18; i++) { const y = (i * 97 + t * 260) % (H + 200) - 100, x = (i * 173) % W; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 40, y - 140); g.stroke(); }
    const sx = ((t * 140) % (W + 200)) - 100, sy = H - 60 + Math.sin(t * 2) * 6;
    g.fillStyle = '#8a5a30'; g.fillRect(sx - 30, sy, 60, 5); g.fillStyle = '#c0c8d4'; g.fillRect(sx - 34, sy + 7, 70, 3);
    g.fillStyle = '#e8343a'; g.fillRect(sx - 10, sy - 18, 16, 18); g.fillStyle = '#f2d8c0'; g.beginPath(); g.arc(sx - 2, sy - 24, 7, 0, 7); g.fill();
  }
  const A = Advent.create({
    key: 'eisrausch', title: 'EISRAUSCH ADVENT', coinName: 'Münzen', coinIcon: '🪙',
    fontUrl: 'https://fonts.googleapis.com/css2?family=Rajdhani:wght@600;700&display=swap',
    theme: { style: 'ice', particles: 'snow', music: 'happy', bg: 'linear-gradient(180deg,#0b1220,#1a3a6a 60%,#4a8ad8)', bgSolid: '#0b1220', text: '#eaf3ff', acc: '#9fd8ff', acc2: '#ff3b5c', door: '#1a4a8a', door2: '#7a1a2a', inside: 'radial-gradient(circle,#ffffff,#9fd8ff 70%,#2a6ad8)', num: '#ffffff', font: 'Inter,system-ui,sans-serif', tfont: 'Rajdhani,Inter,sans-serif', nfont: 'Rajdhani,Inter,sans-serif', rad: '12px', card: 'linear-gradient(170deg,#1a2a4a,#0b1220)', ray: 'rgba(160,220,255,.35)', deco: ['🛷', '🎿', '🏂'], burst: ['#9fd8ff', '#ff3b5c', '#ffffff', '#ffd23a'], amount: 140, bgFx },
    rewards: R, shop: [], shopTitle: '',
    getCoins: E.getCoins, addCoins: E.addCoins, grant: E.grant, equip: E.equip, equipped: E.equipped, owns: E.owns,
    buy: () => false,
    redeem: (code) => { const id = CODES[h(code.trim().toUpperCase())]; if (!id) return null; if (E.owns('adv_' + id)) return 'have'; E.grant('adv_' + id); return Object.assign(cd(id), { desc: 'Geheimcode richtig! Das Fahrzeug steht jetzt in deiner Garage.' }); },
    ownedList: () => ER.ADV.filter((v) => E.owns(v.id)).map((v) => ({ id: v.id, icon: '🎄', name: v.n.replace('🎄 ', '') })),
    invTitle: '🎄 Deine Advents-Fahrzeuge', equipText: ' ist jetzt ausgewählt!', invNote: 'Antippen zum Auswählen – du findest sie auch in der Garage.',
    onToggle: (on) => { if (on) E.pause(); }
  });
  const b = A.button('🎄 Adventskalender', 'mb'); b.style.cssText = 'background:linear-gradient(135deg,#1a6a3a,#c0202a);border-color:transparent;grid-column:1/-1;text-align:center;font-family:Rajdhani,sans-serif;font-size:22px;font-weight:700;padding:10px';
  const g = document.querySelector('.mgrid'); if (g) g.appendChild(b);
})();
