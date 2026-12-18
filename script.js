document.documentElement.classList.add('js');
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;

/* apparition au scroll */
const rv=new IntersectionObserver(es=>es.filter(e=>e.isIntersecting).forEach((e,i)=>{e.target.style.transitionDelay=(i*80)+'ms';e.target.classList.add('in');rv.unobserve(e.target)}),{threshold:.15});
$$('.rv').forEach(el=>rv.observe(el));

/* heure (en haut à droite) */
const clock=()=>$('#clock').textContent=new Date().toLocaleTimeString('fr-FR',{timeZone:'Europe/Paris'})+', FR';
clock();setInterval(clock,1000);

/* mesures de la page : calculées seulement quand elle change de taille, pas à chaque image */
const secs=$$('main section[id]'),names=['Introduction','À propos','Compétences','Projets','Parcours','Contact'];
let vh=innerHeight,maxY=0,tops=[],si=0;

/* défilement fluide à la molette (le pavé tactile garde son défilement natif, déjà fluide) */
let target=0,pos=0,raf=0,last=0,padUntil=0;
const stop=()=>{cancelAnimationFrame(raf);raf=0};
function loop(t){
  /* amorti calculé sur le temps : même fluidité à 60 ou 144 Hz */
  const dt=last?Math.min(t-last,50):16.7;last=t;
  pos+=(target-pos)*(1-Math.exp(-dt/120));
  const done=Math.abs(target-pos)<.5;
  scrollTo({top:done?target:pos,behavior:'instant'});
  raf=done?0:requestAnimationFrame(loop);
}
function glideTo(y){
  target=Math.max(0,Math.min(maxY,y));
  if(calm){scrollTo(0,target);return}
  if(!raf){pos=scrollY;last=0;raf=requestAnimationFrame(loop)}
}
if(!calm)addEventListener('wheel',e=>{
  if(e.ctrlKey||e.defaultPrevented)return;
  const d=e.deltaMode===1?e.deltaY*32:e.deltaY;
  if(e.deltaX||Math.abs(d)<50||e.timeStamp<padUntil){padUntil=e.timeStamp+400;stop();return}
  e.preventDefault();
  glideTo((raf?target:scrollY)+d);
},{passive:false});
['pointerdown','keydown','touchstart'].forEach(t=>addEventListener(t,stop,{passive:true}));
$$('a[href^="#"]').forEach(a=>a.addEventListener('click',e=>{
  const id=a.getAttribute('href'),el=$(id);if(!el)return;
  e.preventDefault();glideTo(id==='#accueil'?0:el.getBoundingClientRect().top+scrollY);
}));

/* pastille du bas */
const goTo=i=>glideTo(i?tops[i]:0);
if($('#secPrev')){
  $('#secPrev').onclick=()=>goTo(Math.max(0,si-1));
  $('#secNext').onclick=()=>goTo(Math.min(secs.length-1,si+1));
}

/* première page : le contenu s'éloigne légèrement, le fond reste plein écran */
const card=$('#heroCard'),content=$('#heroContent'),shade=$('#shade'),pct=$('#pct'),label=$('#secLabel'),bar=$('.top'),ct=$('#contact');let tick=false;
function update(){
  tick=false;
  const y=scrollY,p=Math.min(1,Math.max(0,y/vh));
  if(ct){const hb=bar.offsetHeight,up=Math.max(-hb-14,Math.min(0,ct.getBoundingClientRect().top-hb-(document.body.classList.contains('page')?300:0)));bar.style.setProperty('--up',up.toFixed(1)+'px')}
  if(card){const hb=bar?bar.offsetHeight:64,s=Math.min(1,Math.max(0,y/Math.max(1,vh-hb)));document.documentElement.style.setProperty('--bar',(s*s*(3-2*s)).toFixed(3))}
  if(card){
    const hidden=y>vh+40;
    card.style.visibility=hidden?'hidden':'';
    if(!calm&&!hidden){content.style.transform=p?`scale(${1-p*.08})`:'';shade.style.opacity=p*.35}
  }
  if(pct){const t=Math.round(maxY>0?y/maxY*100:0)+' %';if(pct.textContent!==t)pct.textContent=t}
  let a=0;for(let i=1;i<secs.length;i++)if(tops[i]-y<=vh*.5)a=i;
  if(label&&a!==si){si=a;label.textContent=names[a];if(!calm)label.animate([{opacity:0,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:320,easing:'cubic-bezier(.16,1,.3,1)'});document.body.classList.toggle('on-light',a===secs.length-1)}
}
function measure(){
  vh=innerHeight;maxY=document.documentElement.scrollHeight-vh;
  tops=secs.map(s=>s.getBoundingClientRect().top+scrollY);
  update();
}
addEventListener('scroll',()=>{if(!tick){tick=true;requestAnimationFrame(update)}},{passive:true});
addEventListener('resize',measure);
new ResizeObserver(measure).observe(document.body);
measure();

/* carrousel des compétences */
if($('#stage')){
const SK=[
['linux','Linux','Administration de machines Linux depuis le terminal.'],
['python','Python','Scripts d\'automatisation et serveur web de test avec http.server.'],
['vmware','VMware','Création de machines virtuelles pour monter mon environnement de travail et mes labos.'],
['wireshark','Wireshark','Analyse de captures : filtres d\'affichage et lecture des protocoles.'],
['tcpdump','tcpdump','Capture du trafic réseau en ligne de commande, enregistrée au format .pcap.'],
['git','Git','Versionner mon code et cloner des dépôts depuis GitHub.'],
['ssh','SSH','Connexion à distance sécurisée à mes machines depuis le terminal.'],
['tcp-ip','TCP/IP','Adressage IPv4, sous-réseaux, ports et flux entre machines.'],
['dns-dhcp','DNS / DHCP','Résolution de noms et attribution automatique des adresses IP.']];
const n=SK.length,stage=$('#stage'),bgs=$('.sk-bgs');let cur=0;
const slides=SK.map(([f,t])=>{
  const s=document.createElement('figure');s.className='slide';
  s.innerHTML=`<img decoding="async" src="images/skills/${f}.svg" alt="Illustration : ${t}"><i class="prog"></i>`;
  stage.appendChild(s);
  const b=document.createElement('div');b.style.backgroundImage=`url(images/skills/bg/${f}.jpg)`;bgs.appendChild(b);
  return s});
const bgEls=[...bgs.children];
/* position continue (en nombre de diapos) : le doigt la pilote 1:1, puis un ressort prend le relais avec la vitesse du geste */
let pos=0,vel=0,target=0,raf=0,lastT=0,drag=null,shown=-1;
const step=()=>slides[0].offsetWidth+2;
const wrap=o=>{o=((o%n)+n)%n;return o>n/2?o-n:o};
const fade=el=>{if(!calm)el.animate([{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:380,easing:'cubic-bezier(.16,1,.3,1)'})};
function paint(){
  const k=Math.round(pos),idx=((k%n)+n)%n;
  slides.forEach((s,i)=>{
    const o=wrap(i-pos);
    const a=Math.abs(o),e=1-Math.min(a,1); /* e : 1 au centre, 0 sur les côtés */
    s.style.setProperty('--o',o.toFixed(4));
    /* trois feuilles posées : celle qu'on prend se rapproche (de 15 % plus grande, un peu relevée, plus lumineuse, ombre plus profonde) */
    s.style.setProperty('--e',e.toFixed(4));
    s.style.setProperty('--s',(1-.15*(1-e)).toFixed(4));
    s.style.setProperty('--op',(a<=1?1:Math.max(0,1-(a-1)/.7)).toFixed(3));
    s.classList.toggle('far',Math.abs(o)>2.2);
  });
  if(idx===shown)return;
  const first=shown<0;shown=idx;
  slides.forEach((s,i)=>{
    const o=wrap(i-idx);
    s.classList.toggle('on',o===0);s.classList.toggle('near',Math.abs(o)===1);
    s.setAttribute('aria-hidden',Math.abs(o)>1);
    bgEls[i].classList.toggle('on',o===0);
  });
  $('#skName').textContent=SK[idx][1];$('#skDesc').textContent=SK[idx][2];
  $('#skCount').textContent=String(idx+1).padStart(2,'0')+' / '+String(n).padStart(2,'0');
  if(!first){fade($('#skName'));fade($('#skDesc'))}
}
/* ressort critique (sans rebond) : se relance depuis la position et la vitesse actuelles, donc interruptible à tout moment */
function tick(t){
  const dt=Math.min((t-lastT)/1000||.016,.034),w=2*Math.PI/.46;lastT=t;
  for(let i=0;i<2;i++){vel+=(-w*w*(pos-target)-2*w*vel)*dt/2;pos+=vel*dt/2}
  if(Math.abs(pos-target)<.0006&&Math.abs(vel)<.006){pos=target;vel=0;raf=0;paint();return}
  paint();raf=requestAnimationFrame(tick);
}
function settle(){
  if(calm){pos=target;vel=0;paint();return}
  if(!raf){lastT=performance.now();raf=requestAnimationFrame(tick)}
}
const go=d=>{target=Math.round(target)+d;settle()};
$('#skPrev').onclick=()=>go(-1);$('#skNext').onclick=()=>go(1);
slides.forEach((s,i)=>s.onclick=()=>{const o=Math.round(wrap(i-pos));if(o){target=Math.round(pos)+o;settle()}});
stage.addEventListener('animationend',e=>{if(e.animationName==='fill')go(1)});

/* glisser : 1:1 avec le doigt, puis on projette où le geste voulait aller */
const project=(v,d=.998)=>v/1000*d/(1-d);
stage.addEventListener('pointerdown',e=>{
  if(e.button)return;
  cancelAnimationFrame(raf);raf=0;vel=0;target=pos; /* on attrape la diapo là où elle est */
  drag={x:e.clientX,p:pos,moved:false,h:[[e.timeStamp,e.clientX]]};
});
stage.addEventListener('pointermove',e=>{
  if(!drag)return;
  const dx=e.clientX-drag.x;
  if(!drag.moved){if(Math.abs(dx)<8)return;drag.moved=true;stage.setPointerCapture(e.pointerId);stage.classList.add('drag')}
  drag.h.push([e.timeStamp,e.clientX]);if(drag.h.length>6)drag.h.shift();
  pos=drag.p-dx/step();paint();
});
const release=e=>{
  if(!drag)return;
  const d=drag;drag=null;stage.classList.remove('drag');
  if(!d.moved){target=Math.round(pos);if(pos!==target)settle();return}
  const h=d.h,a=h[0],b=h[h.length-1],dt=(b[0]-a[0])/1000;
  const v=dt>.01?-(b[1]-a[1])/dt/step():0; /* diapos par seconde */
  const proj=Math.max(-2,Math.min(2,project(v)));
  target=Math.round(pos+proj);vel=v;settle();
};
stage.addEventListener('pointerup',release);stage.addEventListener('pointercancel',release);
stage.addEventListener('dragstart',e=>e.preventDefault());
paint();
}

/* carrousel en pause quand il est hors écran */
const vis=new IntersectionObserver(es=>es.forEach(e=>e.target.classList.toggle('pause',!e.isIntersecting)));
$$('#competences').forEach(el=>vis.observe(el));

