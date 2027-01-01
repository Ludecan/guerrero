/* Smoke test headless: v0.9 — feel beat-em-up, orcos gorila, dragón grande, muerte del necromante, clima */
const fs=require('fs');
const html=fs.readFileSync('index.html','utf8');
const game=html.match(/<script>([\s\S]*)<\/script>/)[1];

const stubs=`
globalThis.innerWidth=1920;globalThis.innerHeight=1080;
globalThis.__raf=null;
globalThis.requestAnimationFrame=cb=>{globalThis.__raf=cb};
globalThis.addEventListener=()=>{};
globalThis.__cc={gradR:0,gradL:0,shadow:0,drawImage:0};
const __ctxStub=new Proxy({},{
  get(t,k){return(...a)=>{
    if(k==='createLinearGradient'){__cc.gradL++;return{addColorStop(){}}}
    if(k==='createRadialGradient'){__cc.gradR++;return{addColorStop(){}}}
    if(k==='measureText')return{width:0};
    if(k==='drawImage')__cc.drawImage++;
    return undefined}},
  set(t,k,v){if(k==='shadowBlur'&&v)__cc.shadow++;return true}
});
const __cv={getContext:()=>__ctxStub,style:{},width:0,height:0,
  addEventListener:()=>{},getBoundingClientRect:()=>({left:0,top:0,width:960,height:540})};
globalThis.document={getElementById:()=>__cv,addEventListener:()=>{},
  createElement:()=>({width:0,height:0,getContext:()=>__ctxStub})};
`;

const tests=`
let fails=0;
function ok(cond,msg){if(cond)console.log('  PASS: '+msg);else{fails++;console.log('  FAIL: '+msg)}}

console.log('== Feel beat-em-up: combo aturde, fuerte = remate ==');
G.clsIdx=0;resetGame();
{
  const e=addEnemy('orc',G.p.x+40,G.p.y);
  G.p.facing=1;G.p.atk='a3';G.p.atkHits=new Set();
  playerHits(ATTACKS.a3);
  ok(e.state==='stagger'&&e.t>1,'el remate del combo (a3) aturde');
  ok(e.hitT>0,'el golpe deja postura de impacto (hitT)');
  ok(Math.abs(e.hp-(70-16))<.01,'a3 hace su daño (hp='+e.hp+')');
}
{
  G.enemies.length=0;
  const e=addEnemy('orc',G.p.x+40,G.p.y);e.hp=70;
  G.p.facing=1;G.p.atk='heavy';G.p.atkHits=new Set();
  G.comboHits=2;G.comboT=1.5;
  const kb0=e.kx;
  playerHits(ATTACKS.heavy);
  ok(Math.abs(e.hp-(70-26*1.35))<.01,'fuerte tras combo = remate x1.35 (hp='+e.hp.toFixed(1)+')');
  ok(e.state==='stagger'&&e.t>1.3,'el remate aturde más (t='+e.t.toFixed(1)+')');
  ok(e.kx>kb0,'knockback amplificado x1.9');
}
{
  G.enemies.length=0;
  const e=addEnemy('orc',G.p.x+40,G.p.y);
  G.p.facing=1;G.p.atk='heavy';G.p.atkHits=new Set();
  G.comboHits=0;G.comboT=0;
  playerHits(ATTACKS.heavy);
  ok(Math.abs(e.hp-(70-26))<.01,'fuerte sin combo es normal (hp='+e.hp+')');
  ok(e.state!=='stagger','y no aturde');
}
{
  G.enemies.length=0;
  const b=addEnemy('boss',G.p.x+40,G.p.y);
  G.p.facing=1;G.p.atk='a3';G.p.atkHits=new Set();
  playerHits(ATTACKS.a3);
  ok(b.state!=='stagger','el jefe nunca es aturdido por combo');
}
{
  /* postura de knockback en dibujo */
  const e=addEnemy('wolf',300,420);e.kx=200;e.state='walk';
  resetGame();G.camX=0;
  const e2=addEnemy('wolf',300,420);e2.kx=200;
  try{draw();ok(true,'dibujo con inclinación de knockback ok')}catch(err){ok(false,'draw lanzó: '+err.message)}
}

console.log('== Orcos gorila y dragón grande ==');
ok(EDEF.orc.r===22,'orco más grande (r 22)');
ok(EDEF.dragon.r===36,'dragón más grande (r 36)');
{
  let err=null;
  try{
    for(const st of ['walk','wind','swipe','cool']){
      resetGame();G.camX=14000;
      const o=addEnemy('orc',300,420);o.state=st;o.t=.3;draw();
    }
    for(const st of ['fly','breath','flame','passW','pass']){
      resetGame();G.camX=16000;
      const d=addEnemy('dragon',300,420);d.state=st;d.t=.3;draw();
    }
  }catch(e){err=e}
  ok(!err,'dibujo de orco-gorila y dragón en todos sus estados'+(err?': '+err.message:''));
}

console.log('== Muerte del Necromante: temblor, explosión, almas, castillo ==');
G.clsIdx=0;resetGame();
G.p.x=22101;updateProgress();
ok(G.bossStarted&&G.boss,'jefe arrancado');
killEnemy(G.boss);
ok(Math.abs(G.winT-5.8)<.01,'la victoria espera a la secuencia (winT='+G.winT+')');
ok(G.pickups.some(p=>p.type==='chest'),'el cofre ya cayó');
{
  const b=G.boss;
  for(let i=0;i<100;i++)updateEnemies(1/60); /* ~1.6s: fase de temblor */
  ok(!b.blasted&&G.shake>0,'fase 1: temblor creciente (shake='+G.shake.toFixed(1)+')');
  ok(G.parts.some(p=>p.vy<0),'las almas verdes ya ascienden');
  for(let i=0;i<80;i++)updateEnemies(1/60); /* cruza los 2.6s */
  ok(b.blasted,'fase 2: explosión verde detonada');
  ok(G.castleT>0,'el castillo negro empieza a derrumbarse');
  ok(G.shake>10,'el golpe sacude la pantalla');
  for(let i=0;i<60;i++)updateEnemies(1/60);
  ok(b.gone,'el necromante se desvanece tras la explosión');
}
{
  /* la secuencia completa llega a la pantalla de victoria */
  resetGame();G.p.x=22101;updateProgress();
  killEnemy(G.boss);
  for(let i=0;i<60*7;i++){update(1/60);if(G.state==='levelup')pickUpgrade(0)}
  ok(G.state==='win','tras la secuencia aparece VICTORIA');
}

console.log('== Castillo derrumbándose (dibujo) ==');
{
  let err=null;
  try{
    resetGame();G.castleT=.0001;G.camX=LEVEL_W-W;
    for(let i=0;i<40;i++){G.castleT+=.08;draw()}
  }catch(e){err=e}
  ok(!err,'draw() del derrumbe completo sin errores'+(err?': '+err.message:''));
}

console.log('== Clima aleatorio por zona ==');
ok(WEATHER.length===10,'lista de clima por las 10 zonas');
ok(WEATHER.every(w=>w.every(t=>['clear','petals','leaves','ash','embers','fireflies','wisps','storm'].includes(t))),'tipos de clima válidos');
{
  let inList=true;
  for(let z=0;z<10;z++)for(let i=0;i<12;i++){rollWeather(z);if(!WEATHER[z].includes(G.weather.type))inList=false}
  ok(inList,'rollWeather solo sortssea climas de su zona');
}
{
  resetGame();
  ok(G.weather.type==='clear','al empezar no hay clima');
  G.p.x=14000;updateProgress();
  ok(WEATHER[5].includes(G.weather.type),'al entrar al pantano se sortssea su clima ('+G.weather.type+')');
}
{
  const kinds={storm:'rain',leaves:'leaf',petals:'petal',ash:'ash',embers:'ember',fireflies:'fly',wisps:'wisp'};
  let allOk=true;
  for(const [wt,k] of Object.entries(kinds)){
    G.weather={type:wt,t:0,dur:20};G.wparts.length=0;
    for(let i=0;i<120;i++)updateWeather(1/60);
    if(!G.wparts.some(p=>p.k===k))allOk=false;
  }
  ok(allOk,'los 7 climas generan sus partículas');
}
{
  G.weather={type:'leaves',t:0,dur:.5};G.wparts.length=0;
  for(let i=0;i<60;i++)updateWeather(1/60);
  ok(G.weather.type==='clear'&&G.wparts.length===0,'el clima caduca y se limpia');
}
{
  let err=null;
  try{
    for(const wt of ['storm','leaves','petals','ash','embers','fireflies','wisps']){
      G.weather={type:wt,t:1,dur:20};G.wparts.length=0;
      for(let i=0;i<40;i++)updateWeather(1/60);
      G.flashT=.1;draw();
    }
  }catch(e){err=e}
  ok(!err,'draw() del clima (con relámpago) sin errores'+(err?': '+err.message:''));
}
{
  resetGame();
  ok(G.weather.type==='clear'&&G.wparts.length===0&&G.castleT===0,'resetGame limpia clima y derrumbe');
}

console.log('== Simulación completa (stress con clima y feel nuevos) ==');
(function(){
  let err=null;const seen=new Set();
  try{
    for(let run=0;run<3;run++){
      G.clsIdx=run;resetGame();
      let bossT=0;
      for(let i=0;i<60*400;){
        const dt=1/60;
        if(G.state==='levelup'){pickUpgrade((Math.random()*3)|0);continue}
        if(G.state!=='play')break;
        G.p.x+=150*dt;
        if(Math.random()<.12)pressed.atkL=true;
        if(Math.random()<.06)pressed.atkH=true;
        if(Math.random()<.03)pressed.parry=true;
        if(Math.random()<.02)pressed.dash=true;
        G.p.hp=G.p.maxhp;
        update(dt);
        for(const k in pressed)delete pressed[k];
        for(const e of G.enemies)if(!e.gone)seen.add(e.type);
        i++;
        if(G.bossStarted)bossT+=dt;
        if(bossT>45)break;
      }
      ok(G.bossStarted,'run '+(run+1)+': llega a la arena');
    }
  }catch(e){err=e}
  ok(!err,'simulación sin errores'+(err?': '+err.message:''));
  ok(seen.has('orc')&&seen.has('dragon'),'orco y dragón siguen en el camino');
})();

console.log('== v0.9.6: fuerte con cooldown, remate de combo, paladin lento, spawns por la derecha ==');
function tick(){update(1/60);for(const k in pressed)delete pressed[k]}
{
  ok(CLASSES[1].spd<CLASSES[0].spd,'el paladin ('+CLASSES[1].spd+') es mas lento que el guerrero ('+CLASSES[0].spd+')');
}
{
  G.clsIdx=0;resetGame();
  const P=G.p;
  P.heavyCd=2;G.comboHits=0;G.comboT=0;P.state='idle';
  pressed.atkH=true;tick();
  ok(P.state!=='attack','el fuerte en cooldown se bloquea');
  ok(P.heavyCd>1.9,'y el cooldown sigue corriendo ('+P.heavyCd.toFixed(2)+'s)');
}
{
  G.clsIdx=0;resetGame();
  const P=G.p;
  pressed.atkH=true;tick();
  ok(P.state==='attack'&&P.atk==='heavy','el fuerte sin cooldown se ejecuta');
  ok(P.heavyCd>HEAVY_CD-.1,'e impone cooldown ('+P.heavyCd.toFixed(1)+'s)');
}
{
  /* remate del guerrero (luz x2): se usa con cooldown activo e impone cooldown nuevo */
  G.clsIdx=0;resetGame();
  const P=G.p;
  P.heavyCd=2;G.comboHits=2;G.comboT=1.5;P.state='idle';
  pressed.atkH=true;tick();
  ok(P.state==='attack'&&P.atk==='heavy','el remate luz x2 del guerrero ignora el cooldown');
  ok(P.heavyCd<=2,'y no impone cooldown nuevo');
}
{
  /* umbral de remate por clase: guerrero luz x2, resto luz x3 */
  G.clsIdx=0;resetGame();
  const e0=addEnemy('orc',G.p.x+40,G.p.y);
  G.p.facing=1;G.p.atk='heavy';G.p.atkHits=new Set();
  G.comboHits=2;G.comboT=1.5;
  playerHits(ATTACKS.heavy);
  ok(Math.abs(e0.hp-(70-26*1.35))<.01,'guerrero: luz x2 -> remate x1.35');
  G.clsIdx=2;resetGame();
  const e1=addEnemy('orc',G.p.x+40,G.p.y);
  G.p.facing=1;G.p.atk='heavy';G.p.atkHits=new Set();
  G.comboHits=2;G.comboT=1.5;
  playerHits(ATTACKS.heavy);
  ok(Math.abs(e1.hp-(70-26))<.01,'picaro: luz x2 NO es remate (necesita luz x3)');
  G.comboHits=3;G.p.atkHits=new Set();
  playerHits(ATTACKS.heavy);
  ok(Math.abs(e1.hp-(70-26-26*1.35))<.01,'picaro: luz x3 -> remate x1.35');
}
{
  G.clsIdx=0;resetGame();
  ok(xpDecay()===1,'xpDecay: sin decrecimiento hasta Nv 12');
  G.lvl=10;ok(xpDecay()===1,'Nv 10 = 1');
  G.lvl=20;ok(xpDecay()<.8&&xpDecay()>=.5,'Nv 20 decae a '+xpDecay().toFixed(2));
  G.lvl=1;
}
{
  G.clsIdx=0;resetGame();
  ok(spawnMult()===1,'spawnMult en t=0 = 1');
  G.playT=345;
  ok(spawnMult()>1.8&&spawnMult()<2,'spawnMult a 5:45 = '+spawnMult().toFixed(2)+' (por tiempo)');
  G.playT=0;G.lvl=20;
  ok(spawnMult()===1,'spawnMult ya no depende del nivel');
  G.lvl=1;
}
{
  G.clsIdx=0;resetGame();
  G.enemies.length=0;
  const px=G.p.x;let right=0;
  wave('spider',5);
  for(const e of G.enemies)if(e.x>px)right++;
  ok(right>=4,'la oleada sale sobre todo por la derecha ('+right+'/5)');
}
{
  G.clsIdx=0;resetGame();
  const px=G.p.x;let right=0,n=0;
  for(let i=0;i<100;i++){G.enemies.length=0;dirCd=0;updateDirector(1/60);
    if(G.enemies.length){n++;if(G.enemies[0].x>px)right++}}
  ok(n>=80&&right/n>=.72,'el director spawn ~85 % por la derecha ('+right+'/'+n+')');
}
{
  G.clsIdx=0;resetGame();
  const e=addEnemy('gargoyle',G.p.x+130,G.p.y);e.atkCd=0;e.state='perch';
  updateEnemies(1/60);
  ok(e.state==='awake','la gargoyle despierta a 130 px (aggro ampliado, antes 110)');
}
{
  ok(EDEF.skeleton.speed>55&&EDEF.orc.speed>60,'el bestiario es mas rapido');
  ok(EDEF.wolf.speed<250&&EDEF.wolfalpha.speed<250,'y sigue sin superar al jugador (250)');
}
{
  G.clsIdx=0;resetGame();G.p.heavyCd=3;G.camX=0;
  try{draw();ok(true,'HUD del cooldown FUERTE dibuja sin errores')}catch(e){ok(false,'draw lanzó: '+e.message)}
  G.clsIdx=4;resetGame();G.p.heavyCd=3;G.camX=0;
  try{draw();ok(true,'HUD del cooldown CURA (clerigo) dibuja sin errores')}catch(e){ok(false,'draw lanzó: '+e.message)}
}

console.log('== v0.9.7: parry largo, sin giro al golpe, dragón tanque, jefe con picos ==');
{
  G.clsIdx=0;resetGame();
  keys.up=false;keys.down=false;keys.left=false;keys.right=false;
  pressed.parry=true;update(1/60);
  ok(Math.abs(G.p.parryT-.34)<1e-9,'ventana de parry ×2 (0.34 s, antes 0.17)');
}
{
  /* regresión v0.9.7.1: el anillo normalizaba contra 0.17 y con la ventana nueva
     daba radio negativo → IndexSizeError matando el frame a mitad de dibujo */
  G.clsIdx=0;resetGame();
  G.p.state='parry';G.p.parryT=PARRY_WIN;
  try{draw();ok(true,'anillo de parry dibuja con ventana completa (0.34)')}catch(e){ok(false,'draw lanzó: '+e.message)}
  G.p.parryT=PARRY_WIN/2;
  try{draw();ok(true,'parry a mitad de ventana dibuja')}catch(e){ok(false,'draw lanzó: '+e.message)}
  G.p.parryT=0;
}
{
  G.clsIdx=0;resetGame();
  G.p.facing=1;hurtPlayer(5,G.p.x+100);
  ok(G.p.facing===1,'al golpe el jugador NO se da vuelta');
  ok(G.p.state==='hurt','el golpe deja stagger mínimo');
}
{
  ok(EDEF.dragon.hp===1280,'dragón ×4 de vida (1280)');
}
{
  G.clsIdx=0;resetGame();
  G.bossStarted=true;G.boss={phase:1,state:'idle'};G.enemies.length=0;dirCd=0;
  updateDirector(1/60);
  ok(G.enemies.length===1,'el director sigue spawnando durante el jefe');
  G.bossStarted=false;G.boss=null;
}
{
  G.clsIdx=0;resetGame();
  G.p.invuln=0;G.p.hp=G.p.maxhp;
  G.clouds.push({x:G.p.x,y:G.p.y,r:40,type:'fire',life:2,max:2,t:1,warn:0,track:0,dmg:8,tick:0});
  updateClouds(1/60);
  ok(G.p.burn>0,'el fuego de la rasante quema al jugador');
}
{
  const ab=UPG.filter(u=>u.ab);
  ok(ab.length===6&&ab.every(u=>u.nx&&u.nx.length===3),'las habilidades describen el salto de nivel (nx×3)');
  G.clsIdx=0;resetGame();G.lvl=3;G.p.ab.ray=1;G.pending=0;
  G.cards=[UPG.find(u=>u.id==='ray'),UPG.find(u=>u.id==='nova'),UPG.find(u=>u.id==='arrow')];
  G.cardRects=null;G.state='levelup';
  try{draw();ok(true,'carta de nivel-up con descripción de salto dibuja')}catch(e){ok(false,'draw lanzó: '+e.message)}
}
{
  /* rasante del dragón: telegrafía → pasada que deja fuego a su paso */
  G.clsIdx=0;resetGame();G.camX=16000;
  const d=addEnemy('dragon',G.p.x+200,G.p.y);d.state='passW';d.t=.01;d.pdir=1;
  updateEnemies(1/60);
  ok(d.state==='pass','la telegrafía de la rasante pasa a pasada');
  for(let i=0;i<40;i++)updateEnemies(1/60);
  ok(G.clouds.some(c=>c.type==='fire'),'la rasante deja fuego a su paso');
  try{draw();ok(true,'dibujo de la rasante sin errores')}catch(e){ok(false,'draw lanzó: '+e.message)}
}

console.log('== v0.9.8: daño enemigo ×2 y regen nerfeada ==');
{
  G.clsIdx=0;resetGame();
  G.p.hp=G.p.maxhp;
  hurtPlayer(10,G.p.x+100,{silent:true,noIframe:true});
  ok(G.p.hp===G.p.maxhp-20,'todo el daño enemigo se duplica (10 → 20, ENEMY_DMG)');
}
{
  G.clsIdx=0;resetGame();G.pending=1;
  G.cards=[UPG.find(u=>u.id==='regen')];G.cardRects=null;
  pickUpgrade(0);
  ok(Math.abs(G.p.st.regen-.1)<1e-9,'la carta de regen da +0.1/s por nivel (antes +0.6)');
}

console.log('== v0.9.9: level-up navegable con flechas/WASD + Z/X ==');
{
  G.clsIdx=0;resetGame();G.lvl=2;G.pending=0;
  G.state='levelup';
  G.cards=[UPG.find(u=>u.id==='speed'),UPG.find(u=>u.id==='dmg'),UPG.find(u=>u.id==='vigor')];
  G.cardRects=null;G.cardSel=0;
  pressed.right=true;handleGlobalKeys();delete pressed.right;
  ok(G.cardSel===1,'flecha derecha mueve la selección a la carta 2');
  pressed.left=true;handleGlobalKeys();delete pressed.left;
  ok(G.cardSel===0,'flecha izquierda vuelve');
  pressed.left=true;handleGlobalKeys();delete pressed.left;
  ok(G.cardSel===2,'la selección da la vuelta al principio');
  pressed.down=true;handleGlobalKeys();delete pressed.down;
  ok(G.cardSel===0,'abajo también mueve (WASD)');
  G.cardSel=1;G.lvLock=0; /* v0.9.11: la navegación reinicia el bloqueo; se deja expirar */
  pressed.atkL=true;handleGlobalKeys();delete pressed.atkL;
  ok(G.p.st.lv.dmg===1&&G.state==='play','Z confirma la carta seleccionada');
}
{
  G.clsIdx=0;resetGame();G.lvl=3;G.pending=0;G.p.ab.ray=1;
  G.cards=[UPG.find(u=>u.id==='ray'),UPG.find(u=>u.id==='regen'),UPG.find(u=>u.id==='arrow')];
  G.cardRects=null;G.cardSel=1;G.state='levelup';
  try{draw();ok(true,'carta con desc larga + línea nx dibuja con selección')}catch(e){ok(false,'draw lanzó: '+e.message)}
}

console.log('== v0.9.10: juice por frame (sin acumular en AoE) ==');
{
  G.clsIdx=0;resetGame();G.shake=0;
  addShake(3);addShake(3);addShake(7);addShake(2);
  addHitstop(.05);addHitstop(.09);
  ok(G.shake===0,'las peticiones del frame no se aplican al momento');
  flushJuice();
  ok(G.shake===7,'solo el shake más fuerte del frame (3+3+7+2 → 7)');
  ok(Math.abs(G.hitstop-.09)<1e-9,'solo el hitstop más fuerte del frame');
  flushJuice();
  ok(G.shake===7&&Math.abs(G.hitstop-.09)<1e-9,'un flush repetido no acumula');
}
{
  G.clsIdx=0;resetGame();G.shake=0;
  hurtPlayer(5,G.p.x+50,{noIframe:true,silent:true});
  hurtPlayer(5,G.p.x+50,{noIframe:true,silent:true});
  hurtPlayer(5,G.p.x+50,{noIframe:true,silent:true});
  ok(G.shake===0,'recibir 3 golpes en un frame no sacude al momento');
  flushJuice();
  ok(G.shake===4,'3 golpes recibidos → un solo shake de 4 (antes 12)');
}

console.log('== v0.9.11: bloqueo anti-mash de 0.2 s + ENTER ==');
{
  G.clsIdx=0;resetGame();G.lvl=2;G.pending=0;
  G.state='levelup';
  G.cards=[UPG.find(u=>u.id==='speed'),UPG.find(u=>u.id==='dmg'),UPG.find(u=>u.id==='vigor')];
  G.cardRects=null;G.cardSel=0;G.lvLock=.2;
  pressed.atkL=true;handleGlobalKeys();delete pressed.atkL;
  ok(G.state==='levelup'&&G.p.st.lv.speed===0,'Z dentro de los 0.2 s no selecciona');
  ok(Math.abs(G.lvLock-.2)<1e-9,'el rechazo reinicia el bloqueo (debounce)');
  G.lvLock=0;
  pressed.atkL=true;handleGlobalKeys();delete pressed.atkL;
  ok(G.state==='play'&&G.p.st.lv.speed===1,'Z selecciona cuando el bloqueo pasó');
}
{
  G.clsIdx=0;resetGame();G.lvl=2;G.pending=0;
  G.state='levelup';
  G.cards=[UPG.find(u=>u.id==='speed'),UPG.find(u=>u.id==='dmg'),UPG.find(u=>u.id==='vigor')];
  G.cardRects=null;G.cardSel=0;G.lvLock=0;
  pressed.right=true;handleGlobalKeys();delete pressed.right;
  ok(G.cardSel===1&&G.lvLock===.2,'mover la selección también reinicia el bloqueo');
  G.lvLock=0;G.cardSel=2;
  pressed.start=true;handleGlobalKeys();delete pressed.start;
  ok(G.state==='play'&&G.p.maxhp===125,'ENTER confirma la carta seleccionada');
}
{
  G.clsIdx=0;resetGame();openLevelUp();
  ok(Math.abs(G.lvLock-.2)<1e-9,'abrir el cartel fija el bloqueo de 0.2 s');
  G.state='play';
}

console.log('== v0.9.12: la nube de veneno del esporador ==');
{
  G.clsIdx=0;resetGame();
  const s=addEnemy('spore',G.p.x+100,G.p.y);
  killEnemy(s);
  const c=G.clouds[G.clouds.length-1];
  ok(c.warn===.81,'el veneno tarda 20 % más en aparecer tras el ajuste v0.9.17 (warn .675 → .81)');
  ok(c.life===3.75&&c.max===3.75,'la nube dura 25% menos (5 → 3.75)');
  ok(c.r===77.5,'la nube es 25% más ancha (62 → 77.5)');
}

console.log('== v0.9.13: apertura 0.5 s · DK ×2 · flecha −15 % · dragón con armadura ==');
{
  G.clsIdx=0;resetGame();openLevelUp();
  ok(Math.abs(G.lvShow-.5)<1e-9,'el cartel bloquea la selección 0.5 s (G.lvShow)');
  ok(Math.abs(G.lvLock-.2)<1e-9,'el bloqueo de teclas sigue en 0.2 s');
  G.cards=[UPG.find(u=>u.id==='speed'),UPG.find(u=>u.id==='dmg'),UPG.find(u=>u.id==='vigor')];
  G.cardRects=null;G.cardSel=0;
  pressed.right=true;handleGlobalKeys();delete pressed.right;
  ok(Math.abs(G.lvShow-.5)<1e-9,'las teclas no acortan el bloqueo del cartel');
  ok(Math.abs(G.lvLock-.2)<1e-9,'la navegación rebloquea las teclas a 0.2 s');
  G.lvLock=0;
  pressed.atkL=true;handleGlobalKeys();delete pressed.atkL;
  ok(G.state==='levelup'&&G.p.st.lv.speed===0,'Z se rechaza dentro de los 0.5 s aunque lvLock=0');
  ok(Math.abs(G.lvLock-.2)<1e-9,'el rechazo rebloquea las teclas (debounce intacto)');
  G.lvShow=0;G.lvLock=0;G.cardSel=0; /* la navegación dejó cardSel=1; volvemos a la carta 1 */
  pressed.atkL=true;handleGlobalKeys();delete pressed.atkL;
  ok(G.state==='play'&&G.p.st.lv.speed===1,'Z selecciona cuando expiran ambos bloqueos');
}
{
  ok(EDEF.deathknight.hp===460,'la vida del Death Knight se duplica (230 → 460)');
}
{
  G.clsIdx=0;resetGame();
  G.p.ab.arrow=1;G.abT.arrow=0;
  addEnemy('skeleton',G.p.x+120,G.p.y);
  updateAbilities(.001);
  ok(Math.abs(G.abT.arrow-1.35*1.15)<1e-9,'flecha astral lvl 1: cd 1.35 × 1.15 ≈ 1.55 s (cadencia −15 %)');
}
{
  G.clsIdx=0;resetGame();
  const d=addEnemy('dragon',G.p.x+30,G.p.y);
  d.state='breath';d.z=64;
  G.p.atk='a3';G.p.atkHits=new Set();G.p.riposte=0;
  playerHits({range:40,dmg:5,kb:0,shake:0});
  ok(d.state==='breath'&&d.hp<d.maxhp,'a3 no aturde al dragón mientras carga el aliento (hiperalmadura)');
  d.state='fly';d.hp=d.maxhp;G.p.atkHits=new Set();
  playerHits({range:40,dmg:5,kb:0,shake:0});
  ok(d.state==='stagger','a3 sí aturde al dragón en fly (la ventana de reacción existe)');
}

console.log('== v0.9.14: la esquiva es un salto hacia atrás con C ==');
{
  ok(KEYMAP.KeyC==='dash','C es la tecla de dash (ya no es salto)');
  ok(KEYMAP.Space==='jump','ESPACIO sigue siendo el salto');
  ok(KEYMAP.KeyL==='dash'&&KEYMAP.ShiftLeft==='dash','L y SHIFT siguen de alias');
}
{
  G.clsIdx=0;resetGame();
  const P=G.p;P.facing=1;P.z=0;P.vz=0;P.dashCd=0;
  startDash();
  ok(P.state==='dash','el dash arranca');
  ok(P.dashVx===-680&&P.dashVy===0,'se lanza hacia atrás (contrario al facing), sin componente vertical');
  ok(P.facing===1,'el facing se mantiene (no gira al retroceder)');
  ok(P.vz===220&&P.z===.01,'hop pequeño al despegar (vz 220)');
  ok(Math.abs(P.invuln-.26)<1e-9&&Math.abs(P.dashCd-.85)<1e-9,'i-frames 0.26 s + cooldown 0.85 s');
}
{
  G.clsIdx=0;resetGame();
  const P=G.p;P.facing=-1;P.z=30;P.vz=50;P.dashCd=0;
  startDash();
  ok(P.dashVx===680,'facing -1 → hacia atrás es +680');
  ok(P.z===30&&P.vz===50,'en el aire: sin hop (z/vz no se alteran)');
}

console.log('== v0.9.15: R vuelve al menú y botón de pausa ==');
{
  G.clsIdx=0;resetGame();
  G.state='over';
  pressed.restart=true;handleGlobalKeys();delete pressed.restart;
  ok(G.state==='title','R en la pantalla de muerte → menú principal');
  ok(G.p===null,'goTitle deja el escenario como en el arranque (p:null)');
}
{
  G.clsIdx=3;resetGame();
  G.state='win';
  pressed.restart=true;handleGlobalKeys();delete pressed.restart;
  ok(G.state==='title','R en la pantalla de victoria → menú');
  ok(G.clsIdx===3,'goTitle conserva la clase seleccionada');
}
{
  G.clsIdx=0;resetGame();
  G.state='over';
  pressed.start=true;handleGlobalKeys();delete pressed.start;
  ok(G.state==='play','ENTER en la muerte sigue reintentando (resetGame)');
}
{
  G.clsIdx=0;resetGame();G.state='pause';
  drawPause();
  ok(G.pauseBtn&&G.pauseBtn.w>0&&G.pauseBtn.h>0,'la pausa pinta el botón de menú (G.pauseBtn)');
  goTitle();
  ok(G.state==='title','goTitle desde la pausa → menú');
}

console.log('\\n== Fixes post-v0.9.16: clamp, pfire, paletas, compactación, glows ==');
{
  /* knockback sobre congelado/petrificado no debe sacar del mundo (el clamp vivía
     después de un continue que los suspendía) */
  G.clsIdx=0;resetGame();
  const e=addEnemy('orc',12,400);
  e.frozen=2;e.kx=-400;
  for(let i=0;i<60;i++)updateEnemies(1/60);
  ok(e.x>=10,'congelado con knockback se queda dentro del mundo (x='+e.x.toFixed(1)+')');
  const e2=addEnemy('orc',LEVEL_W-12,400);
  e2.petT=1.5;e2.kx=400;
  for(let i=0;i<60;i++)updateEnemies(1/60);
  ok(e2.x<=LEVEL_W-10,'petrificado con knockback se queda dentro del mundo');
}
{
  /* el rastro del pfire nace en update, no en draw: en pausa no debe acumular partículas */
  G.clsIdx=0;resetGame();G.state='play';
  G.proj.push({x:500,y:400,z:0,vx:0,vy:0,vz:0,r:10,dmg:0,type:'pfire',friendly:0,life:5});
  G.state='pause';
  const n0=G.parts.length;
  for(let i=0;i<30;i++)draw();
  ok(G.parts.length===n0,'el pfire no emite partículas durante la pausa');
  G.state='play';
  for(let i=0;i<60;i++)updateProj(1/60);
  ok(G.parts.length>n0,'el pfire sí emite partículas en juego');
}
{
  /* palAt cacheado: mismos colores que el blend original, consistente entre llamadas */
  const z0=ZONES[0],z1=ZONES[1];
  ok(palAt(100).sky0===z0.sky0,'palAt dentro de zona devuelve el color de zona');
  const b=palAt(z1.x0);
  ok(b.sky0!==z0.sky0&&b.sky0!==z1.sky0,'palAt en la frontera mezcla ambas zonas');
  ok(hexc(palAt(z1.x0-299).sky0)[0]===hexc(z0.sky0)[0],'palAt cuantiza el blend sin saltos de color');
  const p1=palAt(2399),p2=palAt(2399);
  ok(p1.sky0===p2.sky0&&p1.tuft===p2.tuft,'palAt es consistente entre llamadas');
}
{
  /* compactación in-place de partes: recorte a 350 y orden preservado */
  G.clsIdx=0;resetGame();
  G.parts.length=0;
  for(let i=0;i<400;i++)G.parts.push({i:i,x:0,y:0,vx:0,vy:0,g:0,life:1,max:1,c:'#fff',s:1});
  updateParts(1/60);
  ok(G.parts.length===350,'updateParts recorta a 350 (tiene '+G.parts.length+')');
  ok(G.parts[0].i===50,'el recorte conserva las más nuevas');
  for(let i=0;i<G.parts.length;i++)if(i%2)G.parts[i].life=0;
  updateParts(1/60);
  ok(G.parts.length===175,'updateParts compacta en el lugar');
  ok(G.parts[0].i===50&&G.parts[1].i===52,'orden preservado al compactar');
}
{
  /* el resto de colecciones compacta sin perder orden */
  G.clsIdx=0;resetGame();
  G.gems.length=0;
  for(let i=0;i<8;i++)G.gems.push({tag:i,x:G.p.x+300,y:400,vx:0,vy:0,tier:0,val:1,bob:0,life:1});
  G.gems[1].life=0;G.gems[3].life=0;G.gems[5].life=0;G.gems[7].life=0;
  updateGems(1/60);
  ok(G.gems.length===4&&G.gems[0].tag===0&&G.gems[1].tag===2,'gemas: compacta y conserva orden');
  G.proj.length=0;
  for(let i=0;i<6;i++)G.proj.push({tag:i,x:G.p.x+100,y:400,z:0,vx:0,vy:0,vz:0,r:5,dmg:0,type:'fire',friendly:0,life:1});
  G.proj[1].life=0;G.proj[4].life=0;
  updateProj(1/60);
  ok(G.proj.length===4&&G.proj[0].tag===0&&G.proj[3].tag===5,'proyectiles: compacta y conserva orden');
  G.clouds.length=0;
  for(let i=0;i<4;i++)G.clouds.push({tag:i,x:G.p.x+300,y:400,r:40,type:'poison',life:1,max:1,t:0,warn:0,track:0,dmg:0,tick:9});
  G.clouds[0].life=0;G.clouds[2].life=0;
  updateClouds(1/60);
  ok(G.clouds.length===2&&G.clouds[0].tag===1&&G.clouds[1].tag===3,'nubes: compacta y conserva orden');
  G.pickups.length=0;
  for(let i=0;i<4;i++)G.pickups.push({tag:i,x:G.p.x+300,y:400,type:'hp',bob:0,gone:false});
  G.pickups[1].gone=true;G.pickups[3].gone=true;
  updatePickups(1/60);
  ok(G.pickups.length===2&&G.pickups[0].tag===0&&G.pickups[1].tag===2,'pickups: compacta y conserva orden');
}
{
  /* el clima de luciérnagas respeta su cap con el contador incremental */
  G.clsIdx=0;resetGame();
  G.weather={type:'fireflies',t:1,dur:1e9};G.wparts.length=0;
  let fly=0;
  for(let i=0;i<600;i++){updateWeather(1/60);
    fly=G.wparts.filter(p=>p.k==='fly').length;
    if(fly>27)break}
  ok(fly>0&&fly<=27,'luciérnagas: cap respetado ('+fly+')');
}
{
  /* en régimen estable el dibujo caliente no crea gradientes ni shadowBlur por frame */
  G.clsIdx=0;resetGame();G.state='bench';
  addEnemy('orc',G.p.x+150,400);addEnemy('demon',G.p.x-150,420);
  G.weather={type:'embers',t:3,dur:1e9};
  for(let i=0;i<60;i++)G.wparts.push({k:'ember',x:rnd(0,W),y:rnd(0,H),vx:0,vy:0,life:9,max:9,s:2,ph:0,c:'#f80'});
  for(let i=0;i<10;i++)G.gems.push({x:G.p.x+200+i*10,y:400,vx:0,vy:0,tier:i%5,val:1,bob:0,life:9});
  for(let i=0;i<20;i++)draw(); /* warm-up: construye los sprites cacheados */
  __cc.gradR=0;__cc.gradL=0;__cc.shadow=0;__cc.drawImage=0;
  for(let i=0;i<60;i++)draw();
  ok(__cc.gradR/60<40,'gradientes radiales por frame en régimen: '+(__cc.gradR/60).toFixed(1));
  ok(__cc.shadow===0,'sin shadowBlur por frame con orc y demonio: '+__cc.shadow);
  ok(__cc.drawImage>0,'los glows se blitean con drawImage ('+__cc.drawImage+')');
}

console.log('== v0.9.17 ajustes: parry universal · mirada devuelta · veneno no letal ==');
{
  G.clsIdx=0;resetGame();
  G.p.state='hurt';G.p.t=0;G.p.parryCd=0;
  pressed.parry=true;updatePlayer(.016);delete pressed.parry;
  ok(G.p.state==='parry'&&G.p.parryT>0,'el parry cancela el hit-stun (cubrirse es la prioridad)');
  startAttack('a1');G.p.parryCd=0;
  pressed.parry=true;updatePlayer(.016);delete pressed.parry;
  ok(G.p.state==='parry','el parry cancela un ataque en curso');
  G.p.petT=.5;G.p.state='petrified';G.p.parryCd=0;
  pressed.parry=true;updatePlayer(.016);delete pressed.parry;
  ok(G.p.state==='petrified','petrificado no puede parry');
}
{
  G.clsIdx=0;resetGame();
  const g=addEnemy('gorgon',G.p.x+120,G.p.y);
  const o=addEnemy('orc',G.p.x+180,G.p.y);
  G.p.facing=1;G.p.parryT=.2;
  const pr={x:G.p.x+20,y:G.p.y,z:20,vx:-100,vy:0,r:7,dmg:10,type:'snake',life:4,src:g};
  deflect(pr);
  ok(pr.life===0,'la serpiente pareada se consume (ya no se devuelve)');
  ok(o.petT>0,'el cono petrifica lo que hay enfrente');
  ok(g.petT>0,'el cono petrifica incluso a la propia gorgona (mirada devuelta)');
}
{
  G.clsIdx=0;resetGame();
  G.p.hp=3;G.p.poison=2;G.p.poisonTick=0;
  updatePlayer(.016);
  ok(G.p.hp===1&&G.p.state!=='dead','el veneno baja hasta 1 HP pero no mata');
  G.p.poisonTick=0;
  updatePlayer(.016);
  ok(G.p.hp===1,'a 1 HP el tick de veneno no hace nada');
}

console.log('== v0.9.17 elementales: vegetales · esporador calcinado · fractura · sagrado · números ==');
{
  /* fuego ×1.5 contra vegetales (dríade, esporador) */
  G.clsIdx=0;resetGame();
  const d=addEnemy('dryad',G.p.x+100,G.p.y);
  const hp0=d.hp;
  abDamage(d,10,0,1);
  ok(Math.abs((hp0-d.hp)-15)<.01,'el fuego hace ×1.5 a la dríade (vegetal)');
}
{
  /* esporador muerto por fuego: calcinado, sin nube; a melee sí le suelta */
  G.clsIdx=0;resetGame();
  const s1=addEnemy('spore',G.p.x+100,G.p.y);
  abDamage(s1,999,0,1);
  ok(G.clouds.length===0,'el esporador muerto por fuego no suelta nube (carga calcinada)');
  const s2=addEnemy('spore',G.p.x+100,G.p.y);
  abDamage(s2,999,0,0);
  ok(G.clouds.length===1&&G.clouds[0].type==='poison','el esporador muerto a melee sí suelta nube');
}
{
  /* fractura térmica: fuego ×1.5 contra congelado y derrite el hielo */
  G.clsIdx=0;resetGame();
  const o=addEnemy('orc',G.p.x+100,G.p.y);o.frozen=2;
  const hp0=o.hp;
  abDamage(o,10,0,1);
  ok(Math.abs((hp0-o.hp)-22.5)<.01,'congelado + fuego = apertura ×1.5 y elemental ×1.5 (22.5)');
  ok(o.frozen===0,'el fuego derrite el hielo (fractura térmica)');
  const dk=addEnemy('deathknight',G.p.x+120,G.p.y);dk.frozen=2;
  const dh0=dk.hp;
  abDamage(dk,10,0,1);
  ok(Math.abs((dh0-dk.hp)-22.5)<.01,"los bonos elementales no apilan: no-muerto + térmica = ×1.5 (se toma el mayor)");
}
{
  /* el hielo apaga las nubes de fuego del dragón */
  G.clsIdx=0;resetGame();
  G.p.ab.ice=1;G.abT.ice=0;G.p.facing=1;
  G.clouds.push({x:G.p.x+120,y:G.p.y,r:36,type:'fire',life:2.2,max:2.2,t:0,warn:0,track:0,dmg:6,tick:0});
  updateAbilities(.016);
  ok(G.clouds.length===0,'el hielo apaga la nube de fuego (vapor)');
}
{
  /* sagrado: atontona dóciles, al DK no, y purifica nubes de veneno */
  G.clsIdx=0;resetGame();
  const sk=addEnemy('skeleton',G.p.x+100,G.p.y);
  strikeAt(sk,5);
  ok(sk.state==='stagger'&&sk.t<=.71,'el sagrado atontona al esqueleto (0.7 s)');
  const dk=addEnemy('deathknight',G.p.x+150,G.p.y);
  strikeAt(dk,5);
  ok(dk.state!=='stagger',"el sagrado no atontona al Death Knight");
  G.clouds.push({x:G.p.x+100,y:G.p.y,r:77.5,type:'poison',life:3,max:3,t:0,warn:0,track:0,dmg:6,tick:0});
  const o2=addEnemy('orc',G.p.x+110,G.p.y);
  strikeAt(o2,5);
  ok(G.clouds.length===0,'el sagrado purifica la nube de veneno cercana (sin explosión)');
}
{
  /* cue pedido: el daño bonus explota como número dorado agrandado */
  G.clsIdx=0;resetGame();
  const o=addEnemy('orc',G.p.x+40,G.p.y);
  damageEnemy(o,10,100,{shake:0});
  ok(G.texts[G.texts.length-1].size===1,'golpe normal: número del tamaño de siempre');
  o.state='stagger';
  damageEnemy(o,10,100,{shake:0});
  const t=G.texts[G.texts.length-1];
  ok(t.size>1&&t.c==='#ffd76a','golpe en apertura: número dorado agrandado');
}

console.log('== v0.9.18 framework + torbellino ==');
{
  ok(KEYMAP.KeyB==='ult','la tecla B esta mapeada a ult');
}
{
  G.clsIdx=0;resetGame();
  ok(G.p.ultCd===0,'resetGame deja el ultimate listo');
  castUlt(G.p);
  ok(G.p.ultCd===35,'el torbellino arranca con cd de 35 s');
  ok(G.p.state==='ult'&&G.p.ult==='whirl','el guerrero entra en estado ult (whirl)');
  castUlt(G.p);
  ok(G.p.ultCd===35&&G.p.ult==='whirl','con cd activo no se relanza');
}
{
  /* los 3 ticks suman ~1.3x del fuerte (26 x 1.3 = 33.8) y el ultimo aturde */
  G.clsIdx=0;resetGame();
  castUlt(G.p);
  const e=addEnemy('orc',G.p.x+40,G.p.y);
  const hp0=e.hp;
  for(let i=0;i<75;i++)updatePlayer(.016);
  ok(Math.abs((hp0-e.hp)-33.8)<.5,'los 3 ticks del torbellino suman ~1.3x el fuerte (hp='+e.hp.toFixed(1)+')');
  ok(e.state==='stagger'&&e.t>1,'el ultimo tick aturde a los golpeados');
  ok(G.p.state==='idle','al terminar el giro el jugador vuelve a idle');
}
{
  /* shatter en el primer tick contra congelado: x2 en ese tick y quiebra la congelacion */
  G.clsIdx=0;resetGame();
  castUlt(G.p);
  const e=addEnemy('orc',G.p.x+40,G.p.y);e.frozen=2;
  const hp0=e.hp;
  for(let i=0;i<10;i++)updatePlayer(.016);
  ok(e.frozen===0,'el primer tick rompe el hielo (shatter)');
  ok(Math.abs((hp0-e.hp)-22.5)<.5,'el tick que shatterea hace x2 (hp='+e.hp.toFixed(1)+')');
}
{
  /* i-frames durante el giro: el dano directo no pasa */
  G.clsIdx=0;resetGame();
  castUlt(G.p);
  updatePlayer(.016);
  const hp0=G.p.hp;
  hurtPlayer(20,G.p.x+50);
  ok(G.p.hp===hp0,'los i-frames del torbellino negan el dano directo');
}

console.log('== v0.9.18 pirico: manto de sombras + crit por la espalda ==');
{
  G.clsIdx=2;resetGame();
  ok(G.p.cls.id==='thief','clsIdx 2 es el pirico');
  castUlt(G.p);
  ok(G.p.veil===3.5&&G.p.ultCd===20,'el manto da 3.5 s de invisibilidad con cd de 20 s');
  ok(G.p.state==='idle','el manto no bloquea el estado (se puede actuar)');
}
{
  /* v0.9.19: el manto NO se rompe al atacar ni con el dash — cae con el primer
     golpe que aterriza (asi el crit por la espalda alcanza a pagar) */
  G.clsIdx=2;resetGame();
  castUlt(G.p);
  startDash();
  ok(G.p.veil===3.5,'el dash no rompe el manto');
  G.p.state='idle';
  startAttack('a1');
  ok(G.p.veil===3.5,'atacar no rompe el manto (aun no ha golpeado nada)');
  const e=addEnemy('orc',G.p.x+40,G.p.y);
  G.p.facing=1;G.p.atk='a1';G.p.atkHits=new Set();
  playerHits(ATTACKS.a1);
  ok(G.p.veil===0,'el primer golpe que aterriza si rompe el manto');
}
{
  /* la jugada completa del pirico: velado, por la espalda — el crit x4 paga
     y el manto cae justo al aterrizar (los enemigos giran despues del golpe) */
  G.clsIdx=2;resetGame();
  castUlt(G.p);
  const e=addEnemy('orc',G.p.x+40,G.p.y);
  e.facing=1; /* el jugador esta a la izquierda del orco: el orco le da la espalda */
  e.hp=70;
  G.p.facing=1;G.p.atk='a1';G.p.atkHits=new Set();
  playerHits(ATTACKS.a1);
  ok(Math.abs((70-e.hp)-32)<.01,'velado + espalda: el crit x4 paga a un comun (hp='+e.hp.toFixed(1)+')');
  ok(G.p.veil===0,'el manto cae al aterrizar el crit');
}
{
  /* velado: los enemigos lo ignoran — el orco no se acerca ni ataca */
  G.clsIdx=2;resetGame();
  castUlt(G.p);
  const e=addEnemy('orc',G.p.x+60,G.p.y);
  const x0=e.x;
  e.atkCd=0;
  for(let i=0;i<30;i++)updateEnemies(.016);
  ok(e.x>x0-20,'el orco velado no cierra distancia (IA suspendida, solo deambula)');
  ok(e.state==='walk','el orco velado no ataca (seguia en walk)');
}
{
  /* espalda: enemigo mirando para el lado opuesto recibe x4, numero blanco agrandado */
  G.clsIdx=2;resetGame();
  const e=addEnemy('orc',G.p.x+40,G.p.y);
  e.facing=1; /* el jugador esta a la izquierda del orco: el orco le da la espalda */
  e.hp=70;
  G.p.facing=1;G.p.atk='a1';G.p.atkHits=new Set();
  playerHits(ATTACKS.a1);
  ok(Math.abs((70-e.hp)-32)<.01,'golpear la espalda del pirico hace x4 a un comun (hp='+e.hp.toFixed(1)+')');
  const t=G.texts[G.texts.length-1];
  ok(t.size>1&&t.c==='#fff','el crit sale como numero blanco agrandado');
}
{
  /* enemigo mirando al jugador: dano normal, sin crit */
  G.clsIdx=2;resetGame();
  const e=addEnemy('orc',G.p.x+40,G.p.y);
  e.facing=-1;e.hp=70;
  G.p.facing=1;G.p.atk='a1';G.p.atkHits=new Set();
  playerHits(ATTACKS.a1);
  ok(Math.abs((70-e.hp)-8)<.01,'de frente no hay crit (dano normal)');
}
{
  /* el crit es del pirico: el guerrero a la espalda no crita */
  G.clsIdx=0;resetGame();
  const e=addEnemy('orc',G.p.x+40,G.p.y);
  e.facing=1;e.hp=70;
  G.p.facing=1;G.p.atk='a1';G.p.atkHits=new Set();
  playerHits(ATTACKS.a1);
  ok(Math.abs((70-e.hp)-8)<.01,'el guerrero no tiene crit por la espalda');
}
{
  /* espalda + apertura apilan (capas propias): x4 x x1.5 = x6 */
  G.clsIdx=2;resetGame();
  const e=addEnemy('orc',G.p.x+40,G.p.y);
  e.facing=1;e.state='stagger';e.t=1;e.hp=70;
  G.p.facing=1;G.p.atk='a1';G.p.atkHits=new Set();
  playerHits(ATTACKS.a1);
  ok(Math.abs((70-e.hp)-48)<.01,'espalda (x4) + apertura (x1.5) = x6');
}
{
  /* v0.9.23: el crit por la espalda pulsa segun el blanco — comunes x4, jefes y
     mini-jefes x3 (es single-target: paga mas contra la multitud, pero los jefes
     no se derriten tan rapido). Cada blanco se aísla limpiando G.enemies. */
  G.clsIdx=2;resetGame();
  const hit=e=>{G.enemies.length=0;G.enemies.push(e);
    G.p.facing=1;G.p.atk='a1';G.p.atkHits=new Set();playerHits(ATTACKS.a1)};
  const c=addEnemy('orc',G.p.x+40,G.p.y);c.facing=1;c.hp=999;c.maxhp=999;
  hit(c);
  ok(Math.abs((999-c.hp)-32)<.01,'espalda a un comun: x4 (8x4=32)');
  const m=addEnemy('orc',G.p.x+40,G.p.y);m.facing=1;m.hp=999;m.maxhp=999;m.mini=true;
  hit(m);
  ok(Math.abs((999-m.hp)-24)<.01,'espalda a un mini-jefe: x3 (8x3=24)');
  const b=addEnemy('boss',G.p.x+40,G.p.y);b.facing=1;b.hp=99999;b.maxhp=99999;
  hit(b);
  ok(Math.abs((99999-b.hp)-24)<.01,'espalda al jefe final: x3 (8x3=24)');
}

console.log('== v0.9.18 clerigo: santuario + espeed ==');
{
  G.clsIdx=0;resetGame();
  const e=addEnemy('orc',G.p.x+100,G.p.y);
  const base=EDEF.orc.speed;
  ok(espeed(e)===base,'espeed sin modificadores = velocidad base');
  e.slow=2;
  ok(Math.abs(espeed(e)-base*.5)<.01,'el slow corta a la mitad (x0.5)');
  e.slow=0;e.sanctT=1;
  ok(Math.abs(espeed(e)-base*.8)<.01,'el santuario ralentiza x0.8');
  e.slow=2;
  ok(Math.abs(espeed(e)-base*.4)<.01,'slow + santuario apilan (x0.4)');
}
{
  G.clsIdx=4;resetGame();
  ok(G.p.cls.id==='cleric','clsIdx 4 es el clerigo');
  castUlt(G.p);
  ok(G.p.state==='ult'&&G.p.ult==='sanctuary','el clerigo canaliza el santuario');
  ok(G.sanct===null,'durante la canalizacion el santuario aun no esta sembrado');
  for(let i=0;i<70;i++)updatePlayer(.016);
  ok(G.sanct&&G.sanct.r===170&&Math.abs(G.sanct.t-9)<.1,'la canalizacion de 0.5 s siembra el santuario r170 por 9 s');
}
{
  G.clsIdx=4;resetGame();
  G.p.poison=3;G.p.hp=50;
  G.sanct={x:G.p.x,y:G.p.y,r:170,t:6,max:6};
  const e=addEnemy('orc',G.p.x+40,G.p.y);
  updateSanct(.016);
  ok(e.sanctT>0,'los enemigos de dentro reciben sanctT');
  ok(Math.abs(espeed(e)-EDEF.orc.speed*.8)<.01,'su velocidad baja x0.8');
  ok(G.p.poison===0,'el santuario desintoxica al jugador de dentro');
  G.clouds.push({x:G.p.x+20,y:G.p.y,r:40,type:'poison',life:2,max:2,t:0,warn:0,track:0,dmg:6,tick:0});
  updateSanct(.016);
  ok(G.clouds.length===0,'el santuario purifica las nubes que entran');
  for(let i=0;i<70;i++)updateSanct(.016);
  ok(G.p.hp>50,'el santuario cura dentro (regen rapida)');
}

console.log('== v0.9.18 paladin: juicio divino ==');
{
  G.clsIdx=1;resetGame();
  ok(G.p.cls.id==='paladin','clsIdx 1 es el paladin');
  castUlt(G.p);
  ok(G.p.state==='ult'&&G.p.ult==='judgment','el paladin canaliza el juicio');
  const sk=addEnemy('skeleton',G.p.x+60,G.p.y);sk.hp=999;sk.maxhp=999;
  const hp0=sk.hp;
  for(let i=0;i<55;i++)updatePlayer(.016);
  ok(Math.abs((hp0-sk.hp)-72)<.5,'el juicio hace x3 el fuerte (24x3=72) a los de r200');
  ok(sk.state==='stagger'&&sk.t>1.4,'el juicio atontona 1.5 s a los no-muertos dociles');
}
{
  G.clsIdx=1;resetGame();
  castUlt(G.p);
  const dk=addEnemy('deathknight',G.p.x+60,G.p.y);dk.hp=999;dk.maxhp=999;
  const hp0=dk.hp;
  for(let i=0;i<55;i++)updatePlayer(.016);
  ok(dk.hp<hp0,'el DK recibe el dano del juicio (abDamage ignora su guardia)');
  ok(dk.state!=='stagger','el juicio no atontona al DK (no es no-muerto docil)');
}
{
  G.clsIdx=1;resetGame();
  G.p.hp=50;
  castUlt(G.p);
  G.clouds.push({x:G.p.x+30,y:G.p.y,r:40,type:'poison',life:2,max:2,t:0,warn:0,track:0,dmg:6,tick:0});
  G.clouds.push({x:G.p.x+30,y:G.p.y,r:40,type:'fire',life:2,max:2,t:0,warn:0,track:0,dmg:6,tick:0});
  for(let i=0;i<55;i++)updatePlayer(.016);
  ok(G.p.hp===60,'el juicio cura +10');
  ok(G.clouds.length===0,'el juicio purifica veneno y apaga fuego');
}
console.log('== v0.9.18 mago: meteoro ==');
{
  G.clsIdx=3;resetGame();
  ok(G.p.cls.id==='mage','clsIdx 3 es el mago');
  const e=addEnemy('orc',G.p.x+150,G.p.y);e.frozen=2;e.hp=999;e.maxhp=999;
  const hp0=e.hp;
  castUlt(G.p);
  for(let i=0;i<110;i++)updatePlayer(.016);
  ok(e.frozen===0,'el meteoro derrite el hielo (fractura termica)');
  ok(Math.abs((hp0-e.hp)-78*2.25)<1,'congelado + meteoro = apertura x1.5 x termica x1.5 (78x2.25)');
}
{
  /* esporador muerto por el meteoro: calcinado, sin nube */
  G.clsIdx=3;resetGame();
  const s=addEnemy('spore',G.p.x+150,G.p.y);s.hp=10;s.maxhp=10;
  castUlt(G.p);
  for(let i=0;i<110;i++)updatePlayer(.016);
  ok(G.clouds.length===0,'el esporador muerto por el meteoro calcina (sin nube)');
}
{
  /* el meteoro detona las nubes de veneno de su radio */
  G.clsIdx=3;resetGame();
  const t=addEnemy('orc',G.p.x+150,G.p.y);t.hp=999;t.maxhp=999;
  G.clouds.push({x:G.p.x+150,y:G.p.y,r:40,type:'poison',life:2,max:2,t:0,warn:0,track:0,dmg:6,tick:0});
  castUlt(G.p);
  for(let i=0;i<110;i++)updatePlayer(.016);
  ok(G.clouds.length===0,'el meteoro detona las nubes de veneno del radio');
}

console.log('== v0.9.18 druida:uron de la tierra ==');
{
  G.clsIdx=5;resetGame();
  ok(G.p.cls.id==='druid','clsIdx 5 es la druida');
  castUlt(G.p);
  ok(G.p.state==='ult'&&G.p.ult==='earthpull','la druida canaliza el uron de la tierra');
  const e=addEnemy('orc',G.p.x+120,G.p.y);
  const x0=e.x;
  for(let i=0;i<35;i++)updatePlayer(.016);   /* hasta el impacto (0.5 s) */
  for(let i=0;i<10;i++)updateEnemies(.016);  /* el deslizamiento de atraccion */
  ok(e.x<x0-30,'los enemigos son atraidos hacia la druida');
  ok(e.bindT>0,'los enemigos quedan enraizados (bindT)');
  ok(e.slow>0,'los enemigos quedan ralentizados');
}
{
  /* el root suspende la IA y entra en las aperturas universales */
  G.clsIdx=5;resetGame();
  const e=addEnemy('orc',G.p.x+100,G.p.y);
  e.bindT=1.2;
  ok(isOpenState(e),'enraizado entra en las aperturas (+50%)');
  const x0=e.x;
  for(let i=0;i<20;i++)updateEnemies(.016);
  ok(Math.abs(e.x-x0)<5,'el enraizado no se mueve (IA suspendida)');
}
{
  /* el uron hace 12 base y NO se auto-bonifica con su propio root */
  G.clsIdx=5;resetGame();
  const e=addEnemy('orc',G.p.x+100,G.p.y);e.hp=999;e.maxhp=999;
  const hp0=e.hp;
  castUlt(G.p);
  for(let i=0;i<40;i++)updatePlayer(.016);
  ok(Math.abs((hp0-e.hp)-12)<.5,'el uron hace 12 de dano base (sin auto-bonificacion)');
}
{
  /* hiperalmadura: jefe y dragon no son atraidos ni enraizados, pero el dano si entra */
  G.clsIdx=5;resetGame();
  const b=addEnemy('boss',G.p.x+120,G.p.y);b.hp=9999;b.maxhp=9999;
  castUlt(G.p);
  for(let i=0;i<40;i++)updatePlayer(.016);
  ok(!b.bindT,'el jefe no es enraizado (hiperalmadura)');
  ok(b.hp<9999,'el jefe si recibe el dano del uron');
}
{
  /* el DK enraizado no puede mantener su guardia: el dano entra completo */
  G.clsIdx=0;resetGame();
  const dk=addEnemy('deathknight',G.p.x+40,G.p.y);dk.hp=999;dk.maxhp=999;
  dk.state='guard';dk.bindT=1.2;
  const hp0=dk.hp;
  damageEnemy(dk,10,0,{shake:0});
  ok(Math.abs((hp0-dk.hp)-15)<.01,'el DK enraizado no pareea (dano entra + apertura x1.5 = 15)');
}
console.log('== v0.9.18 explorador: lluvia de flechas ==');
{
  G.clsIdx=6;resetGame();
  ok(G.p.cls.id==='ranger','clsIdx 6 es el explorador');
  const e=addEnemy('orc',G.p.x+150,G.p.y);e.hp=9999;e.maxhp=9999;
  castUlt(G.p);
  for(let i=0;i<100;i++)updatePlayer(.016);
  ok(e.markT>0,'los enemigos alcanzados por la lluvia quedan marcados');
  ok(e.hp<9999,'las flechas hacen dano');
}
{
  /* la marca amplifica x1.3 tanto en melee como en habilidades */
  G.clsIdx=0;resetGame();
  const e=addEnemy('orc',G.p.x+40,G.p.y);e.hp=999;e.maxhp=999;e.markT=3;
  const hp0=e.hp;
  G.p.facing=1;G.p.atk='a1';G.p.atkHits=new Set();
  playerHits(ATTACKS.a1);
  ok(Math.abs((hp0-e.hp)-8*1.3)<.01,'enemigo marcado recibe x1.3 en melee (8x1.3)');
}
{
  G.clsIdx=0;resetGame();
  const e=addEnemy('orc',G.p.x+100,G.p.y);e.hp=999;e.maxhp=999;e.markT=3;
  const hp0=e.hp;
  abDamage(e,10,0);
  ok(Math.abs((hp0-e.hp)-13)<.01,'enemigo marcado recibe x1.3 en habilidades (10x1.3)');
}
{
  /* la marca expira sola */
  G.clsIdx=0;resetGame();
  const e=addEnemy('orc',G.p.x+40,G.p.y);e.markT=.05;
  updateEnemies(.1);
  ok(e.markT===0,'la marca expira');
}
{
  /* hiperalmadura: al jefe la lluvia le dana pero no lo marca */
  G.clsIdx=6;resetGame();
  const b=addEnemy('boss',G.p.x+150,G.p.y);b.hp=9999;b.maxhp=9999;
  castUlt(G.p);
  for(let i=0;i<100;i++)updatePlayer(.016);
  ok(!b.markT,'el jefe no queda marcado (hiperalmadura)');
  ok(b.hp<9999,'el jefe si recibe el dano de la lluvia');
}
{
  /* humo de dibujo: los visuales nuevos (grietas, raices, sello, flechas, telegrafia)
     se dibujan sin excepciones — una rara en draw() corrompe el canvas (ver AGENTS.md) */
  G.clsIdx=5;resetGame();
  addEnemy('orc',G.p.x+120,G.p.y);
  castUlt(G.p);
  for(let i=0;i<35;i++){updatePlayer(.016);updateEnemies(.016)}
  try{draw();ok(true,'tirón: grietas, raices y polvo dibujan sin errores')}
  catch(err){ok(false,'tirón draw lanzó: '+err.message)}
  G.clsIdx=6;resetGame();
  const m=addEnemy('orc',G.p.x+150,G.p.y);m.markT=3;
  castUlt(G.p);
  for(let i=0;i<20;i++){updatePlayer(.016);updateEnemies(.016)}
  try{draw();ok(true,'lluvia: flechas, telegrafia y sello violeta dibujan sin errores')}
  catch(err){ok(false,'lluvia draw lanzó: '+err.message)}
}

console.log('== v0.9.19 ajustes de playtest ==');
{
  /* bug del HUD: el cd del ultimate nunca tickea — el anillo se quedaba lleno */
  G.clsIdx=0;resetGame();
  castUlt(G.p);
  ok(G.p.ultCd===35,'el torbellino arranca con cd 35');
  for(let i=0;i<75;i++)updatePlayer(.016);   /* el giro dura 1 s */
  ok(G.p.ultCd<35&&G.p.ultCd>33.5,'el cd del ultimate avanza tras el giro (ultCd='+G.p.ultCd.toFixed(1)+')');
}
{
  /* el cd llega a 0 y el ultimate se puede relanzar */
  G.clsIdx=2;resetGame();
  castUlt(G.p);
  for(let i=0;i<1300;i++)updatePlayer(.016);  /* 20.8 s > cd de 20 */
  ok(G.p.ultCd===0,'el cd del manto llega a 0');
  castUlt(G.p);
  ok(G.p.veil>3,'con el cd a 0 el ultimate se puede relanzar');
}
{
  /* las grietas del tirón salen hacia el facing de la druida (no centradas) */
  G.clsIdx=5;resetGame();
  G.p.facing=1;
  earthpullImpact(G.p);
  const c=G.fx.find(f=>f.k==='cracks');
  ok(c&&c.dir===1,'las grietas llevan la direccion del facing');
}
{
  /* humo de dibujo: los visuales reescritos (giro horizontal, meteoro diagonal,
     sello dorado, telegrafias con guard de estado) dibujan sin excepciones */
  G.clsIdx=0;resetGame();
  castUlt(G.p);                       /* torbellino: giro + espada extendida */
  updatePlayer(.016);
  try{draw();ok(true,'torbellino horizontal dibuja sin errores')}
  catch(err){ok(false,'torbellino draw lanzó: '+err.message)}
  G.clsIdx=3;resetGame();
  castUlt(G.p);
  for(let i=0;i<70;i++)updatePlayer(.016);  /* canalizacion + caida del meteoro */
  try{draw();ok(true,'meteoro diagonal dibuja sin errores')}
  catch(err){ok(false,'meteoro draw lanzó: '+err.message)}
  G.clsIdx=4;resetGame();
  G.sanct={x:G.p.x,y:G.p.y,r:170,t:6,max:6};
  try{draw();ok(true,'sello dorado del santuario dibuja sin errores')}
  catch(err){ok(false,'santuario draw lanzó: '+err.message)}
  /* telegrafia colgada: ult viejo con estado distinto de 'ult' no revienta al dibujar */
  G.p.ult='arrowrain';G.p.ultTarget={x:G.p.x+100,y:G.p.y};G.p.state='idle';
  try{draw();ok(true,'teleografia con estado colgado dibuja sin errores')}
  catch(err){ok(false,'teleografia colgada draw lanzó: '+err.message)}
}

console.log('== v0.9.21: ajustes de balance de ultimates ==');
{
  /* paladin: la canalizacion del juicio baja a 0.4 s — impacta antes */
  G.clsIdx=1;resetGame();
  const e=addEnemy('skeleton',G.p.x+60,G.p.y);e.hp=999;e.maxhp=999;
  castUlt(G.p);
  for(let i=0;i<24;i++)updatePlayer(.016);  /* 0.384 s < 0.4 s: todavia no impacta */
  ok(e.hp===999,'el juicio aun no impacta a los 0.38 s');
  for(let i=0;i<3;i++)updatePlayer(.016);   /* 0.432 s > 0.4 s: ya impacta */
  ok(e.hp<999,'el juicio impacta al cierre de la canalizacion de 0.4 s');
}
{
  /* mago: canalizacion 0.5 s + caida 0.3 s — impacta a los ~0.8 s (v0.9.22, antes 1.3 s) */
  G.clsIdx=3;resetGame();
  const e=addEnemy('orc',G.p.x+150,G.p.y);e.hp=999;e.maxhp=999;
  castUlt(G.p);
  for(let i=0;i<33;i++)updatePlayer(.016);  /* 0.528 s: la roca apenas cae, aun no impacta */
  ok(e.hp===999,'el meteoro aun no impacta a los 0.53 s (canalizacion 0.5 s)');
  for(let i=0;i<22;i++)updatePlayer(.016);  /* 0.88 s > 0.8 s: ya cayo */
  ok(e.hp<999,'el meteoro impacta a los ~0.8 s (canalizacion 0.5 s + caida 0.3 s)');
}
{
  /* clerigo: el santuario siembra a los 0.5 s (antes 1 s) */
  G.clsIdx=4;resetGame();
  castUlt(G.p);
  for(let i=0;i<30;i++)updatePlayer(.016);  /* 0.48 s < 0.5 s */
  ok(G.sanct===null,'a los 0.48 s el santuario todavia no esta sembrado');
  for(let i=0;i<3;i++)updatePlayer(.016);   /* 0.528 s > 0.5 s */
  ok(G.sanct!==null,'a los 0.53 s el santuario ya esta sembrado (canalizacion 0.5 s)');
}
{
  /* clerigo: el santuario cura 3 hp/s (antes ~1.5) */
  G.clsIdx=4;resetGame();
  G.p.hp=50;G.p.healAcc=0;
  G.sanct={x:G.p.x,y:G.p.y,r:170,t:6,max:6};
  for(let i=0;i<63;i++)updateSanct(.016);   /* ~1 s */
  ok(G.p.hp===53,'el santuario cura 3 hp/s (50 -> 53 en ~1 s)');
}
{
  /* druida: el uron es una linea estrecha hacia el facing (~550 x ~140, v0.9.22) —
     300 al frente entra; 300 detras, 700 al frente y 120 de lado quedan fuera */
  G.clsIdx=5;resetGame();
  G.p.x=2000;G.p.facing=1;
  const fr=addEnemy('orc',G.p.x+300,G.p.y);fr.hp=999;fr.maxhp=999;
  const bk=addEnemy('orc',G.p.x-300,G.p.y);bk.hp=999;bk.maxhp=999;
  const out=addEnemy('orc',G.p.x+700,G.p.y);out.hp=999;out.maxhp=999;
  const side=addEnemy('orc',G.p.x+300,G.p.y+50);side.hp=999;side.maxhp=999;
  const wide=addEnemy('orc',G.p.x+300,G.p.y+120);wide.hp=999;wide.maxhp=999;
  earthpullImpact(G.p);
  ok(fr.hp<999&&fr.bindT>0,'la grieta alcanza 300 px al frente');
  ok(bk.hp===999,'la grieta NO agarra detras: 300 px atras queda fuera');
  ok(out.hp===999,'la grieta no pasa de ~550 px al frente (700 queda fuera)');
  ok(side.hp<999,'la grieta agarra hasta ~70 px de lado (50 entra)');
  ok(wide.hp===999,'la grieta es estrecha: 120 px de lado queda fuera');
}

console.log('== v0.9.22: ballestero esqueleto y arquero orco ==');
{
  /* los dos francotiradores entraron al bestiario */
  ok(EDEF.xbow&&EDEF.xbow.hp===20&&EDEF.oarch&&EDEF.oarch.hp===44,
    'xbow (20 hp) y oarch (44 hp) existen en EDEF');
}
{
  /* xbow kitea: con la ballesta enfriada conserva la distancia, no carga al melee */
  G.clsIdx=0;resetGame();
  const e=addEnemy('xbow',G.p.x+300,G.p.y);
  e.shootCd=99;
  const d0=Math.abs(G.p.x-e.x);
  for(let i=0;i<60;i++)updateEnemies(1/60); /* ~1 s */
  const d1=Math.abs(G.p.x-e.x);
  ok(d1>=d0-5,'el ballestero conserva la distancia (no carga): '+d0.toFixed(0)+' -> '+d1.toFixed(0));
}
{
  /* xbow: marca .45 s, suelta la saeta (con src) y recarga; la saeta hiere 18 (9 x2) */
  G.clsIdx=0;resetGame();
  const e=addEnemy('xbow',G.p.x+300,G.p.y);
  e.shootCd=0;e.atkCd=99;
  updateEnemies(1/60);
  ok(e.state==='aim','el ballestero marca antes de disparar (telegrafo .45 s)');
  for(let i=0;i<30;i++)updateEnemies(1/60);
  ok(e.state==='reload'&&G.proj.length===1,'suelta la saeta y queda recargando');
  ok(G.proj[0]&&G.proj[0].type==='xbolt'&&G.proj[0].src===e,'la saeta es del ballestero (pareable)');
  const hp0=G.p.hp;
  for(let i=0;i<70;i++)updateProj(1/60);
  ok(G.p.hp===hp0-18,'la saeta hiere 18 (9 x ENEMY_DMG 2)');
}
{
  /* la saeta pareada vuelve al ballestero y le hace daño */
  G.clsIdx=0;resetGame();
  const e=addEnemy('xbow',G.p.x+300,G.p.y);e.hp=999;e.maxhp=999;
  const pr={x:G.p.x+20,y:G.p.y,z:24,vx:-340,vy:0,r:6,dmg:9,type:'xbolt',life:2.2,src:e};
  G.proj.push(pr);
  G.p.parryT=.2;
  deflect(pr);
  ok(pr.friendly===1&&pr.vx>0,'la saeta pareada vuelve al atacante');
  const hp0=e.hp;
  for(let i=0;i<90;i++)updateProj(1/60);
  ok(e.hp<hp0,'la saeta devuelta hiere al ballestero');
}
{
  /* oarch: clava el arco .55 s y suelta una salva de dos flechas (con src) */
  G.clsIdx=0;resetGame();
  const e=addEnemy('oarch',G.p.x+320,G.p.y);
  e.shootCd=0;e.atkCd=99;
  updateEnemies(1/60);
  ok(e.state==='draw','el arquero orco clava el arco (telegrafo .55 s)');
  for(let i=0;i<36;i++)updateEnemies(1/60);
  ok(e.state==='reload'&&G.proj.length===2,'la salva son dos flechas');
  ok(G.proj.every(p=>p.type==='earrow'&&p.src===e),'las flechas son del arquero (pareables)');
  const hp0=G.p.hp;
  for(let i=0;i<90;i++)updateProj(1/60);
  ok(G.p.hp===hp0-20,'una flecha aterriza: 20 (10 x ENEMY_DMG 2; los i-frames comen la segunda)');
}
{
  /* dibujo: los dois en cada estado relevante dibujan sin errores */
  G.clsIdx=0;resetGame();
  let err=null;
  for(const st of ['walk','aim','reload','bash','swipe']){
    const e=addEnemy('xbow',300,420);e.state=st;e.t=.2;
    try{draw()}catch(ex){err='xbow/'+st+': '+ex.message}
    G.enemies.length=0;
  }
  for(const st of ['walk','draw','reload','bash','swipe']){
    const e=addEnemy('oarch',300,420);e.state=st;e.t=.2;
    try{draw()}catch(ex){err='oarch/'+st+': '+ex.message}
    G.enemies.length=0;
  }
  ok(err===null,'ballestero y arquero orco dibujan en todos sus estados'+(err?' — '+err:''));
}

console.log(fails===0?'\\nTODO OK':'\\n'+fails+' FALLOS');
process.exit(fails===0?0:1);
`;

try{
  new Function(stubs+game+tests)();
}catch(e){
  console.error('ERROR FATAL:',e.message,'\n',e.stack.split('\\n').slice(0,6).join('\\n'));
  process.exit(1);
}
