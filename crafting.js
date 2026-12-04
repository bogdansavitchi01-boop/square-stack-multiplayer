/* SQUARE STACK - SURVIVAL CRAFTING + CHALLENGES */
(function () {
 "use strict";
 const ITEMS = {
  1000:{name:"Târnăcop de lemn",icon:"⛏️",kind:"tool"},
  1001:{name:"Târnăcop de piatră",icon:"⛏️",kind:"tool"},
  1002:{name:"Târnăcop de fier",icon:"⛏️",kind:"tool"},
  1003:{name:"Topor de lemn",icon:"🪓",kind:"tool"},
  1004:{name:"Sabie de lemn",icon:"🗡️",kind:"tool"}
 };
 window.SS_CRAFT_ITEMS = ITEMS;
 const recipes = [
  {name:"Scânduri x4",grid:[3,-1,-1,-1,-1,-1,-1,-1,-1],out:11,count:4},
  {name:"Târnăcop de lemn",grid:[11,11,11,-1,3,-1,-1,3,-1],out:1000,count:1},
  {name:"Topor de lemn",grid:[11,11,-1,11,3,-1,-1,3,-1],out:1003,count:1},
  {name:"Sabie de lemn",grid:[-1,11,-1,-1,11,-1,-1,3,-1],out:1004,count:1},
  {name:"Târnăcop de piatră",grid:[12,12,12,-1,3,-1,-1,3,-1],out:1001,count:1},
  {name:"Târnăcop de fier",grid:[8,8,8,-1,3,-1,-1,3,-1],out:1002,count:1},
  {name:"Piatră spartă x4",grid:[2,-1,-1,-1,2,-1,-1,-1,2],out:12,count:4}
 ];
 const challenges = [
  {kind:"inventory",type:3,target:5,title:"Adună lemn",desc:"Ai 5 bușteni în inventar",reward:11,rewardCount:4},
  {kind:"inventory",type:11,target:4,title:"Primii constructori",desc:"Ai 4 scânduri în inventar",reward:12,rewardCount:4},
  {kind:"inventory",type:2,target:8,title:"Miner începător",desc:"Ai 8 blocuri de piatră în inventar",reward:11,rewardCount:4},
  {kind:"shelter",type:null,target:1,title:"Construiește un adăpost",desc:"Construiește pereți de 2 blocuri înălțime și un acoperiș 3×3",reward:3,rewardCount:2},
  {kind:"inventory",type:1000,target:1,title:"Unelte pregătite",desc:"Ai un târnăcop de lemn în inventar",reward:12,rewardCount:8}
 ];
 let grid=Array(9).fill(-1), selected=-1, mode="creative", challengeIndex=0, challengeProgress=0;
 const key=()=> "ss_survival_challenges_"+(currentWorldId||"default");
 function el(id){return document.getElementById(id)}
 function getCount(type){return (PLAYER_INVENTORY||[]).filter(x=>x.type===type).reduce((n,x)=>n+x.count,0)}
 function setCount(type,amount){
  let left=amount;
  for(const item of PLAYER_INVENTORY||[]){
   if(item.type===type && left>0){const take=Math.min(item.count,left);item.count-=take;left-=take;if(item.count<=0){item.type=-1;item.count=0;}}
  }
  if(typeof renderInventory==="function")renderInventory();
  if(typeof renderFullInventory==="function" && el("square-inventory-overlay"))renderFullInventory();
  return left===0;
 }
 function add(type,count){return typeof addInventoryItem==="function" && addInventoryItem(type,count)}
 function saveChallenge(){try{localStorage.setItem(key(),JSON.stringify({index:challengeIndex,progress:challengeProgress}));}catch(e){}}
 function loadChallenge(){try{const d=JSON.parse(localStorage.getItem(key())||"{}");challengeIndex=Math.max(0,Number(d.index)||0)%challenges.length;challengeProgress=Math.max(0,Number(d.progress)||0);}catch(e){challengeIndex=0;challengeProgress=0;}}
 function updateChallenge(){
  const bar=el("ss-challenge-bar"); if(!bar)return;
  const c=challenges[challengeIndex]; if(!c)return;
  el("ss-challenge-title").textContent="🏆 Provocare: "+c.title;
  el("ss-challenge-desc").textContent=c.desc+" ("+Math.min(challengeProgress,c.target)+"/"+c.target+")";
  el("ss-challenge-progress").style.width=Math.min(100,challengeProgress/c.target*100)+"%";
 }
 function hasShelter(){
  if(typeof exportWorldData!=="function")return false;
  const data=exportWorldData(),edits=data&&Array.isArray(data.edits)?data.edits:[];
  const built=new Set(),coords=[];
  for(const entry of edits){
   if(!Array.isArray(entry)||entry.length<2||Number(entry[1])<0)continue;
   const p=String(entry[0]).split(",").map(Number);
   if(p.length!==3||!p.every(Number.isFinite))continue;
   const k=p.join(",");
   if(!built.has(k)){built.add(k);coords.push(p);}
  }
  if(built.size<8)return false;
  // Caută camere goale în interiorul construcției, fără un șablon fix:
  // forma, lățimea, lungimea și înălțimea pot fi diferite.
  let minX=Infinity,minY=Infinity,minZ=Infinity,maxX=-Infinity,maxY=-Infinity,maxZ=-Infinity;
  for(const [x,y,z] of coords){
   minX=Math.min(minX,x);minY=Math.min(minY,y);minZ=Math.min(minZ,z);
   maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);maxZ=Math.max(maxZ,z);
  }
  const sx=maxX-minX+1,sy=maxY-minY+1,sz=maxZ-minZ+1;
  const volume=sx*sy*sz;
  // Limită de siguranță ca verificarea să nu blocheze jocul pentru construcții uriașe.
  if(volume>250000)return false;
  const key=(x,y,z)=>x+","+y+","+z;
  const outside=new Set(),queue=[];
  const push=(x,y,z)=>{
   const k=key(x,y,z);
   if(x<minX||x>maxX||y<minY||y>maxY||z<minZ||z>maxZ||built.has(k)||outside.has(k))return;
   outside.add(k);queue.push([x,y,z]);
  };
  // Aerul care poate ajunge la marginea construcției este exterior.
  for(let x=minX;x<=maxX;x++)for(let y=minY;y<=maxY;y++){push(x,y,minZ);push(x,y,maxZ);}
  for(let x=minX;x<=maxX;x++)for(let z=minZ;z<=maxZ;z++){push(x,minY,z);push(x,maxY,z);}
  for(let y=minY;y<=maxY;y++)for(let z=minZ;z<=maxZ;z++){push(minX,y,z);push(maxX,y,z);}
  const dirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
  for(let i=0;i<queue.length;i++){
   const [x,y,z]=queue[i];
   for(const [dx,dy,dz] of dirs)push(x+dx,y+dy,z+dz);
  }
  // Orice buzunar de aer complet închis de blocurile construite este o cameră.
  const seen=new Set(outside);
  for(let x=minX+1;x<maxX;x++)for(let y=minY+1;y<maxY;y++)for(let z=minZ+1;z<maxZ;z++){
   const first=key(x,y,z);
   if(built.has(first)||seen.has(first))continue;
   const region=[[x,y,z]];seen.add(first);
   let hasHeight=false;
   for(let i=0;i<region.length;i++){
    const [cx,cy,cz]=region[i];
    for(const [dx,dy,dz] of dirs){
     const nx=cx+dx,ny=cy+dy,nz=cz+dz,nk=key(nx,ny,nz);
     if(nx<=minX||nx>=maxX||ny<=minY||ny>=maxY||nz<=minZ||nz>=maxZ||built.has(nk)||seen.has(nk))continue;
     seen.add(nk);region.push([nx,ny,nz]);
     if(ny!==y)hasHeight=true;
    }
   }
   if(region.length>=4&&(hasHeight||region.length>=6))return true;
  }
  return false;
 }
 function completeChallenge(c){
  add(c.reward,c.rewardCount);
  challengeIndex=(challengeIndex+1)%challenges.length;
  challengeProgress=0;
  const status=el("ss-crafting-status");
  if(status)status.textContent="Provocare completă! Recompensă: "+(typeof getBlockIcon==="function"?getBlockIcon(c.reward):"🧱")+" x"+c.rewardCount;
  else console.info("Square Stack: provocare completă - "+c.title);
  saveChallenge();
 }
 window.ssChallengeEvent=function(kind,type,amount){
  if(mode!=="survival")return;
  const c=challenges[challengeIndex];
  if(!c)return;
  if(c.kind==="inventory"){
   challengeProgress=Math.min(getCount(c.type),c.target);
   if(challengeProgress>=c.target)completeChallenge(c);
  }else if(c.kind==="shelter"&&kind==="place"){
   challengeProgress=hasShelter()?1:0;
   if(challengeProgress>=1)completeChallenge(c);
  }
  updateChallenge();
 };
 function findRecipe(){
  return recipes.find(r=>r.grid.every((v,i)=>v===grid[i]))||null;
 }
 function renderGrid(){
  const g=el("ss-crafting-grid"); if(!g)return;g.innerHTML="";
  grid.forEach((type,i)=>{
   const b=document.createElement("button");b.type="button";b.className="ss-craft-cell"+(type>=0?" filled":"");
   b.textContent=type<0?"＋":(ITEMS[type]?.icon||(typeof getBlockIcon==="function"?getBlockIcon(type):"🧱"));
   b.title=type<0?"Loc liber":(ITEMS[type]?.name||(typeof getBlockName==="function"?getBlockName(type):"Material"));
   b.onclick=()=>{if(selected<0){grid[i]=-1;}else{grid[i]=selected;}renderCrafting();};
   b.oncontextmenu=e=>{e.preventDefault();grid[i]=-1;renderCrafting();};
   g.appendChild(b);
  });
  const r=findRecipe();const out=el("ss-crafting-result");
  out.textContent=r?(ITEMS[r.out]?.icon||(typeof getBlockIcon==="function"?getBlockIcon(r.out):"🧱"))+" × "+r.count:"❔";
  el("ss-crafting-recipe").textContent=r?"Rețetă: "+r.name:"Așază materialele după o rețetă cunoscută.";
 }
 function renderItems(){
  const box=el("ss-crafting-items");if(!box)return;box.innerHTML="";
  (PLAYER_INVENTORY||[]).forEach((item,i)=>{
   if(!item||item.type<0||item.count<=0||item.type>=1000)return;
   const b=document.createElement("button");b.type="button";b.className="ss-craft-item"+(selected===item.type?" selected":"");
   const icon=ITEMS[item.type]?.icon||(typeof getBlockIcon==="function"?getBlockIcon(item.type):"🧱");
   const name=ITEMS[item.type]?.name||(typeof getBlockName==="function"?getBlockName(item.type):"Material");
   b.textContent=icon+" "+(item.count===Infinity?"∞":item.count);b.title=name;
   b.onclick=()=>{selected=item.type;el("ss-crafting-status").textContent="Selectat: "+name+". Alege un loc din grilă.";renderItems();};
   box.appendChild(b);
  });
 }
 function renderCrafting(){renderGrid();renderItems();}
 function openCrafting(){const p=el("ss-crafting-overlay");if(!p)return;grid=Array(9).fill(-1);selected=-1;el("ss-crafting-layout").style.display="grid";el("ss-crafting-book").style.display="none";renderCrafting();p.style.display="flex";}
 function closeCrafting(){const p=el("ss-crafting-overlay");if(p)p.style.display="none";}
 function itemName(type){return ITEMS[type]?.name||(typeof getBlockName==="function"?getBlockName(type):"Material "+type);}
 function itemIcon(type){return ITEMS[type]?.icon||(typeof getBlockIcon==="function"?getBlockIcon(type):"🧱");}
 function openBook(){
  const layout=el("ss-crafting-layout"),book=el("ss-crafting-book");
  if(!layout||!book)return;
  layout.style.display="none";book.style.display="block";renderBook();
 }
 function renderBook(){
  const book=el("ss-crafting-book");if(!book)return;book.innerHTML="";
  const heading=document.createElement("h3");heading.textContent="📖 Cartea de rețete";book.appendChild(heading);
  const intro=document.createElement("p");intro.textContent="Alege o rețetă pentru a vedea modelul în grila de crafting.";book.appendChild(intro);
  recipes.forEach((recipe,index)=>{
   const card=document.createElement("div");card.style.cssText="border:1px solid #64748b;border-radius:10px;padding:10px;margin:8px 0;background:rgba(30,41,59,.7)";
   const title=document.createElement("strong");title.textContent=recipe.name+" → "+itemIcon(recipe.out)+" "+itemName(recipe.out);card.appendChild(title);
   const materials=document.createElement("p");const counts={};recipe.grid.forEach(t=>{if(t>=0)counts[t]=(counts[t]||0)+1;});
   materials.textContent="Ingrediente: "+Object.entries(counts).map(([t,n])=>itemIcon(Number(t))+" "+itemName(Number(t))+" ×"+n).join(", ");card.appendChild(materials);
   const pattern=document.createElement("div");pattern.style.cssText="display:grid;grid-template-columns:repeat(3,30px);gap:3px;margin:8px 0";
   recipe.grid.forEach(t=>{const cell=document.createElement("span");cell.textContent=t<0?"·":itemIcon(t);cell.style.cssText="height:30px;display:grid;place-items:center;background:#0f172a;border-radius:4px";pattern.appendChild(cell);});
   card.appendChild(pattern);
   const choose=document.createElement("button");choose.type="button";choose.textContent="Folosește rețeta";choose.onclick=()=>{grid=recipe.grid.slice();selected=-1;el("ss-crafting-book").style.display="none";el("ss-crafting-layout").style.display="grid";renderCrafting();el("ss-crafting-status").textContent="Rețeta «"+recipe.name+"» este pregătită. Apasă Fabrică.";};card.appendChild(choose);
   book.appendChild(card);
  });
  const back=document.createElement("button");back.type="button";back.textContent="← Înapoi la crafting";back.onclick=()=>{book.style.display="none";el("ss-crafting-layout").style.display="grid";};book.appendChild(back);
 }
 function craft(){
  const r=findRecipe();if(!r){el("ss-crafting-status").textContent="Rețetă necunoscută.";return;}
  const need={};grid.forEach(t=>{if(t>=0)need[t]=(need[t]||0)+1;});
  for(const [t,n] of Object.entries(need)){if(getCount(Number(t))<n){el("ss-crafting-status").textContent="Nu ai suficiente materiale.";return;}}
  // Eliberăm mai întâi sloturile ingredientelor, apoi adăugăm produsul.
  // Dacă adăugarea eșuează, returnăm materialele consumate.
  for(const [t,n] of Object.entries(need))setCount(Number(t),n);
  if(!add(r.out,r.count)){
   for(const [t,n] of Object.entries(need))add(Number(t),n);
   renderCrafting();
   el("ss-crafting-status").textContent="Inventarul este plin. Eliberează un slot și încearcă din nou.";
   return;
  }
  grid=Array(9).fill(-1);selected=-1;renderCrafting();
  el("ss-crafting-status").textContent="Ai fabricat: "+r.name+"!";
  if(typeof ssChallengeEvent==="function")ssChallengeEvent("craft",r.out,r.count);
 }
 function createUI(){
  const screen=el("game-screen");if(!screen||el("ss-challenge-bar"))return;
  const bar=document.createElement("div");bar.id="ss-challenge-bar";bar.innerHTML='<div id="ss-challenge-title"></div><div id="ss-challenge-desc"></div><div id="ss-challenge-track"><div id="ss-challenge-progress"></div></div>';screen.appendChild(bar);
  const overlay=document.createElement("div");overlay.id="ss-crafting-overlay";
  overlay.innerHTML='<div id="ss-crafting-window"><div id="ss-crafting-head"><strong>🛠️ Crafting 3×3</strong><button id="ss-crafting-book-open" type="button">📖 Carte de rețete</button><button id="ss-crafting-close" type="button">✕</button></div><div id="ss-crafting-book" style="display:none;max-height:65vh;overflow:auto;text-align:left"></div><div id="ss-crafting-layout"><div><div id="ss-crafting-grid"></div><p id="ss-crafting-recipe">Așază materialele după o rețetă cunoscută.</p><div id="ss-crafting-result">❔</div><button id="ss-crafting-make" type="button">Fabrică</button><button id="ss-crafting-clear" type="button">Curăță</button></div><div><strong>Materiale disponibile</strong><p>Alege un material, apoi apasă un pătrat din grilă. Click dreapta șterge un pătrat.</p><div id="ss-crafting-items"></div></div></div><p id="ss-crafting-status"></p></div>';
  screen.appendChild(overlay);
  el("ss-crafting-close").onclick=closeCrafting;el("ss-crafting-book-open").onclick=openBook;el("ss-crafting-make").onclick=craft;
  el("ss-crafting-clear").onclick=()=>{grid=Array(9).fill(-1);renderCrafting();};
  overlay.addEventListener("click",e=>{if(e.target===overlay)closeCrafting();});
  const top=el("top-controls");if(top&&!el("ss-crafting-open")){const b=document.createElement("button");b.id="ss-crafting-open";b.type="button";b.textContent="🛠️ Craft";b.onclick=openCrafting;top.appendChild(b);}
 }
 window.ssSetModeUI=function(nextMode){
  mode=nextMode;createUI();
  const bar=el("ss-challenge-bar"),button=el("ss-crafting-open");
  if(bar)bar.style.display=mode==="survival"?"block":"none";
  if(button)button.style.display=mode==="survival"?"inline-flex":"none";
  if(mode==="survival"){loadChallenge();window.ssChallengeEvent("inventory");updateChallenge();}
  else closeCrafting();
 };
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",createUI);else createUI();
 window.SquareStackCrafting={open:openCrafting,close:closeCrafting,recipes:recipes};
})();
