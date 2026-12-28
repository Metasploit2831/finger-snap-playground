import { createCardWave } from './card-wave.js';
const $ = s => document.querySelector(s);
const checkIcon = '<svg viewBox="0 0 16 16"><path d="m3 8 3 3 7-7"/></svg>';
const icons = [ '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>', '<path d="m13 2-8 12h7l-1 8 8-12h-7l1-8Z"/>', '<path d="M20 15A8 8 0 0 1 9 4a8.5 8.5 0 1 0 11 11Z"/>' ];
const plans = [
 [['Review design feedback',10,true],['Sync with the product team',30,true],['Update the landing page',45,false],['Send the final files',15,true],['Plan for next sprint',15,false]],
 [['Set intentions for the day',10,false],['Explore a few new ideas',25,false],['Bring the next concept to life',45,false],['Catch up with the team',20,false],['Make a little time for you',30,false]],
 [['A slow start & a good coffee',15,false],['Review the week so far',20,false],['Make something meaningful',60,false],['Share work in progress',15,false],['Write down tomorrow’s ideas',10,false]]
];
let day = new Date(2026,11,28), dayIndex = 0, tasks = structuredClone(plans[0]), busy = false, muted = false;
const labels=['MORNING','AFTERNOON','EVENING'];
function letters(text){return [...text].map(c=>c===' '?' ':`<span class="letter" data-wave>${c}</span>`).join('');}
function render({animateProgress=false}={}){
 $('#date').textContent=day.toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'});
 $('#tasks').innerHTML = [[0,1],[2,3],[4]].map((ids,g)=>`<section class="task-section"><div class="section-heading"><svg viewBox="0 0 24 24" data-wave>${icons[g]}</svg><span data-wave>${labels[g]}</span><span class="section-count" data-wave>${ids.every(i=>tasks[i][2])?ids.length+' done':ids.filter(i=>!tasks[i][2]).length+' left'}</span></div>${ids.map(i=>`<div class="task-row ${tasks[i][2]?'done':''}"><button class="checkbox" data-task="${i}" data-wave aria-label="${tasks[i][2]?'Mark incomplete':'Complete'}: ${tasks[i][0]}" aria-pressed="${tasks[i][2]}">${checkIcon}</button><span class="task-text" aria-label="${tasks[i][0]}"><span aria-hidden="true">${letters(tasks[i][0])}</span></span><span class="task-time" data-wave>${tasks[i][1]} min</span></div>`).join('')}</section>`).join('');
 updateProgress(false,{animate:animateProgress});
}
function paintProgress(fraction,{animate=false}={}){
 const value=Math.max(0,Math.min(1,fraction)),n=Math.round(value*5);
 const bar=$('#progress');
 // Canvas-driven fills and day changes already have their own animation.
 // Commit those values directly so revealing the DOM cannot replay a fill.
 bar.style.transition=animate?'':'none';
 bar.style.width=`${value*100}%`;
 $('#count').innerHTML=checkIcon+`${n} of 5 done`;
 $('.progress-track').setAttribute('aria-valuenow',n);
 $('#percent').textContent=Math.round(value*100)+'%';
}
function updateProgress(complete=false,options={animate:true}){
 paintProgress((complete?5:tasks.filter(t=>t[2]).length)/5,options);
}
$('#tasks').addEventListener('click',e=>{const b=e.target.closest('[data-task]');if(!b||busy)return;tasks[b.dataset.task][2]=!tasks[b.dataset.task][2];render({animateProgress:true});});
let audioContext, audioBuffer;
async function prepareSound(){try{audioContext ||= new (window.AudioContext||window.webkitAudioContext)();await audioContext.resume();if(!audioBuffer){const r=await fetch(new URL('./public/assets/snap.wav',import.meta.url));audioBuffer=await audioContext.decodeAudioData(await r.arrayBuffer());}}catch(e){console.warn('Sound unavailable',e);}}
function playSound(){if(muted||!audioBuffer)return;const source=audioContext.createBufferSource();source.buffer=audioBuffer;const gain=audioContext.createGain();gain.gain.value=.6;source.connect(gain).connect(audioContext.destination);source.start();}
$('#sound').onclick=()=>{muted=!muted;$('#sound').setAttribute('aria-pressed',muted);$('#sound').setAttribute('aria-label',muted?'Enable sound':'Mute sound');$('#sound span').textContent=muted?'Sound off':'Sound on';};
const canvas=$('#dust'), ctx=canvas.getContext('2d');
let particles=[],particleFrame=0,lastParticleTime=0;
function resizeCanvas(){const card=$('#card'),d=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(card.clientWidth*d);canvas.height=Math.round(card.clientHeight*d);ctx.setTransform(d,0,0,d,0,0);}
window.addEventListener('resize',resizeCanvas);resizeCanvas();
function emitGlyphDust(t){
 const glyph=document.createElement('canvas');glyph.width=Math.ceil(t.w)+4;glyph.height=Math.ceil(t.h)+6;
 const g=glyph.getContext('2d');g.font=t.font;g.textBaseline='top';g.fillStyle='#fff';g.fillText(t.text,1,1);
 const pixels=g.getImageData(0,0,glyph.width,glyph.height).data;
 for(let y=0;y<glyph.height;y+=2)for(let x=0;x<glyph.width;x+=2){
  if(pixels[(y*glyph.width+x)*4+3]<35)continue;
  particles.push({x:t.x+x,y:t.y+y-7,vx:(Math.random()-.35)*23,vy:-25-Math.random()*45,age:-Math.random()*40,max:850+Math.random()*400,size:.8+Math.random()*.65,hue:220+Math.random()*50});
 }
 if(!particleFrame){lastParticleTime=performance.now();particleFrame=requestAnimationFrame(drawDust);}
}
function drawDust(now){
 const dt=Math.min(40,now-lastParticleTime);lastParticleTime=now;
 ctx.clearRect(0,0,canvas.width,canvas.height);particles=particles.filter(p=>p.age<p.max);
 for(const p of particles){p.age+=dt;if(p.age<0)continue;p.x+=(p.vx+Math.sin(p.age*.005)*9)*dt/1000;p.y+=p.vy*dt/1000;p.vx+=dt*.003;
  const a=(1-p.age/p.max)*.85;ctx.fillStyle=`hsla(${p.hue},70%,57%,${a})`;ctx.beginPath();ctx.arc(p.x,p.y,p.size,0,Math.PI*2);ctx.fill();
 }particleFrame=particles.length?requestAnimationFrame(drawDust):0;
}
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const handAtlas=new Image();handAtlas.src=new URL('./public/assets/hand-motion.webp',import.meta.url).href;const handReady=handAtlas.decode();
const handCanvas=$('.hand-motion'),handContext=handCanvas.getContext('2d');
function drawHand(frame){frame=Math.max(0,Math.min(119,Math.round(frame)));handContext.clearRect(0,0,256,512);handContext.drawImage(handAtlas,(frame%12)*256,Math.floor(frame/12)*512,256,512,0,0,256,512);}
handReady.then(()=>drawHand(0)).catch(e=>console.warn('Hand motion asset unavailable',e));
function animateHand(from,to,duration,onSnap){
 return new Promise(resolve=>{
  const start=performance.now();let snapped=false;
  const peakBlur=onSnap?1.15:.85;
  function frame(now){
   const p=Math.min(1,(now-start)/duration),e=p*p*(3-2*p);
   // A short shutter blur follows finger speed. Never blur the held poses
   // or blend distant poses together, which exposes double finger contours.
   const shutter=Math.pow(Math.sin(Math.PI*p),1.5)*peakBlur;
   handCanvas.style.filter=shutter>.04?`blur(${shutter.toFixed(2)}px)`:'none';
   drawHand(from+(to-from)*e);
   if(onSnap&&!snapped&&p>=.48){snapped=true;onSnap();}
   if(p<1)requestAnimationFrame(frame);
   else{handCanvas.style.filter='none';drawHand(to);resolve();}
  }
  requestAnimationFrame(frame);
 });
}
async function dismissHand(hand){
 hand.dataset.phase='holding';
 await delay(280);
 hand.dataset.phase='leaving';
 const leave=hand.animate([
  {transform:'translate(0,0) rotate(-4deg)',opacity:1,filter:'blur(0px)'},
  {transform:'translate(4px,65px) rotate(1deg)',opacity:.85,filter:'blur(.6px)',offset:.45},
  {transform:'translate(8px,240px) rotate(5deg)',opacity:0,filter:'blur(1.4px)'}
 ],{duration:300,easing:'cubic-bezier(.45,0,.8,.4)',fill:'forwards'});
 await leave.finished;
 hand.className='hand';hand.dataset.phase='hidden';leave.cancel();
}
let wave;
$('#snap').addEventListener('click',async()=>{
 if(busy)return;
 busy=true;$('#snap').disabled=true;$('#button-label').textContent='Letting go…';$('#action-note').textContent='A little magic. A little lighter.';
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches,hand=$('#hand');
 try{
  const soundReady=prepareSound();
  if(!reduced){
   await handReady;wave=await createCardWave($('#card'),emitGlyphDust,paintProgress);drawHand(0);hand.className='hand enter';hand.dataset.phase='snapping';
   await delay(190);await animateHand(0,88,320);await delay(55);await soundReady;
   await animateHand(88,119,85,()=>{hand.classList.add('release');playSound();});
   // Runs alongside the card sweep; the hand leaves before tomorrow appears.
   void dismissHand(hand).catch(error=>{hand.className='hand';hand.dataset.phase='hidden';console.warn('Hand exit interrupted',error);});
  }else{await soundReady;playSound();}
  $('#announcement').textContent='Snapped. Clearing today’s tasks.';
  if(wave&&!reduced){await wave.play(1900);$('#tasks').style.opacity=0;updateProgress(true,{animate:false});wave.destroy();wave=null;$('#action-note').textContent='Watch it all float away.';await delay(450);}
  else{$('#tasks').style.opacity=0;updateProgress(true);await delay(300);}
  $('#empty').classList.add('show');$('#card-note').textContent='All clear. You can breathe now.';$('#button-label').textContent='All clear';$('#action-note').textContent='Take a breath. Tomorrow can wait a moment.';
  await delay(reduced?250:550);
  day.setDate(day.getDate()+1);dayIndex++;tasks=structuredClone(plans[1+(dayIndex-1)%2]);
  $('#empty').classList.remove('show');render();$('#tasks').style.opacity='';$('#tasks').classList.add('new-day');$('#date').classList.add('new-day');
  $('#card-note').textContent='A new day. A little possibility.';$('#button-label').textContent='Snap your list';$('#action-note').textContent='Hello, '+day.toLocaleDateString('en-GB',{weekday:'long'})+'. Let’s start fresh.';
  $('#announcement').textContent='Your '+day.toLocaleDateString('en-GB',{weekday:'long'})+' list is ready.';
  await delay(500);$('#tasks').classList.remove('new-day');$('#date').classList.remove('new-day');
 }catch(error){console.error('Snap animation failed',error);$('#tasks').style.opacity='';$('#button-label').textContent='Snap your list';$('#action-note').textContent='Ready when you are.';}
 finally{wave?.destroy();wave=null;handCanvas.style.filter='none';hand.className='hand';$('#snap').disabled=false;busy=false;}
});
render();
// Optional deterministic visual review: /?review=wave&at=0.5.
// It is isolated from the normal interaction and never advances the day.
const reviewParams=new URLSearchParams(location.search);
if(reviewParams.get('review')==='wave'){
 busy=true;$('#snap').disabled=true;
 createCardWave($('#card'),()=>{}).then(effect=>{if(!effect)return;$('#card').classList.add('mesh-active');effect.seek(Number(reviewParams.get('at')||.5));$('#button-label').textContent='Wave review';});
}
