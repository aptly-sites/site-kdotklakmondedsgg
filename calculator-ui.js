(() => {
  const {models,evaluate}=ownerCalculators;
  const el=id=>document.getElementById(id);
  const scenario=el('scenario'), memory={};
  const number=new Intl.NumberFormat('en-US',{maximumFractionDigits:2});
  let key='sell';
  function values(){
    return Object.fromEntries([...el('calc-fields').querySelectorAll('input')].map(input=>[input.name,input.valueAsNumber]));
  }
  function render(){
    const details=el('calc-details'),chart=el('calc-chart');
    details.replaceChildren();chart.replaceChildren();
    try {
      const result=evaluate(key,values());
      const formatted=value=>value===null?'Not applicable':number.format(value);
      el('calc-summary').textContent=Object.entries(result.results).map(([k,v])=>k+'  '+formatted(v)).join(' · ');
      if(result.columns.length===3){
        const data=result.rows.flatMap(row=>row.slice(1)),low=Math.min(0,...data),span=Math.max(...data)-low || 1;
        const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
        svg.setAttribute('viewBox','0 0 300 92');svg.setAttribute('aria-hidden','true');
        for(let col=1;col<=2;col++){
          const line=document.createElementNS(svg.namespaceURI,'polyline');
          line.setAttribute('points',result.rows.map((r,i)=>(3+294*i/Math.max(1,result.rows.length-1))+','+(88-84*(r[col]-low)/span)).join(' '));
          line.setAttribute('fill','none');line.setAttribute('stroke',col===1?'#174638':'#97542d');line.setAttribute('stroke-width','2');
          if(col===2)line.setAttribute('stroke-dasharray','5 3');
          svg.append(line);
        }
        chart.append(svg,document.createTextNode('Solid: '+result.columns[1]+' · Dashed: '+result.columns[2]));
      }else{
        const max=Math.max(1,...result.rows.map(r=>Math.abs(r[1])));
        for(const [label,value] of result.rows){
          const bar=document.createElement('meter');bar.max=max;bar.value=Math.abs(value);bar.setAttribute('aria-label',label);
          const row=document.createElement('div');row.append(label+' ',bar);chart.append(row);
        }
      }
      const table=document.createElement('table');
      for(const row of [result.columns,...result.rows]){
        const tr=table.insertRow();
        for(const val of row){const cell=document.createElement(row===result.columns?'th':'td');cell.textContent=typeof val==='number'?formatted(val):val;tr.append(cell);}
      }
      details.append(table);
    }catch(e){el('calc-summary').textContent=e.message;}
  }
  function select(next){
    key=next;
    document.querySelectorAll('[data-calculator]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.calculator===key)));
    el('calc-title').textContent=models[key].title;el('calc-note').textContent=models[key].note;
    el('calc-fields').replaceChildren();
    for(const [id,f] of Object.entries(models[key].fields)){
      const label=document.createElement('label'),input=document.createElement('input');
      Object.assign(input,{type:'number',name:id,min:f.min,max:f.max,step:'any',required:true,value:memory[key]?.[id]??f.value});
      label.append(f.label,input);el('calc-fields').append(label);
    }
    render();
  }
  document.querySelectorAll('[data-calculator]').forEach(b=>b.addEventListener('click',()=>{memory[key]=values();select(b.dataset.calculator);}));
  scenario.addEventListener('input',render);
  scenario.addEventListener('submit',e=>{e.preventDefault();render();});
  select(key);
  window.calculatorScenario=()=>{const inputs=values();evaluate(key,inputs);return {calculator:key,inputs};};
})();
