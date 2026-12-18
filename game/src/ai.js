/* Nox, the rival weaver: reads the whole sky, hunts flips, guards chains.
   Its intent is telegraphed honestly so the player can bait or block it. */
'use strict';
var SL = window.SL = window.SL || {};

SL.aiBestMove = function (board, hand) {
  var legal = SL.legalCells(board, 'nox');
  var best = null;
  hand.forEach(function (card, hi) {
    legal.forEach(function (idx) {
      var m = SL.moveGain(board, idx, card, 'nox');
      /* Swing is king; ties go to the cheaper card, keeping big stars back. */
      var value = m.swing * 10 - card.value * 0.6 + m.flips.length * 4;
      if (!best || value > best.value) {
        best = { handIndex: hi, cell: idx, card: card, gain: m.gain, swing: m.swing, flips: m.flips, value: value };
      }
    });
  });
  return best;
};
/* A readable tell: what Nox most wants to do next, in plain words. */
SL.aiTell = function (board, hand) {
  var move = SL.aiBestMove(board, hand);
  if (!move) return { text: '', threatIndex: -1 };
  var suit = SL.suitById(move.card.suit).name;
  if (move.flips.length) {
    return {
      text: '— Nox is eyeing a flip with ' + suit + ' ' + move.card.value + '!',
      threatIndex: move.handIndex
    };
  }
  if (move.gain >= move.card.value + 4) {
    return {
      text: '— Nox wants a ' + suit + ' chain (+' + move.gain + ').',
      threatIndex: move.handIndex
    };
  }
  return {
    text: '— Nox is saving its big stars.',
    threatIndex: -1
  };
};
