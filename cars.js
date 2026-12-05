/* SQUARE STACK - VEHICLES (integrat nativ) */
(() => {
  "use strict";
  if (!window.THREE || !window.SquareStackMods) {
    console.error("Square Stack Cars: lipsesc Three.js sau ModLoader.");
    return;
  }
  const THREE = window.THREE;
  const cars = [];
  let active = null, hud = null, prompt = null, speedLabel = null;
  const drive = { w:false, s:false, a:false, d:false, brake:false, hand:false };

  const mat = {
    body: new THREE.MeshStandardMaterial({color:0x1565d8,metalness:.62,roughness:.27}),
    glass: new THREE.MeshStandardMaterial({color:0x79c8e8,metalness:.25,roughness:.12,transparent:true,opacity:.72}),
    tire: new THREE.MeshStandardMaterial({color:0x15191e,roughness:.95}),
    rim: new THREE.MeshStandardMaterial({color:0xb8c4ce,metalness:.9,roughness:.2}),
    dark: new THREE.MeshStandardMaterial({color:0x20252b,metalness:.25,roughness:.6}),
    lamp: new THREE.MeshStandardMaterial({color:0xfff0b0,emissive:0xffd36a,emissiveIntensity:1.3}),
    tail: new THREE.MeshStandardMaterial({color:0xd71919,emissive:0x9c0000,emissiveIntensity:.8})
  };
  function box(parent, size, pos, material) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(size[0],size[1],size[2]),material);
    mesh.position.set(pos[0],pos[1],pos[2]);
    mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); return mesh;
  }
  function makeCar(x,z,heading,id) {
    const group = new THREE.Group();
    group.position.set(x,0,z); group.rotation.y = heading;
    const body = new THREE.Group(); group.add(body);
    box(body,[1.72,.58,3.15],[0,.72,0],mat.body);
    box(body,[1.48,.68,1.65],[0,1.28,.12],mat.body);
    box(body,[1.36,.48,.07],[0,1.35,-.72],mat.glass);
    box(body,[1.36,.45,.07],[0,1.35,.96],mat.glass);
    box(body,[.08,.42,.92],[-.72,1.34,.12],mat.glass);
    box(body,[.08,.42,.92],[.72,1.34,.12],mat.glass);
    box(body,[1.82,.16,.16],[0,.55,-1.62],mat.dark);
    box(body,[1.82,.16,.16],[0,.55,1.62],mat.dark);
    box(body,[.42,.16,.08],[-.53,.92,-1.59],mat.lamp);
    box(body,[.42,.16,.08],[.53,.92,-1.59],mat.lamp);
    box(body,[.38,.14,.08],[-.55,.9,1.59],mat.tail);
    box(body,[.38,.14,.08],[.55,.9,1.59],mat.tail);
    box(body,[.34,.09,.12],[0,1.68,.18],mat.dark);
    const wheels = [];
    for (const zWheel of [-1.02,1.02]) for (const side of [-1,1]) {
      const pivot = new THREE.Group();
      pivot.position.set(side*.88,.46,zWheel); body.add(pivot);
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(.43,.43,.28,20),mat.tire);
      tire.rotation.z = Math.PI/2; tire.castShadow = true; pivot.add(tire);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(.23,.23,.30,16),mat.rim);
      rim.rotation.z = Math.PI/2; pivot.add(rim);
      wheels.push({pivot,tire,front:zWheel<0});
    }
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(3.5,4.4),new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.18,depthWrite:false}));
    shadow.rotation.x=-Math.PI/2; shadow.position.y=.025; group.add(shadow);
    const car = {id:id || ("car-"+(cars.length+1)),group,body,wheels,speed:0,steer:0,heading,bob:0};
    group.traverse(o => { o.userData.squareCar = car; });
    scene.add(group); cars.push(car);
    const ground = typeof getTerrainHeight==="function" ? getTerrainHeight(Math.round(x),Math.round(z)) : 0;
    group.position.y = ground + .03;
    return car;
  }
  function makeHud() {
    if (hud) return;
    hud = document.createElement("div");
    hud.style.cssText = "position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:9999;padding:10px 16px;border-radius:14px;background:rgba(8,14,24,.9);border:1px solid #6fb7ff;color:white;font:700 13px Arial;display:none;pointer-events:none;text-align:center";
    hud.innerHTML = '<div style="color:#9bd3ff">SQUARE STACK • MAȘINĂ</div><div id="ss-car-speed" style="font-size:22px;margin:5px 0">0 km/h</div><div>WASD: condus · SHIFT: frână · SPACE: frână de mână · F: ieși</div>';
    document.body.appendChild(hud); speedLabel = hud.querySelector("#ss-car-speed");
    prompt = document.createElement("div");
    prompt.style.cssText = "position:fixed;left:50%;top:62%;transform:translate(-50%,-50%);z-index:9998;padding:10px 16px;border-radius:12px;background:#07111ddd;color:white;border:1px solid #7dc4ff;font:700 15px Arial;display:none;pointer-events:none";
    prompt.textContent = "Apasă F pentru a conduce";
    document.body.appendChild(prompt);
  }
  function nearestCar() {
    if (!player) return null;
    let best=null, distance=5.5;
    for (const car of cars) {
      const d=Math.hypot(player.x-car.group.position.x,player.z-car.group.position.z);
      if (d<distance) { distance=d; best=car; }
    }
    return best;
  }
  function enterExit() {
    if (!gameRunning) return;
    if (active) {
      const car=active;
      player.x=car.group.position.x+Math.cos(car.heading)*2.1;
      player.z=car.group.position.z-Math.sin(car.heading)*2.1;
      player.y=car.group.position.y+1.7; player.yaw=car.heading;
      player.velocityY=0; active=null; hud.style.display="none";
      if (typeof updateCamera==="function") updateCamera();
      return;
    }
    const car=nearestCar(); if (!car) return;
    active=car; car.speed=0;
    player.x=car.group.position.x; player.z=car.group.position.z;
    player.y=car.group.position.y+1.45; player.yaw=car.heading; player.pitch=0; player.velocityY=0;
    makeHud(); hud.style.display="block";
    if (typeof updateCamera==="function") updateCamera();
  }
  function keyDown(e) {
    if (!gameRunning) return;
    if (e.code==="KeyF" && !e.repeat) {
      if (active || nearestCar()) { e.preventDefault(); e.stopImmediatePropagation(); enterExit(); }
      return;
    }
    if (!active) return;
    const codes=["KeyW","KeyA","KeyS","KeyD","ArrowUp","ArrowDown","ArrowLeft","ArrowRight","ShiftLeft","ShiftRight","Space"];
    if (codes.includes(e.code)) { e.preventDefault(); e.stopImmediatePropagation(); }
    if (e.code==="KeyW"||e.code==="ArrowUp") drive.w=true;
    if (e.code==="KeyS"||e.code==="ArrowDown") drive.s=true;
    if (e.code==="KeyA"||e.code==="ArrowLeft") drive.a=true;
    if (e.code==="KeyD"||e.code==="ArrowRight") drive.d=true;
    if (e.code==="ShiftLeft"||e.code==="ShiftRight") drive.brake=true;
    if (e.code==="Space") drive.hand=true;
  }
  function keyUp(e) {
    if (e.code==="KeyW"||e.code==="ArrowUp") drive.w=false;
    if (e.code==="KeyS"||e.code==="ArrowDown") drive.s=false;
    if (e.code==="KeyA"||e.code==="ArrowLeft") drive.a=false;
    if (e.code==="KeyD"||e.code==="ArrowRight") drive.d=false;
    if (e.code==="ShiftLeft"||e.code==="ShiftRight") drive.brake=false;
    if (e.code==="Space") drive.hand=false;
  }
  window.addEventListener("keydown",keyDown,true);
  window.addEventListener("keyup",keyUp,true);
  window.addEventListener("blur",()=>{Object.keys(drive).forEach(k=>drive[k]=false);});
  let lastNetworkSend = 0;
  function applyNetworkState(data) {
    if (!data || typeof data.id !== "string") return;
    if (![data.x,data.y,data.z,data.heading,data.speed].every(Number.isFinite)) return;
    let car = cars.find(item => item.id === data.id);
    if (!car) car = makeCar(data.x, data.z, data.heading, data.id);
    car.group.position.set(data.x,data.y,data.z);
    car.heading = data.heading;
    car.group.rotation.y = data.heading;
    car.speed = data.speed;
  }
  function tick({delta}) {
    makeHud();
    if (!active) {
      const near=nearestCar();
      prompt.style.display=near?"block":"none";
      return;
    }
    const car=active, dt=Math.min(delta||0,.05);
    if (typeof keys!=="undefined") {
      keys.forward=keys.back=keys.left=keys.right=keys.sprint=false;
    }
    car.speed += ((drive.w?10:0) + (drive.s?-6:0)) * dt;
    car.speed *= drive.brake ? Math.max(0,1-9*dt) : Math.max(0,1-(drive.hand?3.8:1.0)*dt);
    car.speed=THREE.MathUtils.clamp(car.speed,-5,drive.hand?12:20);
    const steer=(drive.a?1:0)-(drive.d?1:0);
    car.steer += (steer*.55-car.steer)*(1-Math.exp(-8*dt));
    car.heading += car.steer*car.speed*.07*dt*Math.min(1,Math.abs(car.speed)/3);
    car.group.rotation.y=car.heading;
    car.group.position.x += -Math.sin(car.heading)*car.speed*dt;
    car.group.position.z += -Math.cos(car.heading)*car.speed*dt;
    const ground=typeof getTerrainHeight==="function"?getTerrainHeight(Math.round(car.group.position.x),Math.round(car.group.position.z)):0;
    car.bob += (Math.sin(performance.now()*.012)*Math.min(.025,Math.abs(car.speed)*.0015)-car.bob)*(1-Math.exp(-7*dt));
    car.group.position.y=ground+.03+car.bob;
    car.body.rotation.z += (-car.steer*.08-car.body.rotation.z)*(1-Math.exp(-5*dt));
    car.body.rotation.x += ((drive.w?-.025:drive.brake?.03:0)-car.body.rotation.x)*(1-Math.exp(-5*dt));
    for (const wheel of car.wheels) {
      wheel.tire.rotation.x += car.speed*dt*2.6;
      if (wheel.front) wheel.pivot.rotation.y=car.steer*.45;
    }
    player.x=car.group.position.x; player.z=car.group.position.z; player.y=car.group.position.y+1.45;
    player.yaw=car.heading; player.pitch=0; player.velocityY=0; player.grounded=true;
    if (typeof updateCamera==="function") updateCamera();
    if (typeof updateWorldChunks==="function") updateWorldChunks(player.x,player.z);
    speedLabel.textContent=Math.round(Math.abs(car.speed)*5.2)+" km/h";
    if (typeof mpActive !== "undefined" && mpActive &&
        typeof mpSocket !== "undefined" && mpSocket?.readyState === WebSocket.OPEN &&
        performance.now()-lastNetworkSend > 100) {
      lastNetworkSend = performance.now();
      mpSocket.send(JSON.stringify({
        type:"vehicle", id:car.id,
        x:car.group.position.x, y:car.group.position.y, z:car.group.position.z,
        heading:car.heading, speed:car.speed
      }));
    }
  }

  function recoverCar() {
    const target = active || nearestCar();
    if (!target) return false;
    if (active === target) { active = null; hud.style.display = "none"; }
    const index = cars.indexOf(target);
    if (index < 0) return false;
    scene.remove(target.group);
    cars.splice(index, 1);
    if (typeof addInventoryItem === "function") addInventoryItem(9001, 1);
    if (typeof updateCamera === "function") updateCamera();
    return true;
  }
  window.addEventListener("keydown", e => {
    if (e.code !== "KeyQ" || e.repeat || !gameRunning) return;
    if (active || nearestCar()) {
      e.preventDefault(); e.stopImmediatePropagation();
      recoverCar();
    }
  }, true);
  function placeFromInventory() {
    if (!gameRunning || active) return false;
    if (typeof useSelectedBlock==="function" && !useSelectedBlock()) return false;
    const x=player.x-Math.sin(player.yaw)*3.5;
    const z=player.z-Math.cos(player.yaw)*3.5;
    makeCar(x,z,player.yaw);
    return true;
  }
  window.SquareStackCars = { placeFromInventory, applyNetworkState };
  window.SquareStackMods.on("worldStart",()=>{
    cars.forEach(car=>scene.remove(car.group)); cars.length=0; active=null;
    makeCar(4,4,0,"car-main");
    makeCar(-5,4,Math.PI,"car-second");
    makeHud(); hud.style.display="none"; prompt.style.display="none";
    Object.keys(drive).forEach(k=>drive[k]=false);
  });
  window.SquareStackMods.on("tick",tick);
  console.log("Square Stack: mașinile sunt încărcate automat.");
})();
