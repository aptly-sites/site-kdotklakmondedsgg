const navToggle = document.querySelector('.nav-toggle');
const primaryNav = document.getElementById('primary-nav');
const menus = primaryNav.querySelectorAll('details');
function closePrimaryNav() {
  navToggle.setAttribute('aria-expanded', 'false');
  menus.forEach(menu => { menu.open = false; });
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
  const openMenu = event.target.closest?.("details[open]") || [...menus].find(menu => menu.open);
  if (openMenu) {
    openMenu.open = false;
    openMenu.querySelector('summary').focus();
  } else if (navToggle.getAttribute('aria-expanded') === 'true') {
    closePrimaryNav();
    navToggle.focus();
  }
});

