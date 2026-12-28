(() => {
  const section = document.querySelector('#owner-faq');
  const search = section.querySelector('#faq-search');
  const filter = section.querySelector('.faq-filter');
  const topics = [...filter.querySelectorAll('input')];
  const entries = [...section.querySelectorAll('details[data-topic]')];
  const pager = section.querySelector('.faq-pager');
  const [previous, next] = pager.querySelectorAll('button');
  const pageSize = 10;
  let page = 0;


  function render() {
    const selected = topics.filter(input => input.checked);
    const values = new Set(selected.map(input => input.value));
    filter.querySelector('summary span').textContent = selected.length === 1
      ? selected[0].parentElement.textContent.trim()
      : selected.length ? selected.length + ' selected' : 'All topics';
    const terms = search.value.toLowerCase().trim().split(/\s+/);
    const matches = entries.filter(entry => {
      const text = entry.textContent.toLowerCase();
      return (!values.size || values.has(entry.dataset.topic)) && terms.every(term => text.includes(term));
    });
    const start = page * pageSize;
    const visible = matches.slice(start, start + pageSize);
    for (const entry of entries) {
      entry.hidden = !visible.includes(entry);
      if (entry.hidden) entry.open = false;
    }
    section.querySelector('.faq-count').textContent = matches.length
      ? 'Showing ' + (start + 1) + '–' + (start + visible.length) + ' of ' + matches.length + ' questions'
      : 'No questions match. Try another keyword or clear your topic selection.';
    pager.hidden = matches.length <= pageSize;
    previous.disabled = page === 0;
    next.disabled = start + pageSize >= matches.length;
    pager.querySelector('span').textContent = 'Page ' + (page + 1) + ' of ' + Math.ceil(matches.length / pageSize);
  }
  filter.addEventListener('change', () => { page = 0; render(); });
  filter.querySelector('button').addEventListener('click', () => {
    topics.forEach(input => { input.checked = false; });
    page = 0;
    render();
  });
  document.addEventListener('click', event => {
    if (!filter.contains(event.target)) filter.open = false;
  });
  filter.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      filter.open = false;
      filter.querySelector('summary').focus();
    }
  });
  search.addEventListener('input', () => { page = 0; render(); });
  function changePage(step) {
    page += step;
    render();
    section.querySelector('details[data-topic]:not([hidden]) summary').focus();
  }
  previous.addEventListener('click', () => changePage(-1));
  next.addEventListener('click', () => changePage(1));
  render();
  section.querySelector('.faq-controls').hidden = false;
})();
