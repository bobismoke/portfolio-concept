document.documentElement.classList.add('js');
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;

/* apparition au scroll */
const rv=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');rv.unobserve(e.target)}}),{threshold:.15});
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
  if(label&&a!==si){si=a;label.textContent=names[a];document.body.classList.toggle('on-light',a===secs.length-1)}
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
function render(){
  slides.forEach((s,i)=>{
    let o=((i-cur)%n+n)%n;if(o>n/2)o-=n;
    s.style.setProperty('--o',o);
    s.classList.toggle('on',o===0);s.classList.toggle('near',Math.abs(o)===1);
    s.setAttribute('aria-hidden',Math.abs(o)>1);
    bgEls[i].classList.toggle('on',o===0);
    s.onclick=()=>{if(o!==0){cur=i;render()}};
  });
  $('#skName').textContent=SK[cur][1];$('#skDesc').textContent=SK[cur][2];
  $('#skCount').textContent=String(cur+1).padStart(2,'0')+' / '+String(n).padStart(2,'0');
}
const go=d=>{cur=(cur+d+n)%n;render()};
$('#skPrev').onclick=()=>go(-1);$('#skNext').onclick=()=>go(1);
stage.addEventListener('animationend',e=>{if(e.animationName==='fill')go(1)});
let x0=null;
stage.addEventListener('pointerdown',e=>x0=e.clientX);
stage.addEventListener('pointerup',e=>{if(x0!==null&&Math.abs(e.clientX-x0)>40)go(e.clientX<x0?1:-1);x0=null});
render();
}

/* carrousel en pause quand il est hors écran */
const vis=new IntersectionObserver(es=>es.forEach(e=>e.target.classList.toggle('pause',!e.isIntersecting)));
$$('#competences').forEach(el=>vis.observe(el));
