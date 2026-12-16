document.documentElement.classList.add('js');
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;

/* apparition au scroll */
const rv=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');rv.unobserve(e.target)}}),{threshold:.15});
$$('.rv').forEach(el=>rv.observe(el));

/* heure (en haut à droite) */
const clock=()=>$('#clock').textContent=new Date().toLocaleTimeString('fr-FR',{timeZone:'Europe/Paris'})+', FR';
clock();setInterval(clock,1000);

/* défilement fluide avec inertie */
const maxY=()=>document.documentElement.scrollHeight-innerHeight;
let sTarget=scrollY,sCur=scrollY,running=false;
function loop(){
  sCur+=(sTarget-sCur)*.085;
  if(Math.abs(sTarget-sCur)<.4)sCur=sTarget;
  scrollTo({top:sCur,behavior:'instant'});
  if(sCur!==sTarget)requestAnimationFrame(loop);else running=false;
}
function glideTo(y){
  sTarget=Math.max(0,Math.min(maxY(),y));
  if(calm){scrollTo(0,sTarget);return}
  if(!running){running=true;sCur=scrollY;requestAnimationFrame(loop)}
}
if(!calm)addEventListener('wheel',e=>{
  if(e.ctrlKey||e.defaultPrevented)return;
  e.preventDefault();
  glideTo((running?sTarget:scrollY)+(e.deltaMode===1?e.deltaY*32:e.deltaY));
},{passive:false});
$$('a[href^="#"]').forEach(a=>a.addEventListener('click',e=>{
  const id=a.getAttribute('href'),el=$(id);if(!el)return;
  e.preventDefault();glideTo(id==='#accueil'?0:el.getBoundingClientRect().top+scrollY);
}));

/* sections + pastille du bas */
const secs=$$('main section[id]'),names=['Introduction','À propos','Compétences','Projets','Contact'];let si=0;
const goTo=i=>glideTo(i===0?0:secs[i].getBoundingClientRect().top+scrollY);
$('#secPrev').onclick=()=>goTo(Math.max(0,si-1));
$('#secNext').onclick=()=>goTo(Math.min(secs.length-1,si+1));

/* relief : le violet s'incline (sans zoom) et la feuille noire monte par-dessus */
const card=$('#heroCard'),bar=$('.top'),l1=$('.l1'),l2=$('.l2'),pct=$('#pct');let tick=false;
function onScroll(){
  if(!running){sTarget=sCur=scrollY}
  const y=scrollY,vh=innerHeight,p=Math.min(1,Math.max(0,y/vh));
  if(!calm){
    card.style.transform=`translate3d(0,${-p*3}vh,0) rotateX(${p*7}deg)`;
    card.style.borderRadius=p*34+'px';
    card.style.filter=`brightness(${1-p*.55})`;
    bar.style.transform=`translateY(${-p*26}vh)`;bar.style.opacity=1-p*1.1;
    l1.style.transform=`translateY(${-p*16}vh)`;l2.style.transform=`translateY(${-p*7}vh)`;
  }
  const max=maxY();pct.textContent=Math.round(max>0?y/max*100:0)+' %';
  let a=0;secs.forEach((s,i)=>{if(i>0&&s.getBoundingClientRect().top<=vh*.5)a=i});
  if(a!==si){si=a;$('#secLabel').textContent=names[si]}
  document.body.classList.toggle('on-light',si===secs.length-1);
  tick=false;
}
addEventListener('scroll',()=>{if(!tick){tick=true;requestAnimationFrame(onScroll)}},{passive:true});
addEventListener('resize',onScroll);onScroll();

/* carrousel des compétences */
const SK=[
['linux','Linux','Installation et administration de serveurs Debian en ligne de commande.'],
['python','Python','Scripts d\'automatisation et serveur web de test avec http.server.'],
['vmware','VMware','Création de laboratoires de machines virtuelles sur un réseau isolé Host-only.'],
['wireshark','Wireshark','Analyse de captures : filtres d\'affichage et lecture des protocoles.'],
['tcpdump','tcpdump','Capture du trafic réseau en ligne de commande, enregistrée au format .pcap.'],
['git','Git','Versionner mon code et documenter l\'avancement de mes projets.'],
['tcp-ip','TCP/IP','Adressage IPv4, sous-réseaux, ports et flux entre machines.'],
['dns-dhcp','DNS / DHCP','Résolution de noms et attribution automatique des adresses IP.']];
const n=SK.length,stage=$('#stage'),bgs=$('.sk-bgs');let cur=0;
const slides=SK.map(([f,t])=>{
  const s=document.createElement('figure');s.className='slide';
  s.innerHTML=`<img src="images/skills/${f}.svg" alt="Illustration : ${t}"><i class="prog"></i>`;
  stage.appendChild(s);
  const b=document.createElement('div');b.style.backgroundImage=`url(images/skills/${f}.svg)`;bgs.appendChild(b);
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
