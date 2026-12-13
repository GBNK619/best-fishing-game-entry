/* Tideledger main: state, input, loop, poses, DOM panels. Vanilla JS, offline. */
(function () {
  'use strict';
  var D = window.TL_DATA, AU = window.TL_AUDIO, R = window.TL_RENDER;
  var TOTAL_CASTS = 14, LINE_COSTS = [80, 140];

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function $(id) { return document.getElementById(id); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function speciesById(id) { for (var i = 0; i < D.species.length; i++) if (D.species[i].id === id) return D.species[i]; return D.species[0]; }

  var params = new URLSearchParams(window.location.search);
  var seed = parseInt(params.get('seed') || '7', 10);
  if (isNaN(seed)) seed = 7;
  var shot = params.get('shot') || '';

  var S = null;
  var rng = mulberry32(seed);
  var inputHeld = false, suppressPress = false, reelTick = 0;
  var poseFrozen = !!shot; // ?shot= poses hold their exact state for screenshots

  function freshState() {
    rng = mulberry32(seed);
    var log = {};
    D.species.forEach(function (sp) { log[sp.id] = { count: 0, best: 0 }; });
    return {
      phase: 'cover', tod: 0.03, spotIdx: 0, baitIdx: 0,
      castsUsed: 0, coins: 60, totalKg: 0, caught: 0,
      basketCount: 0, basketValue: 0, log: log, best: null,
      baitStock: D.baits.map(function (b) { return b.start; }),
      lineLevel: 0, power: 0, powerDir: 1, aimX: 640, aimY: 592,
      ringX: 660, ringY: 600, bobberX: 660, bobberY: 600,
      fish: null, fishKg: 0, fishValue: 0, tension: 0, distance: 100,
      waitTimer: 0, biteTimer: 0, surgeTimer: 3, surgeState: '', snapTimer: 0,
      ringHit: false, depthZone: 1, lastCatch: null,
      leap: { x: 648, y: 348, species: speciesById('koi') }
    };
  }
  function speciesCount() {
    var n = 0;
    D.species.forEach(function (sp) { if (S.log[sp.id].count > 0) n++; });
    return n;
  }
  function deepUnlocked() { return speciesCount() >= 6 || S.coins >= 150; }
  function castsLeft() { return TOTAL_CASTS - S.castsUsed; }

  function setPrompt(html) { $('promptBar').innerHTML = html; }
  function idlePrompt() {
    if (castsLeft() <= 0) return 'Dusk — the day is done.';
    return 'Cast ' + (S.castsUsed + 1) + ' of 14 · hold <b>SPACE</b>/mouse to charge, release to throw at the ring.';
  }

  /* ---------- panels ---------- */
  function clockText() {
    var mins = Math.round(340 + S.tod * 820);
    var hh = Math.floor(mins / 60), mm = mins % 60;
    var label = S.tod < 0.14 ? 'Dawn' : S.tod < 0.34 ? 'Morning' : S.tod < 0.55 ? 'Midday' :
                S.tod < 0.74 ? 'Afternoon' : S.tod < 0.92 ? 'Golden hour' : 'Dusk';
    return label + ' · ' + (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm;
  }
  function updatePanels() {
    $('hudCasts').textContent = castsLeft() + '/14';
    $('hudFish').textContent = S.caught;
    $('hudKg').textContent = S.totalKg.toFixed(1) + ' kg';
    $('hudCoins').textContent = S.coins;
    $('hudSpecies').textContent = speciesCount() + '/18';
    $('hudSeed').textContent = seed;
    $('clockText').textContent = clockText();
    $('basketText').textContent = S.basketCount + ' fish · ' + S.basketValue + ' coins';
    $('sellVal').textContent = '+' + S.basketValue + ' coins';
    $('sellBtn').disabled = S.basketValue <= 0;
    $('lineVal').textContent = S.lineLevel >= 2 ? 'MAX line' : LINE_COSTS[S.lineLevel] + ' coins';
    $('lineBtn').disabled = S.lineLevel >= 2 || S.coins < LINE_COSTS[S.lineLevel];
    $('logCount').textContent = speciesCount() + ' / 18 species';

    $('spotTabs').innerHTML = D.spots.map(function (sp, i) {
      var locked = sp.locked && !deepUnlocked();
      return '<button class="tabBtn' + (i === S.spotIdx ? ' sel' : '') + (locked ? ' locked' : '') +
        '" data-spot="' + i + '">' + (i + 1) + '. ' + sp.name +
        (locked ? ' 🔒' : '') + '<small>' + (locked ? 'needs 6 species or 150 coins' : sp.desc) + '</small></button>';
    }).join('');

    $('baitTabs').innerHTML = D.baits.map(function (b, i) {
      return '<button class="tabBtn' + (i === S.baitIdx ? ' sel' : '') + '" data-bait="' + i + '">' +
        '<span class="stock">×' + S.baitStock[i] + '</span>' + b.name +
        '<small>' + b.desc + '</small><span class="buy" data-buy="' + i + '">buy ' + b.price + 'c</span></button>';
    }).join('');

    $('logList').innerHTML = D.species.map(function (sp) {
      var e = S.log[sp.id], known = e.count > 0;
      return '<div class="logRow' + (known ? '' : ' unknown') + '">' +
        '<span class="dot" style="background:' + (known ? sp.c1 : '#44555e') + '"></span>' +
        '<span class="nm">' + (known ? sp.name : '???') + '</span>' +
        '<span class="rar ' + sp.rarity + '">' + D.rarityLabel[sp.rarity] + '</span>' +
        '<span class="meta">' + (known ? '×' + e.count + '<br>best ' + e.best.toFixed(2) + ' kg'
                                      : 'try ' + D.spots[sp.spot].name) + '</span></div>';
    }).join('');
  }

  /* ---------- flow ---------- */
  function newRing() {
    S.ringX = 520 + rng() * 270;
    S.ringY = 548 + rng() * 150;
  }
  function toIdle(msg) {
    if (castsLeft() <= 0) { endSession(); return; }
    S.phase = 'idle'; S.fish = null; S.surgeState = '';
    newRing();
    setPrompt(msg || idlePrompt());
    updatePanels();
  }
  function startDay() {
    poseFrozen = false;
    var keepSeed = seed;
    S = freshState(); seed = keepSeed;
    S.phase = 'idle'; S.tod = 0.03;
    document.body.classList.add('playing');
    $('catchCard').classList.add('hidden');
    $('endPanel').classList.add('hidden');
    newRing();
    setPrompt(idlePrompt());
    updatePanels();
  }
  function beginCharge() {
    if (S.baitStock[S.baitIdx] <= 0) {
      AU.denied();
      setPrompt('Out of <b>' + D.baits[S.baitIdx].name + '</b> — buy more in the shop or pick another bait (Q/W/E).');
      return;
    }
    S.phase = 'charging'; S.power = 0; S.powerDir = 1;
    setPrompt('Charging… release to cast. Land in the <b>gold ring</b> for rarer fish!');
  }
  function releaseCast() {
    S.baitStock[S.baitIdx]--;
    S.castsUsed++;
    S.tod = clamp(S.castsUsed / TOTAL_CASTS, 0.03, 1);
    S.bobberX = clamp(330 + S.power * 5.0 + (S.aimX - 620) * 0.35, 352, 845);
    S.bobberY = clamp(498 + S.power * 2.15 + (S.aimY - 590) * 0.3, 505, 738);
    var dx = (S.bobberX - S.ringX) / 56, dy = (S.bobberY - S.ringY) / 17;
    S.ringHit = (dx * dx + dy * dy) <= 1;
    S.depthZone = S.power < 38 ? 0 : S.power < 72 ? 1 : 2;
    S.phase = 'waiting';
    S.waitTimer = 1.1 + rng() * 2.6;
    AU.cast(); setTimeout(function () { AU.splash(); }, 260);
    setPrompt(S.ringHit ? 'Perfect ring landing! Something rare may notice… wait for the <b>!</b>'
                        : 'Bobber down. Wait for the <b>!</b> — pressing early scares the fish.');
    updatePanels();
  }
  function pickFish() {
    var bait = D.baits[S.baitIdx], total = 0, weights = [];
    D.species.forEach(function (sp) {
      var w = D.rarityWeight[sp.rarity];
      if (sp.spot === S.spotIdx) w *= 3.2;
      if (sp.bait === S.baitIdx) w *= 2.4;
      if (sp.depth === S.depthZone) w *= 2.2;
      if (sp.rarity === 'rare') w *= 1 + bait.rareBoost;
      if (sp.rarity === 'legendary') w *= (1 + bait.rareBoost * 0.85) * (S.tod > 0.7 ? 1.8 : 1);
      if (S.ringHit) w *= sp.rarity === 'common' ? 0.7 : sp.rarity === 'uncommon' ? 1.5 : 2.6;
      weights.push(w); total += w;
    });
    var roll = rng() * total, sp = D.species[0];
    for (var i = 0; i < D.species.length; i++) { roll -= weights[i]; if (roll <= 0) { sp = D.species[i]; break; } }
    var ratio = Math.pow(rng(), 1.35);
    S.fish = sp;
    S.fishKg = Math.round((sp.minKg + (sp.maxKg - sp.minKg) * ratio) * 100) / 100;
    S.fishValue = Math.max(1, Math.round(sp.coins * (0.65 + 0.7 * ratio)));
  }
  function hookFish() {
    pickFish();
    S.phase = 'fight';
    S.tension = 34; S.distance = 100; S.snapTimer = 0;
    S.surgeTimer = 2.2 + rng() * 1.6; S.surgeState = '';
    AU.hook();
    setPrompt('Hooked! Hold to reel — release when tension climbs into the red.');
  }
  function landFish() {
    var sp = S.fish, isNew = S.log[sp.id].count === 0;
    S.log[sp.id].count++;
    S.log[sp.id].best = Math.max(S.log[sp.id].best, S.fishKg);
    S.caught++; S.totalKg = Math.round((S.totalKg + S.fishKg) * 100) / 100;
    S.basketCount++; S.basketValue += S.fishValue;
    if (!S.best || S.fishKg > S.best.kg) S.best = { name: sp.name, kg: S.fishKg };
    S.lastCatch = { species: sp, kg: S.fishKg, value: S.fishValue, isNew: isNew };
    S.phase = 'caught'; S.surgeState = '';
    AU.catchFish(sp.rarity === 'rare' || sp.rarity === 'legendary');
    showCatchCard();
    setPrompt('Landed! It goes in the basket — sell it in the shop whenever you like.');
    updatePanels();
  }
  function showCatchCard() {
    var c = S.lastCatch; if (!c) return;
    var rar = $('catchRarity');
    rar.textContent = D.rarityLabel[c.species.rarity];
    rar.className = c.species.rarity;
    $('catchName').textContent = c.species.name;
    $('catchStats').textContent = c.kg.toFixed(2) + ' kg · worth ' + c.value + ' coins';
    $('catchStamp').classList.toggle('hidden', !c.isNew);
    var mc = $('catchFish'), mctx = mc.getContext('2d');
    mctx.clearRect(0, 0, mc.width, mc.height);
    R.drawFish(mctx, mc.width / 2, mc.height / 2, 215, c.species, false, -0.05, false);
    $('catchCard').classList.remove('hidden');
  }
  function dismissCatch() {
    $('catchCard').classList.add('hidden');
    AU.click();
    toIdle();
  }
  function escapeFish(why) {
    AU.escape();
    toIdle(why + ' Casts left: <b>' + castsLeft() + '</b>. ' + idlePrompt());
  }
  function endSession() {
    S.phase = 'end'; S.tod = 1; S.surgeState = '';
    var score = S.coins + S.basketValue + speciesCount() * 25 + Math.round(S.totalKg * 4);
    var grade = score >= 950 ? 'S' : score >= 650 ? 'A' : score >= 400 ? 'B' : 'C';
    $('endGrade').textContent = grade;
    $('endStats').innerHTML =
      '<b>' + S.caught + ' fish</b> · <b>' + S.totalKg.toFixed(1) + ' kg</b> · <b>' +
      speciesCount() + '/18 species</b><br>' + S.coins + ' coins in hand' +
      (S.basketValue ? ' + ' + S.basketValue + ' still in the basket' : '') +
      (S.best ? '<br>Best fish: <b>' + S.best.name + ', ' + S.best.kg.toFixed(2) + ' kg</b>' : '');
    $('endGrid').innerHTML = D.species.map(function (sp) {
      var e = S.log[sp.id];
      return '<div class="' + (e.count ? '' : 'miss') + '">' +
        (e.count ? sp.name.split(' ').pop() + '<br>×' + e.count : '???') + '</div>';
    }).join('');
    $('endPanel').classList.remove('hidden');
    setPrompt('Dusk settles. Grade <b>' + grade + '</b> — press <b>R</b> to fish another day.');
    updatePanels();
  }

  /* ---------- update ---------- */
  function update(dt) {
    if (!S) return;
    if (S.phase === 'charging') {
      S.power += S.powerDir * dt * 95;
      if (S.power >= 100) { S.power = 100; S.powerDir = -1; }
      if (S.power <= 0) { S.power = 0; S.powerDir = 1; }
    } else if (S.phase === 'waiting') {
      S.waitTimer -= dt;
      if (S.waitTimer <= 0) {
        S.phase = 'bite'; S.biteTimer = 0.95;
        AU.bite();
        setPrompt('<b>!</b> NOW — press <b>SPACE</b> or click to hook it!');
      }
    } else if (S.phase === 'bite') {
      S.biteTimer -= dt;
      if (S.biteTimer <= 0) escapeFish('Too slow — it slipped the hook.');
    } else if (S.phase === 'fight') {
      var kg = S.fishKg;
      S.surgeTimer -= dt;
      if (S.surgeState === '' && S.surgeTimer <= 0.6) { S.surgeState = 'warn'; }
      if (S.surgeState === 'warn' && S.surgeTimer <= 0) { S.surgeState = 'surge'; S.surgeTimer = 0.9; AU.surge(); }
      else if (S.surgeState === 'surge' && S.surgeTimer <= 0) { S.surgeState = ''; S.surgeTimer = 2.4 + rng() * 1.8; }
      var surging = S.surgeState === 'surge';
      if (inputHeld) {
        S.distance -= dt * Math.max(9, 27 - kg * 1.15) * (surging ? 0.35 : 1);
        S.tension += dt * (30 + kg * 2.1 - S.lineLevel * 6 + (surging ? 26 : 0));
        reelTick -= dt;
        if (reelTick <= 0) { AU.reel(); reelTick = 0.09; }
      } else {
        S.tension -= dt * 36;
        S.distance += dt * (surging ? 13 : 4.5);
      }
      S.tension = clamp(S.tension, 0, 100);
      S.distance = clamp(S.distance, 0, 112);
      if (S.tension >= 100) {
        S.snapTimer += dt;
        if (S.snapTimer > 0.65 + S.lineLevel * 0.3) {
          AU.snap();
          escapeFish('SNAP! The line gave out at full tension.');
          return;
        }
      } else S.snapTimer = Math.max(0, S.snapTimer - dt * 2);
      if (S.distance <= 0) landFish();
      else if (S.distance >= 112) escapeFish('It ran to the deep and shook free.');
    }
  }

  /* ---------- input ---------- */
  function pressDown() {
    AU.unlock();
    if (suppressPress) return;
    if (S.phase === 'cover') { startDay(); suppressPress = true; return; }
    if (S.phase === 'idle') beginCharge();
    else if (S.phase === 'waiting') escapeFish('Too eager — you scared it off.');
    else if (S.phase === 'bite') hookFish();
    else if (S.phase === 'caught') dismissCatch();
  }
  function pressUp() {
    if (suppressPress) { suppressPress = false; return; }
    if (S.phase === 'charging') releaseCast();
  }
  function selectSpot(i) {
    if (D.spots[i].locked && !deepUnlocked()) {
      AU.denied();
      setPrompt('🔒 <b>Deep Channel</b> needs 6 species logged or 150 coins. You have ' +
        speciesCount() + ' species and ' + S.coins + ' coins.');
      return;
    }
    if (S.phase !== 'idle' && S.phase !== 'cover') return;
    S.spotIdx = i; AU.click(); updatePanels();
    if (S.phase === 'idle') setPrompt('<b>' + D.spots[i].name + '</b> — ' + D.spots[i].desc + '. ' + idlePrompt());
  }
  function selectBait(i) {
    if (S.phase !== 'idle' && S.phase !== 'cover') return;
    S.baitIdx = i; AU.click(); updatePanels();
  }

  document.addEventListener('keydown', function (e) {
    if (e.repeat) { if (e.code === 'Space') e.preventDefault(); return; }
    AU.unlock();
    if (e.code === 'Space') { e.preventDefault(); inputHeld = true; pressDown(); }
    else if (e.key >= '1' && e.key <= '4') selectSpot(parseInt(e.key, 10) - 1);
    else if (e.key === 'q' || e.key === 'Q') selectBait(0);
    else if (e.key === 'w' || e.key === 'W') selectBait(1);
    else if (e.key === 'e' || e.key === 'E') selectBait(2);
    else if (e.key === 'ArrowLeft') { S.aimX = clamp(S.aimX - 26, 360, 845); }
    else if (e.key === 'ArrowRight') { S.aimX = clamp(S.aimX + 26, 360, 845); }
    else if (e.key === 'ArrowUp') { S.aimY = clamp(S.aimY - 20, 505, 738); }
    else if (e.key === 'ArrowDown') { S.aimY = clamp(S.aimY + 20, 505, 738); }
    else if (e.key === 'h' || e.key === 'H' || e.key === '?') $('helpOverlay').classList.toggle('hidden');
    else if (e.key === 'm' || e.key === 'M') toggleMute();
    else if (e.key === 'r' || e.key === 'R') startDay();
    else if (e.key === 'Enter' && S.phase === 'cover') startDay();
  });
  document.addEventListener('keyup', function (e) {
    if (e.code === 'Space') { e.preventDefault(); inputHeld = false; pressUp(); }
  });

  var cv = $('cv');
  function canvasPos(e) {
    var r = cv.getBoundingClientRect();
    return { x: (e.clientX - r.left) * 880 / r.width, y: (e.clientY - r.top) * 800 / r.height };
  }
  cv.addEventListener('mousemove', function (e) {
    var p = canvasPos(e);
    if (S.phase === 'idle' || S.phase === 'charging') {
      S.aimX = clamp(p.x, 360, 845); S.aimY = clamp(p.y, 505, 738);
    }
  });
  cv.addEventListener('mousedown', function (e) { e.preventDefault(); inputHeld = true; pressDown(); });
  document.addEventListener('mouseup', function () {
    if (inputHeld) { inputHeld = false; pressUp(); }
  });

  function toggleMute() {
    var m = AU.toggleMute();
    $('muteBtn').textContent = m ? '♪ Muted' : '♪ Sound on';
  }
  $('muteBtn').addEventListener('click', function () { AU.unlock(); toggleMute(); });
  $('helpOpen').addEventListener('click', function () { $('helpOverlay').classList.remove('hidden'); });
  $('helpBtn').addEventListener('click', function () { $('helpOverlay').classList.add('hidden'); });
  $('catchBtn').addEventListener('click', function () { if (S.phase === 'caught') dismissCatch(); });
  $('againBtn').addEventListener('click', startDay);
  $('sellBtn').addEventListener('click', function () {
    if (S.basketValue <= 0) return;
    S.coins += S.basketValue; S.basketCount = 0; S.basketValue = 0;
    AU.coin(); setPrompt('Basket sold. Coins: <b>' + S.coins + '</b>.' +
      (deepUnlocked() ? ' The Deep Channel is open to you.' : ''));
    updatePanels();
  });
  $('lineBtn').addEventListener('click', function () {
    if (S.lineLevel >= 2 || S.coins < LINE_COSTS[S.lineLevel]) return;
    S.coins -= LINE_COSTS[S.lineLevel]; S.lineLevel++;
    AU.coin();
    setPrompt('Line upgraded to level <b>' + S.lineLevel + '</b> — it forgives red tension longer.');
    updatePanels();
  });
  $('spotTabs').addEventListener('click', function (e) {
    var b = e.target.closest('[data-spot]');
    if (b) selectSpot(parseInt(b.getAttribute('data-spot'), 10));
  });
  $('baitTabs').addEventListener('click', function (e) {
    var buy = e.target.closest('[data-buy]');
    if (buy) {
      var i = parseInt(buy.getAttribute('data-buy'), 10), price = D.baits[i].price;
      if (S.coins >= price) {
        S.coins -= price; S.baitStock[i] += 3; AU.coin();
        setPrompt('Bought 3 × <b>' + D.baits[i].name + '</b> for ' + price + ' coins.');
      } else { AU.denied(); setPrompt('Not enough coins for <b>' + D.baits[i].name + '</b> — sell your basket first.'); }
      updatePanels();
      return;
    }
    var b = e.target.closest('[data-bait]');
    if (b) selectBait(parseInt(b.getAttribute('data-bait'), 10));
  });

  /* ---------- deterministic screenshot poses ---------- */
  function presetLog(entries) {
    entries.forEach(function (en) {
      S.log[en[0]].count = en[1]; S.log[en[0]].best = en[2];
    });
  }
  function applyPose(name) {
    S = freshState();
    if (name === 'start') {
      S.phase = 'cover'; S.tod = 0.04; S.spotIdx = 0; S.baitIdx = 2;
      S.castsUsed = 5; S.coins = 186; S.caught = 11; S.totalKg = 12.4;
      S.basketCount = 3; S.basketValue = 84;
      S.baitStock = [6, 4, 1];
      presetLog([['minnow',3,0.31],['perch',2,0.84],['guppy',2,0.2],['mullet',1,1.22],
                 ['tilapia',1,1.05],['koi',1,2.86],['bass',1,1.94]]);
      S.best = { name: 'Golden Koi', kg: 2.86 };
      S.ringX = 668; S.ringY = 612;
      setPrompt('One dawn-to-dusk day · 14 casts · press <b>SPACE</b> to start fishing');
    } else if (name === 'play') {
      document.body.classList.add('playing');
      S.phase = 'fight'; S.tod = 0.38; S.spotIdx = 2; S.baitIdx = 1;
      S.castsUsed = 6; S.coins = 132; S.caught = 7; S.totalKg = 9.8;
      S.basketCount = 4; S.basketValue = 96; S.baitStock = [5, 3, 2]; S.lineLevel = 1;
      presetLog([['perch',2,0.84],['catfish',2,1.87],['bass',1,2.31],['shrimpEel',1,0.92],['mullet',1,1.22]]);
      S.best = { name: 'Mangrove Bass', kg: 2.31 };
      S.fish = speciesById('pike'); S.fishKg = 3.42; S.fishValue = 74;
      S.tension = 84; S.distance = 36; S.surgeState = 'warn'; S.surgeTimer = 0.55;
      setPrompt('Hold to reel — release when tension climbs into the red. It is about to surge…');
    } else if (name === 'return') {
      document.body.classList.add('playing');
      S.phase = 'caught'; S.tod = 0.74; S.spotIdx = 3; S.baitIdx = 2;
      S.castsUsed = 10; S.coins = 214; S.caught = 12; S.totalKg = 21.7;
      S.basketCount = 5; S.basketValue = 412; S.baitStock = [4, 3, 1]; S.lineLevel = 1;
      presetLog([['minnow',2,0.31],['perch',2,0.84],['mullet',2,1.22],['snapper',1,2.44],
                 ['trout',1,1.63],['koi',1,2.86],['tuna',1,4.9],['opah',1,5.62]]);
      S.best = { name: 'Ember Opah', kg: 5.62 };
      S.lastCatch = { species: speciesById('opah'), kg: 5.62, value: 318, isNew: true };
      showCatchCard();
      setPrompt('Golden hour, and the ledger gains a legend. Sell the basket or keep casting?');
    } else if (name === 'end') {
      document.body.classList.add('playing');
      S.castsUsed = 14; S.coins = 486; S.caught = 16; S.totalKg = 28.4;
      S.basketCount = 0; S.basketValue = 0; S.baitStock = [2, 1, 0]; S.lineLevel = 2;
      S.spotIdx = 3; S.baitIdx = 2;
      presetLog([['minnow',3,0.31],['perch',2,0.84],['guppy',1,0.2],['mullet',2,1.22],
                 ['tilapia',1,1.05],['catfish',1,1.87],['bass',1,2.31],['snapper',1,2.44],
                 ['koi',1,2.86],['pike',1,3.42],['tuna',1,4.9],['levi',1,9.8]]);
      S.caught = 16;
      S.best = { name: 'Dusk Leviathan', kg: 9.8 };
      endSession();
    } else {
      S.phase = 'cover';
      setPrompt('One dawn-to-dusk day · 14 casts · press <b>SPACE</b> to start fishing');
    }
    updatePanels();
  }

  /* ---------- boot + loop ---------- */
  function fitStage() {
    var s = Math.min(window.innerWidth / 1280, window.innerHeight / 800);
    $('stage').style.transform = 'scale(' + s + ')';
  }
  window.addEventListener('resize', fitStage);
  fitStage();
  applyPose(shot);
  window.TL_STATE = function () { return S; };

  var ctx = cv.getContext('2d');
  var last = performance.now();
  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!poseFrozen) update(dt);
    R.draw(ctx, S, now);
    requestAnimationFrame(frame);
  }
  R.draw(ctx, S, performance.now()); // first frame complete for screenshots
  requestAnimationFrame(frame);
})();
