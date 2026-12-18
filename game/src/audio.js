/* STARLOOM sound: tiny WebAudio synth, one soft chime per suit. No files. */
'use strict';
var SL = window.SL = window.SL || {};
SL.audio = (function () {
  var ctx = null, muted = false;
  var SUIT_TONES = { comet: 660, moon: 520, nebula: 780, aurora: 440 };
  function ensure() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, at, dur, type, gain) {
    if (muted || !ensure()) return;
    var t = ctx.currentTime + at;
    var osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain || 0.12, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g); g.connect(ctx.destination);
    osc.start(t); osc.stop(t + dur + 0.05);
  }
  return {
    toggleMute: function () { muted = !muted; return muted; },
    isMuted: function () { return muted; },
    select: function () { tone(880, 0, 0.09, 'triangle', 0.05); },
    place: function (suit) {
      var base = SUIT_TONES[suit] || 560;
      tone(base, 0, 0.28, 'sine', 0.13);
      tone(base * 1.5, 0.07, 0.32, 'sine', 0.09);
    },
    flip: function (count) {
      for (var i = 0; i < Math.min(count, 3); i++) tone(990 + i * 220, i * 0.09, 0.3, 'triangle', 0.11);
    },
    denied: function () { tone(180, 0, 0.16, 'square', 0.045); },
    end: function (won) {
      var notes = won ? [523, 659, 784, 1047] : [392, 330, 262, 196];
      notes.forEach(function (n, i) { tone(n, i * 0.16, 0.5, 'sine', 0.12); });
    }
  };
})();
