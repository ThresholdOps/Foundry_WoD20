const { chromium } = require('playwright');
(async()=>{ const b=await chromium.launch(); const p=await b.newPage();
 for (const sel of ['conscience','selfcontrol']) {
  const html=`<select id=s>${[['',''],['conscience','Conscience'],['conscience','Conviction'],['selfcontrol','Self-Control'],['selfcontrol','Instinct'],['courage','Courage']].map(([v,l])=>`<option value="${v}" ${v===sel?'selected':''}>${l}</option>`).join('')}</select>`;
  await p.setContent(html);
  console.log(sel, await p.$eval('#s',s=>({value:s.value,shown:s.options[s.selectedIndex].text,index:s.selectedIndex})));
 }
 // only first matching selected (alternative renderer)
 await p.setContent(`<select id=s><option value=conscience selected>Conscience</option><option value=conscience>Conviction</option></select>`);
 await p.selectOption('#s',{label:'Conviction'}); console.log('user picks Conviction ->', await p.$eval('#s',s=>s.value));
 await b.close(); })();
