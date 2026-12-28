# Unicorn Chess

A chess game for young children who already know how the pieces move. Poppy the unicorn leads a 20-day adventure of about 15 minutes a day.

It is a static site with nothing to build. Open it on an iPad in Safari, then Share, Add to Home Screen. After the first visit it works offline. Names and progress stay on the device.

- `days.js`: the 20 days. `lines.js`: everything Poppy says, with recordings in `v/`. `names.js` and `n/`: names she can say.
- `puzzles.js`: real-game positions checked with Stockfish. `rules.js` makes the small-board puzzles.
- After changing any file, change `VERSION` in `sw.js`, so installed copies update.

The voice was made with Kokoro (Apache 2.0). The font is Grandstander (SIL Open Font License).
