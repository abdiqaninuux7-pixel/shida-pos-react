/* SHIDA legacy runtime: shida-opening-stock-v2-ui (original line 11782). */
(function(){
 const $=id=>document.getElementById(id);
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const currencyRateToUSD=(c,b)=>c==='GBP'?Number(b?.gbp_to_usd_rate||1.3348):c==='SLSH'?1/Math.max(1,Number(b?.usd_to_slsh_rate||11700)):1;
 const money=(n,c)=>{const v=Number(n||0),s=v.toLocaleString('en-US',{minimumFractionDigits:c==='SLSH'?0:2,maximumFractionDigits:2});return (c==='GBP'?'£':c==='SLSH'?'SLSH ':'$')+s;};
 let lastCurrency='USD';
 function renderRows(){
  const rows=[];const products=window.purchaseBranchProducts||[];
  for(const p of products){
   if(p.variants?.length){for(const v of p.variants){rows.push({product:p,variant:v,variantId:v.id,label:v.variant_name||'Variant',cost:Number(v.cost_price??p.costPrice??0)});}}
   else rows.push({product:p,variant:null,variantId:'',label:[p.size,p.color].filter(Boolean).join(' / ')||'Standard',cost:Number(p.costPrice||0)});
  }
  const c=$('opening-stock-currency')?.value||'USD',b=(window.purchaseBranches||[]).find(x=>String(x.id)===String(window.purchaseBranchId));
  $('opening-stock-lines').innerHTML=rows.map((r,i)=>{const costInCurrency=r.cost/currencyRateToUSD(c,b);return `<tr class="border-t border-white/5" data-opening-row="1" data-product-id="${esc(r.product.id)}" data-variant-id="${esc(r.variantId)}"><td class="p-3 font-bold">${esc(r.product.name)}</td><td class="p-3 text-slate-300">${esc(r.label)}</td><td class="p-2 text-right"><input aria-label="Quantity ${esc(r.product.name)} ${esc(r.label)}" class="opening-stock-qty w-24 rounded-lg border border-white/10 bg-dark-950 p-2 text-right text-white" type="number" min="0" step="1" value="0"></td><td class="p-2 text-right"><input aria-label="Cost ${esc(r.product.name)} ${esc(r.label)}" class="opening-stock-cost w-28 rounded-lg border border-white/10 bg-dark-950 p-2 text-right text-white" type="number" min="0" step="0.01" value="${costInCurrency>0?costInCurrency.toFixed(2):'0'}"></td><td class="p-3 text-right font-bold opening-stock-line-value">${money(0,c)}</td></tr>`;}).join('')||'<tr><td colspan="5" class="p-5 text-center text-slate-500">Branch-kan weli badeeco laguma darin. Marka hore samee Products, kadib halkan ku qor tiradooda.</td></tr>';
  $('opening-stock-lines').querySelectorAll('input').forEach(el=>el.addEventListener('input',updateSummary));updateSummary();lastCurrency=c;
 }
 function updateSummary(){
  const c=$('opening-stock-currency')?.value||'USD';let products=new Set(),units=0,value=0,unknown=0;
  document.querySelectorAll('#opening-stock-lines tr[data-opening-row]').forEach(row=>{const qty=Math.max(0,Number(row.querySelector('.opening-stock-qty')?.value||0)),cost=Math.max(0,Number(row.querySelector('.opening-stock-cost')?.value||0));if(qty>0){products.add(row.dataset.productId);units+=qty;if(cost>0)value+=qty*cost;else unknown++;}const cell=row.querySelector('.opening-stock-line-value');if(cell)cell.textContent=money(qty*cost,c);});
  $('opening-stock-products').textContent=String(products.size);$('opening-stock-units').textContent=units.toLocaleString('en-US');$('opening-stock-value').textContent=money(value,c);$('opening-stock-unknown').textContent=String(unknown);
 }
 window.snapshotExistingStock=async function(){
  if(!['Admin','ADMIN','SuperAdmin'].includes(window.currentUser?.role))return window.showToast?.('Only Admin or Super Admin can enter opening stock.','error');
  try{await window.ensurePurchaseBranchContext();await window.loadPurchaseBranchProducts();const b=(window.purchaseBranches||[]).find(x=>String(x.id)===String(window.purchaseBranchId));
   $('opening-stock-branch').textContent=b?.name||'—';$('opening-stock-date').value=new Date().toISOString().slice(0,10);
   const allowed=b?.allowed_currencies||[b?.base_currency||'USD'];$('opening-stock-currency').innerHTML=allowed.map(c=>`<option value="${esc(c)}">${esc(c)}</option>`).join('');$('opening-stock-currency').value=allowed.includes(b?.base_currency)?b.base_currency:allowed[0];lastCurrency=$('opening-stock-currency').value;
   renderRows();const m=$('opening-stock-modal');m.classList.remove('hidden');m.classList.add('flex');
  }catch(e){console.error(e);window.showToast?.(e.message||'Could not load opening stock form.','error');}
 };
 $('opening-stock-currency')?.addEventListener('change',()=>{const next=$('opening-stock-currency').value;if(next!==lastCurrency){const b=(window.purchaseBranches||[]).find(x=>String(x.id)===String(window.purchaseBranchId)),factor=currencyRateToUSD(lastCurrency,b)/currencyRateToUSD(next,b);document.querySelectorAll('#opening-stock-lines .opening-stock-cost').forEach(el=>{if(el.value!=='')el.value=(Number(el.value)*factor).toFixed(2);});lastCurrency=next;}updateSummary();});
 window.confirmOpeningStockSnapshot=async function(){
  const btn=$('opening-stock-confirm-btn');if(btn.disabled)return;
  try{
   if(!['Admin','ADMIN','SuperAdmin'].includes(window.currentUser?.role))throw new Error('Only Admin or Super Admin can confirm opening stock.');
   const items=[];document.querySelectorAll('#opening-stock-lines tr[data-opening-row]').forEach(row=>{const quantity=Number(row.querySelector('.opening-stock-qty')?.value||0);if(quantity>0)items.push({product_id:row.dataset.productId,variant_id:row.dataset.variantId||null,quantity,unit_cost:Number(row.querySelector('.opening-stock-cost')?.value||0)});});
   if(!items.length)throw new Error('Geli ugu yaraan hal badeeco oo tiro leh.');
   if(items.some(x=>!Number.isFinite(x.quantity)||x.quantity<=0||!Number.isFinite(x.unit_cost)||x.unit_cost<0))throw new Error('Hubi tirada iyo cost-ka badeecooyinka.');
   const branch=(window.purchaseBranches||[]).find(x=>String(x.id)===String(window.purchaseBranchId));if(!branch)throw new Error('Branch lama dooran.');
   btn.disabled=true;btn.textContent='Confirming…';
   const date=$('opening-stock-date').value||new Date().toISOString().slice(0,10),currency=$('opening-stock-currency').value;
   const ref='OPENING-'+date.replace(/-/g,'')+'-'+String(branch.code||branch.name||'BR').replace(/[^A-Za-z0-9]/g,'').toUpperCase()+'-'+Math.random().toString(36).slice(2,6).toUpperCase();
   const {data,error}=await window.supabaseClient.rpc('confirm_opening_stock_for_branch',{p_purchase_number:ref,p_items:items,p_purchase_date:date,p_branch_id:branch.id,p_currency:currency});
   if(error)throw error;if(!data?.success||data.inventory_updated!==true)throw new Error(data?.message||'Opening stock lama xaqiijin.');
   window.closeOpeningStockModal();await Promise.all([window.loadPurchasesModule?.(),branch.id===window.currentUser?.branch_id?window.loadProductsFromSupabase?.({force:true}):Promise.resolve()]);
   window.showToast?.(`Opening Stock waa la xaqiijiyey: ${data.total_units} units · ${branch.name}. Inventory waa la kordhiyey.`, 'success');window.playBeep?.('success');
  }catch(e){console.error('Opening Stock confirmation failed:',e);window.showToast?.(e.message||'Opening Stock lama xaqiijin.','error');window.playBeep?.('error');}
  finally{btn.disabled=false;btn.textContent='Confirm Opening Stock & Add Inventory';}
 };
 window.closeOpeningStockModal=function(){const m=$('opening-stock-modal');m.classList.add('hidden');m.classList.remove('flex');};
})();
