(() => {
  const canvas=document.getElementById("gameCanvas"),ctx=canvas.getContext("2d");
  const $=id=>document.getElementById(id);
  const launchBtn=$("launchBtn"),navLaunch=$("navLaunch"),gameSection=$("gameSection"),closeBtn=$("closeBtn"),restartBtn=$("restartBtn");
  const overlay=$("gameOverlay"),overlayTitle=$("overlayTitle"),overlayText=$("overlayText");
  const healthBar=$("healthBar"),healthText=$("healthText"),objectiveText=$("objectiveText"),lightText=$("lightText"),touchLight=$("touchLight");
  const W=canvas.width,H=canvas.height,T=32,COLS=30,ROWS=18;
  ctx.imageSmoothingEnabled=false;
  const keys=new Set(),touch={up:false,down:false,left:false,right:false};
  const player={x:96,y:96,r:10,speed:142,health:100,flashlight:true,angle:Math.PI/2,dir:"down",walk:0,moving:false,hasFuse:false,hasCard:false};
  let running=false,lastTime=0,raf=0,elapsed=0,powered=false,won=false,damageCooldown=0,interactHint="";
  const walls=[
    {x:0,y:0,w:W,h:18},{x:0,y:H-18,w:W,h:18},{x:0,y:0,w:18,h:H},{x:W-18,y:0,w:18,h:H},
    {x:320,y:18,w:14,h:155},{x:320,y:235,w:14,h:145},
    {x:320,y:380,w:190,h:14},{x:510,y:380,w:14,h:202},
    {x:510,y:18,w:14,h:125},{x:510,y:220,w:14,h:160},
    {x:510,y:220,w:210,h:14},{x:720,y:18,w:14,h:215},
    {x:720,y:300,w:14,h:282},{x:18,y:270,w:130,h:14},
    {x:220,y:270,w:100,h:14},{x:720,y:430,w:150,h:14}
  ];
  const furniture=[
    {x:65,y:165,w:94,h:48,type:"desk"},{x:190,y:55,w:54,h:92,type:"locker"},
    {x:365,y:65,w:92,h:42,type:"cabinet"},{x:560,y:65,w:110,h:48,type:"desk"},
    {x:555,y:275,w:82,h:52,type:"crate"},{x:625,y:315,w:54,h:54,type:"crate"},
    {x:70,y:430,w:105,h:52,type:"shelf"},{x:205,y:435,w:70,h:42,type:"cabinet"},
    {x:780,y:65,w:100,h:55,type:"desk"},{x:785,y:485,w:90,h:52,type:"generator"}
  ];
  const items={fuse:{x:265,y:205,r:12},card:{x:850,y:185,r:12}};
  const exit={x:900,y:535,w:42,h:44};
  const hazard={x:550,y:420,w:110,h:92};
  const lamps=[{x:265,y:80},{x:430,y:300},{x:820,y:350},{x:150,y:350}];
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  function circleRect(x,y,r,q){const nx=clamp(x,q.x,q.x+q.w),ny=clamp(y,q.y,q.y+q.h);return (x-nx)**2+(y-ny)**2<r*r;}
  function blocked(x,y){return walls.some(w=>circleRect(x,y,player.r,w))||furniture.some(o=>circleRect(x,y,player.r,o));}
  function move(dx,dy){if(!blocked(player.x+dx,player.y))player.x+=dx;if(!blocked(player.x,player.y+dy))player.y+=dy;}
  function reset(){
    Object.assign(player,{x:96,y:96,health:100,flashlight:true,angle:Math.PI/2,dir:"down",walk:0,moving:false,hasFuse:false,hasCard:false});
    powered=false;won=false;elapsed=0;damageCooldown=0;overlay.hidden=true;updateHud();
  }
  function updateHud(){
    healthBar.style.width=player.health+"%";healthBar.style.background=player.health<30?"#c77b70":"#9bc7aa";
    healthText.textContent=Math.ceil(player.health)+"%";
    objectiveText.textContent=!player.hasFuse?"НАЙТИ ПРЕДОХРАНИТЕЛЬ":!powered?"ЗАПУСТИТЬ ГЕНЕРАТОР":!player.hasCard?"НАЙТИ КЛЮЧ-КАРТУ":"ДОБРАТЬСЯ ДО ВЫХОДА";
    lightText.textContent=player.flashlight?"ВКЛЮЧЁН":"ВЫКЛЮЧЕН";
  }
  function finish(success){
    running=false;won=success;overlay.hidden=false;
    overlayTitle.textContent=success?"СЕКТОР ЗАЧИЩЕН":"СИГНАЛ ПОТЕРЯН";
    overlayText.textContent=success?"Питание восстановлено, ключ-карта найдена. Выход открыт. Это конец первой тестовой локации.":"Состояние критическое. Аварийная зона оказалась слишком опасной. Попробуй ещё раз.";
    cancelAnimationFrame(raf);
  }
  function interact(){
    if(!running)return;
    const near=(o,r=42)=>Math.hypot(player.x-o.x,player.y-o.y)<r;
    if(near(items.fuse)&&!player.hasFuse){player.hasFuse=true;items.fuse.taken=true;updateHud();return;}
    const gen={x:830,y:510};
    if(near(gen,82)&&player.hasFuse&&!powered){powered=true;updateHud();return;}
    if(near(items.card)&&powered&&!player.hasCard){player.hasCard=true;items.card.taken=true;updateHud();return;}
    if(near({x:900,y:535},65)&&player.hasCard&&powered){finish(true);return;}
  }
  function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));}
  function tileFloor(){
    rect(0,0,W,H,"#182124");
    for(let y=18;y<H-18;y+=32)for(let x=18;x<W-18;x+=32){
      const n=((x*7+y*13)%5);
      rect(x,y,31,31,n===0?"#202a2b":"#1d2729");
      rect(x+2,y+2,27,1,"#263234");
      if((x+y)%7===0)rect(x+7,y+18,2,2,"#303b39");
    }
    // floor markings and room identity
    rect(26,26,282,232,"#202b2c");rect(27,27,280,230,"#202b2c");
    rect(340,28,162,340,"#1d282a");rect(530,28,180,180,"#202a2b");
    rect(530,240,180,138,"#1a2527");rect(28,290,280,280,"#1c2729");
    rect(730,28,212,552,"#1b2628");
    ctx.font="10px monospace";ctx.fillStyle="#60716b";ctx.fillText("ENTRANCE / A",40,48);ctx.fillText("STORAGE / B",345,48);ctx.fillText("POWER / C",535,48);ctx.fillText("EXIT / D",740,48);
    for(const x of [50,82,114,146,178,210,242,274,354,386,418,450,482,544,576,608,640,672,744,776,808,840,872,904]){rect(x,18,1,5,"#64716b");rect(x,H-23,1,5,"#64716b");}
  }
  function drawWalls(){
    for(const w of walls){rect(w.x,w.y,w.w,w.h,"#65716a");rect(w.x+2,w.y+2,w.w-4,w.h-4,"#354342");rect(w.x+2,w.y+2,w.w-4,3,"#89958a");}
  }
  function drawFurniture(o){
    const {x,y,w,h,type}=o;
    const palette={desk:["#5b4b3c","#92765a"],locker:["#46575a","#81908a"],cabinet:["#4a5148","#7c8775"],crate:["#624b36","#9a7951"],shelf:["#4b5048","#777e6c"],generator:["#354a49","#7e9a84"]}[type]||["#4b5048","#777e6c"];
    rect(x+3,y+5,w,h,"#101719");rect(x,y,w,h,palette[0]);rect(x+3,y+3,w-6,4,palette[1]);
    rect(x+4,y+h-7,w-8,4,"#26302e");
    if(type==="desk"){rect(x+9,y+10,w-18,h-19,"#6f5b47");rect(x+w*.55,y+13,13,8,"#a4a28a");}
    if(type==="locker"){for(let yy=y+13;yy<y+h-7;yy+=20){rect(x+8,yy,w-16,2,"#263538");rect(x+w-13,yy+5,3,4,"#b2b18b");}}
    if(type==="crate"){ctx.strokeStyle="#b18a5c";ctx.lineWidth=3;ctx.strokeRect(x+5,y+7,w-10,h-14);ctx.beginPath();ctx.moveTo(x+7,y+8);ctx.lineTo(x+w-7,y+h-7);ctx.moveTo(x+w-7,y+8);ctx.lineTo(x+7,y+h-7);ctx.stroke();}
    if(type==="generator"){rect(x+10,y+13,w-20,h-25,"#263a39");for(let xx=x+16;xx<x+w-15;xx+=10)rect(xx,y+19,4,h-37,"#8aa28c");rect(x+w-22,y+12,8,5,powered?"#9be6a6":"#a55b4f");}
  }
  function drawPlayer(){
    // Hand-authored pixel sprite, four facings, with alternating walk frames.
    const x=Math.round(player.x),y=Math.round(player.y),step=player.moving?(Math.floor(player.walk*9)%2):0;
    ctx.save();ctx.translate(x,y);
    const body="#526d62",dark="#263b36",skin="#c49a78",hair="#302e2a",pack="#765b43";
    rect(-7,5,14,10,dark);rect(-6,4,12,9,body);rect(-5,12,4,5,step?"#293c36":"#394b40");rect(2,12,4,5,step?"#394b40":"#293c36");
    rect(-8,6,3,7,skin);rect(5,6,3,7,skin);rect(-5,-6,10,10,skin);rect(-6,-8,12,5,hair);rect(-5,-3,10,2,hair);
    rect(-9,3,4,8,pack);
    if(player.dir==="up"){rect(-5,-7,10,4,hair);rect(-4,-3,8,3,skin);rect(-7,5,14,9,body);}
    if(player.dir==="left"){rect(-6,-4,3,2,dark);rect(-9,6,4,8,skin);}
    if(player.dir==="right"){rect(3,-4,3,2,dark);rect(5,6,4,8,skin);}
    ctx.restore();
  }
  function drawItem(x,y,color,label){
    const pulse=.7+Math.sin(elapsed*4)*.2;ctx.save();ctx.globalAlpha=pulse;
    const g=ctx.createRadialGradient(x,y,2,x,y,32);g.addColorStop(0,color+"88");g.addColorStop(1,color+"00");ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,32,0,Math.PI*2);ctx.fill();
    rect(x-7,y-9,14,18,color);rect(x-4,y-5,8,3,"#23302a");ctx.restore();
  }
  function drawWorld(){
    tileFloor();
    // wall geometry and furniture
    drawWalls();furniture.forEach(drawFurniture);
    // hazard: exposed electrical floor, pulsing when power is restored
    rect(hazard.x,hazard.y,hazard.w,hazard.h,"#263638");
    ctx.strokeStyle="#71827b";ctx.lineWidth=2;ctx.setLineDash([8,7]);ctx.strokeRect(hazard.x+3,hazard.y+3,hazard.w-6,hazard.h-6);ctx.setLineDash([]);
    const live=powered&&Math.sin(elapsed*5)>-.35;
    for(let i=0;i<5;i++){const xx=hazard.x+12+i*20;rect(xx,hazard.y+12,3,3,live?"#e7d47a":"#71847c");}
    if(live){ctx.strokeStyle="#d6e78d";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(570,440);ctx.lineTo(590,460);ctx.lineTo(580,476);ctx.lineTo(620,490);ctx.stroke();}
    if(!items.fuse.taken)drawItem(items.fuse.x,items.fuse.y,"#e0c77e","FUSE");
    if(powered&&!items.card.taken)drawItem(items.card.x,items.card.y,"#9ed8b6","CARD");
    // exit door
    rect(exit.x,exit.y,exit.w,exit.h,powered&&player.hasCard?"#71927b":"#465452");rect(exit.x+5,exit.y+5,exit.w-10,exit.h-10,"#253331");rect(exit.x+30,exit.y+20,4,5,"#d4c68b");
    lamps.forEach((l,i)=>{const on=powered||Math.sin(elapsed*(2.2+i*.4)+i)>-.35;rect(l.x-10,l.y-3,20,6,on?"#d9e7b9":"#4a5550");});
  }
  // Draw darkness on a separate layer. Clearing the main canvas would erase the world itself.
  const lightCanvas=document.createElement("canvas");
  lightCanvas.width=W;lightCanvas.height=H;
  const lctx=lightCanvas.getContext("2d");
  function drawLighting(){
    lctx.clearRect(0,0,W,H);
    lctx.globalCompositeOperation="source-over";
    lctx.fillStyle="rgba(3,8,10,.42)";
    lctx.fillRect(0,0,W,H);
    lctx.globalCompositeOperation="destination-out";
    const ambient=lctx.createRadialGradient(player.x,player.y,4,player.x,player.y,player.flashlight?158:78);
    ambient.addColorStop(0,"rgba(0,0,0,.98)");
    ambient.addColorStop(.55,"rgba(0,0,0,.88)");
    ambient.addColorStop(1,"rgba(0,0,0,0)");
    lctx.fillStyle=ambient;lctx.beginPath();lctx.arc(player.x,player.y,player.flashlight?158:78,0,Math.PI*2);lctx.fill();
    if(player.flashlight){
      const reach=430,a=player.angle,spread=1.02;
      const beam=lctx.createRadialGradient(player.x,player.y,8,player.x,player.y,reach);
      beam.addColorStop(0,"rgba(0,0,0,1)");
      beam.addColorStop(.68,"rgba(0,0,0,.96)");
      beam.addColorStop(1,"rgba(0,0,0,0)");
      lctx.fillStyle=beam;lctx.beginPath();lctx.moveTo(player.x,player.y);
      lctx.arc(player.x,player.y,reach,a-spread,a+spread);lctx.closePath();lctx.fill();
    }
    // Nearby working lamps add soft pools of light, even when the flashlight is off.
    for(let i=0;i<lamps.length;i++){
      const lamp=lamps[i],on=powered||Math.sin(elapsed*(2.2+i*.4)+i)>-.35;
      if(on){
        const glow=lctx.createRadialGradient(lamp.x,lamp.y,2,lamp.x,lamp.y,95);
        glow.addColorStop(0,"rgba(0,0,0,.92)");glow.addColorStop(1,"rgba(0,0,0,0)");
        lctx.fillStyle=glow;lctx.beginPath();lctx.arc(lamp.x,lamp.y,95,0,Math.PI*2);lctx.fill();
      }
    }
    lctx.globalCompositeOperation="source-over";
    ctx.drawImage(lightCanvas,0,0);
    // Keep the player readable above the darkness layer.
    drawPlayer();
  }
  function prompt(){
    const near=(o,r=48)=>Math.hypot(player.x-o.x,player.y-o.y)<r;
    let text="";
    if(near(items.fuse)&&!player.hasFuse)text="E — ВЗЯТЬ ПРЕДОХРАНИТЕЛЬ";
    else if(near({x:830,y:510})&&player.hasFuse&&!powered)text="E — УСТАНОВИТЬ ПРЕДОХРАНИТЕЛЬ";
    else if(near(items.card)&&powered&&!player.hasCard)text="E — ВЗЯТЬ КЛЮЧ-КАРТУ";
    else if(near({x:900,y:535},65)&&powered&&player.hasCard)text="E — ОТКРЫТЬ ВЫХОД";
    if(text!==interactHint){interactHint=text;}
    if(text){ctx.font="12px monospace";const width=ctx.measureText(text).width+20;rect(player.x-width/2,player.y-45,width,24,"#0c1515");ctx.strokeStyle="#9cb8a2";ctx.strokeRect(player.x-width/2,player.y-45,width,24);ctx.fillStyle="#dce9df";ctx.fillText(text,player.x-width/2+10,player.y-29);}
  }
  function render(){ctx.imageSmoothingEnabled=false;drawWorld();drawLighting();prompt();if(powered){const pulse=.5+Math.sin(elapsed*6)*.15;ctx.fillStyle="rgba(183,220,175,"+pulse+")";ctx.fillRect(18,18,5,5);}}
  function frame(t){
    if(!running)return;const dt=Math.min((t-lastTime)/1000||0,.04);lastTime=t;elapsed+=dt;damageCooldown=Math.max(0,damageCooldown-dt);
    let dx=0,dy=0;if(keys.has("w")||keys.has("arrowup")||touch.up)dy--;if(keys.has("s")||keys.has("arrowdown")||touch.down)dy++;if(keys.has("a")||keys.has("arrowleft")||touch.left)dx--;if(keys.has("d")||keys.has("arrowright")||touch.right)dx++;
    player.moving=!!(dx||dy);if(player.moving){const len=Math.hypot(dx,dy);dx=dx/len*player.speed*dt;dy=dy/len*player.speed*dt;player.angle=Math.atan2(dy,dx);if(Math.abs(dx)>Math.abs(dy))player.dir=dx>0?"right":"left";else player.dir=dy>0?"down":"up";player.walk+=dt;move(dx,dy);}
    if(powered&&Math.sin(elapsed*5)>-.35&&circleRect(player.x,player.y,player.r,hazard)&&damageCooldown<=0){player.health=Math.max(0,player.health-12);damageCooldown=.8;}
    if(player.health<=0){finish(false);}
    updateHud();render();if(running)raf=requestAnimationFrame(frame);
  }
  function start(){reset();running=true;lastTime=performance.now();gameSection.hidden=false;render();raf=requestAnimationFrame(frame);gameSection.scrollIntoView({behavior:"smooth",block:"start"});}
  launchBtn.addEventListener("click",start);navLaunch.addEventListener("click",e=>{e.preventDefault();start();});restartBtn.addEventListener("click",start);
  closeBtn.addEventListener("click",()=>{running=false;cancelAnimationFrame(raf);gameSection.hidden=true;launchBtn.focus();});
  window.addEventListener("keydown",e=>{const k=e.key.toLowerCase();if(["arrowup","arrowdown","arrowleft","arrowright"," "].includes(k))e.preventDefault();if(k==="f"&&!e.repeat&&running){player.flashlight=!player.flashlight;updateHud();}if(k==="e"&&!e.repeat)interact();if(k==="r"&&!e.repeat&&running)start();keys.add(k);});
  window.addEventListener("keyup",e=>keys.delete(e.key.toLowerCase()));window.addEventListener("blur",()=>keys.clear());
  touchLight.addEventListener("click",()=>{if(running){player.flashlight=!player.flashlight;updateHud();}});
  // Robust touch controls: capture the pointer so movement remains active while a finger drifts.
  document.querySelectorAll("[data-dir]").forEach(btn=>{
    const d=btn.dataset.dir;
    const down=e=>{e.preventDefault();touch[d]=true;try{btn.setPointerCapture(e.pointerId);}catch(_){}};
    const up=e=>{e.preventDefault();touch[d]=false;};
    btn.addEventListener("pointerdown",down);
    btn.addEventListener("pointerup",up);
    btn.addEventListener("pointercancel",up);
    btn.addEventListener("lostpointercapture",()=>{touch[d]=false;});
    btn.addEventListener("contextmenu",e=>e.preventDefault());
  });
  window.addEventListener("pointerup",()=>{for(const d in touch)touch[d]=false;});
  window.addEventListener("blur",()=>{for(const d in touch)touch[d]=false;});
  // Add an interaction button for phones without changing the page structure.
  const touchControls=document.querySelector(".touch-controls");
  if(touchControls&&!$("touchInteract")){const b=document.createElement("button");b.id="touchInteract";b.className="touch-light";b.textContent="ДЕЙСТВИЕ";b.addEventListener("click",interact);touchControls.appendChild(b);}
  updateHud();render();
})();