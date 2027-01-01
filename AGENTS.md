# El Camino al Castillo Negro

## Project overview

A medieval side-scrolling slash-'em-up / beat-'em-up with *Vampire Survivors*-style progression and a three-phase necromancer final boss. The whole game is a single self-contained `index.html` — Canvas 2D, vanilla JavaScript and procedural WebAudio, zero external assets, no build step. Ten zones over 25,000 px and seven playable classes. The living game design document (version, balance, bestiary, changelog) is `GDD.md`.

**Stack:** HTML, CSS, vanilla JavaScript, Canvas 2D, WebAudio (procedural). No build step, no dependencies.

This AGENTS.md file is kept intentionally lean. Avoid cluttering with instructions and use progressive disclosure when context starts to grow.

## Design principles

- **The world teaches rules, and rewards decoding them:** games get fun when the player must figure out a world that proposes unknown rules and pays out for their decisions and actions. Enemy behaviors should complement each other within a zone and expose exploitable openings; player abilities should interact with those rules. When designing an enemy or mechanic, ask: what rule does it teach, and what is the reward for discovering and exploiting it?

## Code map

`codemap` gives a live outline of the code of this project: folders, modules, classes and methods, each with the first line of its doc comment (a symbol with no doc comment shows its signature). Use it before you look for code with `ls`, `find`, `rg` or `grep`, to find where something lives by its name or its description, and to decide where new code belongs. It does not search the text inside functions: use `rg` for that.

- `codemap show [PATH] [--depth N | --budget TOKENS] [--match REGEX]`: the outline of a folder, a module or a symbol. `--depth` counts kinds of thing below PATH: 1 is folders, 2 adds modules, 3 symbols, 4 members. `--match 'word|synonym'` keeps the matching lines, and with no PATH it searches the whole repo. `--since REF` puts a `~` before the description of a symbol whose code changed since REF while its doc comment did not.
- `codemap get ID [ID ...] [--body]`: the signature and doc comment of each symbol, or its source lines. Give every id you need in one call.
- `codemap show --budget 5000` prints the outline of the whole repo, as deep as fits in 5000 tokens. Run it when you do not know where something lives.
- See the `codemap` skill for the other commands.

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
