/* Smoke test headless: v0.9 — feel beat-em-up, orcos gorila, dragón grande, muerte del necromante, clima */
const fs=require('fs');
const html=fs.readFileSync('index.html','utf8');
const game=html.match(/<script>([\s\S]*)<\/script>/)[1];

const stubs=`
globalThis.innerWidth=1920;globalThis.innerHeight=1080;
globalThis.__raf=null;
globalThis.requestAnimationFrame=cb=>{globalThis.__raf=cb};
globalThis.addEventListener=()=>{};
const __ctxStub=new Proxy({},{
  get(t,k){return(...a)=>{
    if(k==='createLinearGradient'||k==='createRadialGradient')return{addColorStop(){}};
    if(k==='measureText')return{width:0};
    return undefined}},
  set(){return true}
});
const __cv={getContext:()=>__ctxStub,style:{},width:0,height:0,
  addEventListener:()=>{},getBoundingClientRect:()=>({left:0,top:0,width:960,height:540})};
globalThis.document={getElementById:()=>__cv,addEventListener:()=>{}};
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
    for(const st of ['fly','breath','flame']){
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

console.log(fails===0?'\\nTODO OK':'\\n'+fails+' FALLOS');
process.exit(fails===0?0:1);
`;

try{
  new Function(stubs+game+tests)();
}catch(e){
  console.error('ERROR FATAL:',e.message,'\n',e.stack.split('\\n').slice(0,6).join('\\n'));
  process.exit(1);
}
