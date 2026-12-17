# 🏰 El Camino al Castillo Negro

## ▶️ [JUGAR AHORA — https://ludecan.github.io/guerrero/](https://ludecan.github.io/guerrero/)

Slash-em-up / beat-em-up medieval con scrolling horizontal, progresión tipo *Vampire Survivors* y un jefe final necromante. Todo el juego es **un único `index.html`** (Canvas 2D + JavaScript vanilla + WebAudio procedural, **sin assets externos**): ábrelo en cualquier navegador y juega.

## El viaje

Cruza **10 zonas** de 25 000 px donde la luz se apaga etapa a etapa:

`La Pradera Verde` → `Bosque Susurrante` → `Bosque Profundo` → `Bosque Moribundo` → `Páramo Quemado` → `Pantano Sombrío` → `Cementerio Viejo` → `Aldea Muerta` → `Gran Muralla` → `Ciudadela Negra`

Cada zona estrena a **su enemigo con identidad propia** (jabalí que embiste, dríade sanadora, puma que acecha en sigilo, esporas que explotan al morir, golem que quema, mano del pantano que arrebata, wight que drena vida, farol que te marca, catapulta artillery, gárgola-estatua…), clima aleatorio, y minijefes con cofre. Al final: el Necromante de 3 fases y una muerte cinematográfica con derrumbe del castillo.

## Controles

| Acción | Teclas |
|---|---|
| Mover | ← ↑ → ↓ / WASD |
| Ataque débil (combo ×3 — el remate aturde) | Z / J |
| Golpe fuerte (¡REMATE! tras un combo) | X / K |
| Salto | ESPACIO / C |
| Esquiva / dash (i-frames) | SHIFT / L |
| Parry (la respuesta maestra) | V |
| Elegir mejora / clase | 1 / 2 / 3 · ← → en el título |
| Pausa · Silencio | P / ESC · M |

7 clases jugables (Guerrero, Paladín, Pícaro, Mago, Clérigo, Druida, Explorador), 7 stats + 6 habilidades automáticas, gemas de EXP por tiers y cofres de minijefe.

## Estructura

- `index.html` — el juego completo (single file)
- `GDD.md` — game design document vivo (versión, balance, bestiario, changelog)
- `test_vNN.js` — smoke tests headless por build (`node test_v09.js` para la más reciente)
- `claude/index.html` — variante experimental independiente

---

Hecho con [OpenCode](https://opencode.ai) · comparte feedback y buenas suertes, guerrero. ⚔️
