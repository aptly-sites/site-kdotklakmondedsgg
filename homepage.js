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
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const limit=value=>Math.max(0,Math.min(1,value));
const smooth=value=>value*value*(3-2*value);
const interval=(value,start,end)=>smooth(limit((value-start)/(end-start)));
let pending=false, playback=0;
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

// Local previews cannot fetch sibling MP4 files under file://. Load the
// same encoded film as a Blob there, and stream the MP4 on a served site.
if (!filmMode && !reduced.matches) {
 const launch = source => startCabinFilm(source).catch(error => console.warn('Tour fallback:', error.message));
 if (location.protocol === 'file:') {
  const bundle = document.createElement('script');
  bundle.src = 'assets/tour-local.js';
  bundle.onload = () => {
   const data = Uint8Array.from(atob(window.copperTourData), char => char.charCodeAt(0));
   delete window.copperTourData;
   launch(new Blob([data], {type:'video/mp4'}));
  };
  document.head.append(bundle);
 } else {
  launch('assets/denver-walkthrough.mp4');
 }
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

const servicesGrid = document.querySelector('.management-grid');
if (servicesGrid) {
  const cards = servicesGrid.querySelectorAll('.service-card');
  const chromaMotion = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  let pointer = null;
  let frame = 0;

  function paintSpotlight() {
    frame = 0;
    const bounds = Array.from(cards, card => card.getBoundingClientRect());
    cards.forEach((card, index) => {
      card.style.setProperty('--spot-x', pointer.clientX - bounds[index].left + 'px');
      card.style.setProperty('--spot-y', pointer.clientY - bounds[index].top + 'px');
    });
  }

  function scheduleSpotlight() {
    if (pointer && !frame) frame = requestAnimationFrame(paintSpotlight);
  }

  function clearSpotlight() {
    cancelAnimationFrame(frame);
    frame = 0;
    pointer = null;
    cards.forEach(card => {
      card.style.removeProperty('--spot-x');
      card.style.removeProperty('--spot-y');
    });
  }

  servicesGrid.dataset.chroma = '';
  servicesGrid.addEventListener('pointermove', event => {
    if (!chromaMotion.matches || event.pointerType === 'touch') return;
    pointer = event;
    scheduleSpotlight();
  });
  servicesGrid.addEventListener('pointerleave', clearSpotlight);
  servicesGrid.addEventListener('pointercancel', clearSpotlight);
  chromaMotion.addEventListener('change', clearSpotlight);
  window.addEventListener('scroll', scheduleSpotlight, { passive: true });
  window.addEventListener('resize', scheduleSpotlight);
}


// Each character sits on its own drum. Changing guarantee spins every drum to its new character,
// left to right, with motion blur that clears as the drum slows.
// Icons: Phosphor Icons, duotone (MIT).
(() => {
  const section = document.getElementById('owner-guarantees');
  const plate = section.querySelector('.figure-panel'), cv = plate.querySelector('canvas'), c = cv.getContext('2d');
  const cap = plate.querySelector('.caption'), rows = [...section.querySelectorAll('li')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)'), phone = matchMedia('(max-width: 860px)');
  const SPIN = 1500, STAGGER = 110, MOVE = 900, ARC = .82;   // ms, ms, ms, radians between characters
  const DIGITS = '0123456789', LETTERS = 'aenortdy';
  let active = -1, raf = 0, start = 0, W = 0, H = 0, D = 1, size = 0, size0 = 0, size1 = 0, cols = [];

  const font = px => { c.font = `400 ${px}px "Bree Serif", Georgia, serif`; };
  const spinEase = t => 1 - Math.pow(1 - Math.pow(t, 1.5), 4);
  const moveEase = t => 1 - Math.pow(1 - t, 4);
  const clamp = t => Math.max(0, Math.min(1, t));

  function fit() {
    W = plate.clientWidth; H = plate.clientHeight; D = Math.min(2, devicePixelRatio || 1);
    cv.width = W * D; cv.height = H * D;
    return W > 0;
  }
  // Centre of every character, in ems, so size and position can glide between figures.
  function measure(text) {
    c.setTransform(1, 0, 0, 1, 0, 0); c.letterSpacing = '0px'; font(100);
    const w = s => c.measureText(s).width / 100, TIGHT = .045;
    const at = [...text].map((ch, i) => w(text.slice(0, i + 1)) - w(ch) / 2 - i * TIGHT);
    return { at, size: Math.min(230, (W - 88) / (w(text) - (text.length - 1) * TIGHT)) };
  }
  function aim(text, spin) {
    const m = measure(text), n = Math.max(cols.length, text.length);
    size0 = size || m.size; size1 = m.size;
    for (let i = 0; i < n; i++) {
      const last = m.at[m.at.length - 1];
      const k = cols[i] ||= { strip: [' '], p: 0, x: m.at[i] };
      const from = Math.floor(k.p), ch = text[i] || ' ';
      const pool = /[a-z]/i.test(ch) ? LETTERS : DIGITS;
      k.strip = k.strip.slice(from, from + 2); k.p -= from;
      // Blank ends and punctuation turn less, so the figure never reads as noise.
      const turns = !spin ? 0 : ch === ' ' ? 2 : 11 + i * 2, seed = Math.random() * 10 | 0;
      for (let j = 0; j < turns; j++) k.strip.push(ch === ' ' ? ' ' : pool[(seed + j) % pool.length]);
      k.strip.push(ch);
      k.p0 = k.p; k.p1 = k.strip.length - 1; k.x0 = k.x; k.x1 = m.at[i] ?? last;
    }
  }
  function draw(ms) {
    size = size0 + (size1 - size0) * moveEase(clamp(ms / MOVE));
    c.setTransform(D, 0, 0, D, 0, 0); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, W, H);
    c.globalCompositeOperation = 'lighter'; c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    font(size);
    const mid = H * .43, R = size * 1.02;
    cols.forEach((k, i) => {
      const pos = t => k.p0 + (k.p1 - k.p0) * spinEase(clamp((t - i * STAGGER) / SPIN));
      k.p = pos(ms); k.x = k.x0 + (k.x1 - k.x0) * moveEase(clamp(ms / MOVE));
      const back = pos(ms - 14), travel = k.p - back, n = Math.max(1, Math.min(18, Math.ceil(travel * size / 4)));
      const rest = clamp(travel * 14);            // 0 when still: the neighbours fade out as the drum stops
      for (let q = 0; q < n; q++) {
        const p = n === 1 ? k.p : back + travel * (q + .5) / n;
        for (let j = Math.max(0, Math.floor(p) - 1); j <= Math.min(k.strip.length - 1, Math.floor(p) + 2); j++) {
          const a = (p - j) * ARC, cos = Math.cos(a);
          if (cos <= .05 || k.strip[j] === ' ') continue;
          const near = clamp(1 - Math.abs(p - j)), alpha = cos * cos * (near + (1 - near) * rest) / n;
          c.globalAlpha = alpha;
          c.setTransform(D, 0, 0, D * cos, (44 + k.x * size) * D, (mid + R * Math.sin(a)) * D);
          c.fillText(k.strip[j], 0, size * .36);
        }
      }
    });
    // Tint everything drawn so far with one copper sheen across the figure.
    c.setTransform(D, 0, 0, D, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-in';
    const g = c.createLinearGradient(44, mid - size * .5, W - 44, mid + size * .5);
    g.addColorStop(0, '#f3c5ad'); g.addColorStop(.5, '#d9977a'); g.addColorStop(1, '#bd7455');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
  }
  const length = () => SPIN + STAGGER * (cols.length - 1);
  function settle() { cols = cols.filter((k, i) => i < rows[active].dataset.fig.length); }
  function tick(now) {
    const ms = Math.max(0, now - start), end = length(); draw(Math.min(ms, end));
    if (ms < end) raf = requestAnimationFrame(tick); else { raf = 0; settle(); }
  }
  function show(i) {
    if (i === active) return;
    active = i;
    rows.forEach((r, k) => {
      r.classList.toggle('on', k === i);
      r.querySelector('button').setAttribute('aria-pressed', String(k === i));
    });
    cap.textContent = rows[i].dataset.cap;
    if (!reduced.matches) cap.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 600, easing: 'cubic-bezier(.2,.8,.2,1)' });
    cancelAnimationFrame(raf); raf = 0;
    if (phone.matches || (!W && !fit())) return;
    aim(rows[i].dataset.fig, !reduced.matches);
    if (reduced.matches) { draw(1e6); return settle(); }
    start = performance.now(); raf = requestAnimationFrame(tick);
  }
  rows.forEach((r, i) => {
    let wait;
    // A short pause stops the drums re-spinning while the cursor just passes through.
    r.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && !phone.matches) wait = setTimeout(show, 90, i); });
    r.addEventListener('pointerleave', () => clearTimeout(wait));
    r.addEventListener('click', () => show(i));
  });
  new ResizeObserver(() => {
    if (!fit() || active < 0) return;
    cancelAnimationFrame(raf); raf = 0; cols = []; size = 0;
    aim(rows[active].dataset.fig, false); draw(1e6);
  }).observe(plate);
  // On phones the card crossing the middle of the screen is the active one.
  const middle = new IntersectionObserver(es => {
    if (phone.matches) for (const e of es) if (e.isIntersecting) show(rows.indexOf(e.target));
  }, { rootMargin: '-45% 0px -45% 0px' });
  rows.forEach(r => middle.observe(r));
  Promise.race([document.fonts.load('400 100px "Bree Serif"', '$0123'), new Promise(r => setTimeout(r, 2000))]).catch(() => {}).then(() => {
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); if (active < 0) show(0); } }, { threshold: .2 });
    io.observe(section.querySelector('.layout'));
  });
})();

const analysisForm = document.querySelector('.analysis-form');
analysisForm.addEventListener('submit', event => {
  event.preventDefault();
  const fields = new FormData(analysisForm);
  analysisForm.querySelector('output').textContent =
    'Preview for ' + fields.get('name') + ': ' + fields.get('propertyType') + ' at ' +
    fields.get('address') + '. Your goal: ' + fields.get('goal') + '. No request has been sent.';
});
analysisForm.addEventListener('input', () => {
  analysisForm.querySelector('output').textContent = '';
});

const communityMap = L.map('community-map', {
  scrollWheelZoom: false, minZoom: 9, maxZoom: 12,
  maxBounds: [[39.74, -105.19], [40.07, -104.7]], maxBoundsViscosity: 1
});
// The bundled regional basemap uses the same projection as the city markers.
const regionalBounds = L.latLngBounds(
  communityMap.unproject([210 * 256, 391 * 256], 10),
  communityMap.unproject([217 * 256, 386 * 256], 10)
);
L.tileLayer('assets/denver-map/{x}/{y}.jpg', {
  minNativeZoom: 10, maxNativeZoom: 10, noWrap: true,
  bounds: regionalBounds.pad(-0.00001),
  attribution:'Tiles: <a href="https://www.arcgis.com/home/item.html?id=30e5fe3149c34df1ba922e6f5bbf808f">Esri World Topographic Map</a> and contributors'
}).addTo(communityMap);
const cityCards = [...document.querySelectorAll('.city-card')];
const cityMarkers = cityCards.map((card, index) => {
  const name = card.textContent;
  const marker = L.marker([Number(card.dataset.lat), Number(card.dataset.lon)], {
    title:name, alt:name, icon:L.divIcon({className:'city-pin', html:name, iconAnchor:[4,10]})
  }).addTo(communityMap);
  function selectCity() {
    cityCards.forEach((item, i) => {
      item.setAttribute('aria-pressed', String(i === index));
      cityMarkers[i].getElement().classList.toggle('current', i === index);
    });
    communityMap.setView(marker.getLatLng(), 12);
  }
  card.addEventListener('click', selectCity);
  marker.on('click', selectCity);
  return marker;
});
function fitCommunities() {
  if (!communityMap.getContainer().clientWidth) return;
  communityMap.invalidateSize();
  communityMap.fitBounds(L.latLngBounds(cityMarkers.map(marker => marker.getLatLng())), {paddingTopLeft:[15,24],paddingBottomRight:[86,24]});
  cityCards.forEach((card,i) => {
    card.setAttribute('aria-pressed','false');
    cityMarkers[i].getElement().classList.remove('current');
  });
}
new ResizeObserver(fitCommunities).observe(communityMap.getContainer());
fitCommunities();

const navToggle = document.querySelector('.nav-toggle');
const primaryNav = document.getElementById('primary-nav');
const loginMenu = primaryNav.querySelector('.login-menu');
function closePrimaryNav() {
  navToggle.setAttribute('aria-expanded', 'false');
  loginMenu.open = false;
}
navToggle.addEventListener('click', () => {
  if (navToggle.getAttribute('aria-expanded') === 'true') closePrimaryNav();
  else navToggle.setAttribute('aria-expanded', 'true');
});
document.addEventListener('click', event => {
  if (event.target.closest('#primary-nav a') || !event.target.closest('header')) closePrimaryNav();
});
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  if (loginMenu.open) {
    loginMenu.open = false;
    loginMenu.querySelector('summary').focus();
  } else if (navToggle.getAttribute('aria-expanded') === 'true') {
    closePrimaryNav();
    navToggle.focus();
  }
});

const reviewSection = document.querySelector('.client-reviews');
const reviewWall = reviewSection.querySelector('.review-wall');
const reviewCards = [...reviewWall.children];
const readReviews = reviewSection.querySelector('[data-read]');
const pauseReviews = reviewSection.querySelector('[data-pause]');
const smallReviews = matchMedia('(max-width:700px)');
const staticReviews = matchMedia('(prefers-reduced-motion:reduce)');
function layoutReviews() {
  const moving = !staticReviews.matches && readReviews.getAttribute('aria-expanded') === 'false';
  const count = smallReviews.matches ? 1 : 2;
  reviewSection.classList.toggle('moving', moving);
  pauseReviews.hidden = !moving;
  readReviews.hidden = staticReviews.matches;
  reviewWall.replaceChildren();
  for (let col = 0; col < count; col++) {
    const track = document.createElement('div');
    track.className = 'review-track';
    const group = document.createElement('div');
    group.className = 'review-group';
    group.append(...reviewCards.filter((_, index) => index % count === col));
    track.append(group);
    if (moving) {
      const duplicate = group.cloneNode(true);
      duplicate.setAttribute('aria-hidden','true');
      duplicate.querySelectorAll('a').forEach(link => {link.tabIndex = -1;});
      track.append(duplicate);
    }
    reviewWall.append(track);
  }
}
readReviews.addEventListener('click', () => {
  const expand = readReviews.getAttribute('aria-expanded') === 'false';
  readReviews.setAttribute('aria-expanded', String(expand));
  readReviews.textContent = expand ? 'Show scrolling wall' : 'Read all reviews';
  layoutReviews();
});
pauseReviews.addEventListener('click', () => {
  const paused = reviewSection.classList.toggle('paused');
  pauseReviews.textContent = paused ? 'Resume motion' : 'Pause motion';
});
smallReviews.addEventListener('change',layoutReviews);
staticReviews.addEventListener('change',layoutReviews);
layoutReviews();
