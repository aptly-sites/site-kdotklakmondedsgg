(() => {
  const kitUrl = new URL('assets/vendor/boardui/', document.currentScript.src);
  const root = document.documentElement;
  const key = 'copper-vine-accessibility';
  const sizes = [90, 100, 110, 125, 150];
  const modes = ['Standard', 'High contrast', 'Grayscale', 'Inverted', 'Light background'];
  const defaults = {size:100, mode:'Standard', links:false, font:false, motion:false};
  let settings = {...defaults};
  try {
    const saved = JSON.parse(localStorage.getItem(key)) || {};
    if (sizes.includes(saved.size)) settings.size = saved.size;
    if (modes.includes(saved.mode)) settings.mode = saved.mode;
    for (const flag of ['links','font','motion']) settings[flag] = saved[flag] === true;
  } catch {}
  const system = matchMedia('(prefers-reduced-motion: reduce)');
  const motion = new EventTarget();
  Object.defineProperty(motion, 'matches', {get: () => settings.motion || system.matches});
  window.copperVineMotion = motion;
  system.addEventListener('change', () => motion.dispatchEvent(new Event('change')));
  function apply() {
    root.dataset.cvDisplay = settings.mode;
    root.style.zoom = settings.size === 100 ? '' : settings.size + '%';
    for (const flag of ['links','font','motion']) root.classList.toggle('cv-adjust-'+flag,settings[flag]);
  }
  apply();
  document.addEventListener('DOMContentLoaded', () => {
    const launch = document.createElement('button');
    launch.id = 'cv-access-launch';
    launch.type = 'button';
    launch.setAttribute('aria-label','Accessibility settings');
    launch.setAttribute('aria-haspopup','dialog');
    launch.setAttribute('aria-controls','cv-access-panel');
    launch.innerHTML = '<svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="4" r="2"/><path d="m3 8 9 2 9-2m-9 2v5m0 0-5 7m5-7 5 7"/></svg>';
    const panel = document.createElement('dialog');
    panel.id = 'cv-access-panel';
    panel.setAttribute('aria-labelledby','cv-access-title');
    panel.innerHTML = `<form method="dialog">
      <div class="cv-access-heading"><h2 id="cv-access-title">Accessibility settings</h2><button aria-label="Close settings" autofocus>×</button></div>
      <div class="cv-access-fields"></div>
      <div class="cv-access-options">
        <label>Underline links<input type="checkbox" name="links"></label>
        <label>Use a simple font<input type="checkbox" name="font"></label>
        <label>Reduce motion<input type="checkbox" name="motion"></label>
      </div>
      <div class="cv-access-actions"><button type="button" data-reset>Reset settings</button><button class="cv-access-done">Done</button></div>
    </form>`;
    let renderFields;
    let loading;
    const fields = panel.querySelector('.cv-access-fields');
    function loadFields() {
      if (loading) return;
      loading = true;
      fields.textContent = 'Loading display settings…';
      const style = document.createElement('link');
      style.rel = 'stylesheet';
      style.href = new URL('access-fields.css', kitUrl);
      document.head.append(style);
      const script = document.createElement('script');
      script.src = new URL('access-fields.js', kitUrl);
      script.onload = () => {
        fields.textContent = '';
        renderFields = window.mountAccessibilitySelects(fields, panel, sizes, modes, (key, value) => {
          const previous = motion.matches;
          settings[key] = value;
          save(previous);
        });
        sync();
      };
      script.onerror = () => {
        fields.textContent = 'Display settings could not load. Reopen settings to try again.';
        loading = false;
        style.remove();
        script.remove();
      };
      document.head.append(script);
    }
    function sync() {
      for (const el of panel.querySelectorAll('.cv-access-options input')) el.checked = settings[el.name];
      renderFields?.(settings);
    }
    function save(previousMotion) {
      apply();sync();
      if (previousMotion !== motion.matches) motion.dispatchEvent(new Event('change'));
      try {localStorage.setItem(key,JSON.stringify(settings));} catch {}
    }
    panel.addEventListener('change', e => {
      const el = e.target;
      if (!el.matches('.cv-access-options input')) return;
      const previous = motion.matches;
      settings[el.name] = el.type === 'checkbox' ? el.checked : el.name === 'size' ? Number(el.value) : el.value;
      save(previous);
    });
    panel.querySelector('[data-reset]').onclick = () => {
      const previous = motion.matches;
      settings = {...defaults};save(previous);
    };
    launch.onclick = () => { panel.showModal(); loadFields(); };
    panel.addEventListener('close', () => launch.focus({preventScroll:true}));
    document.body.append(launch,panel);sync();
  });
})();
