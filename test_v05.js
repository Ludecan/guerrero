/* Smoke test headless del juego: stubs de browser + lógica de v0.5 */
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

console.log('== Mundo ==');
ok(LEVEL_W===12000,'LEVEL_W=12000');
ok(ZONES[3].x1===12000,'Ciudadela 7600-12000');
ok(zoneAt(11000)===3,'x=11000 sigue en Ciudadela');
let sorted=true;for(let i=1;i<TRIGGERS.length;i++)if(TRIGGERS[i].x<=TRIGGERS[i-1].x)sorted=false;
ok(sorted,'TRIGGERS ordenados ('+TRIGGERS.length+' oleadas)');
const tx=TRIGGERS.map(t=>t.x);
ok([1050,2450,4520,6100].every(x=>tx.includes(x)),'4 oleadas intercaladas (+20% frecuencia)');
ok([8750,9150,9550,9950,10350].every(x=>tx.includes(x)),'5 oleadas tramo extendido dragon->jefe');
const preDragon=tx.filter(x=>x<=8100).length;
ok(preDragon===22,'22 oleadas pre-dragon (18+4 = +22%)');

console.log('== Jefe ==');
G.clsIdx=0;resetGame();
G.p.x=10601;updateProgress();
ok(G.bossStarted,'boss arranca en x>10600');
ok(G.camLock&&G.camLock.min===10400&&G.camLock.max===12000-960,'camLock 10400->fin');
ok(G.boss&&G.boss.x===11300,'necromante en x=11300');

console.log('== Clérigo: invocación 1s + cd 5s ==');
G.clsIdx=4;resetGame();
const P=G.p;
ok(P.cls.id==='cleric','clérigo seleccionado');
ok(P.healCd===0,'healCd inicial 0');
P.hp=50;
pressed.atkH=true;updatePlayer(.016);delete pressed.atkH;
ok(P.state==='attack'&&P.atk==='heavy','fuerte inicia la invocación');
ok(P.defs.heavy.wind===1.0&&P.defs.heavy.cd===5,'wind=1.0s, cd=5');
for(let i=0;i<62;i++)updatePlayer(.016); /* ~0.99s: aún no dispara */
ok(P.healCd===0&&P.hp===50,'a los ~1s aún no curó (canal)');
updatePlayer(.016); /* cruza el wind */
ok(P.healCd>4.9,'cooldown 5s aplicado al invocar (healCd='+P.healCd.toFixed(2)+')');
ok(P.hp===80,'curó +30 (hp='+P.hp+')');
/* gate durante cooldown (espera a que termine la recover del ataque previo) */
for(let i=0;i<30;i++)updatePlayer(.016);
ok(P.state==='idle','recover termina en idle');
P.hp=50;pressed.atkH=true;updatePlayer(.016);delete pressed.atkH;
ok(P.state!=='attack','en cooldown no lanza la invocación');
ok(P.hp===50,'y no cura');
/* el cd corre */
for(let i=0;i<400;i++)updatePlayer(.016);
ok(P.healCd===0,'cooldown termina (~6.4s después)');
pressed.atkH=true;updatePlayer(.016);delete pressed.atkH;
ok(P.state==='attack','vuelve a poder invocar');
/* pánico: otras clases no tienen cd */
G.clsIdx=0;resetGame();pressed.atkH=true;updatePlayer(.016);delete pressed.atkH;
ok(G.p.state==='attack'&&G.p.healCd===0,'caballero fuerte sin cooldown');

console.log('== Gemas por tiers ==');
resetGame();
G.gems.length=0;dropGem(0,0,1,20000);
const cnt=[0,0,0,0,0];for(const g of G.gems)cnt[g.tier]++;
const pct=cnt.map(c=>(c/20000*100).toFixed(1));
ok(Math.abs(cnt[0]/20000*100-50)<2,'gris ~50% ('+pct[0]+'%)');
ok(Math.abs(cnt[1]/20000*100-25)<2,'azul ~25% ('+pct[1]+'%)');
ok(Math.abs(cnt[2]/20000*100-14)<1.5,'verde ~14% ('+pct[2]+'%)');
ok(Math.abs(cnt[3]/20000*100-8)<1.5,'rojo ~8% ('+pct[3]+'%)');
ok(Math.abs(cnt[4]/20000*100-3)<1,'violeta ~3% ('+pct[4]+'%)');
ok(G.gems.every(g=>g.val===GEM_TIERS[g.tier].v),'val = XP del tier (x1)');
G.gems.length=0;dropGem(0,0,3,100);
ok(G.gems.every(g=>g.val===GEM_TIERS[g.tier].v*3),'multiplicador del enemigo x3');
ok(GEM_TIERS[0].v<GEM_TIERS[1].v&&GEM_TIERS[1].v<GEM_TIERS[2].v&&GEM_TIERS[2].v<GEM_TIERS[3].v&&GEM_TIERS[3].v<GEM_TIERS[4].v,'gris<azul<verde<rojo<violeta en XP');

console.log('== Cofres de jefe ==');
resetGame();
const m=addEnemy('mother',500,400);m.mini=true;
G.pickups.length=0;killEnemy(m);
ok(G.pickups.some(p=>p.type==='chest'),'araña madre suelta cofre');
G.pickups.length=0;
const dk=addEnemy('deathknight',600,400);dk.mini=true;killEnemy(dk);
ok(G.pickups.some(p=>p.type==='chest'),'death knight suelta cofre');
/* recogida: un nivel entero */
G.lvl=3;G.xp=0;G.pending=0;G.state='play';
const need=xpNeed(3);
G.pickups.length=0;G.pickups.push({x:G.p.x,y:G.p.y,type:'chest',bob:0});
updatePickups(.016);
ok(G.lvl===4,'cofre = nivel entero (3->4)');
ok(G.state==='levelup','pantalla de nivel-up abierta');
ok(G.xp===0,'xp sobrante 0 en este caso');
pickUpgrade(0);
ok(G.state==='play'||G.pending>0,'se vuelve al juego tras elegir');
/* necromante suelta cofre al morir */
resetGame();G.p.x=10601;updateProgress();
const b=G.boss;b.hp=0;killEnemy(b);
ok(G.pickups.some(p=>p.type==='chest'),'necromante suelta cofre');
ok(G.winT>0,'victoria en curso');

console.log('== Dibujo (sin errores) ==');
resetGame();
dropGem(300,400,2,50);
G.pickups.push({x:300,y:420,type:'chest',bob:1});
G.clsIdx=4;G.p=newPlayer();G.p.healCd=3.2;
G.state='play';
try{draw();ok(true,'draw() con gems/cofre/HUD clérigo ok')}catch(e){ok(false,'draw() lanzó: '+e.message)}
G.p.healCd=0;G.p.state='attack';G.p.atk='heavy';G.p.t=.5;
try{draw();ok(true,'draw() con canalización clérigo ok')}catch(e){ok(false,'draw() lanzó: '+e.message)}

console.log('== Simulación de partida completa (stress) ==');
(function(){
  let err=null;
  try{
    for(let run=0;run<3;run++){
      G.clsIdx=run;resetGame();
      let bossT=0;
      for(let i=0;i<60*300;){
        const dt=1/60;
        if(G.state==='levelup'){pickUpgrade((Math.random()*3)|0);continue}
        if(G.state!=='play')break;
        G.p.x+=150*dt; /* avanza siempre hacia la derecha */
        if(Math.random()<.12)pressed.atkL=true;
        if(Math.random()<.06)pressed.atkH=true;
        if(Math.random()<.03)pressed.parry=true;
        if(Math.random()<.02)pressed.dash=true;
        G.p.hp=G.p.maxhp; /* inmortal para llegar al jefe */
        update(dt);
        for(const k in pressed)delete pressed[k];
        i++;
        if(G.bossStarted)bossT+=dt;
        if(bossT>45)break; /* 45s de fight de jefe son suficientes */
      }
      ok(G.bossStarted,'run '+(run+1)+': llega a la arena del jefe (x='+Math.round(G.p.x)+')');
      ok(G.kills>15,'run '+(run+1)+': mata enemigos (bajas='+G.kills+')');
      ok(G.lvl>=2,'run '+(run+1)+': sube de nivel (Nv '+G.lvl+')');
    }
  }catch(e){err=e}
  ok(!err,'simulación sin errores'+(err?': '+err.message:''));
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
