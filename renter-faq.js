(() => {
  const guide = document.querySelector('#renter-faq');
  const controls = guide.querySelector('.faq-tools');
  const topics = [...guide.querySelectorAll('[data-faq-topic]')];
  const search = controls.querySelector('input');
  const reset = controls.querySelector('.faq-reset');
  const buttons = controls.querySelector('.faq-topics');
  const pager = guide.querySelector('.renter-faq-pages');
  const [previous, next] = pager.querySelectorAll('button');
  const pageSize = 4;
  let page = 0;
  let selected = 'All';

  function filter() {
    const words = search.value.trim().toLowerCase().split(/\s+/);
    let count = 0;
    for (const topic of topics) {
      let matches = 0;
      for (const entry of topic.querySelectorAll('details')) {
        const text = entry.textContent.toLowerCase();
        const excluded = (selected !== 'All' && selected !== topic.dataset.faqTopic)
          || !words.every(word => text.includes(word));
        const index = count;
        if (!excluded) count++;
        entry.hidden = excluded || Math.floor(index / pageSize) !== page;
        if (entry.hidden) entry.open = false;
        else matches++;
      }
      topic.hidden = matches === 0;

    }
    for (const button of buttons.children) {
      button.setAttribute('aria-pressed', String(button.textContent === selected));
    }
    pager.hidden = count <= pageSize;
    previous.disabled = page === 0;
    next.disabled = (page + 1) * pageSize >= count;
    controls.querySelector('[role="status"]').textContent = count
      ? 'Showing ' + (page * pageSize + 1) + '–' + Math.min(count, (page + 1) * pageSize) + ' of ' + count
      : 'No matching questions. Try another search or clear the filters.';
    reset.hidden = selected === 'All' && !search.value;
  }
  for (const label of ['All', ...topics.map(topic => topic.dataset.faqTopic)]) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.onclick = () => { selected = label; page = 0; filter(); };
    buttons.append(button);
  }
  previous.onclick = () => { page--; filter(); };
  next.onclick = () => { page++; filter(); };
  search.addEventListener('input', () => { page = 0; filter(); });
  reset.onclick = () => { selected = 'All'; search.value = ''; page = 0; filter(); search.focus(); };
  filter();
  guide.classList.add('faq-ready');
  controls.hidden = false;
})();
