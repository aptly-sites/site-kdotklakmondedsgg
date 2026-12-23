// Fly-in decoder, look-ahead cache and interpolated canvas from the supplied Cabin Tour.
async function startCabinFilm(source) {
const canvas = document.querySelector('.tour-film'), ctx = canvas.getContext('2d');
const FILMS = {flyin: typeof source === 'string' ? {src:source} : {file:source}};
function parseMP4(buffer){
  const d = new DataView(buffer), u32 = p => d.getUint32(p);
  const type = p => String.fromCharCode(d.getUint8(p), d.getUint8(p+1), d.getUint8(p+2), d.getUint8(p+3));
  function children(start, end){
    const list = [];
    for (let p = start; p + 8 <= end;){
      let size = u32(p), head = 8;
      if (size === 1){ size = Number(d.getBigUint64(p + 8)); head = 16; }
      else if (size === 0) size = end - p;
      if (size < 8) break;
      list.push({type: type(p + 4), start: p + head, end: Math.min(end, p + size)});
      p += size;
    }
    return list;
  }
  const child = (box, name) => children(box.start, box.end).find(b => b.type === name);
  const moov = children(0, buffer.byteLength).find(b => b.type === 'moov');
  const trak = children(moov.start, moov.end).find(b => b.type === 'trak' && type(child(child(b, 'mdia'), 'hdlr').start + 8) === 'vide');
  const mdia = child(trak, 'mdia');
  const stbl = child(child(mdia, 'minf'), 'stbl'), table = name => child(stbl, name);
  const entry = table('stsd').start + 8;
  const avcC = children(entry + 86, entry + u32(entry)).find(b => b.type === 'avcC');
  const description = new Uint8Array(buffer.slice(avcC.start, avcC.end));
  const codec = 'avc1.' + [...description.subarray(1, 4)].map(v => v.toString(16).padStart(2, '0')).join('');
  const stsz = table('stsz').start, stsc = table('stsc').start, stss = table('stss');
  const co64 = table('co64'), offsets = (co64 || table('stco')).start;
  const count = u32(stsz + 8), fixedSize = u32(stsz + 4), chunks = u32(offsets + 4), runs = u32(stsc + 4);
  const samples = [];
  for (let c = 0, run = 0; c < chunks && samples.length < count; c++){
    while (run + 1 < runs && u32(stsc + 8 + (run + 1)*12) <= c + 1) run++;
    let at = co64 ? Number(d.getBigUint64(offsets + 8 + c*8)) : u32(offsets + 8 + c*4);
    for (let n = u32(stsc + 12 + run*12); n > 0 && samples.length < count; n--){
      const size = fixedSize || u32(stsz + 12 + samples.length*4);
      samples.push({data: new Uint8Array(buffer, at, size), key: !stss});
      at += size;
    }
  }
  if (stss) for (let i = 0; i < u32(stss.start + 4); i++) samples[u32(stss.start + 8 + i*4) - 1].key = true;
  return {codec, description, samples, width: d.getUint16(entry + 32), height: d.getUint16(entry + 34)};
}
const CW = innerWidth <= 820 ? 1024 : 1600, CH = Math.round(CW * 9 / 16);
const grab = document.createElement('canvas'); grab.width = CW; grab.height = CH;
const gctx = grab.getContext('2d');
const listeners = new Set(); const notify = () => listeners.forEach(f => f());
for (const f of Object.values(FILMS)) Object.assign(f, {frames: [], state: 'idle', loaded: 0, total: 0, promise: null});

async function fetchBuffer(film){
  const res = await fetch(film.src, {mode: 'cors'});
  if (!res.ok || !res.body) throw new Error('HTTP ' + res.status);
  film.total = Number(res.headers.get('content-length')) || 3e7;
  const reader = res.body.getReader(), parts = [];
  for (;;){ const {done, value} = await reader.read(); if (done) break; parts.push(value); film.loaded += value.byteLength; notify(); }
  const buf = new Uint8Array(film.loaded); let o = 0; for (const p of parts){ buf.set(p, o); o += p.byteLength; }
  return buf.buffer;
}
async function decodeWebCodecs(film, buffer){
  const file = parseMP4(buffer);
  const cfg = {codec: file.codec, description: file.description, codedWidth: file.width, codedHeight: file.height};
  if (!(await VideoDecoder.isConfigSupported(cfg)).supported) throw new Error('codec');
  const pending = [], out = [];
  const dec = new VideoDecoder({
    output: f => { gctx.drawImage(f, 0, 0, CW, CH); const t = f.timestamp; f.close();
      pending.push(new Promise(res => grab.toBlob(b => { if (b) out.push({t, blob: b}); res(); }, 'image/jpeg', .88))); },
    error: () => {}
  });
  dec.configure(cfg);
  file.samples.forEach((s, i) => dec.decode(new EncodedVideoChunk({type: s.key ? 'key' : 'delta', timestamp: i, data: s.data})));
  await dec.flush(); dec.close(); await Promise.all(pending);
  out.sort((a, b) => a.t - b.t);
  return out;
}
function decodeByPlaying(film, buffer){
  // fallback without WebCodecs: play the file once and keep every presented frame
  return new Promise((resolve, reject) => {
    const v = document.createElement('video'), out = [];
    v.muted = true; v.playsInline = true; v.src = URL.createObjectURL(new Blob([buffer], {type: 'video/mp4'}));
    if (!('requestVideoFrameCallback' in v)) return reject(new Error('no rvfc'));
    const onFrame = (now, meta) => { gctx.drawImage(v, 0, 0, CW, CH); const t = meta.mediaTime;
      grab.toBlob(b => { if (b) out.push({t, blob: b}); }, 'image/jpeg', .88);
      if (!v.ended) v.requestVideoFrameCallback(onFrame); };
    v.addEventListener('ended', () => setTimeout(() => { out.sort((a, b) => a.t - b.t); resolve(out); }, 300));
    v.requestVideoFrameCallback(onFrame); v.play().catch(reject);
  });
}
function loadFilm(key){
  const film = FILMS[key];
  if (film.promise) return film.promise;
  film.state = 'loading'; notify();
  film.promise = (async () => {
    for (let attempt = 0; attempt < 4; attempt++){
      try {
        film.loaded = 0;
        const buf = film.file ? await film.file.arrayBuffer() : await fetchBuffer(film);
        film.state = 'decoding'; notify();
        let frames;
        try { if (!('VideoDecoder' in window)) throw 0; frames = await decodeWebCodecs(film, buf); }
        catch (e){ frames = await decodeByPlaying(film, buf); }
        if (frames.length < 20) throw new Error('short');
        film.frames = frames; film.state = 'done'; notify();
        return true;
      } catch (e){ await new Promise(r => setTimeout(r, 900 * (attempt + 1))); }
    }
    film.state = 'failed'; notify(); return false;
  })();
  return film.promise;
}
const ready = key => FILMS[key].state === 'done';
// which films are cached, readable from outside (tests, recordings)
listeners.add(() => document.documentElement.setAttribute('data-films', Object.keys(FILMS).filter(ready).join(' ')));
const progressOf = key => { const f = FILMS[key]; if (f.state === 'done') return 1; if (!f.total) return 0; return Math.min(.97, .9 * f.loaded / f.total + (f.state === 'decoding' ? .07 : 0)); };

/* ---------- drawing: cover-fit, with a soft blend between neighbouring film frames ---------- */
let VW = innerWidth, VH = innerHeight, DPR = Math.min(devicePixelRatio || 1, 1.75);
const cover = () => { const s = Math.max(VW / 16, VH / 9); return {s, w: 16 * s, h: 9 * s, x: (VW - 16 * s) * (.7 - .2 * view.p), y: (VH - 9 * s) / 2}; };
const bms = new Map(); // `${film}:${i}` -> ImageBitmap | null (decoding)
let decoding = 0;
function want(key, i){
  const film = FILMS[key], id = key + ':' + i;
  if (i < 0 || i >= film.frames.length || bms.has(id) || decoding > 5) return;
  bms.set(id, null); decoding++;
  createImageBitmap(film.frames[i].blob).then(bm => { bms.set(id, bm); decoding--; need = true; })
    .catch(() => { bms.delete(id); decoding--; });
}
function trim(key, i){
  if (bms.size < 40) return;
  for (const [id, bm] of bms){ const [k, j] = id.split(':'); if (bm && (k !== key || Math.abs(+j - i) > 14)){ bm.close(); bms.delete(id); } }
}
const view = {film: 'flyin', p: 0, dir: 1};
let need = true, drawn = '';
function sizeCanvas(){
  VW = innerWidth; VH = innerHeight;
  canvas.width = Math.round(VW * DPR); canvas.height = Math.round(VH * DPR);
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.imageSmoothingQuality = 'high';
  drawn = ''; need = true;
}
function render(){
  requestAnimationFrame(render);
  if (!need) return;
  const film = FILMS[view.film]; if (!film.frames.length) return;
  const n = film.frames.length, f = Math.max(0, Math.min(n - 1, view.p * (n - 1)));
  const i = Math.floor(f), a = f - i;
  for (let k = -2; k < 7; k++) want(view.film, i + (view.dir >= 0 ? k : -k));
  const b0 = bms.get(view.film + ':' + i), b1 = a > .02 ? bms.get(view.film + ':' + (i + 1)) : null;
  if (!b0){ return; } // keep the last drawn picture until the frame is ready
  const sig = view.film + i + ':' + (b1 ? a.toFixed(2) : 0);
  if (sig !== drawn){
    const c = cover();
    ctx.globalAlpha = 1; ctx.drawImage(b0, c.x, c.y, c.w, c.h);
    if (b1){ ctx.globalAlpha = a; ctx.drawImage(b1, c.x, c.y, c.w, c.h); ctx.globalAlpha = 1; }
    drawn = sig;
    if (!canvas.dataset.on){ canvas.dataset.on = '1'; }
  }
  need = !b1 && a > .02; // a blend partner still decoding: try again next frame
  trim(view.film, i);
}
function setView(film, p){
  p = Math.max(0, Math.min(1, p));
  if (film === view.film && Math.abs(p - view.p) < 1e-6) return;
  view.dir = film === view.film ? Math.sign(p - view.p) || view.dir : 1;
  view.film = film; view.p = p; need = true;
}


if (!await loadFilm('flyin')) throw new Error('The tour film could not be decoded.');
document.documentElement.classList.add('film-ready');
gsap.set('.title', {opacity:1});
gsap.set('.roof-mask', {transform:'none', visibility:'visible'});

sizeCanvas();
requestAnimationFrame(render);
const clock = {frame:0};
const timeline = gsap.timeline({
 defaults:{ease:'none'},
 scrollTrigger:{trigger:'.tour',start:'top top',end:'bottom bottom',scrub:.75,invalidateOnRefresh:true},
 onUpdate:()=>{
  setView('flyin',clock.frame);
  const inRoom=clock.frame>=.88;
  canvas.parentElement.dataset.roomFrame=String(inRoom);
  updateRoomHeader(inRoom);
 }
});
timeline.to({}, {duration:.3}).to('.title',{xPercent:-115,opacity:0,duration:.5})
 .to(clock,{frame:1,duration:2.2}).to({}, {duration:.15});
timeline.set('.roof-mask', {visibility:'hidden'}, .8);
timeline.fromTo('.welcome',{autoAlpha:0,y:18},{autoAlpha:1,y:0,duration:.264},2.736);
addEventListener('resize',sizeCanvas);
ScrollTrigger.refresh();
}
