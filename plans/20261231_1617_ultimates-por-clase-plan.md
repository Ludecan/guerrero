# Plan: Ultimates por clase y críticos (v0.9.18)

Un ultimate único por clase (7), disparado con la tecla **B**, con cooldown propio por
clase (más fuerte = más lento), animación y efectos gráficos/sonoros vistosos por
ultimate. Se suman el **crit por la espalda** del Pícaro (habilitado por su manto) y la
**marca en enemigos** (+30 % de daño recibido) que usa el ultimate del Explorador. Todo
se engancha a las reglas del mundo ya existentes (aperturas +50 %, elementos, purificación,
hiperalmadura de jefe y dragón). Se implementa end-to-end en 6 fases, con un commit por
fase en la rama `enemy-behaviors` y la suite `test_v09.js` extendida en cada una.

## Spec cerrada (números finales acordados con el usuario)

| # | Clase | Ultimate | Efecto | CD |
|---|-------|----------|--------|-----|
| 1 | Guerrero | **Torbellino** | Giro de 1 s que golpea todo a ~130 px, ×1.3 del fuerte en total (3 ticks), stagger a todos al último tick, cuenta como fuerte para shatter (×2 en el primer tick contra congelado/petrificado), i-frames durante todo el giro, knockback hacia afuera | 35 s |
| 2 | Paladín | **Juicio divino** | Canalización 0.8 s (anillo dorado creciendo = telegrafía), nova sagrada r~200 por ×3 del fuerte, atontona 1.5 s a los no-muertos dóciles, purifica nubes de veneno y apaga nubes de fuego del radio, cura +10 | 45 s |
| 3 | Pícaro | **Manto de sombras** | 3.5 s invisible: los enemigos lo ignoran (dejan de perseguir/atacar, deambulan); proyectiles y hazards siguen pegando; **se rompe al atacar**; habilita montar la espalda para el crit | 20 s |
| 4 | Mago | **Meteoro** | Canalización 1.0 s sobre el blanco de `aimTarget` (anillo en el suelo), roca cae 0.6 s con estela de fuego, explota r~150 por ×3 del fuerte **de fuego** (aplica todas las reglas de fuego: ×1.5 no-muertos/vegetales, fractura térmica, detona veneno, calcina esporadores) | 50 s |
| 5 | Clérigo | **Santuario** | Canalización 1.0 s y siembra suelo sagrado r~170 durante 6 s: regen ~1.5/s al jugador dentro, desintoxicación periódica (veneno/quemadura), purifica nubes que entran, **ralentiza ×0.8 a todos los enemigos no-jefe/no-dragón dentro** | 40 s |
| 6 | Druida | **Tirón de la tierra** | Canalización 0.5 s (terremoto con grietas y enredaderas), atrae hacia el druida a todos en r~220, **enraíza 1.2 s** (entra en aperturas +50 %), 12 de daño + slow | 30 s |
| 7 | Explorador | **Lluvia de flechas** | 1.5 s: ~14 flechas caen sobre r~130 del blanco de `aimTarget` en 1.2 s, ~9.5 físicas cada una; los alcanzados quedan **marcados 3 s (+30 % de daño recibido)** con sello violeta | 40 s |

Decisions transversales ya confirmadas:

- CDs fijos por clase (más fuerte = más lento); sin cargas ni acumulación por matanzas.
  La carta «-0.2 s de CD del ultimate por enemigo muerto por nivel» queda aparcada.
- Disponibles **desde el arranque** (sin desbloqueo por nivel).
- Los efectos de control (stun/root/marca/slow) **respetan la hiperalmadura**: jefe y
  dragón excluidos, como congelado y aturdimiento ya los excluyen. El daño sí les entra.
- El ultimate escala con Filo (`P.st.dmg`) como todo lo demás.
- Tecla B libre (verificado: nada binding a `KeyB`); gating a `G.state==='play'`
  (implícito: `update` solo corre en play).
- Cada ultimate trae su propio paquete visual/sonoro dedicado (el usuario lo pidió
  explícitamente: «satisfactorio además de útil»). Cue sin texto de sistema: los
  números de daño y los rótulos cortos al lanzar (`¡TORBELLINO!` etc., en la línea de
  `¡PARRY!`/`¡REMATE!` que ya existen) son los únicos textos.

## Phase 1: Framework + Guerrero (Torbellino)

- **Objective:** La tecla B, el dispatch por clase, los cooldowns y el anillo del HUD
  funcionando de punta a punta con el Torbellino como primer ultimate vertical.
- **Files/Functions to Modify/Create (index.html):**
  - `KEYMAP` (~L96): agregar `KeyB:'ult'`.
  - Constante `ULTS` cerca de `HEAVY_CD` (~L258): tabla por id de clase con
    `{name, cd}` — knight 35, paladin 45, thief 20, mage 50, cleric 40, druid 30,
    ranger 40.
  - `newPlayer` (~L313): campos nuevos `ultCd:0`, `veil:0`, `ult:null`, `ultT:0`,
    `ultTick:0`, `ultTarget:null`.
  - `resetGame` (~L2118): además de lo que cubre `newPlayer`, limpiar `G.sanct=null`
    y `G.rain=null` (se usan en fases posteriores; declarar ya para no tocar dos veces).
  - `castUlt(P)` (función nueva, junto a `startAttack`/`startDash`): gated por
    `P.ultCd<=0`; setea `P.ultCd=ULTS[cls.id].cd` y despacha por `cls.id`. En esta fase
    solo implementa la rama knight; las demás quedan como stub que setea el estado y
    termina (se completan en fases 2-5).
  - `updatePlayer` (~L506, rama idle/run): `if(pressed.ult&&P.ultCd<=0){castUlt();...}`
    como primera chequeada, con salida temprana si canalizó.
  - Nueva rama de estado `else if(st==='ult')` en la máquina de `updatePlayer`:
    avanza `P.ultT` y llama a la lógica por ultimate; al terminar vuelve a
    `state='idle'`. Durante `'ult'` el jugador no se mueve ni ataca (las ramas de
    idle/run/dash/attack no corren). Un golpe que aplique `state='hurt'` interrumpe la
    canalización (el CD ya gastado es el castigo); el DoT con `noKb` no interrumpe.
  - Torbellino (`ult==='whirl'`): duración 1.0 s; ticks en t≈0.15/0.45/0.75. Cada
    tick: enemigos con `hypot<130+e.r` (excluye gone/die) reciben
    `defs.heavy.dmg*P.st.dmg*(1.3/3)` con knockback hacia afuera (~220). Tick 1: si el
    enemigo está congelado/petrificado, ese tick hace ×2 y rompe la cáscara con el cue
    de shatter existente (mismo burst/sonido que el shatter del fuerte). Tick 3: stagger
    1.1 s a todos los golpeados no-jefe/no-dragón. i-frames: mientras dure el giro
    `P.invuln=Math.max(P.invuln,.1)` por frame.
  - `drawPlayer`: rama para `state==='ult'&&ult==='whirl'` — aro de espada plateado
    girando alrededor del jugador + anillo de polvo; poses de canalización genéricas
    (brillo suave) para las fases posteriores.
  - HUD (~L4818, junto al indicador de fuerte): anillo del ultimate en (178,58), dorado,
    con la letra «B» dentro; listo = pulso dorado, en CD = arco de progreso + segundos.
    Mover los textos de estado VENENO/QUEMADURA/MARCADO de x=152 a x=206 para no
    solapar el anillo nuevo.
  - Sonido: whoosh metálico por tick (noise bandpass + tone triangle) y golpe de
    lanzamiento; usar los helpers `tone`/`noise` existentes.
- **Tests to Write (test_v09.js, sección «v0.9.18 framework + torbellino»):**
  - `KEYMAP.KeyB==='ult'`; `castUlt` con guerrero setea `P.ultCd=35` y `state='ult'`.
  - No se puede relanzar con CD activo (llamar dos veces, el segundo no hace nada).
  - `resetGame` deja `ultCd=0`.
  - Los 3 ticks suman ≈1.3× el daño del fuerte contra un enemigo en rango (hp restante).
  - El último tick deja stagger al enemigo (t>1) y el primero shatterea a un congelado
    (×2 en ese tick y `frozen=0`).
  - Con i-frames de giro, `hurtPlayer` directo no baja el HP.
  - Al terminar 1 s el estado vuelve a `idle`.
- **Steps:**
  1. Escribir los tests que faltan; correr `node test_v09.js` y confirmar que fallan.
  2. Implementar framework + torbellino + HUD.
  3. `node test_v09.js` verde; `$env:PYTHONUTF8=1; python .agents\skills\codemap\assets\codemap.py --root . check` sin issues.
  4. Commit fase 1.

## Phase 2: Pícaro (Manto de sombras + crit por la espalda)

- **Objective:** El ultimate del Pícaro y su crítico de clase, validando el marco con un
  ultimate que no bloquea el estado.
- **Files/Functions to Modify/Create (index.html):**
  - `castUlt` rama thief: `P.veil=3.5` (sin lock de estado), humo oscuro + sonido
    grave, rótulo `¡MANTO DE SOMBRAS!`.
  - `updatePlayer`: tick de `P.veil`; mientras haya manto, soltar motas de humo oscuro
    alrededor del jugador.
  - `startAttack`: si `P.veil>0`, romperlo (`veil=0`) con burst de humo + sonido seco
    (cualquier ataque, incluido aire y fuerte; el dash NO lo rompe — reposicionarse es
    la jugada central).
  - `updateEnemies` (tras las ramas frozen/petT, ~L1447): si `P.veil>0` y el enemigo no
    es jefe ni dragón, deambula (jitter `rnd(-1.2,1.2)` como el recovery de stagger) y
    `continue` — la IA queda suspendida. Jefe y dragón siguen cazando (hiperalmadura:
    «no pierden la pista»; ver Open Questions).
  - **Crit por la espalda (solo melee del Pícaro)** en `playerHits`: por enemigo,
    `back = cls.id==='thief' && |P.x-e.x|>10 && e.facing!==sgn(P.x-e.x)` (el enemigo
    mira en dirección opuesta al jugador). Si `back`: `dmg*=2`. El facing de los
    enemigos queda fijo durante windup/ataque/recuperación y mientras la IA está
    suspendida (stagger/congelado/petrificado/enraizado), así que la jugada es: esquivar
    o cruzar un enemigo comprometido y golpearle la espalda — el manto da la ventana
    segura para hacerlo contra un grupo.
  - `damageEnemy`: parámetro opcional 5º `o={}`; `o.back` → el número sale **blanco
    agrandado** (size 1.35) salvo que apertura/riposte ya lo pinte dorado (gana el
    dorado), y suena `S.crit` (crujido seco nuevo en la tabla `S`: noise highpass breve
    + tone cuadrado corto) además del golpe normal.
  - El ×2 del crit es capa propia y **apila** con la apertura +50 % (×3 total) y con
    riposte — igual que ya apila riposte con apertura.
  - `drawPlayer`: con `veil>0`, silueta semitransparente (~α .4) + tinte oscuro.
- **Tests to Write (sección «v0.9.18 pícaro»):**
  - Lanzar manto: `P.veil=3.5` y `ultCd=20`; un orco pegado al jugador velado no se
    acerca ni ataca tras varios `updateEnemies` (posición/estado sin cambio agresivo).
  - `startAttack` rompe el manto (`veil=0`); el dash no lo rompe.
  - Espalda: enemigo con `facing` opuesto al jugador recibe ×2 (hp); enemigo mirando al
    jugador recibe daño normal; el número es blanco y size>1.
  - Espalda + stagger apila: ×3 total.
- **Steps:** tests → confirmar fallo → implementar → suite verde + codemap check → commit.

## Phase 3: Helper `espeed` + Clérigo (Santuario)

- **Objective:** Centralizar el cálculo de velocidad (refactor necesario para el ×0.8
  del santuario) y dar el ultimate del Clérigo.
- **Files/Functions to Modify/Create (index.html):**
  - Helper nuevo `espeed(e)`: `EDEF[e.type].speed * (e.slow>0?.5:1) * (e.sanctT>0?.8:1)`
    junto a las reglas del mundo. Reemplazar las **13** apariciones del patrón
    `EDEF...speed*(e.slow>0?.5:1)` (L905, 930, 959, 978, 1022, 1094, 1162, 1186, 1207,
    1231, 1243, 1305, 1323) **y** la araña (L692), que hoy ignora el slow — arreglo de
    consistencia incluido a propósito (ver Open Questions).
  - `updateEnemies` loop superior: tick de `e.sanctT`, `e.markT` (fase 5) y `e.bindT`
    (fase 5) junto a flash/hitT/slow.
  - `castUlt` rama cleric: canalización 1.0 s (`state='ult'`, `ult='sanctuary'`) con
    anillo dorado-verdoso creciendo como telegrafía + campanel; al terminar siembra
    `G.sanct={x:P.x,y:P.y,r:170,t:6,max:6}` (instancia única; relanzar reemplaza).
  - `updateSanct(dt)` (nueva, llamada desde `update`): tick de `t`; cada 0.5 s:
    desintoxicar al jugador dentro (poison=0, burn=0 + chispas), purificar nubes de
    veneno y apagar nubes de fuego dentro del radio; mientras el jugador esté dentro,
    `P.healAcc+=1.5*dt` (regen rápida con el acumulador existente); enemigos dentro
    (excepto jefe/dragón) reciben `e.sanctT=.4` (se refresca por frame, con breve rastro
    al salir).
  - Helper nuevo `snuffFire(x,y,R)` modelado en `purifyPoison`: mata nubes `type:'fire'`
    del radio con vapor (lo reusan Juicio y Santuario).
  - `drawSanct()` dentro de `draw()` (delante de enemigos): sello dorado-verdoso grabado
    en el suelo (elipse pulsante + marcas de runas que rotan), motas de luz ascendentes
    y humo blando mientras dura.
  - Sonido: pad coral suave al sembrar + chispa de detox; nada en loop (evitar spam).
- **Tests to Write (sección «v0.9.18 clérigo + espeed»):**
  - `espeed`: base; con `slow` → ×0.5; con `sanctT` → ×0.8; con ambos → ×0.4; la
    araña ahora obedece el slow (updSpider usa espeed).
  - Santuario: canalizar ytick 1 s siembra `G.sanct`; enemigo dentro recibe `sanctT` y
    su `espeed` baja ×0.8; jefe/dragón dentro NO reciben `sanctT`; jugador dentro sana
    (hp sube tras acumular) y se desintoxica; nube de veneno dentro se purifica.
- **Steps:** tests → confirmar fallo → refactor espeed (suite completa debe seguir
  verde: es un refactor) → santuario → suite verde + codemap check → commit.

## Phase 4: Paladín (Juicio divino) + Mago (Meteoro)

- **Objective:** Los dos nuke con canalización, enganchados a las reglas sagradas y de
  fuego existentes.
- **Files/Functions to Modify/Create (index.html):**
  - `castUlt` rama paladin: canalización 0.8 s con anillo dorado que crece en el suelo
    + motas de luz ascendentes + acorde coral que crece (telegrafía legible; el paladín
    es lento y quieto: si canaliza entre un grupo, lo paga — un golpe lo saca de la
    canalización).
  - Impacto del Juicio (posición del paladín): nova r~200 — todos los enemigos dentro
    de `200+e.r` reciben `abDamage(heavy.dmg*3*st.dmg, kb hacia afuera, sin fuego)`.
    Stun 1.5 s a `isWeakUndead` (esqueleto/fantasma/wight; DK/jefes fuera por
    construcción) respetando el patrón de `strikeAt` (saltar gone/die/ya-stagger).
    `purifyPoison(x,y,200)` + `snuffFire(x,y,200)`. Cura `+10` (cap a maxhp) con texto
    `+10` y chispas. Cue: columna de luz (fx nuevo `judg`: gradiente vertical + nova
    dorada grande), shake 8, hitstop .08, acorde de campanas más grave y grande que las
    existentes.
  - `castUlt` rama mage: canalización 1.0 s con el blanco fijado al lanzar
    (`aimTarget(P)`; sin blanco, ~200 px al frente) — anillo rojo-naranja pulsante en el
    suelo r~150 como telegrafía. A los 1.0 s el meteoro cae 0.6 s (roca con estela de
    fuego desde el cielo + sombra que crece; `G.flashT=.15` para el destello en el
    cielo). Al impacto (t=1.6 s): enemigos dentro de `150+e.r` reciben
    `abDamage(heavy.dmg*3*st.dmg, kb hacia afuera, fuego=1)` → aplica todas las reglas
    de fuego (×1.5 no-muertos/vegetales, fractura térmica ×1.5 + derrite contra
    congelado/petrificado); `detonatePoison(x,y,150)` en cadena; los esporadores muertos
    por el meteoro salen calcinados sin nube (`abDamage` ya pasa `fire` a `killEnemy`).
    Sin daño a sí mismo (el friendly fire de Rocha es la R3 pendiente).
  - Cue del impacto: shake 12, hitstop .1, nova naranja, ascuas, retumbo
    (tone grave + noise lowpass) y siseo.
  - Rótulos al lanzar: `¡JUICIO DIVINO!` y `¡METEORO!`.
- **Tests to Write (sección «v0.9.18 paladín + mago»):**
  - Juicio: esqueleto dentro de r200 recibe ≈×3 del fuerte y queda stagger 1.5 s; DK
    dentro recibe daño pero NO se atontona; nube de veneno y nube de fuego dentro se
    purifican/apagan; el jugador sana +10 (y el cap a maxhp se respeta).
  - Meteoro: orco congelado dentro del radio recibe ×2.25 (apertura 1.5 × fractura 1.5)
    y el hielo se derrite; no-muerto dentro recibe ×1.5 (elemental); nube de veneno
    dentro detona; esporador muerto por meteoro no suelta nube.
  - La canalización se interrumpe si `hurtPlayer` mete `state='hurt'` (el CD queda
    gastado).
- **Steps:** tests → confirmar fallo → implementar → suite verde + codemap check → commit.

## Phase 5: Druida (Tirón de la tierra) + Explorador (Lluvia de flechas)

- **Objective:** El agrupador con root (nuevo estado abierto) y la salva con marca en
  enemigos (nueva capa de amplificación).
- **Files/Functions to Modify/Create (index.html):**
  - `castUlt` rama druid: canalización 0.5 s — la tierra cruje (rumbo que crece,
    partículas de tierra, grietas que empiezan a correr). A los 0.5 s: todos los
    enemigos en `220+e.r` (excepto jefe/dragón/gone/die):
    - **Atracción:** se mueven hacia el druida hasta quedar a ~55 px (movimiento
      directo + polvo de deslizamiento).
    - **Enraizar:** `e.bindT=1.2` — nuevo estado que suspende la IA exactamente como
      congelado/petrificado (rama `if(e.bindT>0){e.bindT-=dt;continue}` junto a las
      otras dos en `updateEnemies`) y **entra en `isOpenState`** (+50 %).
    - `abDamage(e, 12*st.dmg, 0)` y `e.slow=2.0`.
    - Pinchos de raíz en los pies de cada enraizado (partes pardas/verdes) + fx de
      grietas.
  - `isOpenState`: agregar `e.bindT>0`. `damageEnemy`: la guardia automática del DK
    añade `&&!(e.bindT>0)` (un DK enraizado no pareea, igual que congelado/petrificado).
  - `drawEnemy`: cáscara de enraizado junto a las de hielo/piedra — raíces que abrazan
    los pies + hojas pequeñas.
  - Cue del terremoto: fx nuevo `cracks` (líneas pardas irregulares que corren desde el
    druida, dibujado en `drawFx`), screen shake 10, hitstop .06,umbo grave (tone
    60→28 sawtooth + noise lowpass 300→60) y brote de enredaderas reusando el fx `thorn`
    a r220.
  - `castUlt` rama ranger: estado `'ult'` de 1.5 s con el blanco fijado al lanzar
    (`aimTarget(P)`, default al frente); telegrafía: elipse violeta sutil r~130 en el
    suelo durante toda la salva. 14 impactos repartidos en 1.2 s (uno cada ~.086 s) en
    puntos aleatorios del radio: cada impacto suelta una estela vertical
    violeta-blanca + polvo y un silbido; enemigos dentro de `34+e.r` del punto reciben
    `abDamage(9.5*st.dmg, 0)` (sin elemento) y quedan **marcados**: `e.markT=3.0`.
  - **Marca en enemigos:** `e.markT` ticka en el loop de `updateEnemies`; `damageEnemy`
    y `abDamage` aplican ×1.3 si `e.markT>0` (capa propia y multiplicativa, simétrica a
    la marca del farol sobre el jugador en `hurtPlayer`; no es estado abierto). Cue:
    sello violeta pulsante sobre el enemigo (rama nueva en `drawEnemy`, color
    distinguible de la marca roja del farol, los números dorados y las cáscaras).
  - Rótulos: `¡TIRÓN DE LA TIERRA!` y `¡LLUVIA DE FLECHAS!`.
- **Tests to Write (sección «v0.9.18 druida + explorador»):**
  - Tirón: enemigos alrededor quedan más cerca del druida; `bindT=1.2`; la IA está
    suspendida (un orco enraizado no se mueve ni ataca tras ticks); `isOpenState` true;
    daño 12 aplicado; `slow>0`; jefe/dragón no son atraídos ni enraizados.
  - DK enraizado no pareea al golpearlo (`damageEnemy` le entra el daño completo).
  - Lluvia: los enemigos bajo el radio reciben marcas (`markT≈3`) y daño ~9.5×st.dmg;
    un enemigo marcado recibe ×1.3 tanto por `damageEnemy` como por `abDamage`; la
    marca expira.
- **Steps:** tests → confirmar fallo → implementar → suite verde + codemap check → commit.

## Phase 6: GDD v0.9.18 + humo final

- **Objective:** Documentar la tanda y dejar todo verde.
- **Files/Functions to Modify:** `GDD.md` — sección nueva de ultimates (tabla de los 7
  con cd/efecto/cue), regla del crit por la espalda, marca en enemigos, `bindT` como
  estado abierto, `espeed`, y entrada de changelog v0.9.18. La paseada pendiente del
  GDD para v0.9.16/v0.9.17 (bestiario, hielo=congela, warn .81, stun .7, purify R90,
  melt, poison no-kill, parry universal, returnGaze) queda **fuera de alcance** de este
  plan (tanda propia del usuario).
- **Steps:**
  1. `node test_v09.js` completo verde.
  2. `codemap check` 0 issues.
  3. Escribir la sección del GDD + changelog.
  4. Commit final; dejar la rama lista para el playtest del usuario (feedback posterior).

## Open Questions (decisión por defecto implementada; el usuario tiene veto en el feedback)

1. **Manto vs jefe y dragón:** el manto ignora a todos menos jefe y dragón (siguen
   cazando — coherente con la hiperalmadura, y el jefe tiene arena locked). Default:
   así se implementa.
2. **`espeed` arregla la araña de paso:** la araña hoy ignora el slow (usa `EDEF.speed`
   crudo); al centralizar, obedece el slow como todos. Default: sí (consistencia).
3. **Marca amplifica ambas vías:** ×1.3 en `damageEnemy` y en `abDamage` (lo que pegue,
   markee o no la lluvia). Default: sí (simétrico a la marca del farol sobre el jugador).
4. **Rótulos al lanzar:** `¡TORBELLINO!` etc. como `addText` corto, en la línea de
   `¡PARRY!`/`¡REMATE!` existentes. Default: sí.
5. **DK enraizado no pareea:** mismo criterio que congelado/petrificado. Default: sí.