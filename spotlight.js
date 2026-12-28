for (const servicesGrid of document.querySelectorAll('[data-spotlight-grid]')) {
  const cards = Array.from(servicesGrid.children);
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
