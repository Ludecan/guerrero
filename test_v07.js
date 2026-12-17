/* Smoke test headless del juego: stubs de browser + lógica de v0.7 (mapa 25000, 10 zonas, más spawns) */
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

console.log('== Mundo: mapa 25000 con 10 zonas proporcionales ==');
ok(LEVEL_W===25000,'LEVEL_W=25000');
ok(ZONES.length===10,'10 zonas');
ok(ZONES[0].x0===0&&ZONES[9].x1===25000,'el camino va de 0 a 25000');
ok(zoneAt(1000)===0&&zoneAt(3000)===1&&zoneAt(6000)===2&&zoneAt(9000)===3&&zoneAt(12000)===4&&zoneAt(14000)===5&&zoneAt(17000)===6&&zoneAt(19000)===7&&zoneAt(20500)===8&&zoneAt(23000)===9,'zoneAt reparte las 10 zonas');
let contig=true,monoDark=true,hasSub=true;
for(let i=1;i<ZONES.length;i++){const A=ZONES[i-1],B=ZONES[i];
  if(B.x0!==A.x1)contig=false;
  if(B.dark<=A.dark)monoDark=false;
  if(!A.sub||!B.sub)hasSub=false}
ok(contig,'zonas contiguas sin huecos');
ok(monoDark,'la oscuridad crece zona a zona (dark 0 -> 1)');
ok(hasSub,'todas las zonas llevan subtítulo de banner');
const kinds=new Set();for(const d of DECOS)if(!d.fore)kinds.add(d.k);
ok(['tree','bush','flower','withered','dead','reed','grave','hut','ruin'].every(k=>kinds.has(k)),'9 tipos de decoración repartidos por el camino');
ok(DECOS.filter(d=>!d.fore).length>150,'decoración de fondo repartida por todo el mapa ('+DECOS.filter(d=>!d.fore).length+')');
const pP=palAt(1000),pB=palAt(2400),pC=palAt(24900);
ok(pP.dark===0,'pradera a plena luz dark=0');
ok(pB.dark>0&&pB.dark<.2,'palAt interpola dark en fronteras (='+pB.dark.toFixed(2)+')');
ok(pC.dark===1,'ciudadela a oscuras total dark=1');

console.log('== Spawns: más oleadas y cadencia pareja ==');
let sorted=true;for(let i=1;i<TRIGGERS.length;i++)if(TRIGGERS[i].x<=TRIGGERS[i-1].x)sorted=false;
ok(sorted,'TRIGGERS ordenados ('+TRIGGERS.length+' oleadas)');
ok(TRIGGERS.length===44,'44 oleadas (28 escaladas + 16 nuevas)');
let maxGap=0;for(let i=1;i<TRIGGERS.length;i++)maxGap=Math.max(maxGap,TRIGGERS[i].x-TRIGGERS[i-1].x);
ok(maxGap<=800,'hueco máximo entre oleadas = '+maxGap+' px');
const tx=TRIGGERS.map(t=>t.x);
ok([4500,10200,13750,16875].every(x=>tx.includes(x)),'minijefes en 4500/10200/13750/16875');
ok(tx[tx.length-1]===21550,'última oleada antes de la arena (21550)');

console.log('== Ritmo de banners de zona ==');
G.clsIdx=0;resetGame();
ok(G.banner&&G.banner.text==='EL CAMINO AL CASTILLO NEGRO','banner de intro al empezar');
updateProgress();
ok(G.banner&&G.banner.text==='EL CAMINO AL CASTILLO NEGRO','la zona 0 no pisa el banner de intro');
G.t=3.2;updateProgress();
ok(G.banner&&G.banner.text==='LA PRADERA VERDE','tras la intro se anuncia la pradera');
G.p.x=2500;updateProgress();
ok(G.banner&&G.banner.text==='EL BOSQUE SUSURRANTE','cruzar a la zona 1 anuncia el bosque');

console.log('== Jefe ==');
G.clsIdx=0;resetGame();
G.p.x=22101;updateProgress();
ok(G.bossStarted,'boss arranca en x>22100');
ok(G.camLock&&G.camLock.min===21700&&G.camLock.max===25000-960,'camLock 21700->fin');
ok(G.boss&&G.boss.x===23550,'necromante en x=23550');
ok(zoneAt(23550)===9,'el necromante dentro de La Ciudadela Negra');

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
for(let i=0;i<30;i++)updatePlayer(.016);
ok(P.state==='idle','recover termina en idle');
P.hp=50;pressed.atkH=true;updatePlayer(.016);delete pressed.atkH;
ok(P.state!=='attack','en cooldown no lanza la invocación');
ok(P.hp===50,'y no cura');
for(let i=0;i<400;i++)updatePlayer(.016);
ok(P.healCd===0,'cooldown termina (~6.4s después)');
pressed.atkH=true;updatePlayer(.016);delete pressed.atkH;
ok(P.state==='attack','vuelve a poder invocar');
G.clsIdx=0;resetGame();pressed.atkH=true;updatePlayer(.016);delete pressed.atkH;
ok(G.p.state==='attack'&&G.p.healCd===0,'guerrero fuerte sin cooldown');

console.log('== Gemas por tiers ==');
resetGame();
G.gems.length=0;dropGem(0,0,1,20000);
const cnt=[0,0,0,0,0];for(const g of G.gems)cnt[g.tier]++;
ok(Math.abs(cnt[0]/20000*100-50)<2,'gris ~50%');
ok(Math.abs(cnt[1]/20000*100-25)<2,'azul ~25%');
ok(Math.abs(cnt[2]/20000*100-14)<1.5,'verde ~14%');
ok(Math.abs(cnt[3]/20000*100-8)<1.5,'rojo ~8%');
ok(Math.abs(cnt[4]/20000*100-3)<1,'violeta ~3%');
ok(G.gems.every(g=>g.val===GEM_TIERS[g.tier].v),'val = XP del tier (x1)');
G.gems.length=0;dropGem(0,0,3,100);
ok(G.gems.every(g=>g.val===GEM_TIERS[g.tier].v*3),'multiplicador del enemigo x3');

console.log('== Cofres de jefe ==');
resetGame();
const m=addEnemy('mother',500,400);m.mini=true;
G.pickups.length=0;killEnemy(m);
ok(G.pickups.some(p=>p.type==='chest'),'araña madre suelta cofre');
G.pickups.length=0;
const dk=addEnemy('deathknight',600,400);dk.mini=true;killEnemy(dk);
ok(G.pickups.some(p=>p.type==='chest'),'death knight suelta cofre');
G.lvl=3;G.xp=0;G.pending=0;G.state='play';
G.pickups.length=0;G.pickups.push({x:G.p.x,y:G.p.y,type:'chest',bob:0});
updatePickups(.016);
ok(G.lvl===4,'cofre = nivel entero (3->4)');
ok(G.state==='levelup','pantalla de nivel-up abierta');
pickUpgrade(0);
ok(G.state==='play'||G.pending>0,'se vuelve al juego tras elegir');
resetGame();G.p.x=22101;updateProgress();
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

console.log('== Dibujo en cada una de las 10 zonas (sin errores) ==');
for(let zi=0;zi<ZONES.length;zi++){
  resetGame();
  const z=ZONES[zi];
  G.camX=clamp((z.x0+z.x1)/2-W/2,0,LEVEL_W-W);
  G.state='play';G.t=5;
  try{draw();ok(true,'draw() en '+z.name)}catch(e){ok(false,'draw() en '+z.name+' lanzó: '+e.message)}
}

console.log('== Simulación de partida completa (stress) ==');
(function(){
  let err=null;
  try{
    for(let run=0;run<3;run++){
      G.clsIdx=run;resetGame();
      let bossT=0;
      for(let i=0;i<60*400;){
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
      ok(G.kills>40,'run '+(run+1)+': mata enemigos con los spawns nuevos (bajas='+G.kills+')');
      ok(G.lvl>=3,'run '+(run+1)+': sube de nivel (Nv '+G.lvl+')');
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
