(() => {
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  const launchBtn = document.getElementById("launchBtn");
  const navLaunch = document.getElementById("navLaunch");
  const gameSection = document.getElementById("gameSection");
  const closeBtn = document.getElementById("closeBtn");
  const restartBtn = document.getElementById("restartBtn");
  const overlay = document.getElementById("gameOverlay");
  const overlayTitle = document.getElementById("overlayTitle");
  const overlayText = document.getElementById("overlayText");
  const healthBar = document.getElementById("healthBar");
  const healthText = document.getElementById("healthText");
  const objectiveText = document.getElementById("objectiveText");
  const lightText = document.getElementById("lightText");
  const touchLight = document.getElementById("touchLight");

  const W = canvas.width, H = canvas.height;
  const walls = [
    {x:0,y:0,w:W,h:18},{x:0,y:H-18,w:W,h:18},{x:0,y:0,w:18,h:H},{x:W-18,y:0,w:18,h:H},
    {x:170,y:18,w:12,h:155},{x:170,y:225,w:12,h:155},
    {x:170,y:368,w:210,h:12},{x:275,y:18,w:12,h:120},
    {x:275,y:190,w:12,h:178},{x:275,y:190,w:175,h:12},
    {x:450,y:190,w:12,h:180},{x:450,y:358,w:225,h:12},
    {x:560,y:18,w:12,h:150},{x:560,y:235,w:12,h:135},
    {x:675,y:18,w:12,h:105},{x:675,y:175,w:12,h:183},
    {x:675,y:175,w:150,h:12},{x:825,y:175,w:12,h:190},
    {x:18,y:485,w:155,h:12},{x:235,y:485,w:190,h:12},
    {x:425,y:485,w:12,h:97},{x:425,y:485,w:180,h:12},
    {x:605,y:485,w:12,h:97},{x:740,y:385,w:12,h:115}
  ];
  const card = {x:780,y:90,r:11};
  const keys = new Set();
  const player = {x:82,y:80,r:10,speed:2.45,health:100,flashlight:true,hasCard:false,angle:0};
  let running = false, lastTime = 0, animationId = 0, elapsed = 0;
  const touch = {up:false,down:false,left:false,right:false};

  function reset() {
    player.x=82; player.y=80; player.health=100; player.flashlight=true;
    player.hasCard=false; player.angle=0; elapsed=0;
    overlay.hidden=true; updateHud();
  }
  function updateHud() {
    healthBar.style.width = Math.max(0,player.health)+"%";
    healthBar.style.background = player.health < 30 ? "#c77b70" : "#9bc7aa";
    healthText.textContent = Math.ceil(player.health)+"%";
    objectiveText.textContent = player.hasCard ? "КЛЮЧ-КАРТА НАЙДЕНА" : "НАЙТИ КЛЮЧ-КАРТУ";
    lightText.textContent = player.flashlight ? "ВКЛЮЧЁН" : "ВЫКЛЮЧЕН";
  }
  function circleRectCollision(x,y,r,rect) {
    const nx=Math.max(rect.x,Math.min(x,rect.x+rect.w));
    const ny=Math.max(rect.y,Math.min(y,rect.y+rect.h));
    return (x-nx)**2+(y-ny)**2 < r*r;
  }
  function blocked(x,y) {
    return walls.some(w=>circleRectCollision(x,y,player.r,w));
  }
  function move(dx,dy) {
    if (!blocked(player.x+dx,player.y)) player.x+=dx;
    if (!blocked(player.x,player.y+dy)) player.y+=dy;
  }
  function finish(won) {
    running=false;
    overlay.hidden=false;
    overlayTitle.textContent=won ? "КЛЮЧ-КАРТА НАЙДЕНА" : "СИГНАЛ ПОТЕРЯН";
    overlayText.textContent=won ? "Основная задача прототипа выполнена. Это только начало исследования." : "Здоровье закончилось. Попробуй ещё раз и исследуй комплекс внимательнее.";
    cancelAnimationFrame(animationId);
  }
  function drawWorld() {
    ctx.fillStyle="#0a1116"; ctx.fillRect(0,0,W,H);
    // Subtle floor grid
    ctx.strokeStyle="rgba(112,137,143,.055)"; ctx.lineWidth=1;
    for(let x=18;x<W;x+=32){ctx.beginPath();ctx.moveTo(x,18);ctx.lineTo(x,H-18);ctx.stroke();}
    for(let y=18;y<H;y+=32){ctx.beginPath();ctx.moveTo(18,y);ctx.lineTo(W-18,y);ctx.stroke();}
    // Room floor panels
    ctx.fillStyle="rgba(62,83,83,.08)";
    ctx.fillRect(28,28,130,135);ctx.fillRect(300,35,235,135);ctx.fillRect(700,28,225,130);
    ctx.fillRect(30,400,120,70);ctx.fillRect(470,390,185,80);
    // Walls
    for(const w of walls){
      ctx.fillStyle="#35444a";ctx.fillRect(w.x,w.y,w.w,w.h);
      ctx.fillStyle="rgba(177,205,197,.14)";
      if(w.w>w.h)ctx.fillRect(w.x,w.y,w.w,2);else ctx.fillRect(w.x,w.y,2,w.h);
      ctx.strokeStyle="rgba(0,0,0,.5)";ctx.strokeRect(w.x+.5,w.y+.5,w.w-1,w.h-1);
    }
    // Card glow
    if(!player.hasCard){
      const glow=ctx.createRadialGradient(card.x,card.y,2,card.x,card.y,38);
      glow.addColorStop(0,"rgba(145,222,188,.28)");glow.addColorStop(1,"rgba(145,222,188,0)");
      ctx.fillStyle=glow;ctx.beginPath();ctx.arc(card.x,card.y,38,0,Math.PI*2);ctx.fill();
      ctx.save();ctx.translate(card.x,card.y);ctx.rotate(-.22);
      ctx.fillStyle="#9bcfb4";ctx.fillRect(-9,-13,18,26);
      ctx.fillStyle="#263c37";ctx.fillRect(-5,-7,10,3);ctx.fillRect(-5,0,7,2);
      ctx.restore();
    }
    // Player
    ctx.save();ctx.translate(player.x,player.y);ctx.rotate(player.angle);
    ctx.fillStyle="#b9d6c7";ctx.beginPath();ctx.arc(0,0,player.r,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#30463e";ctx.beginPath();ctx.arc(2,-2,3,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle="#d8f0e2";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(12,0);ctx.stroke();
    ctx.restore();
  }
  function rayToWalls(angle, maxDistance) {
    const dx=Math.cos(angle), dy=Math.sin(angle);
    let nearest=maxDistance;
    for(const w of walls){
      const edges=[
        [w.x,w.y,w.x+w.w,w.y],[w.x+w.w,w.y,w.x+w.w,w.y+w.h],
        [w.x+w.w,w.y+w.h,w.x,w.y+w.h],[w.x,w.y+w.h,w.x,w.y]
      ];
      for(const [x1,y1,x2,y2] of edges){
        const sx=x2-x1, sy=y2-y1;
        const den=dx*sy-dy*sx;
        if(Math.abs(den)<1e-8)continue;
        const qx=x1-player.x, qy=y1-player.y;
        const t=(qx*sy-qy*sx)/den;
        const u=(qx*dy-qy*dx)/den;
        if(t>0 && u>=0 && u<=1 && t<nearest)nearest=t;
      }
    }
    return {x:player.x+dx*nearest,y:player.y+dy*nearest};
  }
  function drawLighting() {
    // Dark overlay. The flashlight's visibility fan is clipped by wall edges,
    // so the walls visibly block the beam and create simple 2D cast shadows.
    ctx.save();
    ctx.fillStyle="rgba(0,0,0,.91)";ctx.fillRect(0,0,W,H);
    ctx.globalCompositeOperation="destination-out";
    const ambient=ctx.createRadialGradient(player.x,player.y,8,player.x,player.y,player.flashlight?78:42);
    ambient.addColorStop(0,"rgba(0,0,0,.94)");ambient.addColorStop(1,"rgba(0,0,0,0)");
    ctx.fillStyle=ambient;ctx.beginPath();ctx.arc(player.x,player.y,player.flashlight?78:42,0,Math.PI*2);ctx.fill();
    if(player.flashlight){
      const reach=330, spread=.55, a=player.angle, eps=.0007;
      const angles=[a-spread,a+spread];
      // Cast extra rays just to either side of every wall corner in the cone.
      for(const w of walls){
        for(const [cx,cy] of [[w.x,w.y],[w.x+w.w,w.y],[w.x+w.w,w.y+w.h],[w.x,w.y+w.h]]){
          const ca=Math.atan2(cy-player.y,cx-player.x);
          let diff=Math.atan2(Math.sin(ca-a),Math.cos(ca-a));
          if(Math.abs(diff)<=spread+.02){angles.push(a+diff-eps,a+diff,a+diff+eps);}
        }
      }
      angles.sort((p,q)=>p-q);
      const points=angles.map(ang=>rayToWalls(ang,reach));
      const beam=ctx.createRadialGradient(player.x,player.y,12,player.x,player.y,reach);
      beam.addColorStop(0,"rgba(0,0,0,.98)");beam.addColorStop(.62,"rgba(0,0,0,.84)");beam.addColorStop(1,"rgba(0,0,0,.15)");
      ctx.fillStyle=beam;ctx.beginPath();ctx.moveTo(player.x,player.y);
      points.forEach(pt=>ctx.lineTo(pt.x,pt.y));ctx.closePath();ctx.fill();
    }
    ctx.restore();
    const spill=ctx.createRadialGradient(player.x,player.y,0,player.x,player.y,player.flashlight?105:50);
    spill.addColorStop(0,"rgba(183,214,190,.08)");spill.addColorStop(1,"rgba(183,214,190,0)");
    ctx.fillStyle=spill;ctx.beginPath();ctx.arc(player.x,player.y,player.flashlight?105:50,0,Math.PI*2);ctx.fill();
    const v=ctx.createRadialGradient(W/2,H/2,150,W/2,H/2,560);
    v.addColorStop(0,"rgba(0,0,0,0)");v.addColorStop(1,"rgba(0,0,0,.35)");
    ctx.fillStyle=v;ctx.fillRect(0,0,W,H);
  }
  function render() {
    drawWorld();
    drawLighting();
    // Player remains readable in darkness
    ctx.save();ctx.shadowColor="#b9e2ca";ctx.shadowBlur=player.flashlight?13:5;
    ctx.fillStyle="#d5e8dc";ctx.beginPath();ctx.arc(player.x,player.y,player.r,0,Math.PI*2);ctx.fill();ctx.restore();
  }
  function frame(time) {
    if(!running)return;
    const dt=Math.min((time-lastTime)/1000||0,0.05);lastTime=time;elapsed+=dt;
    let dx=0,dy=0;
    if(keys.has("w")||keys.has("arrowup")||touch.up)dy--;
    if(keys.has("s")||keys.has("arrowdown")||touch.down)dy++;
    if(keys.has("a")||keys.has("arrowleft")||touch.left)dx--;
    if(keys.has("d")||keys.has("arrowright")||touch.right)dx++;
    if(dx||dy){
      const len=Math.hypot(dx,dy);dx=dx/len*player.speed;dy=dy/len*player.speed;
      player.angle=Math.atan2(dy,dx);move(dx,dy);
    }
    // Prototype pressure: health slowly drains while exploring.
    player.health=Math.max(0,player.health-dt*0.42);
    if(!player.hasCard && Math.hypot(player.x-card.x,player.y-card.y)<25){
      player.hasCard=true;finish(true);
    } else if(player.health<=0){finish(false);}
    updateHud();render();
    if(running)animationId=requestAnimationFrame(frame);
  }
  function start() {
    reset();running=true;lastTime=performance.now();render();
    animationId=requestAnimationFrame(frame);
    gameSection.hidden=false;
    gameSection.scrollIntoView({behavior:"smooth",block:"start"});
  }
  launchBtn.addEventListener("click",start);
  navLaunch.addEventListener("click",e=>{e.preventDefault();start();});
  restartBtn.addEventListener("click",start);
  closeBtn.addEventListener("click",()=>{running=false;cancelAnimationFrame(animationId);gameSection.hidden=true;launchBtn.focus();});
  window.addEventListener("keydown",e=>{
    const k=e.key.toLowerCase();
    if(["arrowup","arrowdown","arrowleft","arrowright"," "].includes(k))e.preventDefault();
    if(k==="f"&&!e.repeat&&running){player.flashlight=!player.flashlight;updateHud();}
    if(k==="r"&&!e.repeat&&running)start();
    keys.add(k);
  });
  window.addEventListener("keyup",e=>keys.delete(e.key.toLowerCase()));
  window.addEventListener("blur",()=>keys.clear());
  touchLight.addEventListener("click",()=>{if(running){player.flashlight=!player.flashlight;updateHud();}});
  document.querySelectorAll("[data-dir]").forEach(btn=>{
    const dir=btn.dataset.dir;
    const down=e=>{e.preventDefault();touch[dir]=true;};
    const up=e=>{e.preventDefault();touch[dir]=false;};
    btn.addEventListener("pointerdown",down);
    ["pointerup","pointercancel","pointerleave"].forEach(ev=>btn.addEventListener(ev,up));
  });
  render();
})();