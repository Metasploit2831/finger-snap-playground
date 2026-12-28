import { createMeshShader, accentChain } from './public/vendor/glimm.js';

const clamp = (v,a=0,b=1) => Math.max(a,Math.min(b,v));
const smooth = v => {v=clamp(v);return v*v*(3-2*v);};
const box = (el,root) => {const b=el.getBoundingClientRect();return {x:b.left-root.left,y:b.top-root.top,w:b.width,h:b.height};};
function rounded(ctx,r,radius,color,stroke){ctx.beginPath();ctx.roundRect(r.x,r.y,r.w,r.h,radius);ctx.fillStyle=color;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke();}}

// Rasterise this small card from its measured DOM. Live HTML stays accessible
// beneath the temporary mesh; no experimental browser flag is required.
async function captureCard(card){
 await document.fonts.ready;
 const r=card.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);
 const texture=document.createElement('canvas');texture.width=Math.round(r.width*dpr);texture.height=Math.round(r.height*dpr);
 const c=texture.getContext('2d');c.scale(dpr,dpr);
 const text=[],svgs=[];const walker=document.createTreeWalker(card,NodeFilter.SHOW_TEXT);
 while(walker.nextNode()){
  const node=walker.currentNode,el=node.parentElement;
  if(!node.textContent.trim()||el.closest('#empty,#count,#percent'))continue;
  const range=document.createRange();range.selectNodeContents(node);const b=range.getBoundingClientRect();if(!b.width)continue;
  const st=getComputedStyle(el),isTask=!!el.closest('#tasks');
  const item={text:node.textContent,x:b.left-r.left,y:b.top-r.top,w:b.width,h:b.height,font:`${st.fontWeight} ${st.fontSize} ${st.fontFamily}`,color:st.color,task:isTask,strike:!!el.closest('.done .task-text'),emitted:false,alpha:1};
  text.push(item);
 }
 for(const svg of card.querySelectorAll('svg')){
  if(svg.closest('#empty,#count'))continue;
  const clone=svg.cloneNode(true),style=getComputedStyle(svg);clone.setAttribute('xmlns','http://www.w3.org/2000/svg');clone.setAttribute('width',svg.getBoundingClientRect().width);clone.setAttribute('height',svg.getBoundingClientRect().height);clone.style.color=style.color;clone.style.stroke=style.stroke;clone.style.fill=style.fill;clone.style.strokeWidth=style.strokeWidth;
  const image=new Image();image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(clone));await image.decode().catch(()=>{});svgs.push({image,...box(svg,r),task:!!svg.closest('#tasks')});
 }
 const sections=[...card.querySelectorAll('.task-section')].slice(1).map(el=>box(el,r));
 const checks=[...card.querySelectorAll('.checkbox')].map(el=>({...box(el,r),done:el.getAttribute('aria-pressed')==='true'}));
 const track=box(card.querySelector('.progress-track'),r),count=box(card.querySelector('#count'),r),foot=box(card.querySelector('.card-footer'),r),percent=box(card.querySelector('#percent'),r);
 const initial=Number(card.querySelector('.progress-track').getAttribute('aria-valuenow'))/5;
 return {texture,width:r.width,height:r.height,text,
 draw(front,p,onDissolve){
  c.clearRect(0,0,r.width,r.height);c.fillStyle='#fdfdff';c.fillRect(0,0,r.width,r.height);
  const amount=smooth((p-.72)/.2),progress=initial+(1-initial)*amount;
  rounded(c,track,4,'#eceef4');rounded(c,{...track,w:track.w*progress},4,'#356aef');
  rounded(c,count,15,'#ffffff','#e2e5ec');c.font='500 10px "DM Sans", sans-serif';c.fillStyle='#555d72';c.textBaseline='middle';c.fillText('✓  '+Math.round(progress*5)+' of 5 done',count.x+9,count.y+count.h/2);
  c.font='400 8px "DM Sans", sans-serif';c.fillStyle='#8f9ab2';c.textBaseline='top';c.fillText(Math.round(progress*100)+'%',percent.x,percent.y);
  for(const b of sections){c.globalAlpha=1-smooth((b.y-front-15)/60);c.fillStyle='#eef0f5';c.fillRect(b.x,b.y,b.w,1);}
  c.globalAlpha=1;c.fillStyle='#eef0f5';c.fillRect(foot.x,foot.y,foot.w,1);
  for(const b of checks){c.globalAlpha=1-smooth((b.y-front-18)/60);rounded(c,b,4,b.done?'#356aef':'#fdfdff',b.done?'#356aef':'#d7dce7');}
  for(const s of svgs){c.globalAlpha=s.task?1-smooth((s.y-front-18)/60):1;if(s.image.complete)c.drawImage(s.image,s.x,s.y,s.w,s.h);}
  for(const t of text){
   t.alpha=t.task?1-smooth((t.y-front-18)/60):1;
   if(t.task&&!t.emitted&&t.alpha<.75){t.emitted=true;onDissolve(t);}
   c.globalAlpha=t.alpha;c.fillStyle=t.color;c.font=t.font;c.textBaseline='top';c.fillText(t.text,t.x,t.y+1);
   if(t.strike){c.strokeStyle=t.color;c.lineWidth=.7;c.beginPath();c.moveTo(t.x,t.y+t.h*.48);c.lineTo(t.x+t.w,t.y+t.h*.48);c.stroke();}
  }c.globalAlpha=1;
  return progress;
 }
 };
}

export async function createCardWave(card,onDissolve,onProgress){
 const snap=await captureCard(card);
 const layer=document.createElement('canvas');layer.className='card-mesh';layer.setAttribute('aria-hidden','true');card.append(layer);
 const controller=createMeshShader({canvas:layer,direction:'btt',palette:accentChain(['#afd9fc','#b2b8f4','#dfb5f5','#edc9f1']),bandTight:52,elevation:.37,feather:0,waveAmount:1.35,waveSpeed:.55,swellAmount:.12,cols:100,rows:112});
 if(!controller){layer.remove();return null;}
 controller.setTextureSource(snap.texture);controller.setUseTexture(1);controller.setRefractStrength(.055);controller.setAlpha(1);
 snap.draw(snap.height+300,0,()=>{});controller.setProgress(0);
 let raf=0;
 function seek(p){
  // Glimm's mesh overdraws the texture by 1/0.7. Account for that when
  // matching the letter dissolve to the upward-moving mesh crest.
  const shaderP=.20+p*.60,margin=Math.sqrt(4.6/52),pos=1+margin-shaderP*(1+2*margin);
  const front=(pos-.15)/.7*snap.height;
  const progress=snap.draw(front,p,t=>onDissolve(t,snap));
  onProgress?.(progress);
  controller.setProgress(shaderP);
 }
 return {seek,
  play(duration=1900){card.classList.add('mesh-active');return new Promise(resolve=>{const start=performance.now();function tick(now){const p=clamp((now-start)/duration);seek(p);card.style.setProperty('--card-bend',`${Math.sin(p*Math.PI)*-1.4}deg`);if(p<1)raf=requestAnimationFrame(tick);else resolve();}raf=requestAnimationFrame(tick);});},
  destroy(){cancelAnimationFrame(raf);controller.destroy();layer.remove();card.classList.remove('mesh-active');card.style.removeProperty('--card-bend');}
 };
}
