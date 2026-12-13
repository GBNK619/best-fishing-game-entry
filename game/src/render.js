/* Tideledger renderer: one rich canvas scene, all shapes drawn in code. */
window.TL_RENDER = (function () {
  'use strict';
  var W = 880, H = 800, WATER_Y = 438;

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function hexRgb(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
  function mix(h1, h2, t) {
    var a = hexRgb(h1), b = hexRgb(h2);
    return 'rgb(' + Math.round(lerp(a[0], b[0], t)) + ',' + Math.round(lerp(a[1], b[1], t)) + ',' + Math.round(lerp(a[2], b[2], t)) + ')';
  }
  // tod: 0 dawn, .35 noon, .72 golden, 1 dusk
  var SKY = [
    { t: 0,    top:'#3a4a7d', mid:'#e8845a', low:'#ffd9a0', water1:'#2e7d8c', water2:'#123f52', sun:'#ffb35c' },
    { t: 0.35, top:'#3d8fd1', mid:'#8fd0ee', low:'#e8f7ff', water1:'#2ea3b8', water2:'#14506b', sun:'#fff3b0' },
    { t: 0.72, top:'#5a5aa8', mid:'#f0915a', low:'#ffd166', water1:'#2e7d8c', water2:'#16324e', sun:'#ff9a3d' },
    { t: 1,    top:'#1c2340', mid:'#7a4a6b', low:'#e8845a', water1:'#1d4a63', water2:'#0a2436', sun:'#ff7a4d' }
  ];
  function palette(tod) {
    var i = 0;
    while (i < SKY.length - 2 && tod > SKY[i + 1].t) i++;
    var a = SKY[i], b = SKY[i + 1], f = clamp((tod - a.t) / (b.t - a.t), 0, 1), out = {};
    for (var k in a) if (k !== 't') out[k] = mix(a[k], b[k], f);
    return out;
  }
  function hash(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

  function drawFish(ctx, x, y, size, sp, flip, angle, silhouette) {
    ctx.save();
    ctx.translate(x, y); ctx.rotate(angle || 0); ctx.scale(flip ? -1 : 1, 1);
    var L = size * sp.shape, Hh = size * 0.52;
    var c1 = silhouette ? 'rgba(10,40,55,0.55)' : sp.c1;
    var c2 = silhouette ? 'rgba(10,40,55,0.55)' : sp.c2;
    // tail
    ctx.fillStyle = c2;
    ctx.beginPath();
    ctx.moveTo(-L * 0.42, 0);
    ctx.lineTo(-L * 0.72, -Hh * 0.62);
    ctx.quadraticCurveTo(-L * 0.6, 0, -L * 0.72, Hh * 0.62);
    ctx.closePath(); ctx.fill();
    // body
    var g = ctx.createLinearGradient(0, -Hh / 2, 0, Hh / 2);
    g.addColorStop(0, c1); g.addColorStop(1, c2);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-L * 0.5, 0);
    ctx.quadraticCurveTo(-L * 0.1, -Hh * 0.62, L * 0.34, -Hh * 0.3);
    ctx.quadraticCurveTo(L * 0.56, 0, L * 0.34, Hh * 0.3);
    ctx.quadraticCurveTo(-L * 0.1, Hh * 0.62, -L * 0.5, 0);
    ctx.closePath(); ctx.fill();
    if (!silhouette) {
      ctx.save(); ctx.clip();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath(); ctx.ellipse(L * 0.05, Hh * 0.28, L * 0.42, Hh * 0.3, 0, 0, 7); ctx.fill();
      ctx.fillStyle = c2;
      var i;
      if (sp.pattern === 'stripes') {
        ctx.globalAlpha = 0.55;
        for (i = 0; i < 4; i++) { ctx.beginPath(); ctx.ellipse(-L * 0.28 + i * L * 0.18, 0, L * 0.045, Hh * 0.55, 0.25, 0, 7); ctx.fill(); }
      } else if (sp.pattern === 'bands') {
        ctx.globalAlpha = 0.5;
        for (i = 0; i < 3; i++) ctx.fillRect(-L * 0.3 + i * L * 0.26, -Hh * 0.6, L * 0.11, Hh * 1.2);
      } else if (sp.pattern === 'spots') {
        ctx.globalAlpha = 0.6;
        for (i = 0; i < 9; i++) {
          ctx.beginPath();
          ctx.arc(-L * 0.38 + hash(i * 3 + L) * L * 0.8, (hash(i * 7 + L) - 0.5) * Hh * 0.75, size * 0.055, 0, 7);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      ctx.restore();
      // dorsal + pectoral fins
      ctx.fillStyle = c2;
      ctx.beginPath();
      ctx.moveTo(-L * 0.18, -Hh * 0.42);
      ctx.quadraticCurveTo(L * 0.05, -Hh * (sp.pattern === 'fin' ? 1.05 : 0.78), L * 0.22, -Hh * 0.34);
      ctx.quadraticCurveTo(0, -Hh * 0.3, -L * 0.18, -Hh * 0.42);
      ctx.fill();
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.moveTo(L * 0.12, Hh * 0.12);
      ctx.quadraticCurveTo(-L * 0.05, Hh * 0.55, L * 0.2, Hh * 0.42);
      ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 1;
      // gill + eye + mouth
      ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = Math.max(1.5, size * 0.02);
      ctx.beginPath(); ctx.arc(L * 0.3, 0, Hh * 0.34, -1.1, 1.1); ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(L * 0.38, -Hh * 0.14, size * 0.075, 0, 7); ctx.fill();
      ctx.fillStyle = '#14202a';
      ctx.beginPath(); ctx.arc(L * 0.4, -Hh * 0.14, size * 0.042, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath(); ctx.arc(L * 0.5, Hh * 0.08, size * 0.06, 0.4, 2.4); ctx.stroke();
    }
    ctx.restore();
  }

  function reeds(ctx, x, baseY, n, hgt, color, t) {
    ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.lineCap = 'round';
    for (var i = 0; i < n; i++) {
      var rx = x + i * 13, sway = Math.sin(t * 0.0012 + i * 1.7) * 5;
      var hh = hgt * (0.75 + hash(i + x) * 0.45);
      ctx.beginPath();
      ctx.moveTo(rx, baseY);
      ctx.quadraticCurveTo(rx + sway * 0.4, baseY - hh * 0.6, rx + sway, baseY - hh);
      ctx.stroke();
      if (i % 3 === 0) { // cattail head
        ctx.fillStyle = '#7a4a21';
        ctx.beginPath(); ctx.ellipse(rx + sway, baseY - hh + 8, 4.5, 13, sway * 0.02, 0, 7); ctx.fill();
      }
    }
  }

  function tree(ctx, x, y, s, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x - 4 * s, y - 46 * s, 8 * s, 46 * s);
    var blobs = [[0, -78, 40], [-32, -58, 30], [32, -58, 30], [0, -48, 34]];
    for (var i = 0; i < blobs.length; i++) {
      ctx.beginPath(); ctx.arc(x + blobs[i][0] * s, y + blobs[i][1] * s, blobs[i][2] * s, 0, 7); ctx.fill();
    }
  }

  function draw(ctx, S, t) {
    var pal = palette(S.tod);
    var spot = window.TL_DATA.spots[S.spotIdx];
    // sky
    var g = ctx.createLinearGradient(0, 0, 0, WATER_Y);
    g.addColorStop(0, pal.top); g.addColorStop(0.62, pal.mid); g.addColorStop(1, pal.low);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, WATER_Y + 2);
    // sun on its arc
    var sunX = lerp(150, 760, S.tod), sunY = WATER_Y - 40 - Math.sin(S.tod * Math.PI) * 270;
    var sg = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 130);
    sg.addColorStop(0, pal.sun); sg.addColorStop(0.28, pal.sun); sg.addColorStop(1, 'rgba(255,200,120,0)');
    ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(sunX, sunY, 130, 0, 7); ctx.fill();
    ctx.fillStyle = pal.sun; ctx.beginPath(); ctx.arc(sunX, sunY, 42, 0, 7); ctx.fill();
    // clouds
    ctx.fillStyle = 'rgba(255,250,240,0.75)';
    for (var ci = 0; ci < 5; ci++) {
      var cx = ((hash(ci * 9) * 1000 + t * 0.006 * (ci + 1)) % 1020) - 70;
      var cy = 52 + hash(ci * 4) * 130;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 62, 17, 0, 0, 7);
      ctx.ellipse(cx + 38, cy + 5, 44, 13, 0, 0, 7);
      ctx.ellipse(cx - 42, cy + 6, 40, 12, 0, 0, 7);
      ctx.fill();
    }
    // distant hills + treeline
    ctx.fillStyle = 'rgba(38,74,80,0.55)';
    ctx.beginPath(); ctx.moveTo(0, WATER_Y);
    for (var hx = 0; hx <= W; hx += 40) ctx.lineTo(hx, WATER_Y - 46 - Math.sin(hx * 0.008 + 2) * 34 - hash(hx) * 12);
    ctx.lineTo(W, WATER_Y); ctx.closePath(); ctx.fill();
    var treeColor = S.spotIdx === 2 ? '#14402e' : 'rgba(24,66,52,0.85)';
    for (var ti = 0; ti < 9; ti++) tree(ctx, 40 + ti * 104 + hash(ti) * 30, WATER_Y + 4, 0.75 + hash(ti * 3) * 0.5, treeColor);
    if (S.spotIdx === 2) { tree(ctx, 812, WATER_Y + 60, 1.7, '#0f3524'); tree(ctx, 60, WATER_Y + 40, 1.3, '#0f3524'); }

    // water
    g = ctx.createLinearGradient(0, WATER_Y, 0, H);
    g.addColorStop(0, pal.water1); g.addColorStop(1, pal.water2);
    ctx.fillStyle = g; ctx.fillRect(0, WATER_Y, W, H - WATER_Y);
    ctx.globalAlpha = 0.16; ctx.fillStyle = spot.tint; ctx.fillRect(0, WATER_Y, W, H - WATER_Y); ctx.globalAlpha = 1;
    // sun glitter path
    for (var gi = 0; gi < 90; gi++) {
      var gy = WATER_Y + 12 + hash(gi * 13) * (H - WATER_Y - 40);
      var spread = 30 + (gy - WATER_Y) * 0.55;
      var gx = sunX + (hash(gi * 29 + Math.floor(t / 240)) - 0.5) * spread * 2;
      ctx.fillStyle = 'rgba(255,225,160,' + (0.25 + hash(gi) * 0.5) + ')';
      ctx.fillRect(gx, gy, 14 + hash(gi * 7) * 30, 3);
    }
    // sparkles
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    for (var si = 0; si < 46; si++) {
      var sx = hash(si * 17) * W, sy = WATER_Y + 16 + hash(si * 23) * (H - WATER_Y - 60);
      if (Math.sin(t * 0.004 + si * 2.4) > 0.25) ctx.fillRect(sx, sy, 12 + hash(si) * 18, 2.5);
    }
    // underwater fish shadows
    var species = window.TL_DATA.species;
    for (var fi = 0; fi < 6; fi++) {
      var dir = fi % 2 ? 1 : -1;
      var fx = ((hash(fi * 31) * 1100 + dir * t * 0.022 * (1 + fi * 0.16)) % 1100 + 1100) % 1100 - 110;
      var fy = WATER_Y + 105 + hash(fi * 41) * 215 + Math.sin(t * 0.0016 + fi * 2) * 9;
      drawFish(ctx, fx, fy, 58 + hash(fi * 3) * 46, species[(fi * 3 + S.spotIdx) % species.length], dir < 0, Math.sin(t * 0.002 + fi) * 0.06, true);
    }
    // lily pads
    for (var li = 0; li < 7; li++) {
      var lx = 330 + hash(li * 19) * 520, ly = WATER_Y + 46 + hash(li * 27) * 250;
      ctx.fillStyle = '#2e7a4a';
      ctx.beginPath(); ctx.ellipse(lx, ly, 27, 9, 0, 0.35, 6.0); ctx.lineTo(lx, ly); ctx.fill();
      if (li % 3 === 0) { ctx.fillStyle = '#ff9ec4'; ctx.beginPath(); ctx.arc(lx + 8, ly - 5, 6, 0, 7); ctx.fill(); }
    }
    // deep channel buoys / stone pier rocks
    if (S.spotIdx === 3) {
      for (var bi = 0; bi < 3; bi++) {
        var bx = 520 + bi * 140, by = WATER_Y + 92 + bi * 58 + Math.sin(t * 0.002 + bi * 2) * 4;
        ctx.fillStyle = '#e04a3a'; ctx.beginPath(); ctx.arc(bx, by, 15, 0, 7); ctx.fill();
        ctx.fillStyle = '#fff8ea'; ctx.fillRect(bx - 15, by - 4, 30, 8);
      }
    }
    if (S.spotIdx === 1) {
      ctx.fillStyle = '#6b7a80';
      for (var ri = 0; ri < 6; ri++) { ctx.beginPath(); ctx.ellipse(310 + ri * 92, WATER_Y + 66 + hash(ri) * 36, 42, 17, 0, 0, 7); ctx.fill(); }
    }

    // sweet-spot ring + aim marker while choosing a cast
    if (S.phase === 'idle' || S.phase === 'charging' || S.phase === 'cover') {
      ctx.save();
      ctx.strokeStyle = 'rgba(255,209,102,0.95)'; ctx.lineWidth = 4; ctx.setLineDash([13, 9]);
      ctx.beginPath(); ctx.ellipse(S.ringX, S.ringY, 56, 17, 0, 0, 7); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(255,209,102,0.16)';
      ctx.beginPath(); ctx.ellipse(S.ringX, S.ringY, 56, 17, 0, 0, 7); ctx.fill();
      ctx.restore();
      if (S.phase !== 'cover') {
        ctx.fillStyle = '#fff8ea';
        ctx.beginPath(); ctx.arc(S.aimX, S.aimY, 7, 0, 7); ctx.fill();
        ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(S.aimX, S.aimY, 13, 0, 7); ctx.stroke();
      }
    }

    // pier
    var pierY = 512;
    ctx.fillStyle = '#5f3c18';
    ctx.fillRect(28, pierY + 16, 20, 190); ctx.fillRect(150, pierY + 16, 20, 210); ctx.fillRect(272, pierY + 16, 20, 180);
    for (var pi = 0; pi < 7; pi++) {
      ctx.fillStyle = pi % 2 ? '#8a5a2b' : '#9c6a35';
      ctx.fillRect(pi * 47, pierY, 45, 20);
    }
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(0, pierY + 20, 330, 7);
    // bucket + tackle box
    ctx.fillStyle = '#c0392b'; ctx.beginPath();
    ctx.moveTo(96, pierY); ctx.lineTo(104, pierY - 34); ctx.lineTo(140, pierY - 34); ctx.lineTo(148, pierY); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#17617d'; ctx.fillRect(258, pierY - 26, 56, 26);
    ctx.fillStyle = '#ffd166'; ctx.fillRect(278, pierY - 32, 16, 8);

    // angler
    var ax = 212, ay = pierY; // feet
    var bend = S.phase === 'fight' ? 0.35 + S.tension / 130 :
               S.phase === 'charging' ? 0.15 + S.power / 220 :
               S.phase === 'cover' ? 0.62 : 0.12;
    var handX = ax + 44, handY = ay - 104;
    var tipX = handX + 168 - bend * 62, tipY = handY - 118 + bend * 66;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#2c4a6b'; ctx.lineWidth = 17; // legs
    ctx.beginPath(); ctx.moveTo(ax, ay - 62); ctx.lineTo(ax - 14, ay - 4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ax + 6, ay - 62); ctx.lineTo(ax + 26, ay - 4); ctx.stroke();
    ctx.fillStyle = '#3a2a18'; // boots
    ctx.fillRect(ax - 26, ay - 9, 26, 9); ctx.fillRect(ax + 14, ay - 9, 28, 9);
    ctx.fillStyle = '#e8845a'; // jacket body
    ctx.beginPath();
    ctx.moveTo(ax - 24, ay - 58); ctx.quadraticCurveTo(ax - 28, ay - 128, ax + 2, ay - 136);
    ctx.quadraticCurveTo(ax + 34, ay - 128, ax + 30, ay - 58); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#17617d'; ctx.fillRect(ax - 24, ay - 74, 54, 13); // belt
    ctx.strokeStyle = '#e8845a'; ctx.lineWidth = 15; // arm to rod
    ctx.beginPath(); ctx.moveTo(ax + 18, ay - 122); ctx.quadraticCurveTo(ax + 40, ay - 112, handX, handY); ctx.stroke();
    ctx.fillStyle = '#f2c094'; ctx.beginPath(); ctx.arc(handX, handY, 9, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(ax + 4, ay - 152, 21, 0, 7); ctx.fill(); // head
    ctx.fillStyle = '#2c2018'; ctx.beginPath(); ctx.arc(ax + 15, ay - 154, 3.4, 0, 7); ctx.fill(); // eye
    ctx.strokeStyle = '#2c2018'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(ax + 12, ay - 142, 7, 0.2, 1.7); ctx.stroke(); // smile
    ctx.fillStyle = '#e8c85a'; // straw hat
    ctx.beginPath(); ctx.ellipse(ax + 4, ay - 168, 38, 9, -0.06, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(ax + 4, ay - 176, 21, 13, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#c0392b'; ctx.fillRect(ax - 17, ay - 172, 42, 6);
    // rod
    ctx.strokeStyle = '#4a3220'; ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(handX - 26, handY + 20);
    ctx.quadraticCurveTo(handX + 96, handY - 96, tipX, tipY);
    ctx.stroke();
    ctx.strokeStyle = '#222'; ctx.lineWidth = 4; // reel
    ctx.beginPath(); ctx.arc(handX + 6, handY + 14, 10, 0, 7); ctx.stroke();

    // line + bobber / fish
    var target = null;
    if (S.phase === 'waiting' || S.phase === 'bite') target = { x: S.bobberX, y: S.bobberY + Math.sin(t * 0.005) * 3 };
    if (S.phase === 'fight' && S.fish) target = { x: 330 + S.distance * 5.1, y: 618 + Math.sin(t * 0.004) * 14 };
    if (S.phase === 'cover' && S.leap) target = { x: S.leap.x, y: S.leap.y };
    if (target) {
      ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(tipX, tipY);
      var sag = S.phase === 'fight' || S.phase === 'cover' ? 6 : 42;
      ctx.quadraticCurveTo((tipX + target.x) / 2, Math.max(tipY, target.y) + sag, target.x, target.y);
      ctx.stroke();
    }
    if (S.phase === 'waiting' || S.phase === 'bite') {
      for (var wi = 0; wi < 3; wi++) {
        var rr = 16 + ((t * 0.045 + wi * 22) % 58);
        ctx.strokeStyle = 'rgba(255,255,255,' + (0.55 - rr / 150) + ')'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.ellipse(S.bobberX, S.bobberY + 4, rr, rr * 0.3, 0, 0, 7); ctx.stroke();
      }
      ctx.fillStyle = '#e04a3a'; ctx.beginPath(); ctx.arc(S.bobberX, target.y - 5, 10, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#fff8ea'; ctx.beginPath(); ctx.arc(S.bobberX, target.y - 5, 10, 0, Math.PI); ctx.fill();
      ctx.fillRect(S.bobberX - 1.5, target.y - 24, 3, 12);
      if (S.phase === 'bite') {
        ctx.font = '900 76px Georgia,serif'; ctx.textAlign = 'center';
        ctx.fillStyle = '#ffd166'; ctx.strokeStyle = '#7a2e12'; ctx.lineWidth = 8;
        var bounce = Math.abs(Math.sin(t * 0.012)) * 12;
        ctx.strokeText('!', S.bobberX, S.bobberY - 52 - bounce);
        ctx.fillText('!', S.bobberX, S.bobberY - 52 - bounce);
        splash(ctx, S.bobberX, S.bobberY, t, 1);
      }
    }
    if (S.phase === 'fight' && S.fish) {
      drawFish(ctx, target.x, target.y, 118, S.fish, true, Math.sin(t * 0.006) * 0.14, false);
      splash(ctx, target.x - 52, WATER_Y + 128, t, 0.55);
      drawFightMeters(ctx, S);
    }
    if (S.phase === 'cover' && S.leap) {
      drawFish(ctx, S.leap.x, S.leap.y, 196, S.leap.species, false, -0.52, false);
      splash(ctx, S.leap.x - 60, S.leap.y + 108, t, 1.5);
      splash(ctx, S.leap.x + 40, S.leap.y + 122, t + 300, 1.1);
    }
    if (S.phase === 'charging') drawPowerMeter(ctx, S);

    // foreground reeds
    reeds(ctx, 6, H - 6, S.spotIdx === 0 ? 12 : 6, 190, '#1d5a3a', t);
    reeds(ctx, W - 120, H - 4, S.spotIdx === 0 ? 9 : 5, 165, '#17492f', t + 700);
    if (S.spotIdx === 2) reeds(ctx, 420, H - 2, 7, 130, '#123d28', t + 300);

    // vignette
    var vg = ctx.createRadialGradient(W / 2, H / 2, 340, W / 2, H / 2, 760);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(4,18,28,0.34)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  }

  function splash(ctx, x, y, t, scale) {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (var i = 0; i < 16; i++) {
      var ph = ((t * 0.0016 + hash(i * 7 + x)) % 1);
      var dx = (hash(i * 11 + x) - 0.5) * 130 * scale;
      var dy = -Math.sin(ph * Math.PI) * (46 + hash(i * 3) * 52) * scale;
      ctx.beginPath(); ctx.arc(x + dx * ph, y + dy, (3.5 - ph * 2) * scale, 0, 7); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(x, y + 4, 62 * scale, 15 * scale, 0, 0, 7); ctx.stroke();
  }

  function drawPowerMeter(ctx, S) {
    var x = 250, y = 716, w = 430, h = 34;
    ctx.fillStyle = 'rgba(8,32,44,0.88)';
    roundRect(ctx, x - 14, y - 46, w + 28, 96, 16); ctx.fill();
    ctx.fillStyle = '#fff3d6'; ctx.font = '900 21px Verdana,sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('CAST POWER — release to throw!', x, y - 14);
    ctx.fillStyle = '#274b5c'; roundRect(ctx, x, y, w, h, 9); ctx.fill();
    var grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, '#3fae8a'); grad.addColorStop(0.62, '#ffd166'); grad.addColorStop(1, '#e04a3a');
    ctx.fillStyle = grad; roundRect(ctx, x, y, w * S.power / 100, h, 9); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillRect(x + w * 0.68, y - 5, 4, h + 10); // sweet zone tick
  }

  function drawFightMeters(ctx, S) {
    var x = 240, y = 150, w = 560;
    ctx.fillStyle = 'rgba(8,32,44,0.9)';
    roundRect(ctx, x - 18, y - 52, w + 36, 148, 18); ctx.fill();
    ctx.textAlign = 'left'; ctx.fillStyle = '#fff3d6';
    ctx.font = '900 24px Verdana,sans-serif';
    ctx.fillText('LINE TENSION', x, y - 14);
    ctx.textAlign = 'right';
    ctx.fillStyle = S.tension > 78 ? '#ff7a5c' : '#ffd166';
    ctx.fillText(Math.round(S.tension) + '%', x + w, y - 14);
    ctx.fillStyle = '#274b5c'; roundRect(ctx, x, y, w, 34, 9); ctx.fill();
    var grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, '#3fae8a'); grad.addColorStop(0.65, '#ffd166'); grad.addColorStop(1, '#e04a3a');
    ctx.fillStyle = grad; roundRect(ctx, x, y, w * clamp(S.tension, 0, 100) / 100, 34, 9); ctx.fill();
    ctx.textAlign = 'left'; ctx.fillStyle = '#bfe3ea'; ctx.font = 'bold 19px Verdana,sans-serif';
    ctx.fillText('FISH DISTANCE', x, y + 66);
    ctx.fillStyle = '#274b5c'; roundRect(ctx, x + 190, y + 44, w - 190, 24, 8); ctx.fill();
    ctx.fillStyle = '#4dc3e8'; roundRect(ctx, x + 190, y + 44, (w - 190) * clamp(S.distance, 0, 100) / 100, 24, 8); ctx.fill();
    if (S.surgeState) {
      ctx.textAlign = 'center';
      ctx.font = '900 34px Georgia,serif';
      ctx.fillStyle = S.surgeState === 'surge' ? '#ff7a5c' : '#ffd166';
      ctx.strokeStyle = 'rgba(60,20,0,0.8)'; ctx.lineWidth = 6;
      var msg = S.surgeState === 'surge' ? 'IT SURGES — EASE OFF!' : '…it is about to surge…';
      ctx.strokeText(msg, 520, 300); ctx.fillText(msg, 520, 300);
    }
  }

  function roundRect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  return { draw: draw, drawFish: drawFish, W: W, H: H };
})();
