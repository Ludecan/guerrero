# 🏰 El Camino al Castillo Negro

## ▶️ [PLAY NOW — https://ludecan.github.io/guerrero/](https://ludecan.github.io/guerrero/)

A medieval slash-em-up / beat-em-up with side-scrolling, *Vampire Survivors*-style progression and a necromancer final boss. The whole game is **a single `index.html`** (Canvas 2D + vanilla JavaScript + procedural WebAudio, **zero external assets**): open it in any browser and play.

## The journey

Traverse **10 zones** spanning 25,000 px, where the light fades away stage by stage:

`La Pradera Verde` → `Bosque Susurrante` → `Bosque Profundo` → `Bosque Moribundo` → `Páramo Quemado` → `Pantano Sombrío` → `Cementerio Viejo` → `Aldea Muerta` → `Gran Muralla` → `Ciudadela Negra`

Each zone introduces **its own enemy with a distinct identity** (charging boar, healing dryad, puma that stalks in stealth, spores that explode on death, fire-attacking golem, swamp hand that snatches, life-draining wight, lantern that marks you, catapult, stone-gargoyle…), random weather, and mini-bosses that drop chests. At the end: the 3-phase Necromancer and a cinematic death sequence with the castle collapsing.

## Controls

| Action | Keys |
|---|---|
| Move | ← ↑ → ↓ / WASD |
| Light attack (×3 combo — the finisher stuns) | Z / J |
| Heavy attack (¡REMATE! after a combo) | X / K |
| Jump | SPACE / C |
| Dodge / dash (i-frames) | SHIFT / L |
| Parry (the master answer) | V |
| Pick upgrade / class | 1 / 2 / 3 · ← → on the title screen |
| Pause · Mute | P / ESC · M |

7 playable classes (Warrior, Paladin, Rogue, Mage, Cleric, Druid, Ranger), 7 stats + 6 passive abilities, tiered EXP gems and mini-boss chests.

## Structure

- `index.html` — the complete game (single file)
- `GDD.md` — living game design document (version, balance, bestiary, changelog)
- `test_vNN.js` — per-build headless smoke tests (`node test_v09.js` for the latest)
- `claude/index.html` — independent experimental variant

---

Built with [OpenCode](https://opencode.ai) · share your feedback and good luck, warrior. ⚔️