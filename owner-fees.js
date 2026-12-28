const comparison = document.querySelector('.cost-story');
const dollars = new Intl.NumberFormat('en-US', {style:'currency', currency:'USD', minimumFractionDigits:0, maximumFractionDigits:2});
function updateComparison() {
  const rent = document.getElementById('example-rent').valueAsNumber;
  const hours = 4;
  const hourly = document.getElementById('owner-hourly').valueAsNumber;
  const days = 0;
  const recurring = rent * 12 * .09;
  const placement = rent * .35;
  const full = recurring + placement;
  const time = hours * hourly * 12;
  const vacancy = rent * days / 30;
  const difference = Math.round((full - time - vacancy) * 100) / 100;
  const amounts = {'rent-display':rent, 'hourly-display':hourly, recurring, placement, 'full-total':full, 'plan-full':full, 'lease-total':rent * .75, 'time-cost':time, vacancy, 'diy-total':time + vacancy};
  for (const [id, amount] of Object.entries(amounts)) document.getElementById(id).textContent = dollars.format(amount);
  const result = difference === 0 ? 'the two estimates are equal.' : difference > 0
    ? 'full-service fees exceed the value of your time and extra vacancy by ' + dollars.format(difference) + '.'
    : 'the value of your time and extra vacancy exceeds full-service fees by ' + dollars.format(-difference) + '.';
  document.getElementById('cost-result').textContent = 'In this example, ' + result;
}
comparison.addEventListener('input', updateComparison);
updateComparison();
