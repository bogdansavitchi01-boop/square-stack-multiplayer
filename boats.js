/* SQUARE STACK - BĂRCI */
(() => {
  "use strict";
  if (!window.THREE || !window.SquareStackMods) {
    console.error("Square Stack Boats: lipsesc Three.js sau ModLoader.");
    return;
  }
  const T = THREE, boats = [];
  let active = null, hud = null, prompt = null, speedLabel = null;
  const keys = { w:false, s:false, a:false, d:false, brake:false };
  const wood = new T.MeshStandardMaterial({color:0x95602d,roughness:.85});
  const trim = new T.MeshStandardMaterial({color:0x57391f,roughness:.9});
  function part(g,size,pos,mat) {
    const m=new T.Mesh(new T.BoxGeometry(...size),mat);
    m.position.set(...pos); m.castShadow=true; m.receiveShadow=true; g.add(m);
  }
  function makeBoat(x,z,heading) {
    const g=new T.Group(); g.rotation.y=heading;
    part(g,[1.35,.28,2.4],[0,0,0],wood);
    part(g,[1.45,.25,.16],[0,.13,-1.1],trim);
    part(g,[1.45,.25,.16],[0,.13,1.1],trim);
    part(g,[.15,.35,2.1],[-.62,.12,0],wood);
    part(g,[.15,.35,2.1],[.62,.12,0],wood);
    part(g,[.65,.12,.48],[0,.22,.1],trim);
    const b={group:g,heading,speed:0,steer:0};
    g.position.set(x,getWaterSurfaceY(x,z)-.24,z); g.userData.squareBoat=b;
    g.traverse(o=>o.userData.squareBoat=b); scene.add(g); boats.push(b); return b;
  }
  function makeHud() {
    if(hud)return;
    hud=document.createElement("div");
    hud.style.cssText="position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:9999;padding:10px 16px;border-radius:14px;background:rgba(5,24,38,.92);border:1px solid #69c9ed;color:white;font:700 13px Arial;display:none;pointer-events:none;text-align:center";
    hud.innerHTML='<div style="color:#9be5ff">SQUARE STACK • BARCĂ</div><div id="ss-boat-speed" style="font-size:22px;margin:5px 0">0 km/h</div><div>WASD: vâslește · SHIFT: frână · F: coboară</div>';
    document.body.appendChild(hud); speedLabel=hud.querySelector("#ss-boat-speed");
    prompt=document.createElement("div");
    prompt.style.cssText="position:fixed;left:50%;top:62%;transform:translate(-50%,-50%);z-index:9998;padding:10px 16px;border-radius:12px;background:#07111ddd;color:white;border:1px solid #7dc4ff;font:700 15px Arial;display:none;pointer-events:none";
    prompt.textContent="Apasă F pentru a urca în barcă"; document.body.appendChild(prompt);
  }
  function nearest() {
    let best=null,distance=5.5;
    for(const b of boats){const d=Math.hypot(player.x-b.group.position.x,player.z-b.group.position.z);if(d<distance){distance=d;best=b;}}
    return best;
  }
  function enterExit() {
    if(active){const b=active;player.x=b.group.position.x+Math.cos(b.heading)*1.8;player.z=b.group.position.z-Math.sin(b.heading)*1.8;player.y=getWaterSurfaceY(b.group.position.x,b.group.position.z)+PLAYER_HEIGHT;player.yaw=b.heading;player.velocityY=0;active=null;hud.style.display="none";updateCamera();return;}
    const b=nearest();if(!b)return;active=b;b.speed=0;player.x=b.group.position.x;player.z=b.group.position.z;player.y=getWaterSurfaceY(b.group.position.x,b.group.position.z)+1.1;player.yaw=b.heading;player.pitch=0;player.velocityY=0;makeHud();hud.style.display="block";updateCamera();
  }
  window.addEventListener("keydown",e=>{
    if(!gameRunning)return;
    if(e.code==="KeyF"&&!e.repeat&&(active||nearest())){e.preventDefault();e.stopImmediatePropagation();enterExit();return;}
    if(!active)return;
    const map={KeyW:"w",ArrowUp:"w",KeyS:"s",ArrowDown:"s",KeyA:"a",ArrowLeft:"a",KeyD:"d",ArrowRight:"d",ShiftLeft:"brake",ShiftRight:"brake"};
    if(map[e.code]){e.preventDefault();e.stopImmediatePropagation();keys[map[e.code]]=true;}
  },true);
  window.addEventListener("keyup",e=>{const map={KeyW:"w",ArrowUp:"w",KeyS:"s",ArrowDown:"s",KeyA:"a",ArrowLeft:"a",KeyD:"d",ArrowRight:"d",ShiftLeft:"brake",ShiftRight:"brake"};if(map[e.code])keys[map[e.code]]=false;});
  window.addEventListener("blur",()=>Object.keys(keys).forEach(k=>keys[k]=false));

  function recoverBoat() {
    const target = active || nearest();
    if (!target) return false;
    if (active === target) { active = null; hud.style.display = "none"; }
    const index = boats.indexOf(target);
    if (index < 0) return false;
    scene.remove(target.group);
    boats.splice(index, 1);
    if (typeof addInventoryItem === "function") addInventoryItem(9004, 1);
    updateCamera();
    return true;
  }
  window.addEventListener("keydown", e => {
    if (e.code !== "KeyQ" || e.repeat || !gameRunning) return;
    if (active || nearest()) {
      e.preventDefault(); e.stopImmediatePropagation();
      recoverBoat();
    }
  }, true);
  function placeFromInventory() {
    if(!gameRunning||active)return false;
    const tx=player.x-Math.sin(player.yaw)*3.5,tz=player.z-Math.cos(player.yaw)*3.5;
    let spot=null,best=5;
    for(let dx=-4;dx<=4;dx++)for(let dz=-4;dz<=4;dz++){const x=Math.floor(tx)+dx,z=Math.floor(tz)+dz;if(!isWaterAt(x,z))continue;const d=Math.hypot(x-tx,z-tz);if(d<best){best=d;spot={x,z};}}
    if(!spot){console.info("Pune barca pe apă.");return false;}
    if(!useSelectedBlock())return false;
    makeBoat(spot.x,spot.z,player.yaw);return true;
  }
  function tick({delta}) {
    makeHud();
    if(!active){prompt.style.display=nearest()?"block":"none";return;}
    const b=active,dt=Math.min(delta||0,.05);
    if(typeof window.keys!=="undefined")window.keys.forward=window.keys.back=window.keys.left=window.keys.right=window.keys.sprint=false;
    b.speed+=((keys.w?5.5:0)+(keys.s?-3.5:0))*dt;
    b.speed*=keys.brake?Math.max(0,1-8*dt):Math.max(0,1-1.25*dt);
    b.speed=T.MathUtils.clamp(b.speed,-3,8);
    const steer=(keys.a?1:0)-(keys.d?1:0);b.steer+=(steer*.8-b.steer)*(1-Math.exp(-5*dt));
    const heading=b.heading+b.steer*b.speed*.055*dt;
    const nx=b.group.position.x-Math.sin(heading)*b.speed*dt,nz=b.group.position.z-Math.cos(heading)*b.speed*dt;
    if(isWaterAt(Math.floor(nx),Math.floor(nz))){b.heading=heading;b.group.position.x=nx;b.group.position.z=nz;}else b.speed*=.25;
    b.group.rotation.y=b.heading;b.group.position.y=getWaterSurfaceY(b.group.position.x,b.group.position.z)-.24+Math.sin(performance.now()*.002+b.group.position.x)*.025;
    player.x=b.group.position.x;player.z=b.group.position.z;player.y=getWaterSurfaceY(b.group.position.x,b.group.position.z)+1.1;player.yaw=b.heading;player.pitch=0;player.velocityY=0;player.grounded=true;
    updateCamera();updateWorldChunks(player.x,player.z);speedLabel.textContent=Math.round(Math.abs(b.speed)*4.2)+" km/h";
  }
  window.SquareStackBoats={placeFromInventory};
  window.SquareStackMods.on("worldStart",()=>{boats.forEach(b=>scene.remove(b.group));boats.length=0;active=null;makeHud();hud.style.display="none";prompt.style.display="none";Object.keys(keys).forEach(k=>keys[k]=false);});
  window.SquareStackMods.on("tick",tick);
  console.log("Square Stack: sistemul de bărci este încărcat!");
})();