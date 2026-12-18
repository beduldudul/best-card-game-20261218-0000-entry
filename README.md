# STARLOOM — Weave the Night

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/beduldudul/best-card-game-20261218-0000-entry/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/beduldudul/best-card-game-20261218-0000-entry/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

An original territory card game: you and Nox, the rival weaver, share one
6×3 night sky. Place cards from your hand beside your own stars, chain
same-suit neighbours for bonus points, and flip Nox's weaker stars to gold
with a card 3+ stronger. When the sky is full, the brighter constellation wins.

## How to play

- **Deck:** 36 cards — Comet ✺, Moon ☾, Nebula ✦ and Aurora ≈, values 1–9
  each. Suits differ by colour *and* shape. Both hands (5 cards) are face-up.
- **Weave:** on your turn pick a card and place it on an empty cell touching
  one of your stars (your first star may land anywhere). Then draw back up.
- **Chain:** every pair of adjacent same-suit stars you own pays +2, so a
  glowing run of Comets outscores scattered high cards.
- **Flip:** a placed card flips every adjacent rival star at least 3 weaker
  than itself to your colour — value, chains and territory swing at once.
- **Score:** owned card values + chain bonuses, live in the HUD for both sides.
- **Nox:** the rival prices every card on every legal cell, hunts flips and
  chains, saves big stars on ties — and telegraphs its intent above its hand,
  with its threatening card highlighted, so you can bait or block it.
- **End:** 9 weaves each fill the 18-cell sky. Higher score wins; equal
  scores share the sky. Win, loss and rematch screens included.

## Controls

- **Mouse:** click a card in your hand, then a glowing cell; hover a cell to
  price that exact placement before committing.
- **Keyboard:** 1–5 select a card, arrow keys move the cursor, Enter places,
  R restarts, M toggles the WebAudio chimes.
- Fully playable with mouse alone or keyboard alone. No network, no build step.

## Run it

Static files only:

```
node serve.ts
```

Then open http://localhost:8080 in a desktop browser — or open
`game/index.html` directly.

## File layout

- `main.ts` — entrypoint: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`.
- `vendor/makefun-game.ts` — make.fun library (kit copy, unchanged).
- `serve.ts` — tiny static server for local play-testing.
- `game/index.html` + `game/css/style.css` — the loom table, cards and overlays.
- `game/src/cards.js` — suits, deck, legal cells, scoring, flips, move pricing.
- `game/src/ai.js` — Nox's move search and its readable intent tell.
- `game/src/render.js` — board, hands, HUD, preview, title and end screens.
- `game/src/audio.js` — WebAudio synth chimes, one tone per suit, with mute.
- `game/src/main.js` — game state, turns, input, deterministic `?shot=` states.
- `screenshots/` — 4 real renders (table, title, win, loss) at 1280×720.
- `shots.json` — the screenshot states used to take them.

## License

MIT — see `LICENSE`.
