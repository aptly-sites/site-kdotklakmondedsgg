const reader = document.querySelector('#document-reader');
const frame = reader.querySelector('iframe');
for (const link of document.querySelectorAll('.view-resource')) {
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || !reader.showModal) return;
    event.preventDefault();
    const title = link.closest('article').querySelector('h2').textContent;
    reader.querySelector('h2').textContent = title;
    reader.querySelector('a').href = link.href;
    frame.title = title;
    frame.src = link.href;
    reader.showModal();
  });
}
reader.addEventListener('close', () => frame.removeAttribute('src'));
