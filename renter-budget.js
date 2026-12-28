(() => {
  const form = document.querySelector('#renter-budget');
  const dialog = document.querySelector('#budget-dialog');
  const trigger = document.querySelector('#open-budget');
  const listings = document.querySelector('#budget-listings');
  trigger.onclick = () => dialog.showModal();
  dialog.querySelector('.budget-close').onclick = () => dialog.close();
  dialog.addEventListener('close', () => trigger.focus());
  const dollars = new Intl.NumberFormat('en-US', {style:'currency', currency:'USD', maximumFractionDigits:2});
  function update() {
    const {income, period, rent, utilities, deposit} = form.elements;
    const result = form.querySelector('output');
    if (![income, rent, utilities, deposit].every(input => input.validity.valid)) {
      listings.hidden = true;
      listings.removeAttribute('href');
      result.textContent = 'Enter a positive income and a nonnegative amount in each cost field.';
      return;
    }
    const monthlyIncome = income.valueAsNumber / (period.value === 'annual' ? 12 : 1);
    const housing = rent.valueAsNumber + utilities.valueAsNumber;
    const ceiling = Math.floor(monthlyIncome / 3 * 100) / 100;
    const search = new URL('homes-for-rent.html', location.href);
    search.searchParams.set('city', document.querySelector('#rental-filters').dataset.market);
    search.searchParams.set('max', String(ceiling));
    search.hash = 'rental-filters';
    listings.href = search.href;
    listings.hidden = false;
    listings.textContent = 'View homes at '+dollars.format(ceiling)+' per month or less';
    const lines = [
      'Estimated monthly rent budget: ' + dollars.format(ceiling),
      'This rent ceiling uses one third of your gross monthly income. Utilities are budgeted separately below.',
      'Rent and utilities: ' + dollars.format(housing) + ' per month',
      (100 * housing / monthlyIncome).toFixed(1) + '% of gross monthly income',
      'First month’s rent + deposit: ' + dollars.format(rent.valueAsNumber + deposit.valueAsNumber)
    ];
    result.replaceChildren(...lines.map((line,i) => {
      const row = document.createElement(i === 0 ? 'strong' : 'span');
      row.textContent = line;
      return row;
    }));
  }
  form.addEventListener('input', update);
  form.addEventListener('submit', event => event.preventDefault());
  update();
})();
