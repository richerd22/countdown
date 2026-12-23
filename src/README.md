# The Countdown - source

`build.py` turns `content/` (markdown parts, source tables and JSON data) into the static site at the repo root.

    COUNTDOWN_REPORT=src/content COUNTDOWN_OUT=. STRICT=1 python3 src/build.py
    COUNTDOWN_OUT=. python3 src/og.py <source count>

Footnotes are `[^key]` in the parts; keys map to URLs in `content/frag/*-sources.tsv`.
Datasets (`*-drops.json`, `*-moments.json`, `*-timers.json`, `*-songs.json`) become /drops/, /moments/, /timers/ and /songs/, each also published as JSON.
The hub's countdown lives in `app.js` (one clock, five scenes on a canvas, sounds made with Web Audio) and `style.css` (`.cd`).
