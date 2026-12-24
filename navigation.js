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

