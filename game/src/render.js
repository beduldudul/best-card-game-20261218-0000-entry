/* STARLOOM rendering: cards, board, hands, HUD, overlays, floaters. */
'use strict';
var SL = window.SL = window.SL || {};

SL.el = function (id) { return document.getElementById(id); };

SL.cardHtml = function (card, extraClass, owner) {
  var suit = SL.suitById(card.suit);
  var pips = '';
  for (var i = 0; i < card.value; i++) pips += '•';
  return '<div class="card suit-' + card.suit + ' ' + (extraClass || '') + '">' +
    '<div class="pips">' + pips + '</div>' +
    '<div class="corner">' + card.value + '<small>' + suit.glyph + '</small></div>' +
    (owner ? '<div class="owner">' + (owner === 'you' ? 'YOU' : 'NOX') + '</div>' : '') +
    '<div class="glyph">' + suit.glyph + '</div>' +
    '<div class="name">' + suit.name + ' ' + card.value + '</div>' +
    '<div class="corner br">' + card.value + '<small>' + suit.glyph + '</small></div>' +
    '</div>';
};

SL.renderLegend = function () {
  SL.el('legend').innerHTML = SL.SUITS.map(function (s) {
    return '<div class="legend-row"><span class="chip" style="background:' + s.chip + '">' +
      s.glyph + '</span>' + s.name + ' <span style="color:#a99fe0;font-weight:400">(' + s.note + ')</span></div>';
  }).join('');
};

SL.renderAll = function (S) {
  var you = SL.scoreSide(S.board, 'you');
  var nox = SL.scoreSide(S.board, 'nox');
  SL.el('score-you').textContent = you.total;
  SL.el('score-nox').textContent = nox.total;
  SL.el('stars-you').textContent = you.stars + ' ★ · ' + you.chains + ' chains';
  SL.el('stars-nox').textContent = nox.chains + ' chains · ' + nox.stars + ' ★';
  var banner = SL.el('turn-banner');
  if (S.phase === 'over') banner.textContent = 'The sky is full';
  else if (S.phase === 'title') banner.textContent = 'Weave the night';
  else if (S.turn === 'you') banner.textContent = 'Your weave · ' + (9 - S.placedYou) + ' left';
  else banner.textContent = 'Nox is weaving…';
  banner.className = S.turn === 'nox' && S.phase === 'play' ? 'nox' : '';

  var tell = S.phase === 'play' ? SL.aiTell(S.board, S.handNox) : { text: '', threatIndex: -1 };
  SL.el('tell').textContent = tell.text;
  SL.el('hand-nox').innerHTML = S.handNox.map(function (card, i) {
    return SL.cardHtml(card, i === tell.threatIndex ? 'threat' : '');
  }).join('');
  SL.el('hand-you').innerHTML = S.handYou.map(function (card, i) {
    return SL.cardHtml(card, i === S.selected ? 'selected' : '');
  }).join('');

  var legal = (S.phase === 'play' && S.turn === 'you' && S.selected >= 0)
    ? SL.legalCells(S.board, 'you') : [];
  SL.el('board').innerHTML = S.board.map(function (cell, i) {
    if (!cell) {
      var cls = 'cell' + (legal.indexOf(i) >= 0 ? ' legal' : '') + (S.cursor === i ? ' cursor' : '');
      return '<div class="' + cls + '" data-cell="' + i + '">✧</div>';
    }
    var fx = i === S.lastPlaced ? 'just-placed' : (S.lastFlipped.indexOf(i) >= 0 ? 'just-flipped' : '');
    return '<div class="cell filled" data-cell="' + i + '">' +
      SL.cardHtml(cell.card, 'in-board owned-' + cell.owner + ' ' + fx, cell.owner) + '</div>';
  }).join('');

  SL.el('log').innerHTML = S.log.slice(-5).map(function (entry) {
    return '<div class="' + entry.kind + '">' + entry.text + '</div>';
  }).join('');
  SL.renderPreview(S);
};

SL.renderPreview = function (S) {
  var box = SL.el('preview');
  if (S.phase !== 'play' || S.turn !== 'you' || S.selected < 0 || !S.handYou[S.selected]) {
    box.innerHTML = S.phase === 'play'
      ? 'Pick a card — the loom will price every glowing cell before you commit.'
      : 'Same-suit neighbours +2 · flip stars 3+ weaker · most points wins.';
    return;
  }
  var card = S.handYou[S.selected];
  var suit = SL.suitById(card.suit);
  var best = null;
  SL.legalCells(S.board, 'you').forEach(function (idx) {
    var m = SL.moveGain(S.board, idx, card, 'you');
    if (!best || m.swing > best.swing) best = m;
  });
  box.innerHTML = '<b>' + suit.glyph + ' ' + suit.name + ' ' + card.value + '</b> selected.<br>' +
    'Best cell: <b>+' + best.gain + '</b> points' +
    (best.flips.length ? ', flips <b>' + best.flips.length + '</b> star' + (best.flips.length > 1 ? 's' : '') + ' to gold!' : ', no flip yet.') +
    '<br><span style="color:#a99fe0">Hover a glowing cell to price that exact spot.</span>';
};

SL.priceCell = function (S, idx) {
  if (S.selected < 0 || !S.handYou[S.selected] || S.board[idx]) return;
  var card = S.handYou[S.selected];
  var m = SL.moveGain(S.board, idx, card, 'you');
  SL.el('preview').innerHTML = 'That cell: <b>+' + m.gain + '</b> points' +
    (m.flips.length ? ' and flips <b>' + m.flips.length + '</b> of Nox\'s stars!' : '.') +
    '<br><span style="color:#a99fe0">Click to weave it there.</span>';
};

SL.floater = function (cellIdx, text, side) {
  var board = SL.el('board');
  var cell = board.children[cellIdx];
  if (!cell) return;
  var stage = SL.el('stage').getBoundingClientRect();
  var r = cell.getBoundingClientRect();
  var scale = stage.width / 1280;
  var d = document.createElement('div');
  d.className = 'floater' + (side === 'nox' ? ' nox' : '');
  d.textContent = text;
  d.style.left = ((r.left - stage.left) / scale + 18) + 'px';
  d.style.top = ((r.top - stage.top) / scale + 6) + 'px';
  SL.el('floaters').appendChild(d);
  setTimeout(function () { d.remove(); }, 1200);
};

SL.showTitle = function () {
  var fan = ['comet-9', 'nebula-7', 'moon-8', 'aurora-6'].map(function (key) {
    var parts = key.split('-');
    return SL.cardHtml(SL.makeCard(parts[0], Number(parts[1])));
  }).join('');
  SL.el('overlay').innerHTML =
    '<div class="box"><h1>STARLOOM</h1>' +
    '<div class="tag">Draft a hand. Weave a constellation. Steal Nox\'s stars.</div>' +
    '<div class="fan">' + fan + '</div>' +
    '<div class="rules">' +
    '<div class="rule"><b>✧ Weave</b>Place cards beside your stars on the shared sky.</div>' +
    '<div class="rule"><b>✦ Chain</b>Same-suit neighbours pay +2 each — build glowing chains.</div>' +
    '<div class="rule"><b>✺ Flip</b>A card 3+ stronger flips rival stars beside it to your colour.</div>' +
    '</div>' +
    '<button class="big-btn" id="btn-start">START WEAVING</button>' +
    '<div class="sub" style="margin-top:12px">Mouse or keyboard (1–5, arrows, Enter) · M mute · R restart</div></div>';
  SL.el('overlay').className = 'show';
};

SL.showEnd = function (S) {
  var you = SL.scoreSide(S.board, 'you');
  var nox = SL.scoreSide(S.board, 'nox');
  var won = you.total > nox.total;
  var draw = you.total === nox.total;
  SL.el('overlay').innerHTML =
    '<div class="box"><h1 class="' + (won || draw ? '' : 'lose') + '">' +
    (draw ? 'SHARED SKY' : won ? '✦ YOU WIN ✦' : 'NOX WINS') + '</h1>' +
    '<div class="tag">' + (draw
      ? 'Two constellations, perfectly balanced.'
      : won ? 'Your constellation outshines the rival loom.'
      : 'Nox wove the brighter sky — weave again and flip it back.') + '</div>' +
    '<div class="final"><span class="y">YOU ' + you.total + '</span> — <span class="n">' + nox.total + ' NOX</span></div>' +
    '<div class="sub">' + you.stars + ' gold stars · ' + you.chains + ' chains · ' +
    S.flipsYou + ' flips by you, ' + S.flipsNox + ' by Nox</div>' +
    '<button class="big-btn" id="btn-again">' + (won ? 'WEAVE AGAIN' : 'REMATCH') + '</button>' +
    '<div class="sub" style="margin-top:12px">Enter for a rematch</div></div>';
  SL.el('overlay').className = 'show';
};
SL.hideOverlay = function () { SL.el('overlay').className = ''; SL.el('overlay').innerHTML = ''; };
