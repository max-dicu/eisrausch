'use strict';
// Eisrausch: Sprachen + eigene Sprachwahl im Renn-Look (schräge Eis-Kacheln)
(function () {
  if (!window.LangKit) return;
  const data = `Extrem-Winterrennen|Extreme winter racing|Curse extreme de iarnă|Екстремни зимни състезания|Ekstrem kış yarışı|Экстремальные зимние гонки
RENNEN|RACE|CURSĂ|СЪСТЕЗАНИЕ|YARIŞ|ГОНКА
24 Cups · 120 Strecken|24 cups · 120 tracks|24 cupe · 120 trasee|24 купи · 120 писти|24 kupa · 120 pist|24 кубка · 120 трасс
SCHNELLSTART|QUICK START|START RAPID|БЪРЗ СТАРТ|HIZLI BAŞLA|БЫСТРЫЙ СТАРТ
Zufällige offene Strecke|Random unlocked track|Traseu deblocat aleatoriu|Случайна отключена писта|Rastgele açık pist|Случайная открытая трасса
GARAGE|GARAGE|GARAJ|ГАРАЖ|GARAJ|ГАРАЖ
Schlitten · Ski · Boards|Sleds · Skis · Boards|Sănii · Schiuri · Plăci|Шейни · Ски · Бордове|Kızaklar · Kayaklar · Kaykaylar|Санки · Лыжи · Доски
PROFIL|PROFILE|PROFIL|ПРОФИЛ|PROFİL|ПРОФИЛЬ
Level, Medaillen, Crashs|Level, medals, crashes|Nivel, medalii, accidente|Ниво, медали, катастрофи|Seviye, madalyalar, kazalar|Уровень, медали, аварии
OPTIONEN|OPTIONS|OPȚIUNI|ОПЦИИ|SEÇENEKLER|ОПЦИИ
Steuerung, Ton, Grafik|Controls, sound, graphics|Control, sunet, grafică|Управление, звук, графика|Kontroller, ses, grafik|Управление, звук, графика
← Zurück|← Back|← Înapoi|← Назад|← Geri|← Назад
Level|Level|Nivel|Ниво|Seviye|Уровень
LEVEL|LEVEL|NIVEL|НИВО|SEVİYE|УРОВЕНЬ
Alpin|Alpine|Alpin|Алпийски|Alp|Альпы
Wald|Forest|Pădure|Гора|Orman|Лес
Stadt|City|Oraș|Град|Şehir|Город
Spezial|Special|Special|Специален|Özel|Особый
Bestzeit|Best time|Cel mai bun timp|Най-добро време|En iyi süre|Лучшее время
Platz|Place|Locul|Място|Sıra|Место
Morgen|Morning|Dimineață|Сутрин|Sabah|Утро
Mittag|Noon|Prânz|Обед|Öğle|Полдень
Abend|Evening|Seară|Вечер|Akşam|Вечер
Nacht|Night|Noapte|Нощ|Gece|Ночь
klar|clear|senin|ясно|açık|ясно
leichter Schnee|light snow|ninsoare ușoară|лек сняг|hafif kar|небольшой снег
Schneefall|snowfall|ninsoare|снеговалеж|kar yağışı|снегопад
Nebel|fog|ceață|мъгла|sis|туман
Schneesturm|blizzard|viscol|виелица|kar fırtınası|метель
Föhn|warm wind|vânt cald|топъл вятър|sıcak rüzgar|тёплый ветер
Schlitten|Sled|Sanie|Шейна|Kızak|Санки
Snowboard|Snowboard|Snowboard|Сноуборд|Snowboard|Сноуборд
Holzschlitten|Wooden sled|Sanie de lemn|Дървена шейна|Tahta kızak|Деревянные санки
Rennrodel|Racing luge|Sanie de curse|Състезателна шейна|Yarış kızağı|Гоночные сани
Plastikbob|Plastic bob|Bob de plastic|Пластмасов боб|Plastik bob|Пластиковый боб
Carving-Ski|Carving skis|Schiuri carving|Карвинг ски|Carving kayak|Карвинговые лыжи
Abfahrtsski|Downhill skis|Schiuri de coborâre|Ски за спускане|İniş kayağı|Скоростные лыжи
Freeride-Ski|Freeride skis|Schiuri freeride|Фрирайд ски|Freeride kayak|Фрирайд-лыжи
Freestyle-Board|Freestyle board|Placă freestyle|Фрийстайл борд|Freestyle tahta|Фристайл-доска
Alpin-Raceboard|Alpine race board|Placă de curse alpină|Алпийски състезателен борд|Alp yarış tahtası|Гоночная доска
Powder-Board|Powder board|Placă de zăpadă afânată|Борд за пухкав сняг|Toz kar tahtası|Пухляковая доска
ausgewogen|balanced|echilibrat|балансиран|dengeli|сбалансированный
mehr Halt|more grip|mai multă aderență|повече сцепление|daha fazla tutuş|больше сцепления
Höchsttempo|top speed|viteză maximă|максимална скорост|en yüksek hız|макс. скорость
wendig|agile|agil|пъргав|çevik|манёвренный
robust|tough|robust|здрав|sağlam|прочный
Luftkünstler|air artist|artist în aer|въздушен артист|hava ustası|мастер полёта
Gleiter|glider|alunecător|плъзгач|kaydırıcı|скользящий
wild|wild|sălbatic|див|vahşi|дикий
Adventskalender-Exklusiv|Advent calendar exclusive|Exclusiv calendar de Advent|Ексклузив от адвент календара|Advent takvimine özel|Эксклюзив адвент-календаря
Tempo|Speed|Viteză|Скорост|Hız|Скорость
Halt|Grip|Aderență|Сцепление|Tutuş|Сцепление
Wendigkeit|Agility|Agilitate|Пъргавина|Çeviklik|Манёвренность
Robust|Toughness|Rezistență|Здравина|Dayanıklılık|Прочность
Luft|Air|Aer|Въздух|Hava|Полёт
✔ Ausgewählt|✔ Selected|✔ Selectat|✔ Избрано|✔ Seçildi|✔ Выбрано
Auswählen|Select|Alege|Избери|Seç|Выбрать
Hauptfarbe|Main color|Culoare principală|Основен цвят|Ana renk|Основной цвет
Akzent|Accent|Accent|Акцент|Vurgu|Акцент
Handschuhe & Helm|Gloves & helmet|Mănuși și cască|Ръкавици и каска|Eldiven ve kask|Перчатки и шлем
XP|XP|XP|XP|XP|XP
Rennen|Races|Curse|Състезания|Yarışlar|Гонки
Siege|Wins|Victorii|Победи|Galibiyetler|Победы
Crashs|Crashes|Accidente|Катастрофи|Kazalar|Аварии
km gefahren|km driven|km parcurși|изминати км|km sürüş|км пройдено
🥇 Gold|🥇 Gold|🥇 Aur|🥇 Злато|🥇 Altın|🥇 Золото
🥈 Silber|🥈 Silver|🥈 Argint|🥈 Сребро|🥈 Gümüş|🥈 Серебро
🥉 Bronze|🥉 Bronze|🥉 Bronz|🥉 Бронз|🥉 Bronz|🥉 Бронза
Strecken|Tracks|Trasee|Писти|Pistler|Трассы
Lenk-Empfindlichkeit|Steering sensitivity|Sensibilitate direcție|Чувствителност на завиване|Direksiyon hassasiyeti|Чувствительность руля
Kamera-Wackeln|Camera shake|Tremurul camerei|Клатене на камерата|Kamera sarsıntısı|Тряска камеры
Musik|Music|Muzică|Музика|Müzik|Музыка
Effekte|Effects|Efecte|Ефекти|Efektler|Эффекты
Grafik|Graphics|Grafică|Графика|Grafik|Графика
Schnell|Fast|Rapid|Бързо|Hızlı|Быстро
Schön|Pretty|Frumos|Красиво|Güzel|Красиво
Steuerung:|Controls:|Control:|Управление:|Kontroller:|Управление:
Handy:|Phone:|Telefon:|Телефон:|Telefon:|Телефон:
Crash:|Crash:|Accident:|Катастрофа:|Kaza:|Авария:
A/D oder ←/→ lenken · W/↑ Anschieben am Start, danach Hocke (schneller, aber weniger wendig) · S/↓ bremsen · Leertaste springen (Ski & Board) · R Neustart · Esc Pause. Gamepad geht auch.|A/D or ←/→ steer · W/↑ push off at the start, then tuck (faster, but less agile) · S/↓ brake · Space jump (skis & board) · R restart · Esc pause. Gamepads work too.|A/D sau ←/→ direcție · W/↑ împinge la start, apoi ghemuit (mai rapid, dar mai puțin agil) · S/↓ frână · Spațiu sari (schiuri și placă) · R repornire · Esc pauză. Merge și cu gamepad.|A/D или ←/→ завиване · W/↑ отблъскване на старта, после клек (по-бързо, но по-малко пъргаво) · S/↓ спирачка · Интервал скок (ски и борд) · R рестарт · Esc пауза. Работи и с геймпад.|A/D veya ←/→ yön · W/↑ başta it, sonra çömel (daha hızlı ama daha az çevik) · S/↓ fren · Boşluk zıpla (kayak ve tahta) · R yeniden · Esc duraklat. Oyun kolu da çalışır.|A/D или ←/→ руль · W/↑ толчок на старте, потом стойка (быстрее, но менее манёвренно) · S/↓ тормоз · Пробел прыжок (лыжи и доска) · R заново · Esc пауза. Геймпад тоже работает.
linke/rechte Bildschirmseite halten = lenken, Knöpfe für Hocke, Bremse, Sprung.|hold the left/right side of the screen = steer, buttons for tuck, brake, jump.|ține apăsat stânga/dreapta ecranului = direcție, butoane pentru ghemuit, frână, săritură.|задръж лявата/дясната страна на екрана = завиване, бутони за клек, спирачка, скок.|ekranın sol/sağ tarafını basılı tut = yön, çömelme, fren, zıplama düğmeleri.|держи левую/правую сторону экрана = руль, кнопки для стойки, тормоза, прыжка.
Zu harte Landung, quer landen, Baum, Felsen, Hauswand oder Abgrund – dann geht's von vorne los.|Landing too hard, landing sideways, tree, rock, house wall or cliff – then you start over.|Aterizare prea dură, aterizare de-a curmezișul, copac, stâncă, zid sau prăpastie – atunci o iei de la capăt.|Твърде силно приземяване, странично приземяване, дърво, скала, стена или пропаст – и започваш отначало.|Çok sert iniş, yan iniş, ağaç, kaya, duvar veya uçurum – sonra baştan başlarsın.|Слишком жёсткая посадка, боком, дерево, скала, стена или обрыв – и всё сначала.
KM/H|KM/H|KM/H|КМ/Ч|KM/S|КМ/Ч
CRASH|CRASH|ACCIDENT|КАТАСТРОФА|KAZA|АВАРИЯ
Quer gelandet|Landed sideways|Aterizat de-a curmezișul|Приземи се странично|Yan indin|Приземлился боком
Harte Landung|Hard landing|Aterizare dură|Твърдо приземяване|Sert iniş|Жёсткая посадка
Abgestürzt|Fell off the cliff|Căzut în prăpastie|Падна в пропастта|Uçurumdan düştün|Сорвался в пропасть
Gegen einen Baum|Hit a tree|Lovit un copac|Удари дърво|Ağaca çarptın|Врезался в дерево
Gegen eine Hauswand|Hit a house wall|Lovit un zid|Удари стена|Duvara çarptın|Врезался в стену дома
Gegen die Eiswand|Hit the ice wall|Lovit peretele de gheață|Удари ледената стена|Buz duvarına çarptın|Врезался в ледяную стену
In die Bande|Into the barrier|În parapet|В бариерата|Bariyere çarptın|В бортик
Gegen ein Hindernis|Hit an obstacle|Lovit un obstacol|Удари препятствие|Engele çarptın|Врезался в препятствие
Gegen einen Eiszapfen|Hit an icicle|Lovit un țurțure|Удари ледена висулка|Buz sarkıtına çarptın|Врезался в сосульку
Gegen einen Felsen|Hit a rock|Lovit o stâncă|Удари скала|Kayaya çarptın|Врезался в скалу
Zusammenstoß mit|Collision with|Coliziune cu|Сблъсък с|Çarpışma:|Столкновение с
der Strecke|of the track|din traseu|от пистата|pistin|трассы
Sofort neu starten|Restart now|Repornește acum|Рестартирай сега|Hemen yeniden başla|Начать заново
NEUE BESTZEIT|NEW BEST TIME|NOU RECORD|НОВО НАЙ-ДОБРО ВРЕМЕ|YENİ REKOR|НОВЫЙ РЕКОРД
Keine Medaille|No medal|Nicio medalie|Без медал|Madalya yok|Нет медали
Gold ab|Gold from|Aur de la|Злато от|Altın:|Золото с
Spitze|Top speed|Viteză maximă|Макс. скорост|Azami hız|Максимум
Nächste Strecke|Next track|Traseul următor|Следваща писта|Sonraki pist|Следующая трасса
PAUSE|PAUSE|PAUZĂ|ПАУЗА|DURAKLATILDI|ПАУЗА
BREMSE|BRAKE|FRÂNĂ|СПИРАЧКА|FREN|ТОРМОЗ
HOCKE|TUCK|GHEMUIT|КЛЕК|ÇÖMEL|СТОЙКА
SPRUNG|JUMP|SARI|СКОК|ZIPLA|ПРЫЖОК
LOS!|GO!|START!|ТРЪГВАЙ!|BAŞLA!|ВПЕРЁД!
Zu wenig Münzen|Not enough coins|Prea puține monede|Твърде малко монети|Yetersiz altın|Мало монет
EISRAUSCH ADVENT|EISRAUSCH ADVENT|ADVENT EISRAUSCH|АДВЕНТ EISRAUSCH|EISRAUSCH ADVENT|АДВЕНТ EISRAUSCH
🎄 Deine Advents-Fahrzeuge|🎄 Your advent vehicles|🎄 Vehiculele tale de Advent|🎄 Твоите адвент превозни средства|🎄 Advent araçların|🎄 Твой адвент-транспорт
Antippen zum Auswählen – du findest sie auch in der Garage.|Tap to select – you'll also find them in the garage.|Atinge pentru a alege – le găsești și în garaj.|Докосни, за да избереш – има ги и в гаража.|Seçmek için dokun – garajda da bulursun.|Нажми, чтобы выбрать – они есть и в гараже.`;
  const msgs = [
    [/^(\d+) von (\d+) Fahrzeugen in deiner Garage$/, ['$1 of $2 vehicles in your garage', '$1 din $2 vehicule în garajul tău', '$1 от $2 превозни средства в гаража ти', 'Garajında $2 araçtan $1', '$1 из $2 машин в твоём гараже']],
    [/^Neustart in (\d+) …$/, ['Restart in $1 …', 'Repornire în $1 …', 'Рестарт след $1 …', '$1 sn içinde yeniden …', 'Заново через $1 …']],
    [/^(\d)\. Platz$/, ['Place $1', 'Locul $1', '$1. място', '$1. sıra', '$1 место']],
    [/^Wetter: (.+)$/, ['Weather: $1', 'Vreme: $1', 'Време: $1', 'Hava: $1', 'Погода: $1']],
    [/^Sprung: ([\d.]+) s Flug$/, ['Jump: $1 s airtime', 'Săritură: $1 s în aer', 'Скок: $1 с във въздуха', 'Zıplama: $1 sn havada', 'Прыжок: $1 с в воздухе']],
    [/^(.+) ist gestürzt!$/, ['$1 crashed!', '$1 a căzut!', '$1 падна!', '$1 düştü!', '$1 упал!']],
    [/^Gekauft: (.+)$/, ['Bought: $1', 'Cumpărat: $1', 'Купено: $1', 'Satın alındı: $1', 'Куплено: $1']],
    [/^Erst ab Level (\d+)$/, ['Only from level $1', 'Doar de la nivelul $1', 'Едва от ниво $1', 'Ancak seviye $1 ile', 'Только с уровня $1']],
    [/ – gesperrt: 3 Podestplätze im vorigen Cup oder Level (\d+)$/, [' – locked: 3 podiums in the previous cup or level $1', ' – blocat: 3 podiumuri în cupa anterioară sau nivelul $1', ' – заключено: 3 подиума в предишната купа или ниво $1', ' – kilitli: önceki kupada 3 podyum veya seviye $1', ' – закрыто: 3 подиума в прошлом кубке или уровень $1']]
  ];
  const css = `.lk-root{background:radial-gradient(circle at 50% 30%,#1a3a6a,#0b1220 70%);font-family:Rajdhani,Inter,sans-serif;color:#eaf3ff;flex-direction:column;padding:16px;transition:opacity .4s}
.lk-root.lk-out{opacity:0}
.lk-root .lk-snow{position:absolute;inset:0;pointer-events:none;background-image:radial-gradient(2px 2px at 20% 30%,#fff,transparent),radial-gradient(2px 2px at 70% 60%,#fff,transparent),radial-gradient(1.5px 1.5px at 40% 80%,#fff,transparent),radial-gradient(2px 2px at 85% 20%,#fff,transparent),radial-gradient(1.5px 1.5px at 10% 70%,#fff,transparent);background-size:300px 300px;animation:lkSnow 6s linear infinite;opacity:.6}
@keyframes lkSnow{to{background-position:-120px 300px}}
.lk-root h1{margin:0;font-size:clamp(40px,9vw,84px);line-height:.9;letter-spacing:.04em;background:linear-gradient(180deg,#fff 25%,#9fd8ff 70%,#4a8ad8);-webkit-background-clip:text;background-clip:text;color:transparent;font-weight:700}
.lk-root .lk-sub{letter-spacing:.4em;color:#9fd8ff;font-size:14px;margin:8px 0 22px;min-height:18px;text-transform:uppercase}
.lk-root .lk-grid{display:grid;grid-template-columns:repeat(3,minmax(0,200px));gap:12px;position:relative}
.lk-root button{font-family:inherit;font-weight:700;font-size:22px;letter-spacing:.04em;color:#eaf3ff;background:rgba(12,20,36,.7);border:1px solid rgba(160,200,255,.3);border-radius:10px;padding:14px 10px;transform:skewX(-10deg);cursor:pointer;transition:.15s;display:flex;align-items:center;gap:10px;justify-content:center}
.lk-root button span{transform:skewX(10deg);display:inline-block}
.lk-root button:hover,.lk-root button:focus-visible{background:rgba(159,216,255,.2);border-color:#9fd8ff;outline:none;transform:skewX(-10deg) translateY(-3px)}
.lk-root button.lk-cur{border-color:#ff3b5c;box-shadow:inset 4px 0 0 #ff3b5c}
@media (max-width:640px){.lk-root .lk-grid{grid-template-columns:repeat(2,minmax(0,1fr));width:100%}.lk-root button{font-size:18px;padding:12px 6px}}
@media (max-height:460px){.lk-root h1{font-size:36px}.lk-root .lk-sub{margin:4px 0 10px}.lk-root .lk-grid{grid-template-columns:repeat(3,minmax(0,180px))}.lk-root button{padding:9px 6px;font-size:17px}}`;
  const HEAD = ['Sprache wählen', 'Choose language', 'Alege limba', 'Избери език', 'Dil seç', 'Выбери язык'];
  window.LANG = LangKit.create({
    key: 'eisrausch', data, msgs, css,
    render(root, LANGS, cur, choose) {
      root.insertAdjacentHTML('beforeend', '<div class="lk-snow"></div><h1>EISRAUSCH</h1><div class="lk-sub"></div><div class="lk-grid"></div>');
      const g = root.querySelector('.lk-grid'), sub = root.querySelector('.lk-sub');
      let k = 0; sub.textContent = HEAD[0]; const iv = setInterval(() => { if (!root.isConnected) return clearInterval(iv); k = (k + 1) % HEAD.length; sub.textContent = HEAD[k]; }, 1400);
      for (const [id, name, flag] of LANGS) { const b = document.createElement('button'); b.className = id === cur ? 'lk-cur' : ''; b.innerHTML = `<span>${flag}</span><span>${name}</span>`; b.onclick = () => choose(id); g.appendChild(b); }
    },
    button() { const t = document.getElementById('top'); if (!t) return null; const b = document.createElement('button'); b.className = 'chip'; b.style.cssText = 'color:#eaf3ff;cursor:pointer'; b.textContent = '🌍'; b.title = 'Sprache'; t.prepend(b); return b; }
  });
})();
