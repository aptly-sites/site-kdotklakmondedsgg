const fields={
  "home-value": {
    "label": "Home Value"
  },
  "price-paid": {
    "label": "Price Paid"
  },
  "original-mortgage": {
    "label": "Original Mortgage"
  },
  "mortgage-balance": {
    "label": "Mortgage Balance"
  },
  "interest-rate": {
    "label": "Interest Rate"
  },
  "mortgage-payment": {
    "label": "Mortgage Payment"
  },
  "mortgage-difference": {
    "label": "Mortgage Difference"
  },
  "taxes-ins-comn-charges": {
    "label": "Taxes, Ins, Comn Charges"
  },
  "monthly-rent": {
    "label": "Monthly Rent"
  },
  "appreciation-rate": {
    "label": "Appreciation Rate"
  },
  "years-to-hold": {
    "label": "Years to Hold"
  },
  "make-ready-costs": {
    "label": "Make-Ready Costs"
  },
  "mortgage-term": {
    "label": "Mortgage Term"
  },
  "transfer-costs-now": {
    "label": "Transfer Costs Now"
  },
  "transfer-costs-later": {
    "label": "Transfer Costs Later"
  },
  "prepayment-penalty": {
    "label": "Prepayment Penalty"
  },
  "property-management-fee": {
    "label": "Property Management Fee"
  },
  "occupancy-rate": {
    "label": "Occupancy Rate"
  },
  "tax-rate-on-rental-profit": {
    "label": "Tax rate on rental \"profit\""
  },
  "effective-capital-gains-tax": {
    "label": "Effective Capital Gains Tax"
  },
  "selling-costs": {
    "label": "Selling Costs"
  },
  "after-tax-reinvestment-rate": {
    "label": "After-Tax Reinvestment Rate"
  },
  "annual-maintenance-costs": {
    "label": "Annual Maintenance Costs"
  },
  "annual-change-in-rents": {
    "label": "Annual Change In Rents"
  },
  "primary-residence": {
    "label": "Primary residence"
  }
};
const columns=['Year','Rental income ($)','Mortgage expense ($)','Other costs ($)','Net cash flow ($)','House value ($)','House equity ($)','Wealth renting ($)','Wealth selling ($)','Difference ($)'];
export function extendedEstimate({inputs,rows}){
  for(const key of Object.keys(fields)){
    if(key==='primary-residence'){
      if(!['Yes','No'].includes(inputs[key]))throw Error('Invalid residence');
    }else if(!Number.isFinite(inputs[key]))throw Error('Invalid assumption');
  }
  if(!Array.isArray(rows)||rows.length!==inputs['years-to-hold']||rows.length<1||rows.length>50||
    rows.some((row,i)=>!Array.isArray(row)||row.length!==columns.length||row[0]!==i+1||!row.every(Number.isFinite)))throw Error('Invalid estimate');
  const last=rows.at(-1);
  return {model:{fields,title:'Extended rent vs. sell',note:'Illustrative figures from your rent versus sell scenario. Actual costs and returns may vary.'},
    result:{columns,rows,results:{'Wealth renting ($)':last[7],'Wealth selling ($)':last[8],'Difference ($)':last[9]}}};
}
