# GDD — El Camino al Castillo Negro

> Game Design Document · versión 1.3 (build v0.5)
> Juego: slash-em-up / beat-em-up medieval con scrolling horizontal, progresión tipo Vampire Survivors y jefe final necromante.
> Archivo único: `index.html` (Canvas 2D + JavaScript vanilla + WebAudio, **sin assets externos**).

---

## 1. Pitch

Eres un caballero occidental. En el horizonte, un castillo negro: ahí reside el necromante que
invoca esqueletos y siembra nubes de muerte y veneno sobre la tierra. Para llegar a él cruzarás
bosques susurrantes, páramos quemados, cementerios viejos y la ciudadela negra, peatando contra
arañas, demonios, hombres lobo, orcos, fantasmas y criaturas mitológicas.

**Fantasía del jugador:** poder de combate preciso y legible (parry + combos) que crece con una
progression aditiva tipo Survivor: cada baja suelta gemas, cada gema te sube de nivel y cada nivel
te da el poder (o la habilidad) que tú elijas.

### Pilares de diseño
1. **Combate preciso y justo:** todo ataque enemigo tiene telegraph; el parry es la respuesta maestra.
2. **El camino es la historia:** el castillo negro está siempre visible en el horizonte y crece con el progreso (parallax).
3. **Crece mientras luchas:** la power-fantasy de Vampire Survivors dentro de un beat-em-up.
4. **Juice:** hitstop, screen shake, slow-mo de parry, partículas y audio procedural en cada impacto.

---

## 2. Specs técnicas

| Ítem | Valor |
|---|---|
| Resolución interna | 960×540, escalada con letterbox al window |
| Frame loop | `requestAnimationFrame`, delta time clampado a 33 ms |
| Time scale | `timeScale` global: slow-mo (parry/muerte) 0.35×, hitstop 0× |
| Mundo | Level width 12 000 px; banda de suelo (belt) `y ∈ [345, 505]`; horizonte y=300 |
| Cámara | Sigue al jugador con lookahead según facing; clamp al level; `camLock` en arena del jefe |
| Arte | 100 % procedural (shapes/gradientes en canvas), paleta por zona con blend en fronteras |
| Audio | WebAudio procedural: SFX por síntesis + música secuenciada (loop ambiental / modo jefe) |
| Persistencia | Ninguna (sesión única); reinicio con `R` |
| Entrada | Teclado (WASD/flechas + Z X ESPACIO SHIFT V) y clic en tarjetas de nivel |
| Auto-pausa | Al perder foco la pestaña/ventana durante `play` (`visibilitychange`) |

---

## 3. Controles

| Acción | Teclas |
|---|---|
| Mover (8 direcciones) | ← ↑ → ↓ / WASD |
| Ataque débil (combo ×3) | Z / J |
| Golpe fuerte | X / K |
| Salto | ESPACIO / C |
| Dash / esquiva (i-frames) | SHIFT / L |
| Parry | V |
| Elegir mejora | 1 / 2 / 3 o clic |
| Elegir clase (título) | ← → o 1-7 |
| Pausa | P / ESC |
| Silencio | M |
| Reiniciar (over/win) | R / ENTER |

---

## 4. Combate del jugador

### 4.1 Combo (ataque débil)
Tres pasos encadenables (buffer de input dentro de la animación):

| Paso | Windup | Active | Recover | Daño | Knockback |
|---|---|---|---|---|---|
| a1 | 0.07 s | 0.10 s | 0.16 s | 8 | 130 |
| a2 | 0.07 s | 0.10 s | 0.18 s | 9 | 150 |
| a3 (remate) | 0.11 s | 0.12 s | 0.30 s | 16 | 330 (lanza) |

- **Golpe fuerte:** windup 0.22 / active 0.12 / recover 0.40, daño 26, knockback 430.
- **Ataque aéreo:** daño 10, se cancela al aterrizar.
- Todas las duraciones escalan con la stat **Agilidad** (`aspd`).
- El daño físico escala con **Filo** (`dmg`); el multiplicador también aplica a habilidades.

### 4.2 Dash / esquiva
0.16 s de impulso (680 px/s horizontal, 430 vertical), i-frames 0.26 s, cooldown 0.85 s.
Permite cancelar la recover de un ataque.

### 4.3 Parry (núcleo identidad — "tipo Absolum")
- Ventana activa **0.17 s** (×`pw`), cooldown **0.75 s** (×`pc`).
- Si un golpe cuerpo a golpe o proyectil hostil entra en la ventana:
  - **Slow-mo 0.45 s a 0.35×**, hitstop 0.09 s, chispa metálica, texto «¡PARRY!».
  - El atacante queda **stagger** 1.5 s (el jefe 2 s) y recibe +50 % de daño.
  - El jugador entra en **contragolpe** 1.4 s: daño ×2 (aura dorada).
- Los proyectiles (fire, bolt, snake) se desvían; cuenta como parry.
- No detiene: contacto de fantasmas, conos de dragón/gorgona, nubes AoE.

### 4.4 Estados y daño del jugador
- Vida 100 (+Vigor). I-frames 0.9 s tras daño; parpadeo visible.
- **Salto:** impulso `vz=345`, gravedad 980 px/s² aplicada en un bloque común a todos los
  estados (bug histórico: solo corría en `attack`/`hurt`, causing saltos fantasma); aterrizaje
  con polvo + sonido; ataque aéreo cancela al aterrizar.
- **Veneno:** DoT 2 dmg/0.6 s; se cura con poción.
- **Petrificado** (mirada de gorgona): 1 s sin control, aparece gris con grietas; vulnerable.
- Muerte: animación de caída, pantalla «HAS CAÍDO» con estadísticas.

### 4.5 Curación
- Poción (drop 10 % de cualquier enemigo; garantizada al morir la Araña madre): +30 vida y desintoxica.
- Stat **Regeneración**: 0.6 vida/s por nivel.
- **Palabra sagrada (Clérigo)**: el golpe fuerte es una **invocación de 1 s** (canal fijo e
  inmóvil; se interrumpe si te dañan) → +30 vida, desintoxica y onda sagrada (10 dmg, área 95).
  Al lanzarse aplica **cooldown 5 s**; durante el cooldown pulsar fuerte solo muestra un aviso
  (no se consume la animación). El HUD muestra un **indicador circular de cooldown** (anillo de
  progreso + segundos restantes, etiqueta «CURA» cuando está lista) junto al icono de PARRY,
  solo para el Clérigo. Durante la invocación, un anillo dorado crece alrededor del clérigo.

### 4.6 Clases jugables (AD&D 2ª edición)
En la pantalla de título se elige clase con **← →** o **1-7**; cada una tiene su arma,
tabla de ataques propia (`CLASSES[i].atk` sobre `ATTACKS`), paleta y dibujo.
Los proyectiles aliados viven en `G.proj` con `friendly:1` y colisionan con enemigos
(`damageEnemy` completo: combo, hitstop, sonido). Apuntado asistido al enemigo más
cercano del cono frontal (`aimTarget`).

| Clase | Vida | Vel | Arma | Débil (combo) | Fuerte | Pasivo |
|---|---|---|---|---|---|---|
| **Caballero** | 100 | ×1.00 | espada | combo ×3 (8/9/16) | golpe fuerte 26 | — |
| **Paladín** | 130 | ×0.95 | espada sagrada | combo ×3 (9/10/18) | **Strike divino**: melee 24 + nova dorada área 14 | regen 0.3/s |
| **Pícaro** | 80 | ×1.22 | dagas | combo veloz ×3 (6/7/13) | **cuchilla lanzada** 14 | — |
| **Mago** | 70 | ×1.00 | bastón | **misil mágico** teledirigido 7/7/9 | **bola de fuego** (arco + explosión área 26) | — |
| **Clérigo** | 110 | ×0.95 | maza | combo ×3 (10/11/20) | **Palabra sagrada**: invocación 1 s + cd 5 s; +30 vida, desintoxica, onda 10 | regen 0.25/s |
| **Druida** | 95 | ×1.00 | bastón | combo ×3 (8/9/15) | **Espinos**: área 115, daño 14 + ralentiza 1.6 s | regen 0.5/s |
| **Explorador** | 85 | ×1.12 | arco élfico | **flecha veloz** 7/7/9 | **triple disparo** (3 flechas 8) | — |

Notas de diseño:
- Las clases a distancia (`melee:0`) no hacen hitbox melee; disparan al final del windup
  (`CLASS_FIRE`), con animación propia (arco se encilla, orbe del mago carga).
- El parry es universal; la visual cambia: escudo (cuerpo a cuerpo) o anillo mágico (distancia).
- El daño de las armas escala con **Filo** (`st.dmg`) igual que las habilidades.

---

## 5. Progresión: gemas, niveles y mejoras (estilo Vampire Survivors)

### 5.1 Gemas de EXP: colores (tiers)

Cada gema suelta tira un **color/tier** al nacer; los tiers altos dan mucha más XP y son cada vez
más raros (los pesos suman 100):

| Tier | Color | XP base | Drop rate |
|---|---|---|---|
| 1 | gris | 1 | 50 % |
| 2 | azul | 3 | 25 % |
| 3 | verde | 8 | 14 % |
| 4 | rojo | 20 | 8 % |
| 5 | violeta | 50 | 3 % |

- **XP real = XP del tier × multiplicador del enemigo** (tabla siguiente). Cada gema de una ráfaga
  tira su propio tier de forma independiente.
- Tamaño, brillo y tono del sonido de recogida escalan con el tier.
- Radio de imán base **70 px** (+55/nivel de Imán); las gemas son atraídas y volan al jugador.
- Caducidad 22 s (parpadean antes de desaparecer).

| Enemigo | Multiplicador | Prob. drop |
|---|---|---|
| Araña / esqueleto / fantasma | 1 | 50 % |
| Demonio | 2 | 60 % |
| Lobo | 2 | 60 % |
| Orco | 2 | 70 % |
| Gorgona | 3 | 70 % |
| Death Knight (mini) | 3 | 100 % |

Ráfagas de mini-jefes: dragón 6 gemas (×2), lobo alfa 4 (×3), araña madre 3 (×2); el Death Knight
suelta 1 gema segura (×3).

### 5.1b Cofres de jefe

- **Todo jefe suelta un cofre** al morir: los 4 mini-jefes (Araña madre, Lobo Alfa, Death Knight,
  Dragón) y el Necromante (durante la pausa de victoria, aún se puede recoger).
- Al recogerlo (pasando por encima): otorga `xpNivel(nivel actual)` de XP → **subes exactamente un
  nivel entero**; el XP sobrante de la barra pasa al siguiente nivel.
- Juice propio: arpegio dorado ascendente, partículas y texto «¡COFRE! +N XP».

### 5.2 Curva de nivel
`xpNivel(l) = 5 + (l−1)×4`  →  Nv2: 5 · Nv3: 9 · Nv4: 13 · Nv5: 17 …
El XP sobrante pasa al siguiente nivel. Subir de nivel **pausa el juego** y abre la pantalla de
elección; si subes varios niveles a la vez, las elecciones se encolan.

### 5.3 Pantalla de elección
3 cartas aleatorias del pool (nunca mejoras al máximo), con icono, nombre, descripción y
nivel actual → siguiente. Selección con `1/2/3` o clic.

### 5.4 Pool de mejoras

**Stats (pasivas apilables):**

| Id | Nombre | Efecto por nivel | Máx |
|---|---|---|---|
| speed | Velocidad | +12 % movimiento | 4 |
| dmg | Filo | +15 % daño (físico y habilidades) | 5 |
| aspd | Agilidad | +15 % velocidad de ataque | 4 |
| vigor | Vigor | +25 vida máxima (y cura 25) | 4 |
| regen | Regeneración | +0.6 vida/s | 3 |
| magnet | Imán | +55 radio de gema | 3 |
| parry | Guarda fina | +35 % ventana parry, −20 % cd | 2 |

**Habilidades (automáticas, escalan con nivel; 4 niveles cada una):**

| Id | Nombre | Efecto | CD (base→máx) |
|---|---|---|---|
| ray | Rayo | Rayo cae sobre enemigo (14+8·nv); nv2 encadena ×1, nv4 ×2 | 3.2→1.6 s |
| nova | Nova de fuego | Anillo (radio 90+20·nv, daño 12+6·nv) + empuje | 5→2.6 s |
| ice | Aliento de hielo | Cono 190 px, daño 10+5·nv, ralentiza 1.2+0.3·nv s | 4.5→2.5 s |
| orbit | Espadas orbitantes | 1 espada por nivel orbitando (daño 10+4·nv, cd por enemigo 0.4 s) | continuo |
| aura | Aura sagrada | Daño 3+2·nv cada 0.5 s en radio 60+12·nv | continuo |
| arrow | Flecha astral | Dispara al más cercano (8+4·nv) | 1.6→0.6 s |

**FX adherentes:** todo fx anclado al jugador lleva `follow:1` (+ `oy` = offset vertical):
aura sagrada, aliento de hielo (el cono además voltea con el facing), nova de fuego, strike
divino del paladín y espinas del druida. Su posición se recalcula cada frame respecto al
jugador, así que no se quedan clavados en el punto de lanzamiento si este se mueve.
Excepción deliberada: los fx de impacto en el mundo (explosión de la bola de fuego, rayo)
permanecen donde ocurrió el golpe.

---

## 6. Bestiario

| Enemigo | HP | Daño | Comportamiento | Zona |
|---|---|---|---|---|
| **Araña** | 20 | 8 + veneno 1.8 s | Rápida, zigzag, mordisco telegrafiado; enjambres | 1 |
| **Araña madre** (mini) | 95 | 12 + veneno 3 s | Idem escala 1.7×; barra de mini-jefe | 1 (x≈2150) |
| **Demonio** | 34 | 12 | Vuela (z≈26), mantiene distancia 220, fireball telegrafiado, picado ocasional | 1-4 |
| **Fantasma** | 18 | 8 contacto | Flota y atraviesa a otros (no separación); lento, inexorable | 2-4 |
| **Hombre lobo** | 30 | 12 | Orbita a ~170 px, embestida (windup 0.35 s); **enfurece <40 %** (vel ×1.35, cd menor) | 2-4 |
| **Lobo Alfa** (mini) | 170 | 14 | Idem escala 1.4×; **al aullar a <50 %** invoca 2 lobos | 2 (x≈4900) |
| **Orco** | 70 | 16 | Tanque lento; mazo con windup 0.5 s; resistencia knockback 35 % | 4 |
| **Gorgona** | 40 | 10 | Mantiene distancia; 2 serpientes teledirigidas; **mirada**: cono que petrifica 1 s | 3 |
| **Esqueleto** | 26 | 12 | Brota del suelo; lenta; mandoble telegrafiado 0.5 s | 3-4 |
| **Dragón** (mini) | 320 | 18 cono fuego | Vuela z≈64; aliento cónico telegrafiado 0.7 s; cola cuerpo a cuerpo (pareable) | 4 (x≈8100) |
| **Death Knight** (mini) | 230 | 12-14 | Caballero caído: combo de montante ×3; **guardia que paraphea tus ataques** (te aturde y contraataca); salto con onda de choque al aterrizar (esquivable/pareable); embestida; a <50 % invoca 2 esqueletos | 3 (x≈6600) |

Nota: los mini-jefes muestran barra naranja con nombre y banner al aparecer. Los refuerzos del
Lobo Alfa (aullar) y del Death Knight («¡Levántate!») solo se invocan si hay <10 enemigos vivos.
**Todos los mini-jefes sueltan un cofre al morir** (§5.1b).

---

## 7. Jefe final: el Necromante

Arena al final del level (`camLock`), intro con banner y rugido. **640 HP, 3 fases**
(transiciones a 66 % y 33 % con banner, rugido y shockwave):

| Acción | CD aprox | Descripción |
|---|---|---|
| Invocar | 5.5−0.7·fase | 2-3 esqueletos brotan del suelo (tope 5 vivos) |
| Ráfaga | 4.2−0.5·fase | 3-5 rayos verdes en abanico (10 dmg c/u; **veneno 1.5 s** al impactar) |
| Nubes de veneno | 7−0.8·fase (f≥2) | Lob lanzados → nube AoE verde que deriva hacia ti |
| Nube de muerte | 9−fase (f≥2) | Gran nube púrpura que **te persigue** (22 dmg/s); telegraph con anillo punteado |
| Mandoble | 2.4−0.3·fase | Cuerpo a cuerpo telegrafiado, **pareable** |
| Teletransporte | 6 (f3) | Desaparece y reaparece junto al jugador |

Fases: 1 verde · 2 púrpura (más rápido, desbloquea nubes) · 3 rojo (enrage, teleports).
Al morir: slow-mo, ráfaga de partículas, otros enemigos mueren en cadena, suelta un **cofre**
(§5.1b) y pantalla VICTORIA.

---

## 8. Estructura del camino (triggers de oleadas)

El spawn de oleadas es ~20 % más frecuente que en v0.4 (oleadas intercaladas entre los triggers
originales) y el camino se alargó a 12 000 px para que entre el Dragón y el Necromante haya
~2 500 px (~2,5 pantallas) de combate contra enemigos comunes.

| x | Contenido |
|---|---|
| 380-1700 | Arañas (ensamblaje de controles implícito); **1050: oleada extra de arañas** |
| 2150 | **Mini: Araña madre** + arañas; **2450: demonio suelto** |
| 2750-4150 | Demonios, lobos, fantasmas |
| 4520 | Fantasmas (intercalado nuevo) |
| 4900 | **Mini: Lobo Alfa** + lobo |
| 5350-6350 | Esqueletos (rise), fantasmas, gorgonas, lobos; **6100: esqueletos extra** |
| 6600 | **Mini: Death Knight** + esqueletos |
| 6950-7350 | Gorgonas, lobos, esqueletos |
| 7800-8350 | Orcos, demonios, **Mini: Dragón** (8100), lobos, fantasmas |
| 8750-10350 | **Tramo extendido**: demonios, orcos, fantasmas, lobos y esqueletos (5 oleadas nuevas) |
| 10600 | Arena del Necromante (camLock 10400→fin; el jefe aparece en x≈11300) |

Zonas (paleta, decoración y nombre con banner): **El Bosque Susurrante** (0-2600) ·
**El Páramo Quemado** (2600-5200) · **El Cementerio Viejo** (5200-7600) ·
**La Ciudadela Negra** (7600-12000). Blend de paletas de ±300 px en cada frontera.

---

## 9. Audio (procedural, WebAudio)

- **SFX:** swing (noise bandpass), hit/heavy (square drop + noise), parry (triángulos metálicos 1.5/2.2 kHz),
  hurt (saw descendente), muerte, shoot, veneno (sine grave), pickup, **cofre (arpegio cuadrado
  ascendente 523→1047 Hz)**, jump/dash/land (whooshes), rugido (saws graves + noise), summon, fase,
  jingles win/lose. El sonido de gema sube de tono según el tier (§5.1).
- **Música:** secuenciador de 32 pasos a 120 bpm (loop menor oscuro: bajo triangle + arpegio square + kick);
  **modo jefe** 152 bpm con batería completa. Mute con `M` (master gain 0).
- El audio solo se inicializa tras el primer **keydown** (política de autoplay): el clic en
  tarjetas no lo inicializa, pero para empezar el juego hace falta ENTER de todos modos.

---

## 10. HUD y pantallas

- **HUD:** barra HP + texto, barra XP cian + «Nv n», icono de parry con cooldown, **icono CURA con
  cooldown (solo Clérigo: anillo de progreso + segundos restantes; «CURA» parpadea cuando está
  lista)**, aviso de veneno, aviso de contragolpe, combo «×n», bajas + tiempo, barra de mini-jefe
  (naranja) y barra de jefe (fase).
- **Banner** de zona/jefe con fade; tutorial de controles los primeros segundos.
- **Pantallas:** título (caballero en idle + castillo), pausa (controles), nivel-up (3 cartas),
  derrota («HAS CAÍDO» + stats), victoria (stats + tiempo).
- **Juice global:** viñeta, flash rojo al daño, tinte verde con veneno, shake escalado, hitstop,
  slow-mo, números de daño flotantes, partículas por evento.

---

## 11. Arquitectura del código (single file)

Secciones en `index.html`, en orden:
1. Canvas/fit · utils (rnd, clamp, lerp, mulberry32, color mix, roundRect)
2. Input (KEYMAP + pressed/keys + clic)
3. Audio (tone/noise/SFX/Music)
4. Mundo (ZONES, palAt, DECOS con semilla)
5. Estado global `G`
6. Jugador (ATTACKS, update, hurt, dash, parry, stats)
7. Enemigos (EDEF, wave/rise/mini, IA por tipo, bucle + separación)
8. Jefe (startBoss, fases, acciones)
9. Proyectiles / nubes AoE / pickups / gemas / partículas / fx
10. Sistema de EXP y mejoras (UPG, buildChoices, pickUpgrade, updateAbilities)
11. Cámara, triggers, reset, update global, loop
12. Dibujo: fondo (ridges, castillo parallax), suelo, decoraciones, entidades, enemigos,
    proyectiles, nubes, fx, HUD, pantallas.

Convenciones: entidades planas `{x, y (profundidad), z (altura)}`; orden de dibujo por `y`;
hitboxes circulares en plano (x,y) con tolerancia de z; estados por máquina (`state` + `t`).

---

## 12. Balance actual (referencia rápida)

- DPS cuerpo a cuerpo combo completo ≈ 33 dmg / 1.21 s (windup+active+recover de a1+a2+a3) ≈ 27 dps; ×Filo y acelera con Agilidad.
- Fuerte: 26 dmg/0.74 s ≈ 35 dps pero con control de masas.
- Araña muere en 3 golpes básicos; orco en ~9; dragón en ~35 (o habilidades acumuladas).
- Necromante 640 HP ≈ 45-70 s de fight con parries y habilidades.
- Curva de niveles: con los tiers de gema (§5.1) y los 4+ cofres de mini-jefes (§5.1b, +1 nivel
  cada uno), la progresión es más rápida que en v0.4; llegar a la arena ronda Nv 7-10 si limpias
  oleadas y recoges los cofres.
- Palabra sagrada del Clérigo: antes curaba sin coste (spammable con el fuerte); ahora 1 s de
  canal + 5 s de cd → máximo ~1 cura/6 s frente a la regeneración base 0.25/s.

---

## 13. Roadmap (ideas futuras)

- Más mitología: basilisco (petrificar a distancia), quimera, fénix como aliado invocable.
- Modo ruta: seleccionable al iniciar (rutas con modificadores).
- Gamepad y touch (joystick virtual + botones).
- Records locales (localStorage): tiempo, nivel, bajas.
- Más zonas/actos tras el castillo (nuevo+).
- Música por zona (escalas distintas) y capa de percusión al avanzar oleadas.
- Opciones: screen shake on/off, tamaño de texto, daltonismo (paletas alternativas).

---

## 14. Changelog

- **v0.1** — Base: combate (combo/fuerte/salto/dash/parry/contragolpe), 4 zonas, oleadas,
  araña/madre/demonio/esqueleto, jefe necromante 3 fases, audio procedural, pantallas.
- **v0.2** — Fantasma, hombre lobo (+enfurecer), orco, gorgona (+mirada/petrificar), dragón (mini),
  Lobo Alfa (mini + aullido), barras de mini-jefe; sistema gemas/EXP/niveles con cartas de mejora
  (7 stats + 6 habilidades automáticas); imán, regeneración, ralentizado, veneno/petrificar en HUD.
- **v0.3** — **Death Knight** subjefe (guardia que paraphea al jugador, combo, salto-onda, embestida,
  invocación); fix del salto (gravedad común a todos los estados); fix latente: el stagger por parry
  devolvía al estado `'walk'` a lobos/dragón/Death Knight (inexistentes) → mapa de estado por tipo.
- **v0.4** — **7 clases jugables** (Caballero, Paladín, Pícaro, Mago, Clérigo, Druida, Explorador) con
  selección en el título, armas/ataques/proyectiles y dibujo propios; sistema de proyectiles aliados
  (`friendly`) con apuntado asistido; HUD y pantallas de fin muestran la clase.
- **v0.4.1** — Fix de estado inicial de enemigos (`SPAWN_STATE`): lobos, lobo alfa y demonios nacían
  en `'walk'`, estado que su IA no reconoce → se quedaban parados sin atacar; ahora nacen en
  `stalk`/`hover`/`fly`. Los fx de anillo del jugador (nova de fuego, strike divino, espinas)
  **siguen al jugador** (`follow`+`oy`), igual que aura/hielo; las partículas del aliento del
  dragón nacen en su **boca** (anclaje en el aire `e.y-e.z-40`) y caen en arco hacia el cono.
  Fix de profundidad de proyectiles (y = carril, z = altura).
- **v0.4.2** — Fix: el daño cuerpo a cuerpo escala con **Filo** (`st.dmg` en `playerHits`); las
  serpientes de la gorgona dañan y son pareables; **Velocidad** y **Regeneración** apilan sobre la
  base de clase en vez de sobrescribirla; texto de pausa corregido (`L` = esquiva, `V` = parry).
  GDD §5.4: flecha astral describe la reducción de CD real (no hay doble cadencia en nv3).
- **v0.4.3** — Sincronización del GDD con el código (docs only, sin cambios de juego): cabecera a
  build v0.4.3; poción con drop real (10 % + araña madre garantizada); daño del Death Knight 12-14;
  su gema (valor 3, 100 %) documentada en §5.1; DPS real del combo completo ≈ 27 en §12; Death
  Knight fuera del roadmap (implementado en v0.3).
- **v0.4.4** — Documentación de comportamientos existentes no anotados (docs only): auto-pausa al
  perder el foco (§2); los bolts de la ráfaga del jefe aplican veneno 1.5 s (§7); tope de <10
  enemigos vivos para los refuerzos de Lobo Alfa / Death Knight (§6); el audio se inicializa en el
  primer `keydown` (§9).
- **v0.5** — Balance y contenido: (1) **spawn ~20 % más frecuente** (oleadas intercaladas en
  1050/2450/4520/6100) y **camino alargado a 12 000 px**: tramo extendido con 5 oleadas de
  enemigos comunes (8750-10350) entre el Dragón y la arena del Necromante (10600, camLock 10400).
  (2) **Clérigo nerfeada**: Palabra sagrada = invocación de 1 s + cooldown 5 s, con indicador
  circular de cooldown en el HUD y anillo dorado de canalización (§4.5). (3) **Cofres de jefe**:
  todo mini-jefe y el Necromante sueltan un cofre que otorga un nivel entero de XP
  (`xpNivel(nivel actual)`) (§5.1b). (4) **Gemas por colores**: 5 tiers
  gris/azul/verde/rojo/violeta (XP 1/3/8/20/50 × multiplicador del enemigo; drop rates
  50/25/14/8/3 %), con color, tamaño y sonido por tier (§5.1).