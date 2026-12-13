/* Tideledger audio: tiny WebAudio synth, no files. Starts on first interaction. */
window.TL_AUDIO = (function () {
  'use strict';
  var ctx = null, muted = false;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      return true;
    } catch (e) { return false; }
  }

  function tone(freq, dur, type, vol, slideTo, delay) {
    if (muted || !ensure()) return;
    try {
      var t = ctx.currentTime + (delay || 0);
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, t);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
      g.gain.setValueAtTime(vol || 0.12, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(ctx.destination);
      o.start(t); o.stop(t + dur + 0.02);
    } catch (e) { /* audio is decoration, never break the game */ }
  }

  function noise(dur, vol, filterFreq, delay) {
    if (muted || !ensure()) return;
    try {
      var t = ctx.currentTime + (delay || 0);
      var len = Math.max(1, Math.floor(ctx.sampleRate * dur));
      var buf = ctx.createBuffer(1, len, ctx.sampleRate);
      var d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      var src = ctx.createBufferSource(); src.buffer = buf;
      var f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filterFreq || 900;
      var g = ctx.createGain(); g.gain.value = vol || 0.15;
      src.connect(f); f.connect(g); g.connect(ctx.destination);
      src.start(t);
    } catch (e) { /* ignore */ }
  }

  return {
    unlock: function () { ensure(); },
    toggleMute: function () { muted = !muted; return muted; },
    isMuted: function () { return muted; },
    cast:   function () { noise(0.28, 0.10, 2400); tone(700, 0.25, 'sine', 0.05, 1500); },
    splash: function () { noise(0.35, 0.18, 700); tone(220, 0.18, 'sine', 0.06, 90); },
    bite:   function () { tone(1180, 0.12, 'square', 0.07); tone(1560, 0.16, 'square', 0.07, null, 0.1); noise(0.2, 0.14, 1100); },
    hook:   function () { tone(520, 0.14, 'triangle', 0.12, 980); },
    reel:   function () { tone(1900, 0.03, 'square', 0.025); },
    surge:  function () { tone(160, 0.4, 'sawtooth', 0.08, 90); },
    snap:   function () { noise(0.12, 0.2, 3200); tone(900, 0.3, 'sine', 0.1, 140); },
    escape: function () { tone(600, 0.3, 'sine', 0.08, 240); noise(0.25, 0.1, 800, 0.05); },
    catchFish: function (rare) {
      var base = rare ? [784, 988, 1175, 1568] : [659, 784, 988];
      for (var i = 0; i < base.length; i++) tone(base[i], 0.22, 'triangle', 0.11, null, i * 0.09);
      noise(0.4, 0.12, 900);
    },
    coin:   function () { tone(1320, 0.09, 'square', 0.05); tone(1760, 0.14, 'square', 0.05, null, 0.07); },
    click:  function () { tone(840, 0.05, 'triangle', 0.06); },
    denied: function () { tone(220, 0.16, 'square', 0.06, 180); }
  };
})();
