// Letter-size pages using the built-in PDF Helvetica fonts. All stream bytes are ASCII.
export function calculatorPdf({title,note,name,address,inputs,summary,details}) {
  const pages=[];
  let page,y;
  function draw(value,x,size,bold=false) {
    const safe=String(value).normalize('NFKD').replace(/[\u0300-\u036f]/g,'')
      .replace(/[–—]/g,'-').replace(/[’‘]/g,"'").replace(/[^ -~]/g,' ').replace(/[()\\]/g,'\\$&');
    page.push(`BT /${bold?'B':'R'} ${size} Tf 1 0 0 1 ${x} ${y} Tm (${safe}) Tj ET`);
  }
  function newPage(){
    page=[];pages.push(page);
    page.push('0.08 0.22 0.18 rg 0 714 612 78 re f 1 1 1 rg');
    y=754;draw('COPPER VINE   /   PROPERTY MANAGEMENT',44,11,true);
    y=727;draw(title,44,20,true);
    page.push('0.1 0.19 0.16 rg');
    y=28;draw('Owner estimate   |   '+new Date().toISOString().slice(0,10)+'   |   Page '+pages.length,44,9);
    y=683;
  }
  function line(value,bold=false){
    for(const part of String(value).match(/.{1,78}(?:\s|$)|.{1,78}/g)||['']){
      if(y<64)newPage();
      draw(part.trim(),44,bold?13:10,bold);y-=bold?23:16;
    }
  }
  function section(label,items){
    if(y<112)newPage();
    y-=10;line(label,true);items.forEach(item=>line(item));
  }
  newPage();line('Prepared for '+name,true);line(address);
  section('Estimate',summary);section('Your assumptions',inputs);
  section('Calculation details',details);section('About this estimate',[note]);
  const objects=['<< /Type /Catalog /Pages 2 0 R >>','',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>'];
  const ids=[];
  for(const commands of pages){
    const id=objects.length+1,stream=commands.join('\n');ids.push(id+' 0 R');
    objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /R 3 0 R /B 4 0 R >> >> /Contents ${id+1} 0 R >>`,
      `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
  }
  objects[1]=`<< /Type /Pages /Count ${pages.length} /Kids [${ids.join(' ')}] >>`;
  let pdf='%PDF-1.4\n';const offsets=['0000000000 65535 f '];
  objects.forEach((obj,i)=>{offsets.push(String(pdf.length).padStart(10,'0')+' 00000 n ');pdf+=(i+1)+' 0 obj\n'+obj+'\nendobj\n';});
  const start=pdf.length;
  pdf+=`xref\n0 ${offsets.length}\n${offsets.join('\n')}\ntrailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`;
  return new Blob([pdf],{type:'application/pdf'});
}
