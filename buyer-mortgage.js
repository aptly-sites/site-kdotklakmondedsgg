const mortgage = document.getElementById('buyer-mortgage');
const fields = mortgage.elements;
const result = document.getElementById('mortgage-result');
const breakdown = document.getElementById('loan-breakdown');
const currency = new Intl.NumberFormat('en-US', {style:'currency',currency:'USD'});
let usePercent = false;

function updatePayment(event) {
  const price = fields.price.valueAsNumber;
  if (event?.target === fields.percent) usePercent = true;
  if (event?.target === fields.down) usePercent = false;
  fields.down.max = fields.price.value;
  if (usePercent) {
    const amount = price * fields.percent.valueAsNumber / 100;
    fields.down.value = Number.isFinite(amount) ? amount.toFixed(2) : '';
  } else {
    const percentage = 100 * fields.down.valueAsNumber / price;
    fields.percent.value = Number.isFinite(percentage) ? percentage.toFixed(2) : '';
  }
  const invalid = !mortgage.checkValidity();
  breakdown.hidden = invalid;
  result.classList.toggle('invalid',invalid);
  if (invalid) {
    result.textContent = 'Check the loan details and monthly expenses. The down payment must be within the home price.';
    return;
  }

  const principal = price - fields.down.valueAsNumber;
  const years = Number(fields.years.value);
  const months = years * 12;
  const rate = fields.rate.valueAsNumber / 1200;
  const payment = rate ? principal * rate / -Math.expm1(-months * Math.log1p(rate)) : principal / months;
  const costs = {payment};
  for (const key of ['tax','insurance','hoa','pmi']) costs[key] = fields[key].valueAsNumber;
  const total = Object.values(costs).reduce((sum,value)=>sum+value,0);
  result.textContent = currency.format(total);
  let share = 0;
  const slices = [];
  for (const row of breakdown.querySelectorAll('[data-cost]')) {
    const cost = costs[row.dataset.cost];
    row.textContent = currency.format(cost);
    if (!cost) continue;
    const start = share;
    share += cost / total * 100;
    const color = row.parentElement.querySelector('i').style.getPropertyValue('--key');
    slices.push(color+' '+start+'% '+share+'%');
  }
  breakdown.querySelector('.payment-ring').style.background = slices.length ? 'conic-gradient('+slices.join(',')+')' : '#ded8cc';
  document.getElementById('loan-amount').textContent = currency.format(principal);
  document.getElementById('loan-interest').textContent = currency.format(Math.max(0,payment*months-principal));
  const today = new Date();
  const payoff = new Date(today.getFullYear()+years,today.getMonth(),1);
  document.getElementById('loan-payoff').textContent = principal ? payoff.toLocaleDateString('en-US',{month:'short',year:'numeric'}) : 'No mortgage';
  let balance = principal;
  const rows = [];
  for (let year=1; principal && year<=years; year++) {
    const opening = balance;
    let interest = 0;
    for (let month=0; month<12; month++) {
      const accrued = balance * rate;
      interest += accrued;
      balance = Math.max(0,balance + accrued - payment);
    }
    rows.push('<tr><th scope="row">'+year+'</th>'+[opening-balance,interest,balance].map(v=>'<td>'+currency.format(v)+'</td>').join('')+'</tr>');
  }
  breakdown.querySelector('tbody').innerHTML = rows.join('');
}
mortgage.addEventListener('input',updatePayment);
mortgage.addEventListener('submit',event=>event.preventDefault());
updatePayment();
