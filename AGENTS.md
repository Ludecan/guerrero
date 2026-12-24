# El Camino al Castillo Negro

## Project overview

A medieval side-scrolling slash-'em-up / beat-'em-up with *Vampire Survivors*-style progression and a three-phase necromancer final boss. The whole game is a single self-contained `index.html` — Canvas 2D, vanilla JavaScript and procedural WebAudio, zero external assets, no build step. Ten zones over 25,000 px and seven playable classes. The living game design document (version, balance, bestiary, changelog) is `GDD.md`.

**Stack:** HTML, CSS, vanilla JavaScript, Canvas 2D, WebAudio (procedural). No build step, no dependencies.

This AGENTS.md file is kept intentionally lean. Avoid cluttering with instructions and use progressive disclosure when context starts to grow.

## Design principles

- **The world teaches rules, and rewards decoding them:** games get fun when the player must figure out a world that proposes unknown rules and pays out for their decisions and actions. Enemy behaviors should complement each other within a zone and expose exploitable openings; player abilities should interact with those rules. When designing an enemy or mechanic, ask: what rule does it teach, and what is the reward for discovering and exploiting it?

## Code map

The `codemap` skill gives a live outline of the code of this project: folders, modules, classes and methods, each with a one-line description. Use it to see what exists and where it lives before you search or read files, and to decide where new code belongs.

- `codemap show [PATH] [--depth N]`: the outline of a folder, a module or a symbol. A `~` before a description means the code changed after the description was written.
- `codemap get ID [ID ...]`: the signature and doc comment of each symbol; `--body` prints its source.
- `codemap find NAME`: the ID and lines of each symbol with this name.
- When your change adds or changes a public class or function, run `codemap check --since HEAD` and fix each symbol it lists, with a doc comment whose first sentence says what it does. Read its notes on stderr: they name the code it could not check.

## Commands

```
# run: open index.html in any browser (no build step, no server needed)
# test: headless smoke test of the latest build (per-build files are test_v05.js … test_v09.js)
node test_v09.js
```

## Search scope

- `claude/` — experimental variant, git-ignored; skip it.
- `enemy_proposals.html`, `player_proposals.html` — design scratch files, not the game; skip unless asked.
- `GDD.md` — prose design document, not code.

## Gotchas

- The OpenCode browser tab caches `file://` pages: a plain reload may serve stale `index.html`. Re-navigate to the file to force a fresh load.
- `codemap check` on Windows needs `PYTHONUTF8=1`: it reads `git diff` output, which crashes the cp1252 decoder on Spanish accents.
- `test_v09.js` stubs `ctx.measureText` to return width 0, so `wrapText` collapses to one line headless. Verify text layout in the browser, not the test suite.
- Any canvas exception mid-`draw()` corrupts the canvas stack; the safety net (`resetCtxStack` + `try/catch` in `frame`) contains it, but a negative radius or similar bug will still log once per session.
