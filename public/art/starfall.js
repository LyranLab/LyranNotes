'use strict';
(() => {
const $=s=>document.querySelector(s), canvas=$('canvas'), ctx=canvas.getContext('2d');
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const rnd=Math.random, tau=2*Math.PI, sat=x=>Math.max(0,Math.min(1,x));
let w,h,sky,t=0,prev=0,next=0,finale=-20,hover=false,px=.5,py=.5,ax=0,ay=0;
const points=[],meteors=[],dust=[],notes=[293.66,369.99,440,493.88,554.37,659.25,739.99,880];
let ac,volume,unmuted=false;
function ocean(){
  ac=new AudioContext();
  volume=ac.createGain();volume.gain.value=0;volume.connect(ac.destination);
  const buf=ac.createBuffer(1,ac.sampleRate*7,ac.sampleRate), samples=buf.getChannelData(0);
  for(let i=0;i<samples.length;i++)samples[i]=rnd()*2-1;
  for(const [freq,period] of [[520,.115],[1230,.079]]){
    const source=ac.createBufferSource(), filter=ac.createBiquadFilter(),gain=ac.createGain();
    filter.type='lowpass'; filter.frequency.value=freq;
    source.buffer=buf;source.loop=true;source.connect(filter).connect(gain).connect(volume);
    gain.gain.value=.048;
    const wave=ac.createOscillator(),swell=ac.createGain();
    wave.frequency.value=period;swell.gain.value=.036;
    wave.connect(swell).connect(gain.gain);wave.start();source.start(0,rnd()*5);
  }
}
function bell(n,delay=0){
  if(!unmuted)return;
  const now=ac.currentTime+delay;
  for(const [harmonic,level] of [[1,.115],[2.004,.031],[3,.011]]){
    const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=notes[n]*harmonic;
    g.gain.setValueAtTime(0,now);g.gain.linearRampToValueAtTime(level,now+.025);
    g.gain.exponentialRampToValueAtTime(.00001,now+3.3/harmonic);
    o.connect(g).connect(volume);o.start(now);o.stop(now+3.5);
  }
}
function label(el,str,state){el.title=str;el.setAttribute('aria-label',str);el.setAttribute('aria-pressed',String(state))}
$('#sound').onclick=async e=>{
  const el=e.currentTarget;
  try{
    if(!ac)ocean();await ac.resume();unmuted=!unmuted;
    volume.gain.setTargetAtTime(unmuted?.85:0,ac.currentTime,.08);
    if(unmuted)bell(4);label(el,unmuted?'关闭声音':'开启海浪与星音',unmuted);
  }catch{$('#hint').textContent='当前浏览器不支持声音，仍可点亮星空'}
};
$('#hide').onclick=e=>{
  const state=document.body.classList.toggle('quiet');
  label(e.currentTarget,state?'显示界面':'隐藏界面',state);
};
const skyLights=Array.from({length:205},()=>[rnd(),rnd()*.97,rnd()*5,rnd()*.9+.35]);
const fireflies=Array.from({length:62},()=>[rnd(),rnd(),.55+rnd()*3.8,rnd()*tau]);
const sea=Array.from({length:100},()=>[rnd()-.5,rnd(),rnd()*tau]);
let bw,bh,bx,by;
function resize(){
  w=innerWidth;h=innerHeight;
  const d=Math.min(devicePixelRatio||1,2,Math.sqrt(3600000/(w*h)));
  canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);ctx.setTransform(d,0,0,d,0,0);
  bw=Math.max(w,h*1672/941);bh=bw*941/1672;bx=(w-bw)*.59;by=(h-bh)/2;
  sky=Math.min(h*.65,by+bh*.665);
}
resize();addEventListener('resize',resize);
function glow(color){
  const c=document.createElement('canvas');c.width=c.height=128;
  const k=c.getContext('2d'),g=k.createRadialGradient(64,64,0,64,64,64);
  for(const [p,a] of [[0,1],[.08,.92],[.18,.46],[.4,.17],[1,0]])g.addColorStop(p,'rgba('+color+','+a+')');
  k.fillStyle=g;k.fillRect(0,0,128,128);return c;
}
const gold=glow('255,169,73'),ice=glow('83,195,255'),white=glow('255,248,220');
function light(x,y,r,c,a=1){
  ctx.globalAlpha=sat(a);ctx.drawImage(c,x-r,y-r,2*r,2*r);
}
function star(x,y,r,a=1){
  light(x,y,r*3.5,ice,a*.7);light(x,y,r*1.25,white,a);
  ctx.globalAlpha=sat(a);ctx.fillStyle='#fff7dc';ctx.beginPath();
  ctx.moveTo(x,y-r);ctx.quadraticCurveTo(x+r*.05,y-r*.08,x+r*.72,y);
  ctx.quadraticCurveTo(x+r*.05,y+r*.08,x,y+r);ctx.quadraticCurveTo(x-r*.05,y+r*.08,x-r*.72,y);
  ctx.quadraticCurveTo(x-r*.05,y-r*.08,x,y-r);ctx.fill();
}
function line(x,y,X,Y,color,width,a){
  ctx.globalAlpha=sat(a);ctx.strokeStyle=color;ctx.lineWidth=width;
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.stroke();
}
function shoot(delay=0,hero=false){
  const scale=Math.min(w,1.9*h);
  meteors.push({start:t+delay,x:hero?w*.65:w*(rnd()*1.12+.06),y:hero?sky*.13:sky*(rnd()*.42-.14),
    dx:-scale*(.22+rnd()*.35),dy:sky*(.43+rnd()*.32),life:hero?2.5:1+rnd()*1.5,size:hero?1.6:.45+rnd()*.95,warm:rnd()<.25});
}
function shower(){
  finale=t;meteors.length=0;
  if(!reduced)for(let i=0;i<54;i++)shoot(i*.14+rnd()*.52,i%13===0);
  [0,2,3,5,6,7].forEach((n,i)=>bell(n,.33+i*.22));
  $('#hint').textContent='星座已点亮 · 轻点夜空，再看一次';
}
function reset(){
  points.length=dust.length=meteors.length=0;finale=-20;next=t+1;
  document.body.classList.remove('play');$('#reset').hidden=true;
  $('#count').textContent='00 / 05';$('#hint').textContent='轻点夜空，连起五颗星，唤来流星雨';
}
$('#reset').onclick=reset;
function place(x,y){
  if(points.length===5){if(t-finale>1.5)shower();return}
  if(y>sky){$('#hint').textContent='往上看，点一下海面上方的夜空';return}
  x=Math.max(16,Math.min(w-16,x));y=Math.max(22,y);
  if(points.some(p=>Math.hypot(p.x*w-x,p.y*sky-y)<21)){$('#hint').textContent='换个位置，点亮下一颗星';return}
  points.push({x:x/w,y:y/sky,born:t});
  document.body.classList.add('play');$('#reset').hidden=false;
  $('#count').textContent='0'+points.length+' / 05';
  $('#hint').textContent='再点亮 '+(5-points.length)+' 颗星';
  bell(Math.round((1-y/sky)*5)+1);
  if(!reduced)for(let i=0;i<32;i++){
    const angle=rnd()*tau,v=20+rnd()*100;
    dust.push({x,y,vx:Math.cos(angle)*v,vy:Math.sin(angle)*v,born:t,life:rnd()*.85+.45});
  }
  if(points.length===5)shower();
}
canvas.onpointermove=e=>{px=e.clientX/w;py=e.clientY/h;hover=e.pointerType==='mouse'&&e.clientY<sky};
canvas.onpointerleave=()=>{hover=false;px=py=.5};
canvas.onclick=e=>place(e.clientX,e.clientY);
addEventListener('keydown',e=>{
  if(e.key==='Escape'&&document.body.classList.contains('quiet'))$('#hide').click();
  if(e.target.closest('button,a')||e.repeat)return;
  if(e.key===' '||e.key==='Enter'){
    e.preventDefault();let [x,y]=[[.19,.64],[.38,.36],[.52,.53],[.71,.29],[.82,.48]][points.length%5];place(x*w,y*sky);
  }
});
document.addEventListener('visibilitychange',()=>{
  prev=0;if(ac&&unmuted)document.hidden?ac.suspend():ac.resume();
});
function draw(now){
  requestAnimationFrame(draw);
  if(prev&&now-prev<(reduced?80:15))return;
  t+=prev?Math.min(.1,(now-prev)/1000):0;prev=now;
  const time=reduced?0:t;
  ctx.clearRect(0,0,w,h);ctx.globalCompositeOperation='lighter';
  ax+=((px-.5)*60-ax)*.06;ay+=((py-.5)*35-ay)*.06;
  for(const [x,y,p,r] of skyLights){
    const a=.53+.46*Math.sin(time*1.65+p*37);
    if(p<.28)star(x*w,y*sky,2.3+r*2,a*.82);
    else light(x*w,y*sky,3.7*r,white,a);
  }
  for(let [x,y,p] of sea){
    const u=.568+x*(.04+y*.075),v=.691+y*.14;
    if(u>.604||u<.535||v>.769&&v<.785)continue;
    ctx.globalAlpha=.23+.22*Math.sin(time*3+p*18);
    ctx.fillStyle='#ffce94';ctx.fillRect(bx+bw*u,by+bh*v,1+p,1);
  }
  if(!reduced&&t>next&&t-finale>10){shoot(0,next===0);next=t+3+rnd()*4}
  for(let i=meteors.length-1;i>=0;i--){
    const m=meteors[i],f=(t-m.start)/m.life;
    if(f<0)continue;if(f>1){meteors.splice(i,1);continue}
    const x=m.x+m.dx*f,y=m.y+m.dy*f,tail=Math.min(.45,f+.05),X=x-m.dx*tail,Y=y-m.dy*tail;
    const a=sat(6*f)*sat(3*(1-f))*sat((sky-y)/(sky*.19));
    if(a<=0)continue;
    const g=ctx.createLinearGradient(X,Y,x,y);
    g.addColorStop(0,'#548dff00');g.addColorStop(.65,m.warm?'#ff973877':'#4baaff88');g.addColorStop(1,'#fffbea');
    for(const [width,b] of [[10,.065],[4,.2],[1,.96]])line(X,Y,x,y,g,width*m.size,a*b);
    light(x,y,17*m.size,m.warm?gold:ice,a);star(x,y,4*m.size,a);
    for(let j=1;j<15;j++){
      const z=j/16*tail;
      light(x-m.dx*z,y-m.dy*z+Math.sin(j*33+m.x)*j*.43,2.7*m.size,white,a*(1-j/15)*.87);
    }
  }
  for(const [x,y,z,p] of fireflies){
    const d=1/z,angle=time*.43+p;
    const X=x*w+(Math.sin(angle)*17-(reduced?0:ax))*d,Y=h*(.66+.37*y)+(Math.cos(angle*1.3)*22-(reduced?0:ay))*d;
    const a=.42+.41*Math.sin(2*angle+p);
    light(X,Y,14*d,gold,a);light(X,Y,3.6*d,white,a);
  }
  for(let i=0;i<points.length;i++){
    const p=points[i],x=p.x*w,y=p.y*sky,age=t-p.born;
    if(i){
      const q=points[i-1],u=q.x*w,v=q.y*sky,f=reduced?1:sat(age*3.6);
      line(u,v,u+(x-u)*f,v+(y-v)*f,'#6ad0ff',4,.13);
      line(u,v,u+(x-u)*f,v+(y-v)*f,'#ffedbd',1.2,.87);
    }
    if(hover&&i===points.length-1&&i<4){
      ctx.setLineDash([3,7]);line(x,y,px*w,py*h,'#ffffff',1,.56);ctx.setLineDash([]);
    }
    if(!reduced&&age<1){
      ctx.globalAlpha=(1-age)**2;ctx.strokeStyle='#ffebbc';ctx.lineWidth=1.3;
      ctx.beginPath();ctx.arc(x,y,7+age*58,0,tau);ctx.stroke();
    }
    light(x,y,34,gold,.8);star(x,y,13+Math.sin(time*2+i)*2);
  }
  for(let i=dust.length-1;i>=0;i--){
    const p=dust[i],f=(t-p.born)/p.life;
    if(f>1){dust.splice(i,1);continue}
    const k=f*(1-f*.52);light(p.x+p.vx*k,p.y+p.vy*k+f*f*27,4,white,1-f);
  }
  if(reduced&&t-finale<4)for(let i=0;i<12;i++){
    let x=(i*.317%1)*w,y=(i*.21%1)*sky;
    line(x,y,x+52,y-24,'#c5efff',1,.75);star(x,y,6)
  }
}
requestAnimationFrame(draw);
})();