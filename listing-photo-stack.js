  function listingPhotoStack(photos,street,element,signal){
    const frame=element(photos.length>1?'button':'div',null,'featured-photo');
    const image=new Image();image.loading='lazy';image.src=photos[0];image.alt='Photo of '+street;
    const counter=element('span','1 / '+photos.length,'featured-photo-count');
    frame.append(image,counter);
    if(photos.length<2)return frame;
    frame.type='button';
    let index=0,busy=false;
    function label(){frame.setAttribute('aria-label','Show next photo of '+street+' (photo '+(index+1)+' of '+photos.length+')');}
    label();
    async function advance(){
      if(busy)return;
      busy=true;
      const next=(index+1)%photos.length;
      const front=new Image();front.alt='Photo of '+street;front.src=photos[next];
      try{
        await front.decode();
        front.className='incoming-photo';frame.append(front);
        if(!(window.copperVineMotion || matchMedia('(prefers-reduced-motion: reduce)')).matches){
          await front.animate([
            {transform:'translateY(-8%) scale(.89) rotate(-3deg)',opacity:.6},
            {transform:'translateY(1%) scale(1.025) rotate(.7deg)',opacity:1,offset:.72},
            {transform:'none',opacity:1}
          ],{duration:380,easing:'ease-out'}).finished;
        }
        frame.querySelector('img').remove();front.className='';index=next;label();
        counter.textContent=(index+1)+' / '+photos.length;
      }catch{front.remove();}finally{busy=false;}
    }
    const motion=(window.copperVineMotion || matchMedia('(prefers-reduced-motion: reduce)'));
    let visible=false,timer;
    function schedule(){
      clearInterval(timer);
      if(visible && !document.hidden && !motion.matches)timer=setInterval(advance,5000);
    }
    frame.onclick=()=>{advance();schedule();};
    const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule();});
    observer.observe(frame);
    signal?.addEventListener("abort",()=>{observer.disconnect();clearInterval(timer);},{once:true});
    motion.addEventListener('change',schedule,{signal});
    document.addEventListener('visibilitychange',schedule,{signal});
    return frame;
  }
