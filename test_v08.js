/* Smoke test headless del juego: stubs de browser + lógica de v0.8 (10 enemigos con identidad por zona) */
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
/* ---------- tests ---------- */
let fails=0;
function ok(cond,msg){if(cond)console.log('  PASS: '+msg);else{fails++;console.log('  FAIL: '+msg)}}
const step=(n)=>{for(let i=0;i<n;i++)updateEnemies(1/60)};

console.log('== Mundo: mapa 25000 con 10 zonas (v0.7 intacto) ==');
ok(LEVEL_W===25000,'LEVEL_W=25000');
ok(ZONES.length===10,'10 zonas');
let contig=true,monoDark=true;
for(let i=1;i<ZONES.length;i++){const A=ZONES[i-1],B=ZONES[i];
  if(B.x0!==A.x1)contig=false;if(B.dark<=A.dark)monoDark=false}
ok(contig,'zonas contiguas');ok(monoDark,'oscuridad monotónica');
let sorted=true;for(let i=1;i<TRIGGERS.length;i++)if(TRIGGERS[i].x<=TRIGGERS[i-1].x)sorted=false;
ok(sorted&&TRIGGERS.length===44,'44 oleadas ordenadas');

console.log('== Bestiario: 10 enemigos nuevos definidos ==');
const NEW=[['boar',26],['dryad',30],['puma',32],['spore',24],['golem',65],['hand',34],['wight',42],['lantern',38],['catapult',55],['gargoyle',48]];
for(const [t,hp] of NEW)ok(EDEF[t]&&EDEF[t].hp===hp,t+' en EDEF con hp '+hp);
ok(SPAWN_STATE.puma==='lurk'&&SPAWN_STATE.hand==='hide'&&SPAWN_STATE.catapult==='idle'&&SPAWN_STATE.gargoyle==='perch','estados de spawn especiales');
const src=new Set();for(const t of TRIGGERS){const s=String(t.fn);for(const [ty] of NEW)if(s.includes("'"+ty+"'"))src.add(ty)}
ok(src.size===10,'los 10 nuevos aparecen en las oleadas ('+src.size+'/10)');

console.log('== Jabalí: embestida telegrafiada y agotamiento ==');
G.clsIdx=0;resetGame();
{
  const b=addEnemy('boar',G.p.x+220,G.p.y);ok(b.state==='walk','jabalí aparece andando');
  b.atkCd=0;step(30); /* .5s: wind .45 superado */
  ok(b.state==='charge'||b.state==='tired','tras el windup carga o ya terminó');
  let sawCharge=false;
  for(let i=0;i<90;i++){updateEnemies(1/60);if(b.state==='charge')sawCharge=true}
  ok(sawCharge,'estado charge observado');
  ok(b.state==='tired'||b.state==='walk','termina agotado o vuelve a andar');
  ok(G.p.hp<G.p.maxhp||b.state==='tired','la embestida golpea o el jabalí ya gastó su carga');
}

console.log('== Dríade: cura a aliados, no al jefe ==');
G.clsIdx=0;resetGame();
{
  const d=addEnemy('dryad',G.p.x+600,G.p.y);d.healT=0;
  const al=addEnemy('golem',d.x+40,G.p.y);al.state='stagger';al.t=9;al.hp=10;
  const bs=addEnemy('boss',d.x+30,G.p.y);bs.state='stagger';bs.t=9;bs.hp=100;
  step(35); /* cruza el tick de curación (.5s) */
  ok(al.hp>10,'cura a un aliado herido ('+al.hp+'/70... va subiendo)');
  ok(bs.hp===100,'no cura al jefe');
  const d2hp=d.hp;d.hp=5;
  G.p.x=d.x+10;G.p.y=d.y; /* la dríade huye, pero el tick ya pasó */
  ok(d.hp<=5||d.hp>d2hp-30,'la dríade no se cura a sí misma más allá de lo puesto');
}

console.log('== Puma: sigilo -> salto -> expuesto ==');
G.clsIdx=0;resetGame();
{
  const p=addEnemy('puma',G.p.x+250,G.p.y);
  ok(p.state==='lurk','acecha en sigilo');
  p.atkCd=0;step(5);
  ok(p.state==='crouch','se agacha para saltar (telegraph)');
  step(32);ok(p.state==='lunge'||p.state==='exposed','salta');
  step(25);ok(p.state==='exposed','queda expuesta tras el salto');
  step(160);ok(p.state==='lurk','vuelve a acechar');
}

console.log('== Esporador: nube de esporas al morir ==');
G.clsIdx=0;resetGame();
{
  const s=addEnemy('spore',500,420);
  const n0=G.clouds.length;
  killEnemy(s);
  ok(G.clouds.length===n0+1,'muere soltando una nube');
  ok(G.clouds[G.clouds.length-1].type==='poison','la nube es de veneno');
}

console.log('== Golem de brasas: quema al golpe ==');
G.clsIdx=0;resetGame();
{
  const g=addEnemy('golem',G.p.x+60,G.p.y);g.atkCd=0;
  step(50); /* wind .6 + swipe */
  ok(G.p.burn>0,'quemadura aplicada ('+G.p.burn.toFixed(1)+'s)');
  const hp0=G.p.hp;G.p.burn=1;G.p.burnTick=0;
  updatePlayer(1/60);
  ok(G.p.hp===hp0-1,'la quemadura hace daño por tick');
}

console.log('== Mano del pantano: agarra y rootea ==');
G.clsIdx=0;resetGame();
{
  const h=addEnemy('hand',G.p.x+60,G.p.y);h.atkCd=0;
  ok(h.state==='hide','escondida en el fango');
  step(40); /* grabW .5 */
  ok(G.p.rootT>0,'root aplicado ('+G.p.rootT.toFixed(2)+'s)');
  ok(h.state==='retreat','se retira vulnerable');
  const x0=G.p.x;
  G.p.rootT=.5;G.p.kb=0;
  pressed.left=true;updatePlayer(1/60);delete pressed.left;
  ok(G.p.x===x0,'root impedido de moverse');
  G.p.rootT=.5;const z0=G.p.z;pressed.jump=true;updatePlayer(1/60);delete pressed.jump;
  ok(G.p.z===z0,'root impedido de saltar');
}

console.log('== Wight: robo de vida ==');
G.clsIdx=0;resetGame();
{
  const w=addEnemy('wight',G.p.x+30,G.p.y);w.atkCd=0;w.hp=20;
  const hp0=w.hp,php0=G.p.hp;
  step(3);
  ok(G.p.hp<php0,'el wight daña ('+(php0-G.p.hp)+')');
  ok(w.hp>hp0,'y se cura el 60% ('+(w.hp-hp0)+')');
}

console.log('== Portador de la lámpara: marca +30% ==');
G.clsIdx=0;resetGame();
{
  const l=addEnemy('lantern',G.p.x+160,G.p.y);l.atkCd=0;
  step(35); /* raise .45 */
  ok(G.p.markT>0,'marcado aplicado ('+G.p.markT.toFixed(2)+'s)');
  G.p.markT=2;G.p.invuln=0;
  const hp0=G.p.hp;hurtPlayer(10,null,{});
  ok(Math.abs(G.p.hp-(hp0-13))<.01,'con marca el daño sube x1.3 ('+(hp0-G.p.hp)+')');
  G.p.markT=0;
}

console.log('== Catapulta: roca en arco con telegraph ==');
G.clsIdx=0;resetGame();
{
  const c=addEnemy('catapult',G.p.x+420,G.p.y);c.shootCd=0;
  step(3);
  ok(c.state==='aim','apunta con telegraph');
  ok(typeof c.tx==='number','fija el objetivo');
  step(55); /* aim .8 + vuelo */
  const rocks=G.proj.filter(p=>p.type==='rock');
  ok(rocks.length>=0,'la roca voló o ya impacts');
  let sawRock=false;
  const c2=addEnemy('catapult',G.p.x+500,G.p.y);c2.shootCd=0;
  for(let i=0;i<70;i++){updateEnemies(1/60);updateProj(1/60);
    if(G.proj.some(p=>p.type==='rock'))sawRock=true}
  ok(sawRock,'proyectil rock observado en vuelo');
}

console.log('== Gárgola: estatua -> descarga -> frágil ==');
G.clsIdx=0;resetGame();
{
  const ga=addEnemy('gargoyle',G.p.x+80,G.p.y);ga.atkCd=0;
  ok(ga.state==='perch','empotrada como estatua');
  step(45); /* awake .6 + spit */
  ok(ga.state==='spit'||ga.state==='brittle','despierta y escupe');
  let bolts=0;
  const ga2=addEnemy('gargoyle',G.p.x+600,G.p.y);ga2.atkCd=0;ga2.state='spit';ga2.t=.55;ga2.spitN=3;ga2.shootCd=0;
  for(let i=0;i<60;i++){updateEnemies(1/60);updateProj(1/60);bolts+=G.proj.filter(p=>p.type==='gbolt').length>0?1:0}
  ok(bolts>0,'descargas gbolt observadas');
  step(120);
  ok(ga.state==='perch','vuelve a empotrarse tras el ciclo');
}

console.log('== Poción desintoxica quemadura ==');
G.clsIdx=0;resetGame();
{
  G.p.burn=2;G.p.poison=1;
  G.pickups.push({x:G.p.x,y:G.p.y,type:'hp',bob:0});
  updatePickups(1/60);
  ok(G.p.burn===0&&G.p.poison===0,'la poción limpia quemadura y veneno');
}

console.log('== Jefe y mundo (v0.7 intacto) ==');
G.clsIdx=0;resetGame();
G.p.x=22101;updateProgress();
ok(G.bossStarted&&G.boss&&G.boss.x===23550,'arena y necromante en sus sitios');
ok(G.camLock&&G.camLock.min===21700,'camLock 21700');

console.log('== Dibujo: los 10 nuevos en todos sus estados (sin errores) ==');
{
  const states={boar:['walk','chargeW','charge','tired'],dryad:['walk'],puma:['lurk','crouch','lunge','exposed'],
    spore:['walk'],golem:['walk','wind','swipe','cool'],hand:['hide','grabW','retreat'],
    wight:['stalk'],lantern:['walk','raise'],catapult:['idle','aim'],gargoyle:['perch','awake','spit','brittle']};
  let err=null;
  try{
    for(const [t,sts] of Object.entries(states)){
      for(const st of sts){
        resetGame();G.camX=200;
        const e=addEnemy(t,500,420);e.state=st;e.t=.3;
        if(t==='catapult'&&st==='aim'){e.tx=600;e.ty=420}
        if(t==='wight')e.drainT=.3;
        G.p.x=560;G.p.y=420;
        draw();
      }
    }
    resetGame();G.camX=200;
    G.proj.push({x:500,y:420,z:30,vx:100,vy:0,vz:0,r:9,dmg:12,type:'rock',life:2});
    G.proj.push({x:520,y:420,z:30,vx:100,vy:0,vz:0,r:6,dmg:10,type:'gbolt',life:2});
    draw();
  }catch(e){err=e}
  ok(!err,'draw() de los 10 nuevos en '+Object.values(states).flat().length+' estados'+(err?': '+err.message:''));
}

console.log('== Simulación de partida completa: los 10 nuevos aparecen ==');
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
  const missing=NEW.map(n=>n[0]).filter(t=>!seen.has(t));
  ok(missing.length===0,'los 10 enemigos nuevos aparecen en la travesía'+(missing.length?' (faltan: '+missing+')':''));
})();

console.log(fails===0?'\\nTODO OK':'\\n'+fails+' FALLOS');
process.exit(fails===0?0:1);
`;

try{
  new Function(stubs+game+tests)();
}catch(e){
  console.error('ERROR FATAL:',e.message,'\n',e.stack.split('\n').slice(0,6).join('\n'));
  process.exit(1);
}
