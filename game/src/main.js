/* STARLOOM main: game state, turns, input, deterministic ?shot= states. */
'use strict';
var SL = window.SL = window.SL || {};

var S = {
  phase: 'title', turn: 'you',
  board: [], deck: [], handYou: [], handNox: [],
  selected: -1, cursor: -1,
  placedYou: 0, placedNox: 0, flipsYou: 0, flipsNox: 0,
  lastPlaced: -1, lastFlipped: [], log: [], busy: false
};
SL.state = S;

function log(text, kind) { S.log.push({ text: text, kind: kind || '' }); }
function suitName(card) { return SL.suitById(card.suit).name + ' ' + card.value; }

function newGame(rng) {
  S.board = [];
  for (var i = 0; i < SL.CELLS; i++) S.board.push(null);
  S.deck = SL.buildDeck(rng || Math.random);
  S.handYou = S.deck.splice(0, 5);
  S.handNox = S.deck.splice(0, 5);
  S.selected = -1; S.cursor = -1; S.turn = 'you';
  S.placedYou = 0; S.placedNox = 0; S.flipsYou = 0; S.flipsNox = 0;
  S.lastPlaced = -1; S.lastFlipped = []; S.busy = false;
  S.log = [{ text: 'The loom is strung. Your first star may land anywhere.', kind: 'good' }];
}
function startPlay() {
  S.phase = 'play';
  SL.hideOverlay();
  SL.renderAll(S);
  bindDynamic();
}
function drawUp(hand) { if (S.deck.length && hand.length < 5) hand.push(S.deck.pop()); }

function place(side, handIndex, cellIdx) {
  var hand = side === 'you' ? S.handYou : S.handNox;
  var card = hand.splice(handIndex, 1)[0];
  S.board[cellIdx] = { card: card, owner: side };
  var flips = SL.flipsFor(S.board, cellIdx, card, side);
  flips.forEach(function (n) { S.board[n].owner = side; });
  S.lastPlaced = cellIdx;
  S.lastFlipped = flips;
  if (side === 'you') { S.placedYou++; S.flipsYou += flips.length; }
  else { S.placedNox++; S.flipsNox += flips.length; }
  drawUp(hand);
  var who = side === 'you' ? 'You weave' : 'Nox weaves';
  log(who + ' ' + suitName(card) +
    (flips.length ? ' and flip' + (side === 'you' ? '' : 's') + ' ' + flips.length + ' star' + (flips.length > 1 ? 's' : '') + '!' : '.'),
    side === 'you' ? 'good' : 'bad');
  SL.audio.place(card.suit);
  if (flips.length) SL.audio.flip(flips.length);
  return flips;
}

function afterMove() {
  S.selected = -1;
  if (S.placedYou >= 9 && S.placedNox >= 9) return endGame();
  S.turn = S.turn === 'you' ? 'nox' : 'you';
  SL.renderAll(S);
  bindDynamic();
  if (S.turn === 'nox') {
    S.busy = true;
    setTimeout(noxTurn, 780);
  }
}
function noxTurn() {
  if (S.phase !== 'play') return;
  var move = SL.aiBestMove(S.board, S.handNox);
  if (!move) { S.busy = false; return endGame(); }
  var before = SL.scoreSide(S.board, 'nox').total;
  place('nox', move.handIndex, move.cell);
  var gained = SL.scoreSide(S.board, 'nox').total - before;
  SL.renderAll(S);
  bindDynamic();
  SL.floater(move.cell, '+' + gained, 'nox');
  S.busy = false;
  afterMove();
}
function endGame() {
  S.phase = 'over';
  SL.renderAll(S);
  bindDynamic();
  var you = SL.scoreSide(S.board, 'you').total;
  var nox = SL.scoreSide(S.board, 'nox').total;
  SL.audio.end(you >= nox);
  setTimeout(function () { SL.showEnd(S); bindDynamic(); }, 650);
}

function tryPlaceSelected(cellIdx) {
  if (S.phase !== 'play' || S.turn !== 'you' || S.busy || S.selected < 0) return;
  if (SL.legalCells(S.board, 'you').indexOf(cellIdx) < 0) { SL.audio.denied(); return; }
  var before = SL.scoreSide(S.board, 'you').total;
  var handIndex = S.selected;
  place('you', handIndex, cellIdx);
  var gained = SL.scoreSide(S.board, 'you').total - before;
  S.cursor = cellIdx;
  SL.renderAll(S);
  bindDynamic();
  SL.floater(cellIdx, '+' + gained, 'you');
  afterMove();
}
function selectCard(i) {
  if (S.phase !== 'play' || S.turn !== 'you' || S.busy || !S.handYou[i]) return;
  S.selected = S.selected === i ? -1 : i;
  SL.audio.select();
  SL.renderAll(S);
  bindDynamic();
}

function bindDynamic() {
  Array.prototype.forEach.call(SL.el('hand-you').children, function (node, i) {
    node.onclick = function () { selectCard(i); };
  });
  Array.prototype.forEach.call(SL.el('board').children, function (node, i) {
    node.onclick = function () { S.cursor = i; tryPlaceSelected(i); };
    node.onmouseenter = function () { SL.priceCell(S, i); };
  });
  var start = SL.el('btn-start');
  if (start) start.onclick = startPlay;
  var again = SL.el('btn-again');
  if (again) again.onclick = function () { newGame(); startPlay(); };
}

document.addEventListener('keydown', function (e) {
  var key = e.key.toLowerCase();
  if (key === 'm') return toggleMute();
  if (key === 'r') { newGame(); startPlay(); return; }
  if (S.phase === 'title' && (key === 'enter' || key === ' ')) { e.preventDefault(); return startPlay(); }
  if (S.phase === 'over' && key === 'enter') { newGame(); return startPlay(); }
  if (S.phase !== 'play') return;
  if (key >= '1' && key <= '5') return selectCard(Number(key) - 1);
  var dx = 0, dy = 0;
  if (key === 'arrowleft') dx = -1;
  if (key === 'arrowright') dx = 1;
  if (key === 'arrowup') dy = -1;
  if (key === 'arrowdown') dy = 1;
  if (dx || dy) {
    e.preventDefault();
    if (S.cursor < 0) S.cursor = 7;
    var x = Math.min(SL.COLS - 1, Math.max(0, (S.cursor % SL.COLS) + dx));
    var y = Math.min(SL.ROWS - 1, Math.max(0, Math.floor(S.cursor / SL.COLS) + dy));
    S.cursor = y * SL.COLS + x;
    SL.renderAll(S); bindDynamic();
    SL.priceCell(S, S.cursor);
    return;
  }
  if (key === 'enter' && S.cursor >= 0) tryPlaceSelected(S.cursor);
});
function toggleMute() {
  SL.el('btn-mute').textContent = SL.audio.toggleMute() ? '✕' : '♪';
}
SL.el('btn-mute').onclick = toggleMute;
SL.el('btn-restart').onclick = function () { newGame(); startPlay(); };

function fitStage() {
  var scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  SL.el('stage').style.transform = 'scale(' + scale + ')';
}
window.addEventListener('resize', fitStage);

/* ---- deterministic screenshot states: ?shot=title|table|win|loss ---- */
function shotState(kind) {
  newGame(SL.seededRng(20261218));
  /* A hand-woven mid-game sky: gold west, magenta east, chains both sides. */
  var layout = [
    ['comet', 8, 'you'], ['comet', 6, 'you'], ['moon', 7, 'you'], null, ['nebula', 8, 'nox'], ['nebula', 5, 'nox'],
    ['aurora', 6, 'you'], ['comet', 9, 'you'], null, ['moon', 4, 'nox'], ['aurora', 8, 'nox'], ['moon', 9, 'nox'],
    ['aurora', 7, 'you'], null, ['nebula', 6, 'you'], null, ['comet', 5, 'nox'], null
  ];
  if (kind === 'win' || kind === 'loss') {
    layout = [
      ['comet', 9, 'you'], ['comet', 8, 'you'], ['moon', 7, 'you'], ['moon', 6, 'you'], ['nebula', 4, 'nox'], ['nebula', 5, 'nox'],
      ['aurora', 8, 'you'], ['comet', 7, 'you'], ['nebula', 9, 'you'], ['aurora', 5, 'nox'], ['aurora', 6, 'nox'], ['moon', 5, 'nox'],
      ['aurora', 9, 'you'], ['aurora', 7, 'you'], ['nebula', 8, 'you'], ['comet', 4, 'nox'], ['comet', 6, 'nox'], ['moon', 8, 'nox']
    ];
    if (kind === 'loss') {
      layout = layout.map(function (c) {
        return [c[0], c[1], c[2] === 'you' ? 'nox' : 'you'];
      });
    }
    S.placedYou = 9; S.placedNox = 9; S.flipsYou = kind === 'win' ? 3 : 1; S.flipsNox = kind === 'win' ? 1 : 4;
    S.handYou = []; S.handNox = [];
    S.phase = 'over';
  } else {
    S.placedYou = 7; S.placedNox = 7; S.flipsYou = 2; S.flipsNox = 1;
    S.handYou = [SL.makeCard('nebula', 9), SL.makeCard('moon', 8), SL.makeCard('aurora', 5), SL.makeCard('comet', 4), SL.makeCard('moon', 3)];
    S.handNox = [SL.makeCard('nebula', 9), SL.makeCard('comet', 7), SL.makeCard('aurora', 4), SL.makeCard('moon', 6), SL.makeCard('nebula', 3)];
    S.phase = kind === 'title' ? 'title' : 'play';
    S.selected = kind === 'table' ? 0 : -1;
    S.lastPlaced = 7;
    S.log = [
      { text: 'Nox weaves Nebula 8 on the east rim.', kind: 'bad' },
      { text: 'You weave Comet 9 and flip 1 star!', kind: 'good' },
      { text: 'Your Nebula 9 can flip Moon 4 — pick a glowing cell.', kind: 'good' }
    ];
  }
  S.board = layout.map(function (c) {
    return c ? { card: SL.makeCard(c[0], c[1]), owner: c[2] } : null;
  });
  SL.renderAll(S);
  if (kind === 'title') SL.showTitle();
  if (kind === 'win' || kind === 'loss') SL.showEnd(S);
  bindDynamic();
}

SL.renderLegend();
var shot = new URLSearchParams(window.location.search).get('shot');
if (shot) {
  shotState(shot);
} else {
  newGame();
  S.phase = 'title';
  SL.renderAll(S);
  SL.showTitle();
  bindDynamic();
}
fitStage();
