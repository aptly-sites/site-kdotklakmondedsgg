const search = document.querySelector('.journal-tools input');
const filters = document.querySelector('.journal-filters');
const cards = [...document.querySelectorAll('#stories .story-card')];
let topic = 'All stories';
function filterStories() {
  const query = search.value.trim().toLowerCase();
  let matches = 0;
  for (const card of cards) {
    card.hidden = (topic !== 'All stories' && card.dataset.topic !== topic) || !card.textContent.toLowerCase().includes(query);
    if (!card.hidden) matches++;
  }
  document.querySelector('.result-status').textContent = matches ? matches + (matches === 1 ? ' story' : ' stories') : 'No stories match your search.';
}
filters.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  topic = button.textContent;
  for (const item of filters.children) item.setAttribute('aria-pressed', String(item === button));
  filterStories();
});
search.addEventListener('input', filterStories);
filters.hidden = search.hidden = false;
