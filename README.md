# Kinoverse

A game for [Kino](https://kinotvapp.github.io/kino-plugins/): a local HTML/canvas page (`game/`) that runs offline.

## Develop

```
# once: copy sdk/ (without sdk/test/) and contract.json into this folder
npm run build      # lists game/ and packs/ into kino-files.json (screen.web.index) with sizes and hashes
node sdk/validate.mjs .
npm run sign       # build + sign (v2): needs kino-author-key.pem (node sdk/seal.mjs --keygen) and your repo in package.json
npm run push       # install it on a device in plugin developer mode (adb); npm run push -- --watch re-pushes on every save
```

- `game/main.js` is the game, `game/kit/` the game kit (copied: the page has no network), `game/sprites/` your art.

## What Kino gives the page (check here before building it yourself)

The game guide is the reference: <https://kinotvapp.github.io/kino-plugins/games-canvas/> (limits:
[games-limits](https://kinotvapp.github.io/kino-plugins/games-limits/), what to use for what:
[games-start](https://kinotvapp.github.io/kino-plugins/games-start/)). The `kino` object of the page:

| Need | API | Guide section |
| --- | --- | --- |
| Touch, keys, remote, gamepad | `kino.input.on` | games-canvas#input |
| Vibrate the phone or the gamepad | `kino.haptics.vibrate(ms or pattern, { strength, on })`, `kino.haptics.available` | games-canvas#haptics |
| Tilt / motion | `kino.motion` | games-canvas |
| Saving (synced between devices) | `kino.storage` | games-canvas |
| Screen size, safe area, language | `kino.device` | games-canvas |
| Pause, resume, exit, go somewhere | `kino.app` | games-canvas |
| Downloadable chapters (packs) | `kino.packs` (served at `/packs/<id>/`) | games-canvas |
| Play with friends | `kino.room` | games-canvas |

Haptics limits: a pulse ≤ 500 ms, a pattern ≤ 20 entries and 5 s, ≤ 10 calls a second (`rate_limited`); guard old Kinos with
`kino.haptics?.vibrate?.(…)?.catch?.(() => {})`.
- Every text goes through `t({ es, en })` so it shows in Spanish and English.
