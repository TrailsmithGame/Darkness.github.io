(()=>{
const canvas=document.getElementById("game"),ctx=canvas.getContext("2d");
const pos=document.getElementById("position"),state=document.getElementById("state");
const W=canvas.width,H=canvas.height,keys=new Set();
const player={x:W/2,y:H/2,size:24,speed:250};
let last=0,raf=0;
function draw(){
 ctx.fillStyle="#65756b";ctx.fillRect(0,0,W,H);
 // A flat field only: no grid, texture, lighting, or decorative objects.
 ctx.fillStyle="#dce9df";ctx.fillRect(Math.round(player.x-player.size/2),Math.round(player.y-player.size/2),player.size,player.size);
}
function frame(now){
 const dt=Math.min((now-last)/1000||0,.04);last=now;
 let dx=0,dy=0;
 if(keys.has("w")||keys.has("arrowup"))dy--;
 if(keys.has("s")||keys.has("arrowdown"))dy++;
 if(keys.has("a")||keys.has("arrowleft"))dx--;
 if(keys.has("d")||keys.has("arrowright"))dx++;
 if(dx&&dy){dx*=Math.SQRT1_2;dy*=Math.SQRT1_2}
 player.x=Math.max(player.size/2,Math.min(W-player.size/2,player.x+dx*player.speed*dt));
 player.y=Math.max(player.size/2,Math.min(H-player.size/2,player.y+dy*player.speed*dt));
 pos.textContent="X: "+Math.round(player.x)+" · Y: "+Math.round(player.y);
 state.textContent=dx||dy?"MOVING":"READY";
 draw();raf=requestAnimationFrame(frame);
}
window.addEventListener("keydown",e=>{const k=e.key.toLowerCase();if(["w","a","s","d","arrowup","arrowdown","arrowleft","arrowright"].includes(k)){e.preventDefault();keys.add(k)}});
window.addEventListener("keyup",e=>keys.delete(e.key.toLowerCase()));
window.addEventListener("blur",()=>keys.clear());
draw();last=performance.now();raf=requestAnimationFrame(frame);
})();