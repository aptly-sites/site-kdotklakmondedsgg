const tour=document.querySelector('.tour');
const stage=document.querySelector('.stage');
const camera=document.querySelector('.camera');
const roof=document.querySelector('.roof-mask');
const title=document.querySelector('.title');
const door=document.querySelector('.door-leaf');
const foyer=document.querySelector('.foyer');
const interior=document.querySelector('.inside');
const welcome=document.querySelector('.welcome');
const step=document.querySelector('.step');
const skip=document.querySelector('.tourlink');
const reduced=(window.copperVineMotion || matchMedia('(prefers-reduced-motion: reduce)'));
const limit=value=>Math.max(0,Math.min(1,value));
const smooth=value=>value*value*(3-2*value);
const interval=(value,start,end)=>smooth(limit((value-start)/(end-start)));
let pending=false, playback=0, renderNativeFilm;
const siteHeader=document.querySelector('header');
function updateRoomHeader(inRoom){
 const headerBottom=siteHeader.offsetHeight;
 siteHeader.classList.toggle('in-room',inRoom && tour.getBoundingClientRect().bottom>headerBottom);
}
function render(){
 pending=false;
 const w=stage.clientWidth,h=reduced.matches?window.innerHeight:stage.clientHeight;
 const width=Math.max(w,h*1672/941),height=width*941/1672;
 const left=(w-width)*.70,top=(h-height)*.5;
 for(const [key,value] of Object.entries({w:width,h:height,x:left,y:top}))stage.style.setProperty('--photo-'+key,value+'px');
 const p=reduced.matches?0:limit(-tour.getBoundingClientRect().top/(tour.offsetHeight-h));
 if(document.documentElement.classList.contains("film-ready")){
  renderNativeFilm?.(p);
  updateRoomHeader(stage.dataset.roomFrame==="true");
  step.textContent=p>.90?"Explore services ↓":"Step inside ↓";
  return;
 }
 const approach=interval(p,.02,.26),enter=interval(p,.39,.62);
 const targetScale=Math.max(w/(width*.061),h/(height*.24))*1.25;
 const scale=Math.exp(Math.log(3.6)*approach+Math.log(targetScale/3.6)*enter);
 const center=interval(p,.02,.35);
 const dx=(w*.5-(left+width*.77))*center,dy=(h*.5-(top+height*.64))*center;
 camera.style.transform='translate('+dx+'px,'+dy+'px) scale('+scale+')';
 door.style.transform='rotateY('+(-105*interval(p,.25,.45))+'deg)';
 // Keep the exterior in place. Once through the opening its edges are offscreen.
 roof.style.transformOrigin='77% 64%';
 roof.style.transform=camera.style.transform;
 roof.style.visibility=p>.18?'hidden':'visible';
 title.style.opacity=1-interval(p,.01,.18);
 // Project the back wall at a finite distance beyond the door. Both planes
 // follow the same camera displacement, so reversing scroll retraces the shot.
 const wallDepth=.32;
 const wallScale=(1/targetScale+wallDepth)/(1/scale+wallDepth);
 const doorX=left+width*.77+dx,doorY=top+height*.64+dy;
 // The outer threshold leads onto the foyer runner. A second dolly passes
 // through the photographed oak casing, with the lounge on a deeper plane.
 const walk=interval(p,.63,.96);
 const foyerWidth=Math.max(w,h*16/9),foyerHeight=foyerWidth*9/16;
 const passageX=.512,passageY=.42;
 const passScale=Math.max(w/(foyerWidth*.37),h/(foyerHeight*.59))*1.16;
 const hallScale=wallScale*Math.pow(passScale,walk);
 const hallX=doorX-(.5+(passageX-.5)*walk)*foyerWidth*hallScale;
 const hallY=doorY-(.5+(passageY-.5)*walk)*foyerHeight*hallScale;
 foyer.style.width=foyerWidth+'px';
 foyer.style.transform='translate('+hallX+'px,'+hallY+'px) scale('+hallScale+')';
 const roomX=hallX+passageX*foyerWidth*hallScale;
 const roomY=hallY+passageY*foyerHeight*hallScale;
 const roomScale=wallScale*(.70+.30*walk);
 interior.style.transform=reduced.matches?'none':'translate('+(roomX-w/2)+'px,'+(roomY-h/2)+'px) scale('+roomScale+')';
 updateRoomHeader(reduced.matches ? interior.getBoundingClientRect().top < siteHeader.offsetHeight : p >= .93);
 const shown=reduced.matches?1:interval(p,.93,1);
 welcome.style.opacity=shown;welcome.style.visibility=shown?'visible':'hidden';
 step.textContent=p>.90?'Explore services ↓':'Step inside ↓';
 skip.style.visibility=p>.90?'hidden':'visible';
}
function queue(){if(!pending){pending=true;requestAnimationFrame(render)}}
function stop(){cancelAnimationFrame(playback);playback=0}
step.onclick=()=>{
 stop();
 const end=tour.offsetTop+tour.offsetHeight-stage.clientHeight,start=scrollY;
 if(start>=end*.90){document.querySelector('#local-teams').scrollIntoView({behavior:reduced.matches?'instant':'smooth'});return}
 const t0=performance.now(),duration=Math.max(650,7300*(end-start)/Math.max(1,end));
 function advance(now){const t=limit((now-t0)/duration);scrollTo(0,start+(end-start)*t);if(t<1)playback=requestAnimationFrame(advance)}
 playback=requestAnimationFrame(advance);
};
for(const event of ['wheel','touchstart','pointerdown','keydown'])addEventListener(event,stop,{passive:true});
addEventListener('scroll',queue,{passive:true});addEventListener('resize',queue);reduced.addEventListener('change',queue);render();

// A supplied local film also works directly from file:// without a web server.
const filmMode=new URLSearchParams(location.search).get('film');
if(filmMode && !reduced.matches){
 const load=source=>startCabinFilm(source).catch(error=>alert(error.message));
 if(filmMode==='reference')load('https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261127_014700_cfdc3835-d021-419a-ad73-909b401af7a4.mp4');
 if(filmMode==='local'){
  const picker=document.createElement('input');
  picker.type='file';picker.accept='video/mp4';picker.setAttribute('aria-label','Select Denver tour MP4');
  document.querySelector('.foot').prepend(picker);
  picker.onchange=async()=>{if(picker.files[0]){const file=picker.files[0];picker.remove();await load(file)}};
 }
}

// Touch devices use the scroll-driven exterior, foyer and living-room layers.
// This keeps the fly-in independent of mobile media preload and seek policies.
if (!filmMode) {
 const layeredTour = matchMedia('(pointer: coarse), (max-width: 700px)');
 const video = document.createElement('video');
 video.className = 'tour-film native-tour';
 video.setAttribute('aria-hidden','true');
 video.playsInline = true;
 video.muted = true;
 video.preload = 'auto';
 video.poster = 'assets/tour-opening.jpg';
 let scene, targetFrame = 0, failed = false;
 function seek() {
  if (!scene || video.seeking || !Number.isFinite(video.duration) || video.readyState < 2) return;
  const time = Math.min(targetFrame / 24, video.duration - 1 / 24);
  if (Math.abs(video.currentTime - time) >= 1 / 48) video.currentTime = time;
 }
 function stopFilm() {
  if (!scene) return;
  renderNativeFilm = undefined;
  title.style.removeProperty("transform");
  welcome.style.removeProperty("transform");
  scene = null;
  document.documentElement.classList.remove('film-ready');
  delete stage.dataset.roomFrame;
  video.remove();
  video.removeAttribute('src');
  video.load();
  queue();
 }
 function syncFilm() {
  if (layeredTour.matches || reduced.matches || failed) { stopFilm(); return; }
  if (scene) return;
  stage.prepend(video);
  document.documentElement.classList.add('film-ready');
  video.src = 'assets/denver-scroll.mp4';
  scene = true;
  renderNativeFilm = scroll => {
   const time = scroll * 3.15;
   const progress = limit((time - .8) / 2.2);
   targetFrame = Math.round(progress * 240);
   video.style.objectPosition = (70 - 20 * progress) + '% center';
   const exit = limit((time - .3) / .5);
   title.style.transform = 'translateX(' + (-115 * exit) + '%)';
   title.style.opacity = 1 - exit;
   roof.style.transform = 'none';
   roof.style.visibility = time < .8 ? 'visible' : 'hidden';
   const shown = limit((time - 2.736) / .264);
   welcome.style.visibility = shown ? 'visible' : 'hidden';
   welcome.style.opacity = shown;
   welcome.style.transform = 'translateY(' + (18 * (1 - shown)) + 'px)';
   stage.dataset.roomFrame = String(progress >= .88);
   seek();
  };
  queue();
 }
 video.addEventListener('loadeddata',seek);
 video.addEventListener('seeked',seek);
 video.addEventListener('error',() => { if (video.hasAttribute('src')) { failed = true; stopFilm(); } });
 layeredTour.addEventListener('change',syncFilm);
 reduced.addEventListener('change',syncFilm);
 syncFilm();
}

const audienceCards = document.querySelectorAll('.audience-card');
const performancePanel = document.getElementById('owner-performance');
function selectAudience(id) {
 const showPerformance = id === 'owners';
 performancePanel.hidden = !showPerformance;
 document.getElementById('rental-analysis').hidden = !showPerformance;
 document.getElementById('management-services').hidden = !showPerformance;
 document.querySelector('#owners .audience-choice').setAttribute('aria-expanded', String(showPerformance));
 for (const card of audienceCards) {
  card.querySelector('.audience-choice').setAttribute('aria-pressed', String(card.id === id));
 }
}
for (const card of audienceCards) {
 card.addEventListener('click', () => selectAudience(card.id));
}
function syncAudienceAnchor() {
 const target = document.getElementById(location.hash.slice(1));
 if (target?.closest('#management-services, #rental-analysis')) selectAudience('owners');
 if (target?.matches('.audience-card')) selectAudience(target.id);
}
addEventListener('hashchange', syncAudienceAnchor);
document.querySelectorAll('a[href="#owners"], a[href="#residents"]').forEach(link =>
 link.addEventListener('click', () => selectAudience(link.hash.slice(1)))
);
syncAudienceAnchor();
