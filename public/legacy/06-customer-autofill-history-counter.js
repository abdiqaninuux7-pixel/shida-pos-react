/* SHIDA legacy runtime: shida-customer-autofill-history-counter (original line 6452). */
(function(){
 const $=id=>document.getElementById(id);
 const norm=s=>(s||'').trim().toLowerCase();
 function getSales(){return Array.isArray(window.sales)?window.sales:[];}
 function customerRecords(){
   const map=new Map();
   getSales().forEach(s=>{
     if((s.method||'')==='Quotation') return;
     const name=(s.customerName||s.customer_name||'Walk-in').trim();
     const phone=(s.phone||'-').trim();
     const key=norm(name)+'|'+phone;
     if(!map.has(key)) map.set(key,{name,phone,sales:[]});
     map.get(key).sales.push(s);
   });
   return [...map.values()];
 }
 // Saved customer names/phones become autocomplete suggestions in POS.
 function installCustomerAutocomplete(){
   const nameInput=$('customer-name'),phoneInput=$('customer-phone');
   if(!nameInput||nameInput.dataset.rgAutocomplete==='1') return;
   nameInput.dataset.rgAutocomplete='1';
   let dl=$('shida-customer-options');
   if(!dl){dl=document.createElement('datalist');dl.id='shida-customer-options';document.body.appendChild(dl);}
   nameInput.setAttribute('list',dl.id);
   function refresh(){
     const records=customerRecords(); dl.innerHTML='';
     records.forEach(c=>{if(c.name && c.name!=='Walk-in' && c.name!=='Walk-in Customer'){
       const o=document.createElement('option');o.value=c.name;o.label=(c.phone&&c.phone!=='-'?c.phone:'Saved customer');dl.appendChild(o);
     }});
   }
   function fillPhone(){
     const match=customerRecords().find(c=>norm(c.name)===norm(nameInput.value));
     if(match&&phoneInput&&match.phone&&match.phone!=='-') phoneInput.value=match.phone;
   }
   nameInput.addEventListener('focus',refresh);
   nameInput.addEventListener('input',fillPhone);
   nameInput.addEventListener('change',fillPhone);
   phoneInput?.addEventListener('blur',()=>{
     const n=nameInput.value.trim(),p=phoneInput.value.trim();
     if(n&&p){window.shidaUserPrefs=window.shidaUserPrefs||{};window.shidaUserPrefs.last_customer={name:n,phone:p};if(window.shidaAccountStateReady)window.shidaDebouncedRemoteSave('user-prefs',()=>window.saveShidaUserPrefs(),500);}
   });
   const last=window.shidaUserPrefs?.last_customer;if(last&&nameInput.value===''&&last.name){/* remembered in Supabase; do not overwrite current customer field */}
 }
 // Customer details popup: purchase list is based on recorded sales.
 window.closeShidaCustomerDetail=function(){const m=$('shida-customer-detail');if(m){m.classList.add('hidden');m.classList.remove('flex');}};
 window.openShidaCustomerDetail=function(name,phone){
   const records=getSales().filter(s=>norm(s.customerName||s.customer_name||'Walk-in')===norm(name)&&String(s.phone||'-')===String(phone||'-')&&(s.method||'')!=='Quotation').sort((a,b)=>(b.createdAt||new Date(b.date||0).getTime()||0)-(a.createdAt||new Date(a.date||0).getTime()||0));
   const baseCurrency=window.shidaGetBranchCurrency?.().base_currency||'USD';
   const baseRate=Math.max(0.00000001,window.shidaRateToUSD?.(baseCurrency)||1);
   const totalUsd=records.reduce((a,s)=>a+Number(s.totalUsd??Number(s.total||0)*Number(s.exchangeRateToUsd||1)),0);
   const itemCount=records.reduce((a,s)=>a+(s.items||[]).reduce((n,i)=>n+Number(i.qty||1),0),0);
   $('rg-customer-title').textContent=name||'Walk-in Customer';$('rg-customer-phone').textContent='Phone: '+(phone||'-');
   $('rg-customer-visits').textContent=records.length;
   $('rg-customer-spent').textContent=window.shidaFormatMoney(totalUsd/baseRate,baseCurrency)+' · '+window.shidaFormatMoney(totalUsd,'USD')+' USD eq.';
   $('rg-customer-items-count').textContent=itemCount;
   $('rg-customer-last').textContent=records[0]?.date||'—';
   $('rg-customer-purchases').innerHTML=records.map(s=>{
     const items=(s.items||[]).map(i=>`${i.name||i.productName||'Item'}${i.variantName?' · '+i.variantName:''} ×${i.qty||1}`).join(', ')||'—';
     return `<tr class="border-b border-white/10"><td class="p-3">${s.date||'—'}</td><td class="p-3 font-mono">${window.escapeShidaHTML(s.invoiceNumber||s.id||'—')}</td><td class="p-3">${items}</td><td class="p-3 text-right font-bold text-amber-400">${window.shidaFormatMoney(Number(s.total||0),s.currency||'USD')}<small class="block text-slate-500">${window.shidaFormatMoney(Number(s.totalUsd??Number(s.total||0)*Number(s.exchangeRateToUsd||1)),'USD')} eq.</small></td></tr>`;
   }).join('')||'<tr><td colspan="4" class="p-4 text-center text-slate-400">No purchase history found for this customer.</td></tr>';
   const m=$('shida-customer-detail');m.classList.remove('hidden');m.classList.add('flex');
 };
 // Override customer table with clickable profile rows and actual recent items.
 const originalRenderCustomers=window.renderCustomersTable;
 window.renderCustomersTable=async function(){
   try{
     if(typeof originalRenderCustomers==='function') await originalRenderCustomers();
     const tb=$('customers-table-body');if(!tb)return;
     [...tb.querySelectorAll('tr')].forEach(tr=>{
       const cells=tr.querySelectorAll('td');if(cells.length<5)return;
       const name=cells[0].textContent.trim(),phone=cells[1].textContent.trim();
       if(!name||name==='No customer profiles recorded yet.'||name==='No matching customers found.')return;
       const sales=getSales().filter(s=>norm(s.customerName||s.customer_name||'Walk-in Customer')===norm(name)&&String(s.phone||'-')===String(phone||'-')&&(s.method||'')!=='Quotation');
       const last=sales.sort((a,b)=>(b.createdAt||0)-(a.createdAt||0))[0];
       cells[4].textContent=last?(last.items||[]).map(i=>`${i.name||i.productName||'Item'} ×${i.qty||1}`).join(', ')||'Recent purchases':'Recent purchases';
       tr.dataset.customer='1';tr.title='Click to view complete purchase history';
       tr.onclick=()=>window.openShidaCustomerDetail(name,phone);
     });
   }catch(err){console.warn('Customer profile enhancement',err);}
 };
 // Number animation from zero to the displayed number; currency/decimal suffix preserved.
 // Numeric values stay static and immediate on every tab; avoid costly repeated animations.
 function animateTab(tab){ return; }
 document.addEventListener('click',e=>{
   const nav=e.target.closest('[onclick*="switchTab"],[data-tab],.nav-item');
   if(nav && typeof window.playBeep === 'function') window.playBeep('tab');
 });

 document.addEventListener('DOMContentLoaded',()=>{
   installCustomerAutocomplete();
   setTimeout(installCustomerAutocomplete,900);
   document.addEventListener('click',e=>{if(e.target.closest('#shida-customer-detail')===e.target)window.closeShidaCustomerDetail();});
   document.addEventListener('keydown',e=>{if(e.key==='Escape')window.closeShidaCustomerDetail();});
 });
 // Existing app often renders after login; re-install autocomplete when POS inputs are mounted.
 const observer=new MutationObserver(()=>installCustomerAutocomplete());
 observer.observe(document.body,{childList:true,subtree:true});
})();
