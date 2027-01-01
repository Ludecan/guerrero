# GDD — El Camino al Castillo Negro

> Game Design Document · versión 1.27 (build v0.9.23)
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
| Entrada | Teclado (WASD/flechas + Z X ESPACIO C V) y clic en tarjetas de nivel |
| Auto-pausa | Al perder foco la pestaña/ventana durante `play` (`visibilitychange`) |

---

## 3. Controles

| Acción | Teclas |
|---|---|
| Mover (8 direcciones) | ← ↑ → ↓ / WASD |
| Ataque débil (combo ×3) | Z / J |
| Golpe fuerte | X / K |
| Salto | ESPACIO |
| Dash / esquiva (salto hacia atrás, i-frames) | C (alias: L / SHIFT) |
| Parry | V |
| Ultimate (uno por clase, §4.7) | B |
| Elegir mejora | ← → / WASD + Z/X/ENTER · 1 / 2 / 3 · clic |
| Elegir clase (título) | ← → o 1-7 |
| Pausa | P / ESC |
| Silencio | M |
| Reintentar con la misma clase (muerte/victoria) | ENTER |
| Volver al menú principal | R (en muerte/victoria) · botón de la pantalla de pausa |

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
- **Cooldown del fuerte (v0.9.6, todas las clases):** `HEAVY_CD = 4 s` (el Clérigo overridea a
  5 s con su invocación, §4.5). Excepción: el fuerte **como remate de combo** no lo padece ni
  lo impone — ver regla de remate abajo. Pulsar fuerte bloqueado muestra el aviso
  «Golpe fuerte: n s» (sin consumir la animación). El HUD muestra el cooldown como radial
  ámbar «FUERTE» en todas las clases (§10).
- **Feel beat-em-up (v0.9, estilo Double Dragon Neon / The Takeover / Absolum):**
  - El **remate del combo (a3) aturde** al enemigo (stagger 1.1 s, +50 % de daño recibido).
  - El **golpe fuerte es un REMATE cuando `comboHits ≥ umbral` y la ventana de combo sigue
    viva** (`comboT > 0`): umbral **2 golpes para el Guerrero (knight) y 3 para las demás
    clases**. Daño ×1.35,
    knockback ×1.9, stagger 1.4 s, texto «¡REMATE!» y sacudida extra. El jefe nunca es
    aturdido por combo. El remate **exenta del cooldown** (ni lo padece ni lo impone): así
    el fuerte-spam fuera de combo se castiga pero el remate se siente libre.
  - **Feedback de impacto:** todo golpe deja postura de recula en el enemigo (`hitT` 0.16 s:
    se inclina y retrocede según la dirección del golpe); con knockback fuerte el sprite
    se inclina con la velocidad; el stagger se ve encorvado y tambaleándose. Sonido propio
    (S.hit / S.heavy + golpe grave al aturdir).
- **Ataque aéreo:** daño 10, se cancela al aterrizar.
- Todas las duraciones escalan con la stat **Agilidad** (`aspd`).
- El daño físico escala con **Filo** (`dmg`); el multiplicador también aplica a habilidades.

### 4.2 Dash / esquiva
**v0.9.14: la esquiva es un salto hacia atrás** (playtest: se lanzaba hacia donde miraba).
Tecla **C** — antes un alias redundante de salto (ESPACIO es el único salto); L y SHIFT siguen
de alias. El personaje **salta hacia atrás** (contrario al facing, 680 px/s durante 0.16 s)
**sin girarse** (el facing se mantiene: mira al enemigo mientras retrocede), con un hop pequeño
(vz 220, ápice ~25 px) e **i-frames 0.26 s** — es un paso de evasión. Cooldown 0.85 s.
Permite cancelar la recover de un ataque; en el aire también funciona (sin hop adicional).

### 4.3 Parry (núcleo identidad — "tipo Absolum")
- Ventana activa **0.34 s** (×`pw`; v0.9.7: el doble de los 0.17 s originales — el parry era
  demasiado corto para acertarlo), cooldown **0.75 s** (×`pc`).
- Si un golpe cuerpo a golpe o proyectil hostil entra en la ventana:
  - **Slow-mo 0.45 s a 0.35×**, hitstop 0.09 s, chispa metálica, texto «¡PARRY!».
  - El atacante queda **stagger** 1.5 s (el jefe 2 s) y recibe +50 % de daño.
  - El jugador entra en **contragolpe** 1.4 s: daño ×2 (aura dorada).
- Los proyectiles (fire, bolt, snake, rock, gbolt) se desvían; cuenta como parry.
- No detiene: contacto de fantasmas, conos de dragón/gorgona, nubes AoE.

### 4.4 Estados y daño del jugador
- Vida 100 (+Vigor). I-frames 0.9 s tras daño; parpadeo visible.
- **Stagger sin giro (v0.9.7):** al recibir daño el jugador entra en `hurt` (stagger mínimo
  con knockback) pero **conserva su facing** — girarse hacia el atacante obligaba a re-orientar
  la cámara de combate y se leía mal; el golpe solo empuja.
- **Salto:** impulso `vz=345`, gravedad 980 px/s² aplicada en un bloque común a todos los
  estados (bug histórico: solo corría en `attack`/`hurt`, causing saltos fantasma); aterrizaje
  con polvo + sonido; ataque aéreo cancela al aterrizar.
- **Veneno:** DoT 2 dmg/0.6 s (×2 en runtime, §6); se cura con poción.
- **Quemadura** (golpe del Golem de brasas): DoT 1 dmg/0.5 s, 2.5 s (×2 en runtime, §6); la poción la cura.
- **Marcado** (burst del Portador de la lámpara): recibes **+30 % de daño** 3.5 s (aviso rojo en HUD).
- **Agarrado / root** (Mano del pantano): 0.8 s sin mover, saltar ni esquivar.
- **Petrificado** (mirada de gorgona): 1 s sin control, aparece gris con grietas; vulnerable.
- Muerte: animación de caída, pantalla «HAS CAÍDO» con estadísticas.

### 4.5 Curación
- Poción (drop 10 % de cualquier enemigo; garantizada al morir la Araña madre): +30 vida y desintoxica.
- Stat **Regeneración**: **+0.1 vida/s por nivel** (v0.9.8: nerf desde 0.6/s — era demasiado
  potente; las pasivas de clase no cambian).
- **Palabra sagrada (Clérigo)**: el golpe fuerte es una **invocación de 1 s** (canal fijo e
  inmóvil; se interrumpe si te dañan) → +30 vida, desintoxica y onda sagrada (10 dmg, área 95).
  Al lanzarse aplica **cooldown 5 s** (v0.9.6: unificado en `P.heavyCd`, el mismo campo que el
  cooldown del fuerte de todas las clases; `defs.heavy.cd:5` lo overridea); durante el cooldown
  pulsar fuerte solo muestra un aviso (no se consume la animación). El HUD muestra un
  **indicador circular de cooldown** (anillo de progreso + segundos restantes) junto al icono de
  PARRY: verde «CURA» para el Clérigo, ámbar «FUERTE» para el resto (§10). Durante la
  invocación, un anillo dorado crece alrededor del clérigo.

### 4.6 Clases jugables (AD&D 2ª edición)
En la pantalla de título se elige clase con **← →** o **1-7**; cada una tiene su arma,
tabla de ataques propia (`CLASSES[i].atk` sobre `ATTACKS`), paleta y dibujo.
Los proyectiles aliados viven en `G.proj` con `friendly:1` y colisionan con enemigos
(`damageEnemy` completo: combo, hitstop, sonido). Apuntado asistido al enemigo más
cercano del cono frontal (`aimTarget`).

| Clase | Vida | Vel | Arma | Débil (combo) | Fuerte | Pasivo |
|---|---|---|---|---|---|---|
| **Guerrero** | 100 | ×1.00 | espada | combo ×3 (8/9/16) | golpe fuerte 26 | — |
| **Paladín** | 130 | ×0.90 | espada sagrada | combo ×3 (9/10/18) | **Strike divino**: melee 24 + nova dorada área 14 | regen 0.3/s |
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
- **Velocidades (v0.9.6):** Pícaro ×1.22 y Explorador ×1.12 son los rápidos; Guerrero ×1.00 el
  listón; Paladín **×0.90 (más lento que el Guerrero** desde v0.9.6, antes ×0.95) y Clérigo
  ×0.95: tanques a cambio de movilidad, para que las dos espadas no compitan en el mismo rol.
- **Guerrero vs Paladín, lectura visual**: el Guerrero va **sin yelmo** (cara y pelo al
  aire, cabeza `hair`) y con **cota de malla** (`mail:1`: anillos entrelazados, cuello de
  paño y cinturón de cuero con hebilla); el Paladín conserva yelmo y placa dorada. El torso
  lo dibuja `drawClassTorso`, compartido por el jugador en juego y la preview del título.

### 4.7 Ultimates por clase (tecla B, v0.9.18)
Cada clase tiene **un ultimate en la tecla B**, disponible **desde el arranque** (sin
desbloqueo por nivel) y con **cooldown fijo por clase** (más fuerte = más lento; sin
cargas ni acumulación por matanzas). Escala con **Filo** (`st.dmg`) como todo lo demás.
Lanzarlo bloquea al jugador en el estado `'ult'` (no se mueve ni ataca); **un golpe que
meta `hurt` interrumpe la mayoría de las canalizaciones** (el cd ya gastado es el castigo)
— única excepción el Torbellino del Guerrero, que se cubre con i-frames propios. Al
interrumpirse, las telegrafías (anillo del meteoro, elipse de la lluvia) se borran al
instante (v0.9.19: antes el estado colgado dejaba el círculo pintado para siempre). Los
efectos de control (stun/root/marca/slow) **respetan la hiperalmadura**: el Necromante y
el dragón quedan excluidos (reciben el daño, no el control), como ya pasaba con congelado
y aturdimiento. El HUD muestra un anillo de cooldown con la tecla **B** que avanza
mientras el cd se recupera (v0.9.19: `ultCd` por fin decaía).

| Clase | Ultimate | Cd | Efecto |
|---|---|---|---|
| **Guerrero** | **Torbellino** | 35 s | Giro de 1 s que golpea todo a ~130 px: ×1.3 del fuerte repartido en 3 ticks, el último aturde a los golpeados, cuenta como fuerte para shatter (×2 contra congelado/petrificado en el primer tick), i-frames durante todo el giro y knockback hacia afuera. **Visual (v0.9.20):** barrido horizontal con profundidad — la estela (arcos achatados) queda detrás y la espada extendida barre **por detrás y por delante del cuerpo** segun la fase del giro (oclusión real); el sprite gira sobre su eje vertical con el ancho acotado a un minimo (nunca linea plana de canto), la capa ondea y el torso se balancea |
| **Paladín** | **Juicio divino** | 45 s | Canalización 0.4 s (v0.9.21: antes 0.8 s — la mitad de tiempo; anillo dorado creciente = telegrafía), nova sagrada r~200 por ×3 del fuerte, atontona 1.5 s a los no-muertos dóciles, purifica nubes de veneno y apaga nubes de fuego del radio, cura +10 |
| **Pícaro** | **Manto de sombras** | 20 s | 3.5 s invisible: los enemigos lo ignoran (dejan de perseguir/atacar y deambulan); proyectiles y hazards siguen pegando; **se rompe al aterrizar el primer golpe** (v0.9.19: no al atacar — así el crit por la espalda alcanza a pagar antes de que la IA despierte); el Necromante y el dragón siguen cazando |
| **Mago** | **Meteoro** | 50 s | Canalización **0.5 s** (v0.9.22: antes 1.0 s — el blanco se marca y la roca ya empieza a aparecer antes; el impacto total llega a los ~0.8 s) sobre el blanco de `aimTarget` (anillo en el suelo), roca que cae **en diagonal 45°** (~1.5× el diámetro del sol: r30 contra r20 — v0.9.19) en **0.3 s** (v0.9.21: la caída tarda la mitad, antes 0.6 s) con estela de fuego y explota r~150 por ×3 del fuerte **de fuego**: ×1.5 a no-muertos/vegetales, fractura térmica (derrite el hielo), detona nubes de veneno y calcina esporadores |
| **Clérigo** | **Santuario** | 40 s | Canalización 0.5 s (v0.9.21: antes 1.0 s — la mitad de tiempo) y siembra **un círculo dorado con chispas resplandecientes** (r~170, **9 s** — v0.9.22: ×1.5 de duración, antes 6 s; v0.9.19: antes el degradado verdoso se leía como veneno; ahora chispas que orbitan y parpadean + destellos en cruz + nova dorada al sembrarse): regen **3/s** al jugador dentro (v0.9.21: antes ~1.5/s), desintoxica veneno/quemadura, purifica nubes que entran y **ralentiza ×0.8 a todos los no-jefe/no-dragón dentro** |
| **Druida** | **Tirón de la tierra** | 30 s | Canalización 0.5 s (terremoto con **grietas que corren hacia el facing** — cono desde los pies, v0.9.19: antes era un estallido radial centrado — y enredaderas). **v0.9.22: el Tirón es una grieta lineal** — la tierra se abre en una **franja de ~550 px de largo × ~140 de ancho (±70) hacia el facing** (antes una gota radial ×2.5 de v0.9.21; fuera el anillo de espinas que crece); **v0.9.23: el corte echa ramas** — un árbol de subgrietas más pequeñas brota del tronco a medida que avanza y se bifurca en ramillas (solo visual; el alcance y el efecto no cambian): atrae hacia la druida a todos en la franja hasta ~55 px, **enraíza 1.2 s** (entra en aperturas +50 %), 12 de daño + slow 2 s. Más puntería (hay que apuntar con el facing), menos área radial |
| **Explorador** | **Lluvia de flechas** | 40 s | 1.5 s: ~14 flechas caen sobre r~130 del blanco de `aimTarget` en 1.2 s (la primera cae clavada en el blanco), ~9.5 físicas cada una; los alcanzados quedan **marcados 3 s (+30 % de daño recibido)** con sello violeta. **Telegrafía (v0.9.19):** elipse violeta 20 % más grande de diámetro, que se borra al interrumpirse la salva |

Mecánicas de combate nuevas que acompañan a los ultimates:

- **Crit por la espalda (sólo Pícaro, sólo melee):** golpear a un enemigo cuyo `facing` se
  aleja del jugador (`|Δx|>10`) paga **×4 a los comunes y ×3 a jefes/mini-jefes** (v0.9.23:
  antes ×3 para todos — es un golpe de un solo blanco, así que pulsa más contra la
  multitud; los jefes no se derriten tan rápido), y apila con la apertura (+50 %) y el riposte
  (gana el mayor). El facing queda fijo durante el windup/ataque y mientras la IA está
  suspendida (stagger/congelado/petrificado/enraizado), así que la jugada es colarse detrás
  de un enemigo comprometido — el Manto da la ventana segura. Cue: número blanco agrandado
  + crujido seco.
- **Marca en enemigos (la lluvia del Explorador):** el enemigo marcado recibe **×1.3 de
  daño de cualquier fuente** (capa propia y multiplicativa en `damageEnemy` y `abDamage`;
  no es estado abierto) — simétrico a la marca del farol sobre el jugador. Cue: sello
  violeta pulsante sobre el enemigo.
- **Enraizado (`bindT`):** el Tirón de la druida aplica un nuevo **estado abierto** (igual
  que congelado/petrificado: suspende la IA y paga +50 %). Un Death Knight enraizado no
  puede mantener su guardia.
- **`espeed(e)` (refactor interno):** un único helper centraliza la velocidad del enemigo
  (`EDEF.speed × slow ×0.5 × lentitud sagrada ×0.8`), reemplazando 14 copias sueltas del
  cálculo. Efecto de paso: **la araña ahora obedece el slow** (antes usaba `EDEF.speed`
  crudo y lo ignoraba).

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
| Demonio / lobo / jabalí / dríade / puma / mano del pantano / wight / farol / ballestero | 2 | 60 % |
| Orco / arquero orco / golem / catapulta / gárgola | 2-3 | 70 % |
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
- **Decaimiento anti-farm (v0.9.6):** pasados los **Nv 12**, cada gema otorga
  `xpDecay() = máx(0.5, 1 − (nivel−12)×0.05)` de su XP (Nv 14 → 0.90, Nv 20 → 0.60, suelo 0.5).
  Farmar enemigos fuera de ruta deja de rentar: el nivel extra se paga solo. La llegada a la
  arena (Nv 10-12) **no se ve afectada** (el decaimiento arranca justo después).

### 5.3 Pantalla de elección
3 cartas aleatorias del pool (nunca mejoras al máximo), con icono, nombre, descripción y
nivel actual → siguiente. **Navegación (v0.9.9):** ← → / WASD mueven la selección (con
vuelta al principio y tono sutil) y **Z, X o ENTER confirman** la carta resaltada (borde
dorado + brillo; ENTER añadido en v0.9.11); también valen `1/2/3` y clic. **Bloqueo
anti-mash (v0.9.11, dos candados desde v0.9.13):** confirmar exige que expiren **ambos**
bloqueos — (1) el del **cartel**: `G.lvShow` arranca en **0.5 s** al abrirse y las teclas
**no lo acortan** (v0.9.13: antes era 0.2 s y cualquier tecla lo reducía); (2) el de
**teclas**: `G.lvLock` con debounce de **0.2 s** que cada tecla reinicia. Un mash de
ataque en pleno combate ya no elige cartas por accidente; el clic también respeta ambos. **Texto ajustado (v0.9.9):** descripción y línea
«al subir a Nv n: …» se parten en líneas con `wrapText` (medida real con `measureText`) —
antes las descripciones largas se salían de la caja.

### 5.4 Pool de mejoras

**Stats (pasivas apilables):**

| Id | Nombre | Efecto por nivel | Máx |
|---|---|---|---|
| speed | Velocidad | +12 % movimiento | 4 |
| dmg | Filo | +15 % daño (físico y habilidades) | 5 |
| aspd | Agilidad | +15 % velocidad de ataque | 4 |
| vigor | Vigor | +25 vida máxima (y cura 25) | 4 |
| regen | Regeneración | +0.1 vida/s por nivel | 3 |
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
| arrow | Flecha astral | Dispara al más cercano (8+4·nv) | 1.84→0.69 s (cd ×1.15 en v0.9.13: cadencia −15 %) |

**Lectura del level-up (v0.9.7):** cada carta de habilidad muestra además de su descripción
base una línea **«al subir a Nv n: …»** que dice exactamente qué cambia en ese salto (daño,
radio, cadenas, cd, nº de espadas); los stats ya leen como incremento apilable (+X por nivel).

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
| **Esporador** | 24 | 8 + veneno 1 s | Hongo lento; **al morir suelta una nube de veneno** (radio 77.5, 3.75 s, deriva; el anillo de aviso tarda **0.675 s** en madurar a nube — v0.9.12: +35 % de telegrafía, −25 % de duración, +25 % de radio para dar margen a los melee) | bosque moribundo (8150, 9800) |
| **Demonio** | 34 | 12 | Vuela (z≈26), mantiene distancia 220, fireball telegrafiado, picado ocasional | bosque-aldea |
| **Fantasma** | 18 | 8 contacto | Flota y atraviesa a otros (no separación); lento, inexorable | bosque profundo-ciudadela |
| **Hombre lobo** | 30 | 12 | Orbita a ~170 px, embestida (windup 0.35 s); **enfurece <40 %** (vel ×1.35, cd menor) | bosque profundo-muralla |
| **Lobo Alfa** (mini) | 170 | 14 | Idem escala 1.4×; **al aullar a <50 %** invoca 2 lobos | bosque moribundo (x≈10200) |
| **Golem de brasas** | 65 | 14 | Tanque lento de grietas incandescentes; su golpe aplica **quemadura** (2/s, 2.5 s) | páramo quemado (11700, 12700) |
| **Orco** | 70 | 16 | **Orco-gorila** enorme y jorobado, brazos larguísimos y puños (sin arma): levanta los brazos (windup 0.5 s) y barridos; resistencia knockback 35 % | pantano-ciudadela |
| **Arquero orco** | 44 | 8 culatazo · flecha 10 | **La muralla de la tribu**: conserva ~300 px y retrocede si te acercas; clava el arco **0.55 s** y suelta una salva de **2 flechas** (**pareables**; los i-frames del jugador comen la segunda); **lento de recarga** — la ventana para romper la línea; zerbazo con el arco de cerca | aldea / muralla (zona 7-8; trigger 18650) |
| **Mano del pantano** | 34 | 10 | Escondida en el fango (apenas visible); al acercarte **arrebata**: root 0.8 s; tras agarrar se **retira** vulnerable | pantano sombrío (14900, 15800) |
| **Gorgona** | 40 | 10 | Mantiene distancia; 2 serpientes teledirigidas; **mirada**: cono que petrifica 1 s | páramo quemado |
| **Wight** | 42 | 12 | Cadáver en harapos; **robo de vida**: se cura el 60 % de lo que daña (rayo verde visible) | cementerio viejo (16250-17800) |
| **Esqueleto** | 26 | 12 | Brota del suelo; lenta; mandoble telegrafiado 0.5 s | páramo quemado |
| **Ballestero esqueleto** | 20 | 6 culatazo · saeta 9 | **Francotirador de hueso**: mantiene la distancia y desliza de costado; marca **0.45 s** y suelta una saeta rápida (**pareable** — vuelve al atacante); tras disparar **recarga 0.9 s clavado** (la ventana para cruzar); culatazo débil si lo acorralas. Frágil al contacto | cripta / páramo (zona 3-4; trigger 9800) |
| **Portador de la lámpara** | 38 | 9 | Mantiene distancia con su farol; el burst lo **marca**: recibes +30 % de daño 3.5 s | aldea muerta (18650, 19050) |
| **Catapulta muerta** | 55 | 12 (AoE 60) | **Artillería estática**: rocas en arco a un círculo rojo (telegraph 0.8 s); la roca es **pareable** en vuelo | gran muralla (20300, 21150) |
| **Dragón** (mini) | **1280** (×4 en v0.9.7) | 18 cono fuego | **Grande y puntiagudo** (cuernos, púas de lomo y cola, dientes, alas con dedos); vuela z≈64; aliento cónico telegrafiado 0.7 s **con la cabeza inclinada hacia el suelo y el cono apuntando al piso** (v0.9.7) — el fuego (bola del windup y cono) **nace en la punta de la boca, sobre el primer diente y bajo el hocico, y sigue la inclinación de la cabeza** (v0.9.13); **hiperalmadura** durante aliento/cono/rasante: a3 y remates ya no cancelan el cono a mitad (v0.9.13: antes sí, y el cono "no siempre se dibujaba"); cola cuerpo a cuerpo (pareable); **rasante**: telegrafía 0.55 s (ruge), cruza la arena a 430 px/s a z≈14 quemando a su paso — contacto 16 dmg + **quemadura 2.5 s** (el salto la esquiva) y deja nubes de fuego (r 36, 2.2 s) tras de sí | cementerio (x≈16875) |
| **Gárgola** | 48 | 10 ×3 | **Estatua emboscada**: parece una ruina más; al acercarte enciende los ojos y **escupe 3 descargas** (pareables); tras eso queda **frágil** 2.5 s | ciudadela negra (21550) |
| **Death Knight** (mini) | **460** (×2 en v0.9.13: playtest lo encontró muy fácil) | 12-14 | Guerrero caído: combo de montante ×3; **guardia que paraphea tus ataques** (te aturde y contraataca); salto con onda de choque al aterrizar (esquivable/pareable); embestida; a <50 % invoca 2 esqueletos | pantano sombrío (x≈13750) |

Nota: los mini-jefes muestran barra naranja con nombre y banner al aparecer. Los refuerzos del
Lobo Alfa (aullar) y del Death Knight («¡Levántate!») solo se invocan si hay <10 enemigos vivos.
**Todos los mini-jefes sueltan un cofre al morir** (§5.1b).

**Daño ×2 en runtime (v0.9.8):** todo lo que los enemigos hacen al jugador se multiplica por
`ENEMY_DMG = 2` dentro de `hurtPlayer` — melee, proyectiles, DoT (veneno/quemadura), nubes,
jefe y rasante del dragón. La columna **Daño** de esta tabla muestra la base; el jugador la
recibe duplicada (feedback del playtest: los enemigos debían castigar más).

**Velocidad y aggro (v0.9.6):** el playtest mostró que el jugador (250 px/s base) podía
outrunear todo el bestiario y **nunca recibía daño**. Las velocidades se suben entre **+7 % y
+45 %** (los más lentos suben más: esqueleto 55→80, orco 60→85, golem 50→72, fantasma 75→100,
jabalí 70→92; lobos/alfa/madre/dragón +7-10 %), siempre **por debajo de la base del jugador**.
Los fijos (mano del pantano, catapulta, gárgola) siguen en 0 y el esqueleto ya no hardcodea su
velocidad (usa `EDEF`). Las puertas de detección (aggro) se amplían **+6-32 %**: embestida del
jabalí 430→480 px (carril 55→62), zarpazo del lobo 260→310, salto del puma 320→370, mirada de
la gorgona 260→295, aliento del dragón 300→335, mordisco de la araña 66/85→76/98, despertar de
la gárgola 110→145, arrebato de la mano 95→120, etc.

---

## 7. Jefe final: el Necromante

Arena al final del level (`camLock`), intro con banner y rugido. **640 HP, 3 fases**
(transiciones a 66 % y 33 % con banner, rugido y shockwave):

| Acción | CD aprox | Descripción |
|---|---|---|
| Invocar | 5.5−0.7·fase | **3-5 esqueletos brotan del suelo a la vez** (tope 6 vivos; v0.9.7) |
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

**Sesgo derecha + multiplicador por tiempo (v0.9.6 → 7):** el jugador debe mantenerse
**avanzando hacia el castillo**, no retrocediendo. Las oleadas salen por derecha en **4 de cada 5
casos** (`i%5===4` → izquierda; los triggers con `side:-1` explícito mandan) y el director
ambiental elige lado derecha el **85 %** de las veces. La presión escala con **el tiempo de la
run**: `spawnMult() = 1 + playT×0.0025` (**+15 %/min**: los primeros minutos son escuela, a los
5:45 la presión ya es ×1.86). v0.9.7 lo movió del nivel al tiempo —farmear ya no aumenta la
presión; el anti-farm vive ahora en el decaimiento de XP (§5.2)— y subió la cadencia del
director a `(1.0+rnd(0,.9))/sm`:
- Director: objetivo `mín(ZT+3, ⌈ZT×sm⌉)` y cadencia `(1.0+rnd)/sm`.
- Oleadas: cantidad `⌈n×(1+(sm−1)×0.5)⌉` con tope duro `mín(12, redondear(base×sm))` cercanos
  (base 8, o 4 en el respiro post-mini-jefe).
- **Durante el jefe (v0.9.7):** el director no descansa —mantiene hasta 7 cercanos— y junto con
  las invocaciones agrupadas del necromante (3-5 de una vez, tope 6) la arena puede **picar
  ~12 enemigos** (§7).

| x | Contenido |
|---|---|
| 800-2600 | Arañas (ensamblaje de controles implícito); **1250/2600: Jabalí desbocado** |
| 3100-4000 | Arañas, lobos; **3100/4000: Dríade** (sanadora) |
| 3550-5100 | Arañas, demonios; **4500: Mini Araña madre** + arañas |
| 5750-7600 | Demonios, lobos, fantasmas; **6200/7100: Puma de las sombras** |
| 8150-9800 | Esqueletos, lobos, fantasmas; **8150/9800: Esporador** (nube al morir); **9800: Ballestero esqueleto** |
| 10200 | **Mini: Lobo Alfa** + lobo; **10600: lobos extra** |
| 11150-13250 | Esqueletos (rise), fantasmas, gorgonas, demonios; **11700/12700: Golem de brasas** |
| 13750 | **Mini: Death Knight** + esqueletos |
| 14500-15800 | Gorgonas, lobos, orcos; **14900/15800: Mano del pantano** |
| 16250-17800 | **Wights**, orcos, **Mini: Dragón** (16875), fantasmas |
| 18250-21550 | Demonios, orcos, fantasmas, lobos; **18650: Portador de la lámpara + Arquero orco**; **19050: Portador de la lámpara**; **20300/21150: Catapulta muerta** |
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

- **HUD:** barra HP + texto, barra XP cian + «Nv n», icono de parry con cooldown, **icono de
  golpe fuerte con cooldown radial en todas las clases (v0.9.6**: ámbar «FUERTE» para las seis;
  verde «CURA» para el Clérigo; anillo de progreso + segundos restantes mientras carga, parpadeo
  cuando está lista)**, avisos de veneno / **quemadura** / **marcado**, aviso de contragolpe,
  combo «×n», bajas + tiempo, barra de mini-jefe (naranja) y barra de jefe (fase).
- **Banner** de zona/jefe con fade; tutorial de controles los primeros segundos.
- **Pantallas:** título (guerrero en idle + castillo), pausa (controles), nivel-up (3 cartas),
  derrota («HAS CAÍDO» + stats), victoria (stats + tiempo).
- **Juice global:** viñeta, flash rojo al daño, tinte verde con veneno, shake escalado, hitstop,
  slow-mo, números de daño flotantes, partículas por evento.
- **Arbitraje por frame (v0.9.10):** cuando varios eventos piden juice en el mismo frame
  (AoE a un grupo, varios golpes recibidos, parry + rugido), **solo se aplica el más fuerte**:
  `addShake`/`addHitstop` registran peticiones y `flushJuice` las vacía al asentar el frame
  (shake = la mayor petición; hitstop = el máximo; slow-mo ya usa `Math.max` en cada sitio).
  Golpear 5 enemigos a la vez sacude como 1 golpe, no como 5.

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
  roca de la catapulta, las descargas de la gárgola, la saeta del ballestero esqueleto y las
  flechas del arquero orco son **pareables** (vuelven al atacante), y todo telegrafía:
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
- **Fuerte con cooldown + remate (v0.9.6):** el fuerte de cualquier clase impone 4 s de cd
  (Clérigo 5 s) salvo cuando es **remate** (comboHits ≥ 2 Guerrero / ≥ 3 resto, ventana viva);
  el remate exento de cd evita castigar el payoff de combo y elimina el fuerte-spam como
  estrategia dominante (§4.1).
- **Dificultad real (v0.9.6):** playtest de v0.9.5 → el jugador llegaba al Necromante en Nv 16
  **sin recibir un solo golpe** (se podía outrunear todo: velocidades viejas 45-170 px/s vs
  jugador 250). Respuesta: velocidades/aggro arriba (§6), presión por nivel (§8), decaimiento
  anti-farm (§5.2) y fuerte con cd. Verificado con **sim de supervivencia** (bot sintético que
  puede morir de verdad: kiting por distancia, esquiva vertical de embestidas, parry con
  timing, desengagement con vida baja, builds priorizando daño): **25/70 victorias (36 %)**,
  nivel al llegar al jefe 14-17, **25-68 golpes recibidos por run** (antes 0), muertes
  concentradas en el 40-90 % del camino: el tramo inicial es sobrevivible y el final (dragón →
  necromante) es letal. El Clérigo (sustain) sigue siendo la clase más duradera pero ya muere
  en el fight de jefe; Pícaro/Explorador son el hard mode frágil.
- Llegada a la arena: ~**Nv 10-12** en una partida normal; un jugador minucioso que limpia todo el
  camino ronda **Nv 14-17** (dato de playtest real: Nv 16 Explorador), con el decaimiento de
  §5.2 frenando la escalada pasados los Nv 12.
- **Dificultad v0.9.7 (post-playtest):** el usuario ganó al Necromante con Druida en **5:45 con
  media de vida y Nv 16** — curva sana; pidió más presión y pulido. Palancas: spawn por tiempo
  (+15 %/min, §8), jefe con spawns continuos y picos ~12 (§7), **dragón ×4 vida + rasante**
  (§6), **parry ×2 de ventana** (§4.3), **sin giro al golpe** (§4.4) y cartas de habilidad que
  describen el salto de nivel (§5.4). Sim de supervivencia: **32/70 victorias (46 %)**, Nv 17-18
  al jefe, 27-65 golpes recibidos por run; el parry largo sube los parries acertados a 14-19 por
  run. Vigilancia: **Paladín 10/10 en sim** (el tank favorito del bot) y Pícaro/Mago 0/10 pero
  con todas las muertes en el 40 %+ del camino — alcanzan el jefe y mueren ahí.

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
- **v0.9.6** — **El juego vuelve a dar miedo: presión real + fuerte con cooldown.** Playtest de
  v0.9.5: el jugador llegaba al Necromante en Nv 16 **sin recibir un golpe** (podía outrunear todo
  el bestiario). Cinco palancas (§12): (1) **Bestiario más rápido y con más aggro** — velocidades
  +7-45 % (siempre bajo la base del jugador 250; los fijos siguen en 0) y puertas de detección
  +6-32 % (§6). (2) **Spawns sesgados a la derecha** (oleadas 4/5, director 85 %) para empujar
  hacia adelante, nunca hacia atrás (§8). (3) **Multiplicador de spawns por nivel**
  `spawnMult() = 1+(nivel−1)×0.07` sobre objetivo y cadencia del director y sobre tamaño/tope de
  oleadas: farmear deja de ser gratis (§8). (4) **Decaimiento de XP anti-farm** pasados los Nv 12
  (`xpDecay()`, suelo ×0.5; la llegada a la arena no se ve afectada) (§5.2). (5) **Golpe fuerte
  con cooldown en todas las clases** (`HEAVY_CD = 4 s`, Clérigo 5 s unificado en `P.heavyCd`):
  el fuerte-spam ya no vence a la luz, salvo como **remate de combo** (Guerrero luz×2, resto
  luz×3), que queda exento de cd — y el umbral de remate se alinea con esa misma regla
  (×1.35 + stagger 1.4 s). El HUD estrena **radial de cooldown del fuerte para las 7 clases**
  (ámbar «FUERTE», verde «CURA» en el Clérigo) (§4.1, §10). Extra: **Paladín ×0.95 → ×0.90**
  (más lento que el Guerrero para diferenciar roles) (§4.6). Verificado con **sim de
  supervivencia** (bot sintético que puede morir: kiting, esquivas verticales de embestidas,
  parries, desengages): 36 % de victorias globales, 25-68 golpes recibidos por run, nivel 14-17
  al jefe y muertes concentradas en el tramo final (§12). Test headless v0.9: 19 aserciones
  nuevas (cd fuerte/remate por clase, spawnMult, sesgo derecha, paladín, HUD, xpDecay).
- **v0.9.7** — **Más presión, jefe mejor y pulido de lectura** (tras el playtest v0.9.6: victoria
  de Druida en 5:45 con media vida y Nv 16). (1) **Spawn por tiempo en vez de por nivel**:
  `spawnMult() = 1 + playT×0.0025` (+15 %/min) y cadencia del director subida a `(1.0+rnd)/sm`
  (§8) — farmear ya no infla la presión. (2) **El Necromante invoca en grupo** (3-5 esqueletos de
  una vez, tope 6) y **el director sigue spawnando durante el fight**: la arena puede picar
  ~12 enemigos (§7). (3) **Dragón tanque y teatral**: vida ×4 (320→1280), cabeza inclinada hacia
  el suelo al cargar aliento, **cono de fuego inclinado hacia el piso**, y nueva **rasante**:
  telegrafía + rugido, cruza la arena a baja altura quemando a su paso (16 dmg + quemadura,
  saltarla la esquiva) dejando nubes de fuego (§6). (4) **Parry ×2 de ventana** (0.17→0.34 s):
  era demasiado corto para acertarlo (§4.3). (5) **Sin giro al golpe**: el stagger mínimo empuja
  pero el jugador conserva el facing (§4.4). (6) **Las cartas de habilidad describen el salto de
  nivel** («al subir a Nv n: …» con los valores nuevos) (§5.4). Sim de supervivencia: 46 % de
  victorias, 46-56 golpes por run; suite headless verde con 10 aserciones nuevas.
  **Fix del mismo ciclo (bug del anillo de parry):** los visuales del parry normalizaban
  contra la ventana vieja (`.17`); con la ventana ×2 (0.34) el anillo del escudo calculaba
  `k<0` → **radio negativo → IndexSizeError cada frame durante el parry**, que mataba el
  dibujo a mitad de frame (cuadrante corrupto + HUD ausente; reportado en playtest). Todos
  los visuales ahora normalizan contra `PARRY_WIN` (con clamp) y hay red de seguridad:
  contador de profundidad de `save/restore` con `resetCtxStack()` al empezar cada `draw()`
  y `try/catch` en el `draw()` del bucle — un bug visual futuro no puede volver a congelar
  el render ni corromper frames siguientes.
- **v0.9.8** — **Enemigos que castigan + regeneración nerfeada** (feedback del playtest v0.9.7).
  (1) **Daño enemigo ×2**: `ENEMY_DMG = 2` se aplica dentro de `hurtPlayer`, así que TODO daño
  de origen enemigo (melee, proyectiles, DoT de veneno/quemadura, nubes de fuego/veneno, jefe,
  rasante del dragón) llega duplicado al jugador; la columna Daño del bestiario (§6) y los DoT
  (§4.4) siguen documentando la base. (2) **Regeneración nerfeada**: la carta pasa de +0.6 a
  **+0.1 vida/s por nivel** (§4.5, §5.3) — «demasiado potente» según el playtest; las pasivas
  de clase (Paladín 0.3/s, Clérigo 0.25/s, Druida 0.5/s) se mantienen. Suite headless verde
  con 2 aserciones nuevas (daño ×2 vía `hurtPlayer`, carta de regen +0.1/nivel). Sim de
  supervivencia con el bot sintético: **4/70 victorias** (vs 32/70 en v0.9.7) — el combo
  ×2-daño + regen nerfada lo tumba casi por completo (muere en el 34-91 % del camino, Nv
  mediano 7-15). El bot no es un humano; si el playtest lo ve injusto, las palancas son
  `ENEMY_DMG` (×2 → ×1.5) o subir la carta de regen.
- **v0.9.9** — **Level-up navegable, texto que cabe y medición de rendimiento.** (1) **Las
  flechas/WASD mueven la selección de carta** (con vuelta al principio y tono sutil) y **Z/X
  confirma** la carta resaltada (borde dorado + brillo); se mantienen `1/2/3` y clic (§3, §5.3).
  (2) **Texto de carta autoajustado**: `wrapText` parte descripción y línea «al subir a Nv n: …»
  con medida real — las descs largas ya no se salen de la caja (§5.3). (3) **Rendimiento**:
  medición con rAF en tres escenarios (campo con 16 enemigos, dragón con rasante + 12 nubes de
  fuego, jefe con 10 esqueletos + lluvia + 12 proyectiles): **60 fps estables** (mediana/p99
  16.7-16.8 ms; cero frames >33 ms en 1200 frames; draw ≈ 0.74 ms de JS por frame). Sin cuellos
  de botella medibles, no se implementó nada: quedan propuestos (sin aplicar) cache de gradientes
  (~30 lineales + ~35 radiales por frame), prerenderizado de capas estáticas en canvas
  offscreen y menos asignación de strings por frame. Suite headless verde con 5 aserciones
  nuevas (navegación level-up). **Micromedición de las opciones** (para no repetir el análisis):
  cache de gradientes ≈ 0.014 ms/frame, strings ≈ 0.001 ms (~10 llamadas/frame), capas
  estáticas ≈ 0.05 ms de JS + ~80 ops de rasterizado → ~0.4 % del presupuesto total: no se
  aplican. **Techo de escalado medido:** con ~120 enemigos simultáneos el frame sube a ~18.2 ms
  (~55 fps); el juego normal (≤20 enemigos) usa ~0.8 ms de 16.7 ms. Un evento de enjambre
  masivo choca con ese techo, no con el dibujo habitual.
- **v0.9.10** — **El juice ya no se acumula en grupo** (feedback de playtest: al golpear un
  grupo de enemigos a la vez, las sacudidas y congelaciones de todos se aplicaban juntas y se
  leía como pesadez/lentidez). Nuevo arbitraje por frame (§10): `addShake`/`addHitstop`
  registran lo que pide cada evento y `flushJuice` — tras `update` y antes de `draw` — aplica
  **solo la petición más fuerte** del frame (shake = máxima; hitstop = máximo con el
  remanente; slow-mo pasa a `Math.max` en los dos sitios que asignaban). Golpear 5 enemigos
  con un AoE sacude y congela como **1 golpe**, no como 5; el temblor sostenido de muerte del
  jefe (`Math.max` directo) queda fuera del arbitraje. Suite headless verde con 5 aserciones
  nuevas (arbitraje de shake/hitstop, golpes recibidos, flush repetido).
- **v0.9.11** — **Level-up a prueba de mash** (feedback de playtest: se seleccionaban cartas
  sin mirar por seguir pegando en el combate). (1) **Bloqueo de 0.2 s**: confirmar una carta
  (Z/X/ENTER/1/2/3/clic) exige que pasen 0.2 s desde que se abre el cartel **o desde la
  última tecla pulsada** — `G.lvLock` con debounce: cualquier tecla (navegación incluida) lo
  reinicia, así que un mash continuo nunca confirma y una pulsación deliberada sí (§5.3).
  (2) **ENTER también confirma**, además de Z y X. Suite headless verde con 6 aserciones
  nuevas (bloqueo de apertura, rechazo con rebloqueo, confirmación tras expirar, reinicio por
  navegación, ENTER, y el test de navegación v0.9.9 actualizado al nuevo bloqueo).
- **v0.9.12** — **Margen contra el veneno del esporador** (playtest: la nube que sueltan al
  morir era difícil de esquivar para las clases melee, que están pegadas al hongo). La nube de
  veneno pasa a **tardar 35 % más en aparecer** tras la muerte (anillo de aviso 0.5 → 0.675 s;
  durante el aviso solo se dibuja el anillo, la nube madura después), **durar 25 % menos**
  (vida 5 → 3.75 s) y **ser 25 % más ancha** (radio 62 → 77.5): más tiempo para reaccionar y
  menos ventana atrapado, a cambio de una zona visualmente más clara (§6). Deriva hacia el
  jugador (`track:20`) y daño por tick sin cambios. Suite headless verde con 3 aserciones
  nuevas.
- **v0.9.13** — **Cinco ajustes de playtest** (dragón, DK, flecha astral y level-up).
  (1) **Level-up con doble candado**: la apertura del cartel bloquea la selección **0.5 s**
  (`G.lvShow`) que **las teclas no acortan**, y el debounce de teclas sigue en **0.2 s**
  (`G.lvLock`); confirmar exige que expiren ambos (§5.3) — el mash continuo ya no elige
  cartas ni dentro ni justo después de la apertura. (2) **Bola de fuego del dragón
  recentrada**: nace en la **punta de la boca — sobre el primer diente y bajo el hocico** —
  y **sigue la inclinación de la cabeza** (el grupo rotado de v0.9.7 la dejaba flotando
  sobre la mandíbula); el cono y las brasas del aliento se anclan al mismo punto (§6).
  (3) **Cono de fuego ya no se corta**: **hiperalmadura** del dragón durante aliento, cono
  y rasante — un a3 o remate pisaba el estado y cancelaba la animación a mitad ("el cono
  no siempre se dibujaba"); en `fly` la ventana de aturdimiento sigue existiendo.
  (4) **Death Knight ×2 de vida** (230 → 460): playtest lo encontró muy fácil (§6).
  (5) **Flecha astral −15 % de cadencia**: cd ×1.15 en todos los niveles (1.35→1.55 s en
  nv1 … 0.6→0.69 s en nv4), texto de carta actualizado (§5.4). Suite headless verde con
  11 aserciones nuevas (doble candado, DK, cd de flecha, hiperalmadura en los dos casos).
- **v0.9.14** — **La esquiva es un salto hacia atrás, con tecla C** (playtest: el jugador no
  sabía que SHIFT/L ya hacían dash; en su entorno SHIFT no responde —probablemente el webview
  de la app devora modificadoras sueltas— y L sí). (1) **C pasa a ser la tecla de dash**:
  antes era un alias redundante de salto (ESPACIO queda como único salto); L y SHIFT siguen
  de alias en el KEYMAP, pero la UI (HUD, título, pausa) ahora documenta **C**. (2)
  **Comportamiento nuevo: salto hacia atrás** — antes el dash se lanzaba hacia la dirección
  pulsada (o el facing sin input); ahora el personaje **retrocede en contra de su facing**
  (680 px/s · 0.16 s ≈ 109 px) **sin girarse** (mira al enemigo mientras esquiva), con un
  **hop pequeño** (vz 220, ápice ~25 px; la gravedad común hace el arco y el aterrizaje con
  polvo/sonido) e **i-frames 0.26 s** — un paso de evasión (§4.2). Cooldown 0.85 s sin
  cambios; sigue cancelando la recover de un ataque; en el aire también funciona (sin hop
  adicional). Suite headless verde con 10 aserciones nuevas (KEYMAP, hacia atrás, facing,
  hop, i-frames/cd, sin hop en el aire).
- **v0.9.15** — **Rutas de salida: R vuelve al menú y botón en la pausa** (playtest: tras
  morir, el jugador quería cambiar de clase, pero R reiniciaba con la misma). (1) **R en la
  pantalla de muerte/victoria → menú principal** (`goTitle()`: resetea la run y deja el
  escenario como en el arranque — sin jugador y en silencio; la clase seleccionada se
  conserva); **ENTER sigue reintentando** con la misma clase, y el texto parpadeante de
  ambas pantallas ahora lo dice. (2) **Botón en la pantalla de pausa** («VOLVER AL MENÚ
  PRINCIPAL», 320×44 con marco dorado; hit-test `G.pauseBtn` en el handler de clic que ya
  existía para las cartas). Suite headless verde con 7 aserciones nuevas (R desde
  muerte/victoria, ENTER, escenario de goTitle, conservación de clase, botón de pausa).
- **v0.9.18** — **Un ultimate por clase (tecla B)** (§4.7). Siete ultimates dedicados,
  disponibles desde el arranque, con cd fijo por clase y escalando con Filo: **Torbellino**
  (Guerrero: giro de 1 s con i-frames, ×1.3 del fuerte en 3 ticks + stagger), **Juicio
  divino** (Paladín: nova sagrada r200 ×3, atontona no-muertos dóciles, purifica nubes,
  cura +10), **Manto de sombras** (Pícaro: 3.5 s invisible, se rompe al atacar), **Meteoro**
  (Mago: roca r150 ×3 de fuego, derrite el hielo y detona veneno), **Santuario** (Clérigo:
  suelo sagrado r170 por 6 s, cura/desintoxica/ralentiza ×0.8), **Tirón de la tierra**
  (Druida: atrae r220 + **enraíza 1.2 s** —nuevo estado abierto— + slow) y **Lluvia de
  flechas** (Explorador: ~14 flechas que **marcan 3 s, +30 % de daño recibido**). Los
  efectos de control respetan la hiperalmadura (Necromante/dragón reciben el daño, no el
  control). Llega con un paquete de mecánicas de combate nuevas: **crit por la espalda**
  (melee del Pícaro ×2 cuando el enemigo mira hacia otro lado, apila con la apertura),
  **marca en enemigos** (×1.3 de toda fuente, sello violeta), `bindT` como estado abierto
  (un DK enraizado no guarda) y el helper **`espeed(e)`** que centraliza la velocidad del
  enemigo — de paso, la araña ahora obedece el slow. Cada ultimate trae su paquete
  VFX/SFX propio y un rótulo corto al lanzar (en la línea de `¡PARRY!`). Suite headless
  verde con 68 aserciones nuevas (framework + los 7 ultimates + espalda + marca + enraizado
  + humos de dibujo).
- **v0.9.19** — **Ajustes de playtest de los ultimates** (§4.7), los siete pedidos tras la
  primera prueba completa: (1) el anillo de cooldown del HUD **por fin avanza** — `ultCd`
  no decaía y el ultimate nunca podía relanzarse; (2) el **Torbellino es un barrido
  horizontal**: el sprite gira sobre sus pies (eje vertical, `scaleX` = coseno del giro)
  con la espada extendida que barre el suelo en elipse con perspectiva, y la estela son
  arcos achatados (antes era un anillo vertical abstracto); (3) el **Manto cae con el
  primer golpe que aterriza**, no al atacar — el crit por la espalda alcanza a pagar antes
  de que la IA despierte y el enemigo gire; (4) el **Meteoro cae en diagonal 45°** y la
  roca es ~1.5× el diámetro del sol (r30 contra r20); (5) el **Santuario es un círculo dorado
  con chispas resplandecientes** (orbitan, parpadean y hay destellos en cruz) + nova dorada
  al sembrarse — el degradado verdoso anterior se leía como veneno; (6) las **grietas del
  Tirón corren hacia el facing** de la druida (cono desde los pies), ya no son un estallido
  radial centrado; (7) la **elipse violeta de la Lluvia es 20 % más grande** y desaparece
  al interrumpirse la salva — el guard de las telegrafías exige estado `'ult'` (antes, un
  golpe que cancelara la canalización dejaba el círculo colgado para siempre). Suite
  headless verde: 80 aserciones (9 nuevas — cd que tickea y se relanza, dirección de las
  grietas, humos de dibujo de los visuales reescritos — y el bloque del manto reescrito).
- **v0.9.20** — **Torbellino con profundidad** (ajuste de playtest): fuera la elipse del
  suelo (se leía como un círculo pintado); la espada extendida ahora barre **por detrás y
  por delante del cuerpo** segun la fase del giro (pasada atras/delantera en `drawPlayer` +
  helper nuevo `drawWhirlSword`), de modo que la hoja da la vuelta real al guerrero; el giro
  del sprite sobre su eje vertical acota el ancho a un minimo (42 %) para que el cuerpo
  nunca sea una linea plana de canto; la capa ondea mas y el torso se balancea con el giro.
  Sin cambios de jugabilidad. Suite verde (80 aserciones).
- **v0.9.21** — **Ajustes de balance de los ultimates** (§4.7), cinco pedidos de la tanda
  de playtest: (1) el **Juicio divino del Paladín** canaliza la mitad — 0.8 s → **0.4 s**
  (el anillo dorado de telegrafía crece ahora en la mitad de tiempo); (2) el **crit por la
  espalda del Pícaro** sube de ×2 a **×3** (apilando con la apertura da ×4.5); (3) la
  **caída del Meteoro del Mago** tarda la mitad — 0.6 s → **0.3 s** (el impacto llega a
  los ~1.3 s en vez de 1.6 s; el anillo de telegrafía se reescala al nuevo tiempo); (4) el
  **Santuario del Clérigo** canaliza la mitad (1.0 s → **0.5 s**) y su regeneración sube de
  ~1.5/s a **3 hp/s**; (5) el **Tirón de la tierra del Druida** alarga su alcance **×2.5
  hacia el facing** — una gota de ~550 px al frente y 220 a los lados/atrás (antes un
  círculo r220); las grietas y el tirón/enraizado/daño siguen el mismo eje frontal. Suite
  headless verde: 89 aserciones (9 nuevas — tiempos de Juicio/Meteoro/Santuario, la curación
  de 3 hp/s y el alcance direccional del Tirón).
- **v0.9.22** — **Dos francotiradores novos al bestiario** (§6) y ajustes de ultimates (§4.7),
  segunda tanda de feedback de playtest: (1) **Ballestero esqueleto** — francotirador de hueso
  que mantiene la distancia, marca **0.45 s** y suelta una saeta rápida (**pareable** — vuelve al
  atacante); tras disparar queda **0.9 s recargando clavado** (la ventana para cruzar) y culatacea
  débil si lo acorralas. Estrena en la cripta (trigger 9800 + pool ambiental de las zonas 3-4);
  (2) **Arquero orco** — la muralla de la tribu: conserva ~300 px, clava el arco **0.55 s** y
  suelta una salva de **2 flechas** (pareables; los i-frames del jugador comen la segunda). Lento
  de recarga — la ventana para romper la línea (trigger 18650 + pool de las zonas 7-8). Ambos son
  frágiles al contacto y telegrafían todo: refuerzan el pilar «nadie rompe el combate justo» y su
  saeta/flechas se suman a la lista de proyectiles **pareables** (§12). Ultimates: el **Meteoro**
  del Mago canaliza ahora **0.5 s** (antes 1.0 — la roca aparece antes, impacto a ~0.8 s); el
  **Santuario** del Clérigo dura **9 s** (×1.5, antes 6 s); el **Tirón de la tierra** del Druida es
  una **grieta lineal** hacia el facing (franja ~550×140) en vez de la gota radial, y fuera el
  anillo de espinas que crece. Suite headless verde: **16 aserciones nuevas** (IA de
  ballestero/arquero, saeta y flecha pareables que vuelven al atacante, dibujo en todos sus
  estados; tests de tiempos de Meteoro y Tirón actualizados).
- **v0.9.23** — **El crit por la espalda del Pícaro pulsa según el blanco** (§4.7): comunes
  **×4**, jefes y mini-jefes **×3** (antes ×3 para todos) — es un golpe de un solo blanco,
  así que paga más contra la multitud y los jefes no se derriten tan rápido (apilando con la
  apertura: ×6 en comunes). La **grieta del Tirón del Druida echa ramas** (solo visual): un
  árbol de subgrietas más pequeñas brota del corte principal a medida que avanza y se
  bifurca en ramillas — el alcance y el efecto de la franja no cambian. Suite headless verde:
  **3 aserciones nuevas** (espalda ×4 común / ×3 mini-jefe / ×3 jefe final) y las de ×3
  reescritas a ×4.