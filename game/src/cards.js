/* STARLOOM cards: four suits told apart by colour AND shape, values 1-9. */
'use strict';
var SL = window.SL = window.SL || {};

SL.SUITS = [
  { id: 'comet',  name: 'Comet',  glyph: '✺', chip: '#ffb52e', note: 'amber comet' },
  { id: 'moon',   name: 'Moon',   glyph: '☾', chip: '#aebfff', note: 'silver moon' },
  { id: 'nebula', name: 'Nebula', glyph: '✦', chip: '#b26bff', note: 'violet star' },
  { id: 'aurora', name: 'Aurora', glyph: '≈', chip: '#2ee6a8', note: 'teal wave' }
];
SL.COLS = 6;
SL.ROWS = 3;
SL.CELLS = SL.COLS * SL.ROWS;

SL.suitById = function (id) {
  for (var i = 0; i < SL.SUITS.length; i++) if (SL.SUITS[i].id === id) return SL.SUITS[i];
  return SL.SUITS[0];
};
SL.makeCard = function (suit, value) {
  return { suit: suit, value: value, id: suit + '-' + value + '-' + Math.floor(Math.random() * 1e9) };
};
SL.buildDeck = function (rng) {
  var deck = [];
  SL.SUITS.forEach(function (s) {
    for (var v = 1; v <= 9; v++) deck.push(SL.makeCard(s.id, v));
  });
  for (var i = deck.length - 1; i > 0; i--) {
    var j = Math.floor(rng() * (i + 1));
    var t = deck[i]; deck[i] = deck[j]; deck[j] = t;
  }
  return deck;
};
/* Small seeded RNG so ?shot= states render the same sky every time. */
SL.seededRng = function (seed) {
  var s = (seed >>> 0) || 1;
  return function () {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
};
SL.neighbours = function (idx) {
  var x = idx % SL.COLS, y = Math.floor(idx / SL.COLS), out = [];
  if (x > 0) out.push(idx - 1);
  if (x < SL.COLS - 1) out.push(idx + 1);
  if (y > 0) out.push(idx - SL.COLS);
  if (y < SL.ROWS - 1) out.push(idx + SL.COLS);
  return out;
};
/* Legal cells for a side: empty cells touching its own stars; anywhere for
   the very first star, or if its sky is somehow boxed in. */
SL.legalCells = function (board, side) {
  var own = 0, legal = [], seen = {};
  board.forEach(function (c, i) { if (c && c.owner === side) own++; });
  board.forEach(function (c, i) {
    if (c) return;
    if (own === 0) { legal.push(i); return; }
    var near = SL.neighbours(i).some(function (n) {
      return board[n] && board[n].owner === side;
    });
    if (near && !seen[i]) { seen[i] = 1; legal.push(i); }
  });
  if (!legal.length) board.forEach(function (c, i) { if (!c) legal.push(i); });
  return legal;
};
/* Score = owned values + 2 per adjacent same-suit pair of your own stars. */
SL.scoreSide = function (board, side) {
  var total = 0, stars = 0, chains = 0;
  board.forEach(function (c, i) {
    if (!c || c.owner !== side) return;
    total += c.card.value; stars++;
    SL.neighbours(i).forEach(function (n) {
      if (n <= i) return;
      var o = board[n];
      if (o && o.owner === side && o.card.suit === c.card.suit) { total += 2; chains++; }
    });
  });
  return { total: total, stars: stars, chains: chains };
};
/* What placing `card` at `idx` would flip: adjacent rival stars at least
   3 weaker than the placed card. Pure: does not mutate the board. */
SL.flipsFor = function (board, idx, card, side) {
  return SL.neighbours(idx).filter(function (n) {
    var c = board[n];
    return c && c.owner !== side && card.value >= c.card.value + 3;
  });
};
/* Score change if `side` places `card` at `idx` (flips included). */
SL.moveGain = function (board, idx, card, side) {
  var before = SL.scoreSide(board, side).total;
  var rivalBefore = SL.scoreSide(board, side === 'you' ? 'nox' : 'you').total;
  var copy = board.map(function (c) { return c ? { card: c.card, owner: c.owner } : null; });
  copy[idx] = { card: card, owner: side };
  var flips = SL.flipsFor(copy, idx, card, side);
  flips.forEach(function (n) { copy[n].owner = side; });
  var after = SL.scoreSide(copy, side).total;
  var rivalAfter = SL.scoreSide(copy, side === 'you' ? 'nox' : 'you').total;
  return {
    gain: after - before,
    swing: (after - before) + (rivalBefore - rivalAfter),
    flips: flips
  };
};
