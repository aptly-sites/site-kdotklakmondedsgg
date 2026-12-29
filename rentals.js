(() => {
  const company = 'kDoTkLAKmonDedSGG';
  const portal = 'https://portal.getaptly.com/search/' + company + '/';
  const searchPage = 'homes-for-rent.html';
  const $ = id => document.getElementById(id);
  const form = $('rental-filters');
  const market = form?.dataset.market;
  const params = new URLSearchParams(location.search);
  function savedIds(key){
    try{return JSON.parse(sessionStorage.getItem('cv-'+key)||'[]').filter(id=>typeof id==='string');}catch{return [];}
  }
  function saveIds(key,ids){
    try{sessionStorage.setItem('cv-'+key,JSON.stringify([...ids]));}catch{/* Private browsing can disable storage. */}
  }
  try{sessionStorage.removeItem('cv-compare');}catch{/* Storage may be disabled. */}
  const recent=savedIds('recent');
  let availableCities = [], homes = [], visible = [], map, markers, mapMode = false;
  function node(tag, text, cls) {
    const item = document.createElement(tag);
    if (text != null) item.textContent = text;
    if (cls) item.className = cls;
    return item;
  }
  function button(text, fn) {
    const item = node('button', text);
    item.type = 'button'; item.onclick = fn; return item;
  }
  function link(text, url, cls) {
    const item = node('a', text, cls);
    item.href = url; return item;
  }
  function safe(value) {
    try {const url = new URL(value); return url.protocol === 'https:' ? url.href : '';} catch {return '';}
  }
  const number = v => v == null || v === '' || !Number.isFinite(+v) || +v < 0 ? null : +v;
  const money = n => n == null ? 'Contact for pricing' : n.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:2,minimumFractionDigits:0});
  function normalize(raw) {
    const a = raw.address || {};
    const coords = a.geopoint || [];
    const cents = number(raw.marketRent?.amount);
    return {raw,id:raw._id,title:raw.marketingName || raw.name || a.address,street:a.address || raw.name,city:a.city || '',region:a.stateCode || '',zip:a.postalCode || '',
      price:cents == null ? null : cents/100, beds:number(raw.beds), baths:number(raw.baths),area:number(raw.totalArea),
      coords:coords.length===2 && coords.every(Number.isFinite) && Math.abs(coords[0])<=180 && Math.abs(coords[1])<=90 && coords.some(Boolean) ? [coords[1],coords[0]] : null,
      photos:[...new Set([...(raw.photo || []),...(raw.marketingFiles || [])].map(safe).filter(Boolean))],
      tour:safe(raw.showingUrl || raw.aptlyShowings?.link),apply:safe(raw.applicationUrl || raw.aptlyScreening?.link),video:safe(raw.virtualTourUrl)};
  }
  const cityLine = h => [h.city,h.region,h.zip].filter(Boolean).join(' ');
  const facts = h => [h.beds!=null && h.beds+' beds',h.baths!=null && h.baths+' baths',h.area!=null && h.area.toLocaleString()+' sq ft'].filter(Boolean);
  function detailUrl(h) {const p = new URLSearchParams(location.search);if(market)p.set('from',market.toLowerCase());p.set('id',h.id);return 'rental-detail.html?'+p;}
  function listingShareUrl(h){return location.protocol==='file:'?'https://portal.getaptly.com/'+company+'/applicant/listing/'+encodeURIComponent(h.id)+'/':new URL('rental-detail.html?id='+encodeURIComponent(h.id),location.href).href;}
  function actions(h) {
    const row=node('div',null,'actions');
    row.append(link('Schedule Tour',h.tour||'contact.html','rent-action primary'));
    row.append(link('Apply',h.apply||portal,'rent-action primary'));return row;
  }
  function dialog(title) {
    const d=node('dialog',null,'rental-dialog');d.setAttribute('aria-label',title);
    d.append(button('Close',()=>d.close()));d.onclose=()=>d.remove();document.body.append(d);return d;
  }
  let cardEvents;
  function card(h) {
    const el=node('article',null,'home-card');el.id='home-'+h.id;el.tabIndex=-1;
    const url=detailUrl(h);
    const frame=h.photos.length?listingPhotoStack(h.photos,h.street,node,cardEvents.signal):link('View home details',url);
    const copy=node('div',null,'home-copy'), title=node('h3');title.append(link(h.street,url));
    const tools=button('Compare and Share',()=>{
      const panel=dialog('Compare and Share');
      const heading=node('h2',h.street);
      const toggle=button('Compare this home',()=>{panel.close();chooseHomes(h);});
      const status=node('p');status.setAttribute('role','status');
      const share=button('Copy listing link',async()=>{
        try{await navigator.clipboard.writeText(listingShareUrl(h));status.textContent='Listing link copied.';}
        catch{const field=node('input');field.readOnly=true;field.value=listingShareUrl(h);field.ariaLabel='Listing link';status.replaceChildren(field);field.select();}
      });
      panel.append(heading,toggle,share,status);panel.showModal();
    });
    tools.className='compare-share';
    copy.append(node('strong',money(h.price)+(h.price!=null?' / mo':'')),title,node('p',cityLine(h)),node('p',facts(h).join(' · ')),tools);el.append(frame,copy);
    function highlight(on){markers?.eachLayer(m=>{if(m.homeIds.includes(h.id))m.getElement()?.classList.toggle('active',on);});}
    el.onmouseenter=el.onfocusin=()=>highlight(true);el.onmouseleave=el.onfocusout=()=>highlight(false);return el;
  }
  function thumbnail(h){
    const img=new Image();img.alt='';img.loading='lazy';img.src=h.photos[0];return img;
  }
  function chooseHomes(current,initial=[]){
    const d=dialog('Choose homes to compare');d.classList.add('compare-panel');
    const draft=new Set(initial);
    const listings=new Map(homes.map(h=>[h.id,h]));
    if(current)listings.set(current.id,current);
    const choices=node('div',null,'compare-choices'),tray=node('div',null,'compare-tray');
    d.append(node('h2',current?'Compare this home':'Compare homes'));
    if(current)d.append(node('p',current.street+', '+cityLine(current)));
    d.append(choices,tray);
    const checks=new Map();
    function group(title,ids){
      if(!ids.length)return;
      choices.append(node('h3',title));
      const grid=node('div',null,'compare-options');choices.append(grid);
      for(const id of ids){
        const h=listings.get(id),label=node('label'),check=node('input'),info=node('span');
        check.type='checkbox';checks.set(id,check);
        check.onchange=()=>{if(check.checked)draft.add(id);else draft.delete(id);refresh();};
        if(h.photos.length)label.append(thumbnail(h));
        info.append(node('strong',h.street),node('small',cityLine(h)),node('small',money(h.price)+' · '+facts(h).join(' · ')));
        label.append(info,check);grid.append(label);
      }
    }
    const viewed=[...new Set([...(current?[current.id]:[]),...recent])].filter(id=>listings.has(id));
    group('Recently viewed homes',viewed);
    group('Available homes',[...listings.keys()].filter(id=>!viewed.includes(id)));
    const submit=button('',()=>{
      d.close();compare(draft);
    });
    const clear=button('Clear',()=>{draft.clear();refresh();});
    function refresh(){
      clear.disabled=!draft.size;
      for(const [id,check] of checks){check.checked=draft.has(id);check.disabled=!check.checked&&draft.size>=5;}
      const picks=node('div',null,'compare-picks');
      for(const id of draft){
        const h=listings.get(id),chip=button('×',()=>{draft.delete(id);refresh();});
        chip.ariaLabel='Remove '+h.street;
        if(h.photos.length)chip.prepend(thumbnail(h));else chip.prepend(h.street);
        picks.append(chip);
      }
      submit.textContent='Compare '+draft.size+(draft.size===1?' home':' homes');submit.disabled=draft.size<2||draft.size>5;
      tray.replaceChildren(node('span','Choose 2–5 homes'),picks,clear,submit);
    }
    refresh();d.showModal();
  }
  function tourPlayer(h,id){
    const frame=node('iframe');
    frame.title='Video tour of '+h.street;
    frame.referrerPolicy='strict-origin-when-cross-origin';
    frame.allow='encrypted-media; picture-in-picture; fullscreen';
    frame.allowFullscreen=true;
    frame.src=id?'https://www.youtube-nocookie.com/embed/'+id+'?autoplay=0&controls=1&playsinline=1':h.video;
    // A file preview has no HTTP origin to identify it to YouTube.
    if(id && location.protocol==='file:')frame.src='http://127.0.0.1:4832/tour-preview.html?video='+encodeURIComponent(id);
    return frame;
  }
  function compare(selected){
    const d=dialog('Compare homes');d.classList.add('compare-panel','compare-results');
    const table=node('table'),scroll=node('div',null,'compare-scroll');
    const toolbar=node('div',null,'compare-toolbar'),close=d.firstElementChild;
    toolbar.append(node('h2','Compare homes'),button('Edit selection',()=>{d.close();chooseHomes(null,selected);}),button('Clear',()=>{d.close();chooseHomes();}),close);
    scroll.append(table);d.append(toolbar,scroll);
    let maps=[];
    function clearMaps(){maps.forEach(map=>map.remove());maps=[];}
    d.addEventListener('close',clearMaps);
    function render(){
      const picked=[...selected].map(id=>homes.find(h=>h.id===id)).filter(Boolean);
      clearMaps();table.replaceChildren();
      const row=table.insertRow();row.append(node('th','Home'));
      for(const h of picked){
        const cell=node('th'),address=link(h.street+', '+cityLine(h),detailUrl(h));
        if(h.photos.length)address.prepend(thumbnail(h));
        const remove=button('×',()=>{selected.delete(h.id);if(selected.size<2){d.close();chooseHomes(null,selected);}else render();});
        remove.ariaLabel='Remove '+h.street;remove.className='compare-remove';cell.className='compare-home';cell.append(address,remove);row.append(cell);
      }
      for(const [label,value] of [['Monthly base rent',h=>money(h.price)],['Bedrooms',h=>h.beds],['Bathrooms',h=>h.baths],['Square feet',h=>h.area?.toLocaleString()],['Availability',h=>listingAvailability(h.raw.availableDate)?.text],['Home type',h=>h.raw.unitType],['Parking',h=>h.raw.parkingType],['Deposit',h=>h.raw.deposit?.amount!=null?money(h.raw.deposit.amount/100):null],['Pets',h=>h.raw.petRestrictions?.join(', ')],['Amenities',h=>h.raw.unitAmenities?.join(', ')]]){
        const r=table.insertRow();r.append(node('th',label));picked.forEach(h=>r.append(node('td',value(h)|| (value(h)===0?'0':'Not listed'))));
      }
      const locations=table.insertRow(),tours=table.insertRow(),links=table.insertRow();
      locations.append(node('th','Location'));tours.append(node('th','Virtual tour'));links.append(node('th','Visit or apply'));
      for(const h of picked){
        const loc=locations.insertCell(),tour=tours.insertCell();
        if(h.coords && window.L){
          const box=node('div',null,'compare-map');box.ariaLabel='Location of '+h.street;loc.append(box);
          const atlas=L.map(box,{zoomControl:false,scrollWheelZoom:false,dragging:false,touchZoom:false,doubleClickZoom:false,keyboard:false,boxZoom:false}).setView(h.coords,13);
          maps.push(atlas);addDenverBasemap(atlas);
          L.circleMarker(h.coords,{radius:7,color:'white',fillColor:'#174637',fillOpacity:1}).addTo(atlas);
        }else loc.append(link('View location','https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(h.street+' '+cityLine(h))));
        if(h.video)tour.append(button('View virtual tour',()=>{
          const player=dialog('Virtual tour of '+h.street);player.classList.add('compare-tour');
          player.append(node('h2',h.street),tourPlayer(h,youtubeTourId(h.video)),link('Open tour separately',h.video));player.showModal();
        }));
        else tour.textContent='Not listed';
        links.insertCell().append(actions(h));
      }
      requestAnimationFrame(()=>maps.forEach(map=>map.invalidateSize()));
    }
    d.showModal();render();
  }
  let active=0, deckPosition=0, deckTarget=0;
  let resumeAt=0;
  const reducedMotion=(window.copperVineMotion || matchMedia('(prefers-reduced-motion: reduce)'));
  let paused=reducedMotion.matches;
  function selectHome(index){
    if(!visible.length)return;
    resumeAt=performance.now()+1500;
    deckTarget=index+visible.length*Math.round((deckPosition-index)/visible.length);
  }
  function paintDeck(position,force=false){
    const count=visible.length;
    deckPosition=position;
    const previous=active;
    active=((Math.round(position)%count)+count)%count;
    const deck=$('home-deck');
    [...deck.children].forEach((item,i)=>{
      const delta=i-position;
      const distance=delta-count*Math.round(delta/count);
      item.style.setProperty('--offset',distance);
      item.tabIndex=i===active?0:-1;
      item.toggleAttribute('data-current',i===active);
    });
    if(!force && previous===active)return;
    $('deck-position').textContent=(active+1)+' of '+visible.length;
    markers?.eachLayer(marker=>marker.getElement()?.classList.toggle('active',marker.homeIds.includes(visible[active].id)));
  }
  function renderDeck(){
    const deck=$('home-deck');
    const previews=visible.map((home,index)=>{
      const item=link('',detailUrl(home),'deck-home');
      if(home.photos.length){const img=new Image();img.src=home.photos[0];img.alt='';img.draggable=false;item.append(img);}
      const caption=node('span',null,'deck-caption');
      caption.append(node('strong',money(home.price)+(home.price!=null?' / month':'')),node('b',home.street),node('small',[home.city,...facts(home)].filter(Boolean).join(' · ')));
      item.append(caption);item.draggable=false;
      item.onclick=event=>{if(suppressClick||active!==index){event.preventDefault();if(!suppressClick)selectHome(index);}};
      return item;
    });
    deck.replaceChildren(...previews);
    $('listing-layout').classList.toggle('no-results',!previews.length);
    $('deck-controls').hidden=!previews.length;
    $('deck-pause').hidden=previews.length<2;
    $('prev-home').disabled=$('next-home').disabled=previews.length<2;
    deckTarget=0;
    if(previews.length)paintDeck(0,true);
  }
  let suppressClick=false;
  function bindDeck(){
    const deck=$('home-deck');let start=null;
    const pause=$('deck-pause');
    const updatePause=()=>{pause.textContent=paused?'Play':'Pause';pause.setAttribute('aria-label',paused?'Play automatic pan':'Pause automatic pan');};
    updatePause();
    pause.onclick=()=>{paused=!paused;updatePause();};
    reducedMotion.addEventListener('change',event=>{paused=event.matches;updatePause();});
    let inView=false,lastFrame=0,frame=0;
    function glide(now){
      frame=0;
      if(!inView || document.hidden)return;
      const dt=lastFrame?Math.min(now-lastFrame,75):0;
      lastFrame=now;
      if(visible.length>1 && !mapMode){
        if(!paused && start===null && now>=resumeAt && !deck.matches(':hover,:focus-within') && !$('deck-controls').matches(':hover,:focus-within'))deckTarget+=dt*.00018;
        const diff=deckTarget-deckPosition;
        if(diff)paintDeck(reducedMotion.matches||Math.abs(diff)<.001?deckTarget:deckPosition+diff*(1-Math.exp(-dt/105)));
      }
      frame=requestAnimationFrame(glide);
    }
    function schedule(){
      cancelAnimationFrame(frame);
      lastFrame=0;
      if(inView && !document.hidden)frame=requestAnimationFrame(glide);
    }
    new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;schedule();}).observe(deck);
    document.addEventListener('visibilitychange',schedule);
    deck.addEventListener('wheel',event=>{
      if(event.ctrlKey || visible.length<2)return;
      const delta=Math.abs(event.deltaX)>Math.abs(event.deltaY)?event.deltaX:event.deltaY;
      if(!delta)return;
      event.preventDefault();
      const width=deck.children[active].offsetWidth || 260;
      const unit=event.deltaMode===1?16:event.deltaMode===2?width:1;
      resumeAt=performance.now()+1200;
      deckTarget+=delta*unit/(width+24);
    },{passive:false});
    deck.onpointerdown=e=>{
      if(e.button!==0||visible.length<2)return;
      start={x:e.clientX,position:deckPosition,time:performance.now(),moved:false};
      deckTarget=deckPosition;
    };
    deck.onpointermove=e=>{
      if(!start)return;
      const dx=start.x-e.clientX;
      if(!start.moved && Math.abs(dx)<5)return;
      start.moved=true;deck.setPointerCapture(e.pointerId);
      deckTarget=start.position+dx*1.4/(deck.children[0].offsetWidth+24);
    };
    function release(cancel){
      if(!start)return;
      if(start.moved){
        suppressClick=true;setTimeout(()=>{suppressClick=false;},0);
        const velocity=(deckTarget-start.position)/Math.max(80,performance.now()-start.time);
        deckTarget=Math.round(deckTarget+(cancel?0:Math.max(-2,Math.min(2,velocity*180))));
      }
      resumeAt=performance.now()+1700;start=null;
    }
    deck.onpointerup=()=>release(false);
    deck.onpointercancel=()=>release(true);
    deck.onpointerleave=()=>{if(start&&!start.moved)release(true);};
    deck.onkeydown=e=>{if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();const index=(active+(e.key==='ArrowRight'?1:-1)+visible.length)%visible.length;selectHome(index);deck.children[index].focus({preventScroll:true});}};
    $('prev-home').onclick=()=>selectHome(active-1);
    $('next-home').onclick=()=>selectHome(active+1);
  }
  function toggleMap(on){mapMode=on;$('listing-layout').classList.toggle('list-mode',on);$('map-toggle').textContent=on?'Map view':'List view';$('map-toggle').setAttribute('aria-pressed',on);if(!on){map?.invalidateSize();fitMap();selectHome(active);}}
  function drawMarkers(){
    markers.clearLayers();const groups=[];
    for(const h of visible.filter(h=>h.coords)){const point=map.latLngToLayerPoint(h.coords);let group=groups.find(g=>g.point.distanceTo(point)<56);if(!group){group={point,members:[]};groups.push(group);}group.members.push(h);}
    for(const {members} of groups){
      const h=members[0], grouped=members.length>1;
      const marker=L.marker(h.coords,{title:grouped?members.length+' homes':h.street,icon:L.divIcon({className:'rent-pin'+(grouped?' group':''),html:grouped?String(members.length):money(h.price),iconSize:null})}).addTo(markers);
      marker.homeIds=members.map(x=>x.id);
      const focusHome=x=>{const i=visible.findIndex(h=>h.id===x.id);selectHome(i);$('home-deck').children[i]?.focus({preventScroll:true});};
      marker.on('click',()=>{if(!grouped)return focusHome(h);if(map.getZoom()<17)return map.setView(h.coords,map.getZoom()+2);const list=node('div');members.forEach(x=>list.append(button(x.street,()=>focusHome(x))));marker.bindPopup(list).openPopup();});
    }
  }
  function fitMap(){if(!map)return;const coords=visible.filter(h=>h.coords).map(h=>h.coords);if(coords.length)map.fitBounds(coords,{paddingTopLeft:[40,32],paddingBottomRight:[40,Math.min(215,map.getSize().y*.4)],maxZoom:14});drawMarkers();}
  function addDenverBasemap(map){
    const bounds=L.latLngBounds(
      L.CRS.EPSG3857.pointToLatLng(L.point(210*256,391*256),10),
      L.CRS.EPSG3857.pointToLatLng(L.point(217*256,386*256),10)
    );
    const attribution='Tiles: Esri World Topographic Map and contributors';
    L.tileLayer('assets/denver-map/{x}/{y}.jpg',{
      minNativeZoom:10,maxNativeZoom:10,bounds:bounds.pad(-0.00001),noWrap:true,attribution
    }).addTo(map);
    // Detailed tiles overlay the packaged regional map as they arrive.
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',{
      noWrap:true,attribution
    }).addTo(map);
  }
  function initMap(){
    if(market){
      const browse=link('No current listings. Check out our listings in other cities.',searchPage);
      browse.className='empty-city-link';
      $('rental-map').after(browse);
    }
    if(!window.L){$('map-status').textContent='Map unavailable. Browse the homes in the list.';return;}
    map=L.map('rental-map',{scrollWheelZoom:false,minZoom:9,maxZoom:18}).setView([39.82,-104.98],10);
    addDenverBasemap(map);
    markers=L.layerGroup().addTo(map);map.on('zoomend',drawMarkers);
  }
  function renderSearch(){
    const v=Object.fromEntries(new FormData(form)),q=v.q.trim().toLowerCase();
    const roomLabels=[v.beds && v.beds+'+ beds',v.baths && v.baths+'+ baths'].filter(Boolean);
    $('rooms-value').textContent=roomLabels.join(' · ')||'Any';
    const minRent=v.min && money(Number(v.min)),maxRent=v.max && money(Number(v.max));
    $('price-value').textContent=minRent && maxRent ? minRent+' – '+maxRent : minRent ? minRent+'+' : maxRent ? 'Up to '+maxRent : 'Any';
    visible=homes.filter(h=>(!q || [h.title,h.street,cityLine(h)].join(' ').toLowerCase().includes(q)) && (!v.city||v.city.toLowerCase()===h.city.toLowerCase()) &&
      (!v.min||(h.price!=null&&h.price>=+v.min)) && (!v.max||(h.price!=null&&h.price<=+v.max)) && (!v.beds||h.beds>=+v.beds) && (!v.baths||h.baths>=+v.baths));
    if(v.sort)visible.sort((a,b)=>a.price==null?1:b.price==null?-1:(a.price-b.price)*(v.sort==='asc'?1:-1));
    const prices=homes.filter(h=>!v.city||h.city.toLowerCase()===v.city.toLowerCase()).map(h=>h.price).filter(n=>n!=null);
    const low=Math.min(...prices,Number(v.min||Infinity),Number(v.max||Infinity)),high=Math.max(...prices,Number(v.min||0),Number(v.max||0));
    const bins=Array(16).fill(0);
    for(const price of prices)bins[Math.min(15,Math.floor(16*(price-low)/Math.max(1,high-low)))]++;
    $('rent-histogram').replaceChildren(...bins.map(count=>{const bar=node('i');bar.style.height=(count?100*count/Math.max(...bins):3)+'%';return bar;}));
    for(const key of ['min','max']){const slider=form.elements[key+'Slider'];slider.disabled=!prices.length;slider.min=Number.isFinite(low)?low:0;slider.max=high;slider.value=v[key]||(key==='min'?slider.min:slider.max);delete v[key+'Slider'];}
    const url=new URL(location.href);for(const [k,val] of Object.entries(v)){if(val)url.searchParams.set(k,val);else url.searchParams.delete(k);}if(url.href!==location.href)history.replaceState(null,'',url);
    $('result-count').textContent=visible.length+' '+(visible.length===1?'home':'homes');const list=$('rental-cards');cardEvents?.abort();cardEvents=new AbortController();list.replaceChildren(...visible.map(card));
    if(market){
      const empty=!visible.length;
      $('listing-layout').classList.toggle('empty-city',empty);
      $('map-toggle').disabled=empty;
      if(empty) map?.invalidateSize();
    }
    if(!visible.length && !market)list.append(node('p',market ? 'No Westminster homes match your search right now.' : 'No available properties.'),link('Search all our listings',searchPage));fitMap();renderDeck();
  }
  function setupFilterDrawer(){
    const compact=matchMedia('(max-width:1160px)');
    const advanced=[...form.children].slice(2);
    const drawer=node('dialog',null,'filter-drawer');
    drawer.id='more-filters';drawer.setAttribute('aria-labelledby','more-filters-title');
    const title=node('h2','More filters');title.id='more-filters-title';
    const close=button('Close',()=>drawer.close());
    const heading=node('div',null,'drawer-heading');heading.append(title,close);
    const fields=node('div',null,'drawer-fields');
    const done=button('Show results',()=>drawer.close());
    drawer.append(heading,fields,done);
    const more=button('More',()=>drawer.showModal());
    more.className='more-filters-trigger';more.setAttribute('aria-haspopup','dialog');more.setAttribute('aria-controls',drawer.id);
    form.append(more,drawer);
    function resize(){
      more.hidden=!compact.matches;
      if(compact.matches)fields.append(...advanced);
      else{
        if(drawer.open)drawer.close();
        more.before(...advanced);
      }
    }
    drawer.addEventListener('click',event=>{
      if(event.target!==drawer)return;
      const rect=drawer.getBoundingClientRect();
      if(event.clientX<rect.left||event.clientX>rect.right)drawer.close();
    });
    compact.addEventListener('change',resize);resize();
  }
  function search(){
    if(market) params.delete('city');
    for(const city of availableCities.filter(city=>!market || city.toLowerCase()!==market.toLowerCase()))form.elements.city.add(new Option(city,city));
    if(params.get('city')&&![...form.elements.city.options].some(x=>x.value.toLowerCase()===params.get('city').toLowerCase()))form.elements.city.add(new Option(params.get('city'),params.get('city')));
    for(const key of ['q','city','min','max','beds','baths','sort'])if(params.has(key)){const el=form.elements[key];el.value=key==='city'?[...el.options].find(o=>o.value.toLowerCase()===params.get(key).toLowerCase())?.value:params.get(key);}
    setupFilterDrawer();
    form.hidden=false;$('result-tools').hidden=false;
    form.oninput=e=>{
      if(market && e.target.name==='city' && e.target.value!==market){
        const next=new URL(searchPage,location.href);
        for(const [key,value] of new FormData(form))if(value && !key.endsWith('Slider'))next.searchParams.set(key,value);
        location.assign(next.href);return;
      }
      if(e.target.type==='range'){const key=e.target.name==='minSlider'?'min':'max';form.elements[key].value=e.target.value;const other=key==='min'?'max':'min';if(form.elements[other].value && (key==='min'?+form.elements.min.value>+form.elements.max.value:+form.elements.max.value<+form.elements.min.value))form.elements[other].value=e.target.value;}renderSearch();};
    for(const menu of form.querySelectorAll('.rent-price')){
      document.addEventListener('click',event=>{if(!menu.contains(event.target))menu.open=false;});
      menu.onkeydown=event=>{
        if(event.key==='Escape' && menu.open){
          event.preventDefault();menu.open=false;menu.querySelector('summary').focus();
        }
      };
    }
    form.onsubmit=e=>{e.preventDefault();renderSearch();};form.onreset=()=>setTimeout(renderSearch);$('compare').disabled=homes.length<2;$('compare').onclick=()=>chooseHomes();$('map-toggle').onclick=()=>toggleMap(!mapMode);bindDeck();renderSearch();
  }
  function photoViewer(h, initial, opener){
    const d=dialog(h.street+' photos');d.classList.add('photo-room');
    const close=d.querySelector('button');close.textContent='← Return to listing';
    const rail=node('div',null,'photo-rail'),bar=node('div',null,'viewer-bar'),counter=node('span');
    counter.setAttribute('aria-live','polite');
    const thumbs=node('div',null,'photo-thumbs');
    let index=initial;
    function go(i,smooth=true){
      const target=(i+h.photos.length)%h.photos.length;
      rail.scrollTo({left:rail.children[target].offsetLeft-(rail.clientWidth-rail.children[target].clientWidth)/2,behavior:smooth&&!reducedMotion.matches?'smooth':'instant'});
    }
    const update=()=>{
      const center=rail.scrollLeft+rail.clientWidth/2;
      let nearest=0,best=Infinity;
      [...rail.children].forEach((slide,i)=>{
        const distance=Math.abs(slide.offsetLeft+slide.clientWidth/2-center);
        if(distance<best){best=distance;nearest=i;}
      });
      index=nearest;counter.textContent=(index+1)+' / '+h.photos.length;
      [...thumbs.children].forEach((thumb,i)=>thumb.setAttribute('aria-pressed',i===index));
      thumbs.children[index]?.scrollIntoView({block:'nearest',inline:'nearest'});
    };
    h.photos.forEach((src,i)=>{
      const img=new Image();img.alt=h.street+' — photo '+(i+1);img.loading=i===initial?'eager':'lazy';img.src=src;img.draggable=false;rail.append(img);
      const thumb=button('',()=>go(i));thumb.ariaLabel='Go to photo '+(i+1);
      const mini=new Image();mini.loading='lazy';mini.alt='';mini.src=src;thumb.append(mini);thumbs.append(thumb);
    });
    bar.append(close,node('strong',h.street),counter);
    if(h.photos.length>1)bar.append(button('Previous',()=>go(index-1)),button('Next',()=>go(index+1)));
    d.append(bar,rail,thumbs);rail.onscroll=update;
    let drag=null;
    rail.onpointerdown=e=>{if(e.pointerType!=='mouse'||e.button!==0)return;drag={x:e.clientX,left:rail.scrollLeft};rail.setPointerCapture(e.pointerId);rail.classList.add('dragging');};
    rail.onpointermove=e=>{if(drag)rail.scrollLeft=drag.left+drag.x-e.clientX;};
    rail.onlostpointercapture=()=>{drag=null;rail.classList.remove('dragging');};
    rail.onwheel=e=>{if(!e.ctrlKey&&Math.abs(e.deltaY)>Math.abs(e.deltaX)){e.preventDefault();go(index+Math.sign(e.deltaY));}};
    d.onkeydown=e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();go(index+(e.key==='ArrowRight'?1:-1));}};
    d.onclose=()=>{d.remove();opener.focus({preventScroll:true});};
    d.showModal();go(initial,false);update();close.focus();
  }
  function youtubeTourId(value){
    const url=new URL(value);
    const parts=url.pathname.split('/').filter(Boolean);
    let id;
    if(url.hostname==='youtu.be')id=parts[0];
    else if(['youtube.com','www.youtube.com','m.youtube.com','www.youtube-nocookie.com'].includes(url.hostname)){
      id=parts[0]==='watch'?url.searchParams.get('v'):['shorts','live','embed'].includes(parts[0])?parts[1]:null;
    }
    return /^[\w-]{11}$/.test(id||'')?id:null;
  }
  function photoWall(h){
    const group=node('div',null,'listing-photo-wall');
    const wall=node('div',null,'photo-masonry');
    const controls=node('div',null,'stack-controls');
    const count=Math.min(5,h.photos.length);
    const columns=Array.from({length:Math.min(3,count)},()=>node('div',null,'wall-column'));
    wall.append(...columns);
    wall.dataset.count=count;
    const indices=Array.from({length:count},(_,i)=>i);
    const tiles=indices.map((_,i)=>{
      const tile=button('',()=>photoViewer(h,indices[i],tile));
      tile.className='masonry-tile';
      const image=new Image();
      image.alt='';
      tile.append(image);
      columns[count>3 ? [0,1,2,1,2][i] : i].append(tile);
      return tile;
    });
    function paint(i){
      tiles[i].firstChild.src=h.photos[indices[i]];
      tiles[i].ariaLabel='Open photo '+(indices[i]+1)+' of '+h.photos.length;
    }
    tiles.forEach((_,i)=>paint(i));
    if(h.video){
      const tour=link('Virtual Tour',youtubeTourId(h.video)?'#tour':h.video);
      tour.prepend(summaryIcon('M12 2 21 7v10l-9 5-9-5V7z M3 7l9 5 9-5 M12 12v10'));
      controls.append(tour);
    }
    if(h.photos.length){
      const gallery=button(h.photos.length+(h.photos.length===1?' Photo':' Photos'),()=>photoViewer(h,indices[0],gallery));
      gallery.prepend(summaryIcon('M3 3h18v18H3z M4 18l6-6 4 4 3-4 4 4 M9 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0z'));
      controls.append(gallery);
    }
    if(h.photos.length>count){
      let slot=0,next=count;
      setInterval(()=>{
        if(reducedMotion.matches||document.hidden||document.querySelector('.photo-room')||group.matches(':hover,:focus-within'))return;
        const i=slot, image=tiles[i].firstChild;
        const flip=image.animate([{transform:'rotateY(0)'},{transform:'rotateY(-85deg)',opacity:.15}],{duration:280});
        flip.onfinish=()=>{
          indices[i]=next;paint(i);next=(next+1)%h.photos.length;
          image.animate([{transform:'rotateY(80deg)',opacity:.15},{transform:'rotateY(0)',opacity:1}],300);
        };
        slot=(slot+1)%count;
      },4500);
    }
    group.append(wall,controls);
    return group;
  }
  function schoolMap(container,h,schools){
    const toolbar=node('div',null,'school-tools'),split=node('div',null,'school-split'),footer=node('div',null,'school-footer');
    function filter(label,all,options){
      const field=node('label',label),select=node('select');
      select.add(new Option(all,''));
      options.forEach(([key,text])=>select.add(new Option(text,key)));
      field.append(select);toolbar.append(field);return select;
    }
    const types=[...new Set(schools.map(s=>s.type).filter(Boolean))].sort();
    const type=filter('School type','All schools',types.map(t=>[t,t[0].toUpperCase()+t.slice(1)]));
    const grade=filter('Grade level','All grade levels',[['p','Preschool'],['e','Elementary'],['m','Middle'],['h','High']]);
    let page=0,all=false;
    const count=node('span');count.setAttribute('role','status');
    const toggle=button('View all schools',()=>{all=!all;page=0;render();});
    toolbar.append(count,toggle);
    const canvas=node('div',null,'school-map'),list=node('ol',null,'school-directory');
    canvas.ariaLabel='Map of nearby schools';split.append(canvas,list);
    const credit=link('','https://www.greatschools.org/'),logo=new Image();logo.src='assets/greatschools.png';logo.alt='GreatSchools';credit.append(logo);
    const prev=button('‹ Previous',()=>{page--;render();}),next=button('Next ›',()=>{page++;render();}),position=node('span');
    footer.append(credit,prev,position,next);container.append(toolbar,split,footer);
    const atlas=window.L && L.map(canvas,{scrollWheelZoom:false,maxZoom:18});
    const markers=atlas && L.layerGroup().addTo(atlas);
    if(atlas){
      addDenverBasemap(atlas);
      if(h.coords)L.marker(h.coords,{icon:L.divIcon({className:'school-home',html:'⌂',iconSize:[30,30]}),title:h.street}).addTo(atlas).bindPopup(node('strong',h.street));
    }else canvas.hidden=true;
    function render(){
      const filtered=schools.filter(s=>(!type.value||s.type===type.value)&&(!grade.value||String(s['level-codes']).split(',').map(v=>v.trim()).includes(grade.value)));
      const pages=Math.max(1,Math.ceil(filtered.length/20)),start=all?0:page*20,shown=all?filtered:filtered.slice(start,start+20);
      count.textContent=shown.length?(start+1)+'–'+(start+shown.length)+' of '+filtered.length+' schools':'0 schools';
      toggle.hidden=filtered.length<=20;toggle.textContent=all?'Show 20 per page':'View all schools';
      prev.disabled=all||page===0;next.disabled=all||page+1>=pages;
      position.textContent=all?'All schools':'Page '+(page+1)+' of '+pages;
      list.replaceChildren();markers?.clearLayers();const points=h.coords?[h.coords]:[];
      shown.forEach((s,i)=>{
        const n=start+i+1,url=safe(s['overview-url']),row=node('li'),entry=url?link('',url):node('div'),details=node('span');
        details.append(node('strong',s.name),node('small',[s.type,s.level&&'Grades '+s.level].filter(Boolean).join(' · ')),node('small',[s.street,s.city,s.state,s.zip].filter(Boolean).join(', ')));
        entry.append(node('b',n),details);if(url)entry.append(node('span','›'));row.append(entry);list.append(row);
        if(atlas && Number.isFinite(s.lat)&&Number.isFinite(s.lon)){
          const coords=[s.lat,s.lon];points.push(coords);
          L.marker(coords,{title:s.name,icon:L.divIcon({className:'school-pin',html:String(n),iconSize:[28,28]})}).addTo(markers).bindPopup(url?link(s.name,url):node('strong',s.name));
        }
      });
      if(!shown.length)list.append(node('li','No schools match these filters.'));
      list.scrollTop=0;if(atlas&&points.length)atlas.fitBounds(points,{padding:[24,24],maxZoom:14});
    }
    type.onchange=grade.onchange=()=>{page=0;all=false;render();};render();
  }
  function summaryIcon(path){
    const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),shape=document.createElementNS(ns,'path');
    svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
    shape.setAttribute('d',path);svg.append(shape);return svg;
  }
  function listingAvailability(value,now=new Date()){
    const raw=String(value??'').trim();
    const us=raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    const day=us?us[3]+'-'+us[1].padStart(2,'0')+'-'+us[2].padStart(2,'0'):raw.match(/^(\d{4}-\d{2}-\d{2})(?:T|$)/)?.[1];
    if(!day)return null;
    const date=new Date(day+'T12:00:00Z');
    if(!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==day)return null;
    const today=now.toLocaleDateString('en-CA',{timeZone:'America/Denver'});
    const future=day>today;
    return {future,text:future?'Available on '+date.toLocaleDateString('en-US',{timeZone:'UTC',month:'long',day:'numeric',year:'numeric'}):'Available today'};
  }
  function listingSummary(h,copy,body){
    const address=[h.street,cityLine(h)].filter(Boolean).join(', ');
    const crumbs=document.querySelector('.breadcrumbs');
    const current=crumbs.querySelector('[aria-current]');
    current.textContent=address;
    const homeLink=crumbs.querySelector('a');
    homeLink.setAttribute('aria-label','Home');
    homeLink.replaceChildren(summaryIcon('M3 10 12 3l9 7v10H3z M8 16h8'));
    if(h.city){
      const city=node('li');city.append(link(h.city,searchPage+'?'+new URLSearchParams({city:h.city})));current.before(city);
    }
    const card=node('section',null,'rent-summary'),metrics=node('dl',null,'summary-metrics');
    const street=node('h2',address,'property-address');
    street.prepend(summaryIcon('M12 22s8-9 8-14a8 8 0 0 0-16 0c0 5 8 14 8 14z M15 8a3 3 0 1 1-6 0 3 3 0 0 1 6 0z'));
    card.append(street);
    const icons={'Bedrooms':'M2 20v-9h20v9 M2 16h20 M4 11V5h16v6 M7 8h3m4 0h3','Bathrooms':'M2 12h20l-2 7H5z M4 12V5a2 2 0 0 1 4 0 M6 20v2m12-2v2','Square feet':'M2 3v18m20-18v18 M5 12h14 M8 9l-3 3 3 3m8-6 3 3-3 3'};
    for(const [label,value] of [['Bedrooms',h.beds],['Bathrooms',h.baths],['Square feet',h.area]]){
      if(value==null)continue;
      const metric=node('div');const amount=node('dd',value.toLocaleString());amount.prepend(summaryIcon(icons[label]));metric.append(node('dt',label),amount);metrics.append(metric);
    }
    if(metrics.childElementCount)card.append(metrics);
    const row=node('div',null,'listing-breadcrumb-row');
    const notice=node('span',null,'share-notice');notice.setAttribute('role','status');
    const share=button('',async()=>{
      const url=listingShareUrl(h);
      if(navigator.share){
        try{await navigator.share({title:h.street,url});return;}
        catch(error){if(error.name==='AbortError')return;}
      }
      try{await navigator.clipboard.writeText(url);notice.textContent='Link copied';setTimeout(()=>{notice.textContent='';},2500);}
      catch{
        const panel=dialog('Share listing'),field=node('input');
        field.readOnly=true;field.value=url;field.ariaLabel='Listing link';
        panel.append(field);panel.showModal();field.select();
      }
    });
    share.className='listing-share';share.ariaLabel='Share';share.title='Share listing';
    share.append(summaryIcon('M12 15V2m-4 4 4-4 4 4 M6 10H4v11h16V10h-2'));
    row.append(crumbs,share,button('Compare',()=>chooseHomes(h)),notice);copy.append(row);body.append(card);
  }
  async function detail(){
    const root=$('rental-detail');let h=homes.find(x=>x.id===params.get('id'));
    params.delete('id');const origin=['westminster','arvada','thornton','broomfield','brighton'].includes(params.get('from'))?params.get('from')+'-homes-for-rent.html':searchPage;params.delete('from');const back=origin+(params.size?'?'+params:'');$('back-rentals').href=back;
    if(!h){root.append(node('h1','This home is unavailable'),link('Browse available rentals',back));return;}
    $('listing-status').hidden=false;
    try{
      const response=await fetch('https://app.getaptly.com/api/portal/listing/'+encodeURIComponent(h.id),{signal:AbortSignal.timeout(5000)});
      if(response.ok){const full=await response.json();if(full._id===h.id)h=normalize({...h.raw,...full});}
    }catch{/* The public search record still supports a complete overview. */}
    $('listing-status').hidden=true;
    if(h.raw.publishedForRent===false){root.append(node('h1','This home is unavailable'),link('Browse available rentals',back));return;}
    saveIds('recent',[h.id,...recent.filter(id=>id!==h.id)].slice(0,30));
    document.title=h.title+' | Copper Vine rentals';
    const hero=node('section',null,'home-intro'),intro=node('div');
    hero.className='listing-mast';
    intro.className='mast-address';
    intro.append(node('h1',h.street||h.title),node('p',cityLine(h)));
    if(h.photos.length||h.video)hero.append(photoWall(h));
    hero.append(intro);
    const copy=node('div',null,'listing-content');
    root.append(hero,copy);
    const grid=node('div',null,'detail-grid reference-body'),body=node('div'),aside=node('aside',null,'booking');
    listingSummary(h,copy,body);
    function section(id,title){
      const panel=node('section',null,'listing-section');panel.id=id;panel.append(node('h2',title));body.append(panel);return panel;
    }
    if(h.video){
      const panel=section('tour','Virtual tour'),id=youtubeTourId(h.video);
      if(id){
        panel.append(tourPlayer(h,id));
      }
      panel.append(link(id?'Watch on YouTube':'Open virtual tour',h.video));
    }
    if(h.raw.marketingDescription){
      const doc=new DOMParser().parseFromString(h.raw.marketingDescription,'text/html');
      doc.querySelectorAll('br,p,li').forEach(x=>x.append('\n'));
      const description=node('p',doc.body.textContent.trim(),'description');
      description.id='home-description';
      const toggle=button('View More',()=>{
        const expanded=description.classList.toggle('expanded');
        toggle.setAttribute('aria-expanded',String(expanded));
        toggle.textContent=expanded?'View Less':'View More';
        if(!expanded && toggle.getBoundingClientRect().top<0)toggle.scrollIntoView({block:'center'});
      });
      toggle.hidden=true;
      toggle.setAttribute('aria-controls',description.id);
      toggle.setAttribute('aria-expanded','false');
      section('overview','About this home').append(description,toggle);
      new ResizeObserver(()=>{
        const limit=parseFloat(getComputedStyle(description).lineHeight)*15;
        toggle.hidden=description.scrollHeight<=limit+1;
      }).observe(description);
    }
    const answers=section('features','Quick answers');
    const questions=[
      ['What type of home is this?',h.raw.unitType],
      ['What parking is available?',h.raw.parkingType],
      ['What is the pet policy?',h.raw.petRestrictions?.join(', ')],
      ['Which amenities are listed?',h.raw.unitAmenities?.join(', ')]
    ];
    for(const [question,answer] of questions){
      if(!answer)continue;
      const item=node('details');item.append(node('summary',question),node('p',answer));answers.append(item);
    }
    answers.append(link('View rental requirements','rental-criteria.html'));
    const schools=section('schools','Nearby schools'), schoolList=node('div');
    schools.prepend(node('small','Learn about the area'));
    schools.append(node('p','Explore schools within five miles of this home, including neighboring communities. Confirm attendance boundaries and enrollment availability with the school district.'),schoolList);
    async function loadSchools(){
      schoolList.classList.add('vine-loading');
      schoolList.setAttribute('role','status');
      schoolList.replaceChildren(node('span','Finding nearby schools…'));
      try{
        const response=await fetch('https://app.getaptly.com/api/portal/schools/'+encodeURIComponent(h.id)+'?limit=50',{signal:AbortSignal.timeout(8000)});
        if(!response.ok)throw Error();
        const records=(await response.json()).data.content.schools;
        const nearby=records.filter(x=>Number.isFinite(x.distance)&&x.distance<=5).sort((a,b)=>a.distance-b.distance);
        schoolList.replaceChildren();
        if(!nearby.length)schoolList.append(node('p','No schools reported within five miles.'));
        else schoolMap(schoolList,h,nearby);
      }catch{schoolList.replaceChildren('School information is unavailable. ',button('Retry',loadSchools));}
      finally{schoolList.classList.remove('vine-loading');schoolList.removeAttribute('role');}
    }
    loadSchools();
    aside.id='costs';aside.append(node('h2',money(h.price)),node('p','Monthly base rent'));
    const availability=listingAvailability(h.raw.availableDate);
    if(availability)aside.append(link(availability.text,'#booking-actions','summary-status'+(availability.future?' future':'')));
    const rows=(heading,values)=>{
      const known=values.filter(([,value])=>value!=null&&value!=='');if(!known.length)return;
      const dl=node('dl',null,'cost-list');known.forEach(([label,value])=>dl.append(node('dt',label),node('dd',value)));
      aside.append(node('h3',heading),dl);
    };
    const fees=h.raw.aptlyListings?.representativeFees||[];
    const additional=type=>fees.filter(f=>f.type===type&&Number.isFinite(f.amount?.amount)).map(f=>[f.title,money(f.amount.amount/100)]);
    rows('Monthly costs',[['Base rent',h.price!=null?money(h.price):null],...additional('monthly')]);
    rows('One-time costs',[['Security deposit',h.raw.deposit?.amount!=null?money(h.raw.deposit.amount/100):null],['Application fee',h.raw.applicationFee],['Holding fee',h.raw.holdingFee],['Pet deposit, if applicable',h.raw.petDeposit],...additional('moveIn')]);
    const phoneRow=node('div',null,'booking-questions');
    phoneRow.append(node('span','Questions'),link('303.750.7070','tel:+13037507070'));
    const bookingActions=node('div',null,'actions');bookingActions.id='booking-actions';
    bookingActions.append(link('Schedule Showing',h.tour||'contact.html','rent-action primary'),link('Apply',h.apply||portal,'rent-action primary'));
    aside.append(phoneRow,link('Rental Requirements','rental-criteria.html','booking-requirements'),bookingActions);
    const faq = $('renter-faq');
    faq.className = 'listing-section';
    body.append(faq);
    grid.append(body,aside);copy.append(grid,schools);
    const distance=x=>h.coords&&x.coords?window.L.latLng(h.coords).distanceTo(x.coords):Infinity;
    const others=homes.filter(x=>x.id!==h.id&&x.coords&&h.coords).sort((a,b)=>distance(a)-distance(b)).slice(0,3);
    if(others.length){copy.append(node('h2','More homes nearby'));const row=node('div',null,'related-rentals');others.forEach(x=>{const a=link('',detailUrl(x));if(x.photos.length){const img=new Image();img.src=x.photos[0];img.alt='';img.loading='lazy';a.append(img);}a.append(node('strong',x.street),node('span',cityLine(x)+' · '+money(x.price)));row.append(a);});copy.append(row);}
    copy.append(link('Back to rentals',back));
  }
  async function load(){
    const status=$('listing-status');
    status.classList.add('vine-loading');
    status.replaceChildren(node('span',form?'Finding available homes…':'Loading listing details…'));
    try{const response=await fetch('https://app.getaptly.com/api/portal/listings/'+company,{signal:AbortSignal.timeout(15000)});if(!response.ok)throw Error();const payload=await response.json();if(!Array.isArray(payload.data))throw Error();
      homes=payload.data.filter(h=>h._id&&h.publishedForRent!==false).map(normalize);
      availableCities=[...new Set(homes.map(h=>h.city).filter(Boolean))].sort();
      if(market) homes=homes.filter(h=>h.city.trim().toLowerCase()===market.toLowerCase() && ['co','colorado'].includes(h.region.trim().toLowerCase()));
    }catch{status.classList.remove('vine-loading');status.replaceChildren('We couldn’t load the available homes. ',button('Try again',load),link('Browse on Aptly',portal));return;}
    status.hidden=true;if(form){status.classList.remove('vine-loading');initMap();search();}else await detail();
  }
  load();
})();
