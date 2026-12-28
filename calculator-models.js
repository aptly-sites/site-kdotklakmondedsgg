// The same scenario definitions drive the browser estimates and the server's saved results.
(() => {
  const field = (label, value, max = 100000000, min = 0) => ({label,value,min,max});
  const rent = field('Monthly rent ($)',2500,100000,1);
  const models = {
    sell: {
      title:'Rent vs. sell', note:'Compare renting then selling with selling today and investing the proceeds. Rent and costs stay flat. Taxes and reinvestment of rental cash flow are excluded.',
      fields:{value:field('Home value ($)',500000,100000000,1),rent,balance:field('Mortgage balance ($)',250000),payment:field('Monthly principal and interest ($)',1600),rate:field('Mortgage rate (%)',5,30),expenses:field('Monthly operating costs ($)',650),vacancy:field('Vacancy (%)',5,100),selling:field('Selling costs (%)',6,100),growth:field('Annual appreciation (%)',3,30,-30),investment:field('Annual investment return (%)',5,30,-30),years:field('Years to compare',5,30,1)},
      calculate(v){
        const today=v.value*(1-v.selling/100)-v.balance;
        if(today<0 || (v.balance && v.payment<=v.balance*v.rate/1200) || !Number.isInteger(v.years)) throw Error('Check your loan payment, net sale proceeds and whole-year horizon.');
        let loan=v.balance,cash=0;
        const rows=[];
        for(let year=1;year<=v.years;year++){
          for(let m=0;m<12;m++){
            const due=loan*(1+v.rate/1200), paid=Math.min(v.payment,due);
            loan=due-paid;
            cash+=v.rent*(1-v.vacancy/100)-v.expenses-paid;
          }
          rows.push([year,v.value*(1+v.growth/100)**year*(1-v.selling/100)-loan+cash,today*(1+v.investment/100)**year]);
        }
        const [,hold,sell]=rows.at(-1);
        return {results:{'Rent then sell ($)':hold,'Sell and invest ($)':sell,'Renting advantage ($)':hold-sell},columns:['Year','Rent then sell ($)','Sell and invest ($)'],rows};
      }
    },
    roi:{
      title:'Management fee ROI',note:'Compare annual management fees with vacancy savings, maintenance savings and the value of your time. Time savings are an economic benefit. Leasing and setup fees are excluded.',
      fields:{rent,homes:field('Number of homes',1,1000,1),fee:field('Management fee (%)',8,100),vacancy:field('Baseline vacancy (%)',5,100),hours:field('Portfolio hours saved per month',6,744),hourly:field('Value per hour ($)',40),savings:field('Monthly portfolio maintenance savings ($)',25),self:field('Vacant days per self-managed turnover',30,365),managed:field('Vacant days per managed turnover',20,365),turns:field('Annual turnovers per home',1,12)},
      calculate(v){
        if(!Number.isInteger(v.homes)) throw Error('Enter a whole number of homes.');
        const fee=v.rent*12*v.homes*(1-v.vacancy/100)*v.fee/100,time=v.hours*v.hourly*12,maintenance=v.savings*12,vacancy=v.homes*v.rent/30*(v.self-v.managed)*v.turns;
        const cash=maintenance+vacancy-fee,net=cash+time;
        return {results:{'Annual net benefit ($)':net,'Cash benefit excluding time ($)':cash,'Annual ROI (%)':fee?100*net/fee:null},columns:['Annual component','Amount ($)'],rows:[['Time saved',time],['Maintenance',maintenance],['Vacancy difference',vacancy],['Management fee',-fee]]};
      }
    },
    eviction:{
      title:'Eviction cost',note:'Budget for unpaid rent and vacancy after possession separately. Enter your own legal costs. Deposits, insurance and recoveries are excluded.',
      fields:{rent,months:field('Months of unpaid rent',2,60),days:field('Vacant days after possession',21,365),legal:field('Court, service and legal costs ($)',0),repairs:field('Cleaning and repairs ($)',750),leasing:field('Marketing and re-leasing ($)',250),hours:field('Owner hours',8,1000),hourly:field('Value per hour ($)',40)},
      calculate(v){
        const rows=[['Unpaid rent',v.rent*v.months],['Vacancy',v.rent*v.days/30],['Legal costs',v.legal],['Turnover and leasing',v.repairs+v.leasing],['Owner time',v.hours*v.hourly]];
        const total=rows.reduce((sum,row)=>sum+row[1],0);
        return {results:{'Estimated total ($)':total,'Cost excluding time ($)':total-v.hours*v.hourly,'Equivalent months of rent':total/v.rent},columns:['Cost component','Amount ($)'],rows};
      }
    },
    reduction:{
      title:'Rent reduction',note:'Compare the next 365 days at two asking rents. Include only expenses incurred during vacancy. Enter expected vacancy for each price.',
      fields:{rent,lower:field('Reduced monthly rent ($)',2400,100000,1),days:field('Days vacant at current rent',45,365),faster:field('Days vacant at reduced rent',15,365),carry:field('Vacancy-only monthly costs ($)',200)},
      calculate(v){
        if(v.lower>v.rent) throw Error('Reduced rent must be at or below current rent.');
        const income=(day,rent,wait)=>(Math.max(0,day-wait)*rent-Math.min(day,wait)*v.carry)*12/365;
        const rows=Array.from({length:12},(_,i)=>[i+1,income((i+1)*365/12,v.rent,v.days),income((i+1)*365/12,v.lower,v.faster)]);
        const [,a,b]=rows.at(-1),limit=(365*v.lower-a*365/12)/(v.lower+v.carry);
        return {results:{'Current rent annual net ($)':a,'Reduced rent annual net ($)':b,'Reduction advantage ($)':b-a,'Break-even vacant days at reduced rent':limit<0?null:limit},columns:['Month','Current rent net ($)','Reduced rent net ($)'],rows};
      }
    }
  };
  function evaluate(key,values){
    if(!Object.hasOwn(models,key)) throw Error('Select a calculator.');
    for(const [id,f] of Object.entries(models[key].fields)){
      if(!Number.isFinite(values[id]) || values[id]<f.min || values[id]>f.max) throw Error('Check '+f.label+'.');
    }
    return models[key].calculate(values);
  }
  globalThis.ownerCalculators={models,evaluate};
})();
