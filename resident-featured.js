(async function showFeaturedHomes(){
  const grid=document.getElementById('featured-rentals');
  function element(tag,text,cls){
    const el=document.createElement(tag);
    if(text!=null)el.textContent=text;
    if(cls)el.className=cls;
    return el;
  }
  const loader=element('div',null,'vine-loading');
  loader.setAttribute('role','status');
  loader.append(element('span','Finding featured homes…'));
  grid.append(loader);
  try{
    const response=await fetch('https://app.getaptly.com/api/portal/listings/kDoTkLAKmonDedSGG',{signal:AbortSignal.timeout(12000)});
    if(!response.ok)return;
    const cities=new Set();
    for(const home of (await response.json()).data){
      const city=home.address?.city?.trim(),street=home.address?.address;
      const photos=[...new Set([...(home.photo||[]),...(home.marketingFiles||[])].filter(url=>typeof url==='string'&&url.startsWith('https://')))];
      const cents=home.marketRent?.amount;
      if(!home._id||home.publishedForRent===false||!street||!city||cities.has(city.toLowerCase())||!photos.length||!Number.isFinite(cents)||home.beds==null||home.baths==null)continue;
      const card=element('article',null,'featured-rental');
      const details=element('a',null,'featured-details');
      details.href='rental-detail.html?'+new URLSearchParams({id:home._id});
      const mark=new Image();mark.src='assets/copper-vine-mark.png';mark.alt='';mark.className='featured-mark';
      const metrics=element('dl');
      const price=(cents/100).toLocaleString('en-US',{style:'currency',currency:'USD',minimumFractionDigits:0});
      for(const [label,value] of [['Monthly rent',price],['Bedrooms',home.beds],['Bathrooms',home.baths]]){
        const metric=element('div');metric.append(element('dt',label),element('dd',value));metrics.append(metric);
      }
      details.append(mark,element('h3',street),element('span',city+', '+(home.address.stateCode||'CO')),metrics);
      card.append(details,listingPhotoStack(photos,street,element));
      grid.append(card);cities.add(city.toLowerCase());
      if(cities.size===3)break;
    }
  }catch{/* Browse available homes remains available when inventory cannot load. */}
  finally{loader.remove();}
})();
