let pdfReady
function pdfScript(src){
 return new Promise((ok,fail)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=fail;document.head.append(s)})
}
async function reportPDF(title,period,stats,sections){
 if(!pdfReady)pdfReady=pdfScript('pdf.js').then(()=>pdfScript('tables.js'))
 try{await pdfReady}catch{pdfReady=null;throw Error('PDF laden mislukt. Controleer je verbinding en probeer opnieuw.')}
 const doc=new window.jspdf.jsPDF({unit:'mm',format:'a4',compress:true})
 const clean=v=>String(v).replace(/[\u00a0\u202f]/g,' ').replace(/[\r\n\t]/g,' ').normalize('NFC')
 const text=(s,x,y,sz=10,bold=false,color='#222328',align='left')=>{
 doc.setFont('helvetica',bold?'bold':'normal').setFontSize(sz).setTextColor(color).text(clean(s),x,y,{align})
 }
 let y=40
 if(stats.length){
 stats.forEach(([label,value],i)=>{
 const x=14+i*46
 doc.setFillColor(i===2?'#f7edd9':'#f3f4f6').roundedRect(x,y,44,19,1,1,'F')
 text(label,x+3,y+6,8,false,'#575451')
 doc.setFont('helvetica','bold').setFontSize(12)
 const width=doc.getTextWidth(clean(value))
 text(value,x+3,y+14,Math.min(12,12*38/width),true)
 })
 y+=29
 }
 for(const [name,head,body] of sections){
 if(y>239){doc.addPage();y=41}
 text(name,14,y,12,true)
 if(!body.length){text('Geen gegevens voor deze periode.',14,y+8);y+=21;continue}
 doc.autoTable({startY:y+4,margin:{left:14,right:14,top:40,bottom:23},showHead:'everyPage',rowPageBreak:'avoid',head:[head],body:body.map(r=>r.map(clean)),theme:'striped',
 styles:{font:'helvetica',fontSize:8.5,cellPadding:2.1,overflow:'linebreak',valign:'middle',halign:'right',textColor:'#232527'},
 didParseCell:cell=>{if(cell.column.index===0)cell.cell.styles.halign='left'},headStyles:{fillColor:'#242528',textColor:'#ffffff',fontStyle:'bold'},alternateRowStyles:{fillColor:'#f6f6f4'},
 columnStyles:Object.fromEntries(head.map((h,i)=>[i,{halign:i?'right':'left',cellWidth:head.length===7&&head[0]!=='Medewerker'?[41,27,26,27,15,26,20][i]:head[0]==='Medewerker'?[38,24,44,16,16,24,20][i]:head.length===5?[27,42,50,40,23][i]:'auto'}]))})
 y=doc.lastAutoTable.finalY+11
 }
 const count=doc.getNumberOfPages()
 for(let n=1;n<=count;n++){
 doc.setPage(n).setFillColor('#17181a').rect(0,0,210,31,'F')
 text('F O A M O R É    /    D E T A I L I N G',14,10,9,true,'#e6c289')
 text(title,14,23,17,true,'#ffffff')
 text(period,196,22,10,false,'#ffffff','right')
 doc.setDrawColor('#dfc48f').line(14,278,196,278)
 text(title==='Google Search Console'?'Google Search Console en Bedrijfsprofiel · 18 december 2026':'Intern overzicht   ·   Resultaat vóór eigen loon en belastingen',14,285,8,false,'#646465')
 text(n+' / '+count,196,285,9,true,'#565658','right')
 }
 doc.save('Foamore-'+title.replace(/[^a-zA-Z]+/g,'-')+'-'+period.replaceAll(' ','-')+'.pdf')
}
