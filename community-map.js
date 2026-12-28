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
// Render detail at the display's resolution, retaining the local map underneath.
L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}', {
  detectRetina: true, maxZoom: 14, noWrap: true
}).addTo(communityMap);
const cityCards = [...document.querySelectorAll('.city-card')];
const cityMarkers = cityCards.map((card, index) => {
  const name = card.textContent;
  const marker = L.marker([Number(card.dataset.lat), Number(card.dataset.lon)], {
    title:name, alt:name, icon:L.divIcon({className:'city-pin', html:name, iconAnchor:[4,10]})
  }).addTo(communityMap);
  function selectCity() {
    cityCards.forEach((item, i) => {
      if (!item.hasAttribute('href')) item.setAttribute('aria-pressed', String(i === index));
      cityMarkers[i].getElement().classList.toggle('current', i === index);
    });
    communityMap.setView(marker.getLatLng(), 12);
  }
  if (card.hasAttribute('href')) {
    marker.on('click', () => location.assign(card.href));
    return marker;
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
    if (!card.hasAttribute('href')) card.setAttribute('aria-pressed','false');
    cityMarkers[i].getElement().classList.remove('current');
  });
}
new ResizeObserver(fitCommunities).observe(communityMap.getContainer());
fitCommunities();

