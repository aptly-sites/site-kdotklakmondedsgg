(() => {
  const container = document.getElementById('estate-service-map');
  const map = L.map(container, {scrollWheelZoom: false, maxZoom: 16});
  const localBounds = L.latLngBounds(map.unproject([210 * 256, 391 * 256], 10),
    map.unproject([217 * 256, 386 * 256], 10));
  L.tileLayer('assets/denver-map/{x}/{y}.jpg', {
    bounds: localBounds.pad(-0.00001), minNativeZoom: 10, maxNativeZoom: 10, noWrap: true,
    attribution: 'Map tiles © Esri and contributors'
  }).addTo(map);
  L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
    detectRetina: true, maxZoom: 18
  }).addTo(map);

  const cities = [...document.querySelectorAll('#estate-cities li')].map(city => {
    const point = L.latLng(city.dataset.location.split(',').map(Number));
    const name = city.textContent;
    L.circleMarker(point, {radius: 3, color: 'white', weight: 1, fillColor: '#174638', fillOpacity: 1}).addTo(map);
    const leader = L.polyline([], {color: '#174638', weight: 1, interactive: false}).addTo(map);
    const pill = document.createElement('span');
    pill.className = 'estate-map-label';
    pill.textContent = name;
    const marker = L.marker(point, {interactive: false, keyboard: false,
      icon: L.divIcon({className: '', html: pill, iconSize: [0,0], iconAnchor: [0,0]})
    }).addTo(map);
    return {point, pill, marker, leader};
  });
  function placeLabels() {
    const occupied = [];
    const size = map.getSize();
    const control = map.zoomControl.getContainer().getBoundingClientRect();
    const frame = container.getBoundingClientRect();
    occupied.push(L.bounds([control.left-frame.left,control.top-frame.top],[control.right-frame.left,control.bottom-frame.top]));
    for (const {point, pill, marker, leader} of cities) {
      const origin = map.latLngToContainerPoint(point);
      const w = pill.offsetWidth, h = pill.offsetHeight;
      let position = origin.add([5,-h/2]);
      search: for (let row = 0; row < cities.length; row++) {
        for (const sign of row ? [-1,1] : [1]) {
          for (const x of [5,-w-5,-w/2]) {
            const p = origin.add([x,sign*row*(h+4)-h/2]);
            const box = L.bounds(p.subtract([2,2]),p.add([w+2,h+2]));
            if (p.x < 2 || p.x+w > size.x-2 || p.y < 2 || p.y+h > size.y-18 || occupied.some(other=>other.intersects(box))) continue;
            position=p;
            occupied.push(box);
            break search;
          }
        }
      }
      marker.setLatLng(map.containerPointToLatLng(position));
      leader.setLatLngs([point,map.containerPointToLatLng(position.add([w/2,h/2]))]);
    }
  }
  const bounds = L.latLngBounds(cities.map(city=>city.point));
  function fitCities() {
    map.invalidateSize();
    map.fitBounds(bounds,{padding:[24,36],animate:false});
    placeLabels();
  }
  map.on('moveend',placeLabels);
  fitCities();
  new ResizeObserver(fitCities).observe(container);
})();
