# GDD — El Camino al Castillo Negro

> Game Design Document · versión 1.11 (build v0.9.5)
> Juego: slash-em-up / beat-em-up medieval con scrolling horizontal, progresión tipo Vampire Survivors y jefe final necromante.
> Archivo único: `index.html` (Canvas 2D + JavaScript vanilla + WebAudio, **sin assets externos**).

---

## 1. Pitch

Eres un guerrero occidental. En el horizonte, un castillo negro: ahí reside el necromante que
invoca esqueletos y siembra nubes de muerte y veneno sobre la tierra. Partiendo de una **pradera
verde** bañada de sol, cruzarás **diez zonas** donde la luz se apaga etapa a etapa: bosques que
susurran y enloquecen hasta **morir de pie**, páramos quemados, pantanos sombríos, cementerios
viejos, una aldea muerta, la gran muralla y por fin la ciudadela negra, peatando contra arañas,
demonios, hombres lobo, orcos, fantasmas y criaturas mitológicas.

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
| Mundo | Level width 25 000 px; banda de suelo (belt) `y ∈ [345, 505]`; horizonte y=300 |
| Cámara | Sigue al jugador con lookahead según facing; clamp al level; `camLock` en arena del jefe |
| Arte | 100 % procedural (shapes/gradientes en canvas), paleta por zona con blend en fronteras; ciclo de luz por zona (`dark`/`mist`): sol↔luna, estrellas, nubes y niebla según la oscuridad |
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
- **Feel beat-em-up (v0.9, estilo Double Dragon Neon / The Takeover / Absolum):**
  - El **remate del combo (a3) aturde** al enemigo (stagger 1.1 s, +50 % de daño recibido).
  - El **golpe fuerte dentro de la ventana de combo (2.2 s tras un golpe) es un REMATE**:
    daño ×1.35, knockback ×1.9, stagger 1.4 s, texto «¡REMATE!» y sacudida extra. El jefe
    nunca es aturdido por combo.
  - **Feedback de impacto:** todo golpe deja postura de recula en el enemigo (`hitT` 0.16 s:
    se inclina y retrocede según la dirección del golpe); con knockback fuerte el sprite
    se inclina con la velocidad; el stagger se ve encorvado y tambaleándose. Sonido propio
    (S.hit / S.heavy + golpe grave al aturdir).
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
- Los proyectiles (fire, bolt, snake, rock, gbolt) se desvían; cuenta como parry.
- No detiene: contacto de fantasmas, conos de dragón/gorgona, nubes AoE.

### 4.4 Estados y daño del jugador
- Vida 100 (+Vigor). I-frames 0.9 s tras daño; parpadeo visible.
- **Salto:** impulso `vz=345`, gravedad 980 px/s² aplicada en un bloque común a todos los
  estados (bug histórico: solo corría en `attack`/`hurt`, causing saltos fantasma); aterrizaje
  con polvo + sonido; ataque aéreo cancela al aterrizar.
- **Veneno:** DoT 2 dmg/0.6 s; se cura con poción.
- **Quemadura** (golpe del Golem de brasas): DoT 1 dmg/0.5 s, 2.5 s; la poción la cura.
- **Marcado** (burst del Portador de la lámpara): recibes **+30 % de daño** 3.5 s (aviso rojo en HUD).
- **Agarrado / root** (Mano del pantano): 0.8 s sin mover, saltar ni esquivar.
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
| **Guerrero** | 100 | ×1.00 | espada | combo ×3 (8/9/16) | golpe fuerte 26 | — |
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
- **Guerrero vs Paladín, lectura visual**: el Guerrero va **sin yelmo** (cara y pelo al
  aire, cabeza `hair`) y con **cota de malla** (`mail:1`: anillos entrelazados, cuello de
  paño y cinturón de cuero con hebilla); el Paladín conserva yelmo y placa dorada. El torso
  lo dibuja `drawClassTorso`, compartido por el jugador en juego y la preview del título.

---

## 5. Progresión: gemas, niveles y mejoras (estilo Vampire Survivors)

### 5.1 Gemas de EXP: colores (tiers)

Cada gema suelta tira un **color/tier** al nacer; los tiers altos dan mucha más XP y son cada vez
más raros (los pesos suman 100):

| Tier | Color | XP base | Drop rate |
|---|---|---|---|
| 1 | gris | 1 | 50 % |
| 2 | azul | 2 | 25 % |
| 3 | verde | 4 | 14 % |
| 4 | rojo | 8 | 8 % |
| 5 | violeta | 16 | 3 % |

- **XP real = XP del tier × multiplicador del enemigo** (tabla siguiente). Cada gema de una ráfaga
  tira su propio tier de forma independiente.
- Tamaño, brillo y tono del sonido de recogida escalan con el tier.
- Radio de imán base **70 px** (+55/nivel de Imán); las gemas son atraídas y volan al jugador.
- Caducidad 22 s (parpadean antes de desaparecer).
- **Probabilidad efectiva (v0.9.5):** la prob. base de la tabla se multiplica por `GEM_DROP = 2.5`,
  así casi todo enemigo común suelta gema en cada baja (~18 recogidas/min en simulación, frente a
  ~11/min con drop base). La curva de nivel se empina a la par (§5.2) para que la llegada a la
  arena no cambie: la barra se mueve casi siempre sin inflar el nivel.
- **Gemas ambientales:** los enemigos que suelta el director ambiental (§8) tiran gema con el 30 %
  de la probabilidad de drop normal (efectivo 38-53 % tras `GEM_DROP`) — son presión, no botín;
  las oleadas de trigger conservan el drop completo.

| Enemigo | Multiplicador | Prob. drop |
|---|---|---|
| Araña / esqueleto / fantasma / esporador | 1 | 50 % |
| Demonio / lobo / jabalí / dríade / puma / mano del pantano / wight / farol | 2 | 60 % |
| Orco / golem / catapulta / gárgola | 2-3 | 70 % |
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
`xpNivel(l) = 6 + (l−1)×8`  →  Nv2: 6 · Nv3: 14 · Nv4: 22 · Nv5: 30 …
(v0.9.5, acoplada a `GEM_DROP = 2.5` de §5.1: drops más frecuentes + curva más empinada = feedback
constante — ~19 % de barra por gema — con la misma llegada esperada a la arena, ~Nv 10.)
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
| **Araña** | 20 | 8 + veneno 1.8 s | Rápida, zigzag, mordisco telegrafiado; enjambres | pradera-bosque |
| **Jabalí desbocado** | 26 | 10 | Anda despacio; si te ve en su carril **embiste** (aranca 0.45 s con polvo, 480 px/s, **pareable**); tras embestir queda **agotado** 1.2 s | pradera (1250, 2600) |
| **Dríade** | 30 | 4 | **Sanadora**: huye de ti y **cura a aliados a <90 px** (4 PV/s, motas verdes); prioridad de fuego | bosque susurrante (3100, 4000) |
| **Araña madre** (mini) | 95 | 12 + veneno 3 s | Idem escala 1.7×; barra de mini-jefe | bosque susurrante (x≈4500) |
| **Puma de las sombras** | 32 | 16 | **Sigilo** (alpha 0.12): acecha y **salta al acecho** (agachón visible 0.5 s); tras el salto queda **expuesto** 2.5 s | bosque profundo (6200, 7100) |
| **Esporador** | 24 | 8 + veneno 1 s | Hongo lento; **al morir suelta una nube de veneno** (radio 62, 5 s, deriva) | bosque moribundo (8150, 9800) |
| **Demonio** | 34 | 12 | Vuela (z≈26), mantiene distancia 220, fireball telegrafiado, picado ocasional | bosque-aldea |
| **Fantasma** | 18 | 8 contacto | Flota y atraviesa a otros (no separación); lento, inexorable | bosque profundo-ciudadela |
| **Hombre lobo** | 30 | 12 | Orbita a ~170 px, embestida (windup 0.35 s); **enfurece <40 %** (vel ×1.35, cd menor) | bosque profundo-muralla |
| **Lobo Alfa** (mini) | 170 | 14 | Idem escala 1.4×; **al aullar a <50 %** invoca 2 lobos | bosque moribundo (x≈10200) |
| **Golem de brasas** | 65 | 14 | Tanque lento de grietas incandescentes; su golpe aplica **quemadura** (2/s, 2.5 s) | páramo quemado (11700, 12700) |
| **Orco** | 70 | 16 | **Orco-gorila** enorme y jorobado, brazos larguísimos y puños (sin arma): levanta los brazos (windup 0.5 s) y barridos; resistencia knockback 35 % | pantano-ciudadela |
| **Mano del pantano** | 34 | 10 | Escondida en el fango (apenas visible); al acercarte **arrebata**: root 0.8 s; tras agarrar se **retira** vulnerable | pantano sombrío (14900, 15800) |
| **Gorgona** | 40 | 10 | Mantiene distancia; 2 serpientes teledirigidas; **mirada**: cono que petrifica 1 s | páramo quemado |
| **Wight** | 42 | 12 | Cadáver en harapos; **robo de vida**: se cura el 60 % de lo que daña (rayo verde visible) | cementerio viejo (16250-17800) |
| **Esqueleto** | 26 | 12 | Brota del suelo; lenta; mandoble telegrafiado 0.5 s | páramo quemado |
| **Portador de la lámpara** | 38 | 9 | Mantiene distancia con su farol; el burst lo **marca**: recibes +30 % de daño 3.5 s | aldea muerta (18650, 19050) |
| **Catapulta muerta** | 55 | 12 (AoE 60) | **Artillería estática**: rocas en arco a un círculo rojo (telegraph 0.8 s); la roca es **pareable** en vuelo | gran muralla (20300, 21150) |
| **Dragón** (mini) | 320 | 18 cono fuego | **Grande y puntiagudo** (cuernos, púas de lomo y cola, dientes, alas con dedos); vuela z≈64; aliento cónico telegrafiado 0.7 s; cola cuerpo a cuerpo (pareable) | cementerio (x≈16875) |
| **Gárgola** | 48 | 10 ×3 | **Estatua emboscada**: parece una ruina más; al acercarte enciende los ojos y **escupe 3 descargas** (pareables); tras eso queda **frágil** 2.5 s | ciudadela negra (21550) |
| **Death Knight** (mini) | 230 | 12-14 | Guerrero caído: combo de montante ×3; **guardia que paraphea tus ataques** (te aturde y contraataca); salto con onda de choque al aterrizar (esquivable/pareable); embestida; a <50 % invoca 2 esqueletos | pantano sombrío (x≈13750) |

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
**Muerte (v0.9):** secuencia de ~5.8 s antes de la pantalla de victoria — el necromante
**tiembla cada vez más fuerte** (él y la cámara, 2.6 s) mientras chispas verdes y almas
ascendentes lo atraviesan; estalla en una **nova verde** con 14 almas que escapan y,
a lo lejos, **el castillo negro se derrumba** (se hunde e inclina, sueltan trozos y polvo,
sus ventanas verdes se apagan). Los demás enemigos mueren en cadena y suelta un **cofre**
(§5.1b) durante la secuencia.

---

## 8. Estructura del camino (triggers de oleadas)

El camino mide **25 000 px** con **44 oleadas**, encounter cada ~400-750 px. Desde v0.8 cada zona
estrena a su enemigo temático, integrados en las oleadas existentes (mismo cadencia, +25 enemigos
por trayecto). Entre el Dragón (16875) y el Necromante (22100) hay ~5 200 px (~5,5 pantallas)
de combate contra enemigos comunes.

**Director ambiental (v0.9.4):** además de las oleadas por trigger, un spawner continuo mantiene
**1-3 enemigos temáticos de la zona** convergiendo sobre el jugador (objetivo: 2 hasta la mitad
del camino, 3 en las zonas finales), spawnando cada ~1.2-2.2 s a ~520-660 px (justo fuera de
pantalla) cuando hay menos del objetivo cerca. Las oleadas de trigger son la fuente de **picos de
4-8** encima de ese suelo, con un **tope duro de 8 cercanos** para evitar apiñamientos. Tras morir
un mini-jefe hay un **respiro de ~3 s** (el director se pausa y las oleadas se topan a 4) para que
no llegue la siguiente oleada encima de la recuperación del jefe. Sueltan gema al 30 % (§5.1).
Medido en simulación: apertura ~2 enemigos, 1-3 presentes ~50-65 % del tiempo, picos 4-8 ~30-44 %,
pantalla vacía ~2 %.

| x | Contenido |
|---|---|
| 800-2600 | Arañas (ensamblaje de controles implícito); **1250/2600: Jabalí desbocado** |
| 3100-4000 | Arañas, lobos; **3100/4000: Dríade** (sanadora) |
| 3550-5100 | Arañas, demonios; **4500: Mini Araña madre** + arañas |
| 5750-7600 | Demonios, lobos, fantasmas; **6200/7100: Puma de las sombras** |
| 8150-9800 | Esqueletos, lobos, fantasmas; **8150/9800: Esporador** (nube al morir) |
| 10200 | **Mini: Lobo Alfa** + lobo; **10600: lobos extra** |
| 11150-13250 | Esqueletos (rise), fantasmas, gorgonas, demonios; **11700/12700: Golem de brasas** |
| 13750 | **Mini: Death Knight** + esqueletos |
| 14500-15800 | Gorgonas, lobos, orcos; **14900/15800: Mano del pantano** |
| 16250-17800 | **Wights**, orcos, **Mini: Dragón** (16875), fantasmas |
| 18250-21550 | Demonios, orcos, fantasmas, lobos; **18650/19050: Portador de la lámpara**; **20300/21150: Catapulta muerta** |
| 21550 | **Gárgolas ×2** + orco (última oleada antes de la arena) |
| 22100 | Arena del Necromante (camLock 21700→fin; el jefe aparece en x≈23550) |

Zonas — **10 etapas hacia la oscuridad** (paleta, decoración, nombre y subtítulo narrativo con
banner; blend de paletas de ±300 px en cada frontera):

| # | Zona | x | Decoración |
|---|---|---|---|
| 1 | La Pradera Verde | 0-2400 | **camino de tierra amarillo** (ruedas de carreta + piedritas, se vuelve sendero de hierba al entrar al bosque), arbustos, flores, algún árbol |
| 2 | El Bosque Susurrante | 2400-5200 | árboles |
| 3 | El Bosque Profundo | 5200-8000 | árboles + arbustos |
| 4 | El Bosque Moribundo | 8000-10750 | árboles marchitos (hojas que caen) + muertos |
| 5 | El Páramo Quemado | 10750-13350 | árboles calcinados |
| 6 | El Pantano Sombrío | 13350-15850 | juncos + muertos (niebla densa ×2.3) |
| 7 | El Cementerio Viejo | 15850-18250 | lápidas |
| 8 | La Aldea Muerta | 18250-20100 | cabañas rotas + ruinas |
| 9 | La Gran Muralla | 20100-21550 | ruinas |
| 10 | La Ciudadela Negra | 21550-25000 | ruinas (arena del jefe) |

**Clima aleatorio (v0.9):** al entrar a una zona se sortssea un clima de la lista de la zona
(duración 14-24 s, con fade de entrada/salida): **pétalos** (pradera), **hojas** (susurrante,
profundo, moribundo), **ceniza + ascuas** (páramo), **tormenta** con lluvia, relámpagos y truenos
(pantano, aldea, muralla), **luciérnagas** (profundo, pantano), **fasces** azul-verdos ascendiéndose
(cementerio, aldea, ciudadela) y **ascuas flotantes** (páramo, muralla, ciudadela). Cada zona
pesa sus propios climas; al caducar o cambiar de zona se limpia.

**Ciclo de luz por zona:** cada zona define `dark` (0 = pleno día, 1 = noche total; crece
monótonamente) y `mist` (densidad de niebla); `palAt` interpola ambos en las fronteras. El sol se
pone y la luna sale (`nightT` derivado de `dark`), las estrellas solo brotan con oscuridad >0.45,
las nubes diurnas se desvanecen hacia el páramo, la niebla del horizonte se tiñe y espesa según
`mist`, y el pasto del primer plano toma el color `tuft` de cada zona. Los banners de zona esperan
a que termine el banner de intro (3 s) antes de anunciarse.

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
  lista)**, avisos de veneno / **quemadura** / **marcado**, aviso de contragolpe, combo «×n»,
  bajas + tiempo, barra de mini-jefe (naranja) y barra de jefe (fase).
- **Banner** de zona/jefe con fade; tutorial de controles los primeros segundos.
- **Pantallas:** título (guerrero en idle + castillo), pausa (controles), nivel-up (3 cartas),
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
12. Dibujo: fondo (ridges, castillo parallax, ciclo de luz: sol/luna/estrellas/nubes/niebla),
    suelo, decoraciones (9 tipos + pasto por zona), entidades, enemigos,
    proyectiles, nubes, fx, HUD, pantallas.

Convenciones: entidades planas `{x, y (profundidad), z (altura)}`; orden de dibujo por `y`;
hitboxes circulares en plano (x,y) con tolerancia de z; estados por máquina (`state` + `t`).

---

## 12. Balance actual (referencia rápida)

- DPS cuerpo a cuerpo combo completo ≈ 33 dmg / 1.21 s (windup+active+recover de a1+a2+a3) ≈ 27 dps; ×Filo y acelera con Agilidad.
- Fuerte: 26 dmg/0.74 s ≈ 35 dps pero con control de masas.
- Araña muere en 3 golpes básicos; orco en ~9; dragón en ~35 (o habilidades acumuladas).
- Necromante 640 HP ≈ 45-70 s de fight con parries y habilidades.
- Los 10 enemigos de zona (v0.8) escalan 24→65 HP con altibajos; la embestida del jabalí, la
  roca de la catapulta y las descargas de la gárgola son **pareables**, y todo telegrafía:
  nadie rompe el pilar de combate justo. El **marcado** (+30 % de daño recibido) hace que
  las oleadas de la aldea castigan ignorar al farol; el **root** de la mano del pantano
  premia matarla antes de acercarte.
- Curva de niveles (v0.9.3): los tiers de gema se rebalancearon a XP 1/2/4/8/16 (§5.1) para que la
  progresión apunte a llegar a la arena del Necromante en torno a **Nv 10-11** (media ~10.5 en
  simulación de un jugador que limpia oleadas y recoge gemas y cofres). Con 9-10 elecciones de
  mejora hay builds variadas sin volver al jugador demasiado poderoso; un jugador muy minucioso
  (lo recoge todo) puede rondar Nv 12-14.
- Densidad (v0.9.4): el director ambiental mantiene 1-3 enemigos (~50-67 % del tiempo) y las
  oleadas dan picos de 4-8 (~30-45 %) con tope duro de 8; pantalla vacía ~2 %. Las gemas
  ambientales al 30 % (§5.1) evitan que la presión infla el nivel: la arena sigue en Nv 10-11.
- Economía XP (v0.9.5): `GEM_DROP ×2.5` + curva `6 + 8×(l−1)` (§5.1-5.2) suben las recogidas a
  ~18/min (~19 % de barra por gema, vs ~11/min y ~23 % antes) sin mover la llegada a la arena:
  mediana **Nv 10** (rango 8-11 en sim de 20 runs). La progresión se siente continua; el nivel
  sube al mismo ritmo que en v0.9.3-0.9.4 pero con la barra moviéndose casi siempre.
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
- **v0.4** — **7 clases jugables** (Guerrero, Paladín, Pícaro, Mago, Clérigo, Druida, Explorador) con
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
- **v0.6** — **El viaje se vuelve progression visual: 10 zonas** (antes 4). El camino arranca en
  **La Pradera Verde** (día, sol, nubes, flores y arbustos) y la luz se apaga etapa a etapa hasta
  **La Ciudadela Negra**: bosque susurrante → bosque profundo → **bosque moribundo** (árboles
  marchitos con hojas que caen) → páramo quemado → **pantano sombrío** (juncos, niebla densa) →
  cementerio viejo → **aldea muerta** (cabañas rotas) → **gran muralla** → ciudadela (§8).
  Sistema de luz por zona: cada zona aporta `dark` (0→1, monótono) y `mist`, interpolados por
  `palAt` en las fronteras; el sol se pone y la luna sale, las estrellas y las nubes diurnas
  aparecen/desaparecen según la oscuridad, la niebla del horizonte se tiñe y espesa, y el pasto
  del primer plano toma el color `tuft` de cada zona. 5 decoraciones nuevas (arbusto, flor, árbol
  marchito, junco, cabaña). Cada banner de zona lleva subtítulo narrativo y espera a que termine
  el banner de intro (ya no se sobrescribe al empezar). Fix latente: `hexc` también parses
  cadenas `rgb()` (el blend de montañas en fronteras no se rompía a NaN). Los triggers, el level
  width y el balance no cambian. Test headless: `test_v06.js` (reemplaza a `test_v05.js`).
- **v0.7** — **El camino se alarga más que el doble: LEVEL_W 12 000 → 25 000** con todas las posiciones
  escaladas ×25/12 y redondeadas (zonas, oleadas, minijefes, arena y jefe conservan sus
  proporciones) y **16 oleadas nuevas intercaladas**: 44 en total, encounter cada ~400-750 px
  (más monstruos por trayecto que en v0.6 a pesar del mapa doble). La arena del Necromante pasa
  a camLock 21700→fin con el jefe en x≈23550; entre el Dragón (16875) y la arena hay ~5 200 px
  (~5,5 pantallas) de combate. Test headless: `test_v07.js` (reemplaza a `test_v06.js`).
- **v0.8** — **Un enemigo con identidad por zona: 10 nuevos** integrados en las oleadas existentes
  (mismo cadencia, +25 enemigos por trayecto). Pradera: **Jabalí desbocado** (embestida
  telegrafiada, pareable, agotamiento). Susurrante: **Dríade** (aura sanadora a aliados).
  Profundo: **Puma de las sombras** (sigilo + salto al acecho, expuesto tras saltar).
  Moribundo: **Esporador** (nube de veneno al morir). Páramo: **Golem de brasas** (quemadura).
  Pantano: **Mano del pantano** (trampa escondida, root + retirada vulnerable). Cementerio:
  **Wight** (robo de vida 60 %). Aldea: **Portador de la lámpara** (marca: +30 % daño recibido).
  Muralla: **Catapulta muerta** (rocas en arco a círculo telegrafiado, pareables). Ciudadela:
  **Gárgola** (estatua emboscada, 3 descargas, luego frágil). Nuevos estados de jugador
  (quemadura, marcado, root) con avisos en HUD; la poción desintoxica todo; nuevos proyectiles
  (`rock` con gravedad + impacto AoE, `gbolt`) pareables. Test headless: `test_v08.js`
  (reemplaza a `test_v07.js`).
- **v0.9** — **Feel beat-em-up + tresrediseños + final cinematográfico + clima**:
  (1) Combate melee al estilo Double Dragon Neon/Takeover/Absolum: el remate del combo (a3)
  **aturde**, el **golpe fuerte tras un combo es un REMATE** (daño ×1.35, knockback ×1.9,
  stagger 1.4 s, «¡REMATE!»), postura de recula en todo golpe (`hitT`), inclinación por
  knockback y postura de stagger encorvada. (2) **Orco-gorila**: enorme, jorobado, brazos
  larguísimos y puños (r 18→22). (3) **Dragón** rediseñado: 1.45× más grande (r 30→36),
  cuernos, púas, dientes, alas con dedos. (4) **Muerte del Necromante**: 5.8 s de secuencia —
  temblor creciente (jefe + cámara), explosión verde con almas que escapan y **derrumbe del
  castillo negro** al fondo (se hunde, trozos y polvo, ventanas que se apagan). (5)
  **Clima aleatorio por zona** (7 climas: pétalos, hojas, ceniza, tormenta con relámpagos,
  ascuas, luciérnagas, fasces) sortsseedo al entrar a cada zona. Además: la cámara **pannea
  hacia el jefe** durante su muerte (plano cinematográfico) y fix del castillo en el horizonte
  (con LEVEL_W 25000 la parallax lo empujaba fuera de pantalla en la arena).
  Test headless: `test_v09.js` (reemplaza a `test_v08.js`).
- **v0.9.1** — La Pradera Verde es ahora un **camino de tierra amarillo**: el suelo de la zona
  pasa de hierba a tierra apisonada con ruedas de carreta onduladas y piedritas (deterministas,
  en coordenadas de mundo), y se desvanece en los últimos 600 px para fundirse con el sendero
  de hierba del Bosque Susurrante.
- **v0.9.2** — **Rediseño visual del Guerrero**: ahora va **sin yelmo** (nuevo tipo de cabeza
  `hair`: cara y pelo al aire) y su torso pasa de placa lisa a **cota de malla** (anillos
  entrelazados, cuello de paño y cinturón de cuero con hebilla; flag `mail:1` en la clase).
  El Paladín conserva yelmo y placa dorada, así las dos espadas se distinguen de un vistazo.
  El torso se dibuja con `drawClassTorso`, nueva función compartida por el jugador en juego
  y la preview del título (antes duplicada en ambos sitios). Stats y ataques sin cambios.
- **v0.9.3** — **Rebalance de la EXP por gema: los tiers dan menos XP.** Los tiers de gema pasan
  de XP 1/3/8/20/50 a **1/2/4/8/16** (§5.1), sin tocar drop rates ni multiplicadores de enemigo.
  Objetivo: que el jugador esperado llegue a la arena del Necromante en torno a **Nv 10-11** (antes
  rondaba Nv 15, con un techo teórico de ~Nv 23 si recogía todo). Con 9-10 elecciones de mejora
  hay builds variadas sin que el jugador sea demasiado poderoso; de paso baja la varianza (las
  violetas de 50 XP dominaban la progresión). Verificado con simulación headless: nivel medio en
  la arena ~10.5 (rango ~7-14). Llegar con menos nivel hace el fight final más exigente (§12).
- **v0.9.4** — **Densidad de combate: director ambiental + picos acotados.** Nuevo spawner
  continuo que mantiene **1-3 enemigos temáticos de la zona** sobre el jugador (presión constante;
  sueltan gema al 30 % — presión, no botín), mientras las oleadas de trigger pasan a ser la fuente
  de **picos de 4-8** con un tope duro de 8 cercanos (antes las pantallas quedaban vacías y había
  apiñamientos de hasta ~20). Cuatro oleadas tardías amplias a 5 enemigos (wights/orcos 16250,
  fantasmas/demonios 19900, lobos/demonios 20750, gárgolas/orcos 21550). Simulación headless:
  1-3 presentes ~50-67 % del tiempo, picos 4-8 ~30-45 %, pantalla vacía ~2 %; nivel en la arena
  ~Nv 10-11 (banda objetivo de v0.9.3). Test headless v0.9 verde. Ajuste de pacing tras playtest:
  suelo inicial subido a 2, spawn ambiental más cerca (~520-660 px) y respiro de ~3 s tras
  mini-jefes (evita el pico de 8 justo tras el jefe); apertura ~2 enemigos, post-jefe ~3.
- **v0.9.5** — **Economía XP: drops frecuentes + curva más empinada.** Tras el playtest de v0.9.4
  la EXP se sentía escasa: los tiers de v0.9.3 dan poco XP por gema y la densidad nueva mataba más
  despacio de lo que subía la barra. Se acoplan dos perillas: `GEM_DROP = 2.5` multiplica la
  probabilidad de drop de cada enemigo (§5.1; casi todo baja suelta gema, ~18 recogidas/min) y la
  curva pasa a `xpNivel(l) = 6 + 8×(l−1)` (§5.2, antes 5+4). Los ambientales mantienen su recorte
  ×0.3. Barrido headless (drop × curva) eligió el combo con la distribución más ceñida: arena
  mediana **Nv 10** (rango 8-11, 20 runs), ~19 % de barra por recogida. Test headless v0.9 verde.