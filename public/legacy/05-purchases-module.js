/* SHIDA legacy runtime: shida-purchases-module (original line 6318). */
(function(){
 const $=id=>document.getElementById(id);
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const canAdmin=()=>['Admin','ADMIN','SuperAdmin'].includes(window.currentUser?.role);
 const currencySymbol={USD:'$',GBP:'£',SLSH:'SLSH '};
 const money=(n,c='USD')=>{const v=Number(n||0);const formatted=v.toLocaleString('en-US',{minimumFractionDigits:c==='SLSH'?0:2,maximumFractionDigits:2});return (currencySymbol[c]||c+' ')+formatted;};
 const today=()=>new Date().toISOString().slice(0,10);
 window.purchaseRows=[];window.purchaseData=[];window.purchaseSuppliers=[];window.purchaseBranches=[];window.purchaseBranchId=null;window.purchaseBranchProducts=[];window.purchaseBranchLoading=false;
 function branch(){return (window.purchaseBranches||[]).find(b=>String(b.id)===String(window.purchaseBranchId))||null;}
 function selectedCurrency(id){return $(id)?.value||branch()?.base_currency||'USD';}
 function populateCurrencySelect(id,preferred){const el=$(id);if(!el)return;const allowed=branch()?.allowed_currencies||[branch()?.base_currency||'USD'];el.innerHTML=allowed.map(c=>`<option value="${esc(c)}">${esc(c)} (${esc(c==='GBP'?'Pound Sterling':c==='SLSH'?'Somaliland Shilling':'US Dollar')})</option>`).join('');el.value=allowed.includes(preferred)?preferred:(allowed.includes(branch()?.base_currency)?branch().base_currency:allowed[0]);}
 function updateCurrencyLabels(){const c=selectedCurrency('purchase-currency');if($('purchase-currency-label'))$('purchase-currency-label').textContent=c;if($('purchase-paid-currency-label'))$('purchase-paid-currency-label').textContent=c;}
 window.ensurePurchaseBranchContext=async function(){
   const user=window.currentUser;if(!user?.business_id)throw new Error('Business context missing.');
   if(!canAdmin()&&!user.branch_id)throw new Error('Branch context missing.');
   const {data,error}=await supabaseClient.from('branches').select('id,name,code,base_currency,allowed_currencies,usd_to_slsh_rate,gbp_to_usd_rate,rate_updated_at,is_active').eq('business_id',user.business_id).eq('is_active',true).order('name');
   if(error)throw error;window.purchaseBranches=data||[];
   if(!window.purchaseBranches.length)throw new Error('No active branch is available.');
   if(!window.purchaseBranchId||!window.purchaseBranches.some(b=>String(b.id)===String(window.purchaseBranchId)))window.purchaseBranchId=user.branch_id;
   if(!window.purchaseBranchId||!window.purchaseBranches.some(b=>String(b.id)===String(window.purchaseBranchId)))window.purchaseBranchId=window.purchaseBranches[0].id;
   const sel=$('purchase-branch-select');if(sel){sel.innerHTML=window.purchaseBranches.map(b=>`<option value="${esc(b.id)}">${esc(b.name)}</option>`).join('');sel.value=window.purchaseBranchId;sel.disabled=!canAdmin()||window.purchaseBranches.length<2;}
   const b=branch();if($('purchase-branch-currency-hint'))$('purchase-branch-currency-hint').textContent=b?`Default: ${b.base_currency} · Allowed: ${(b.allowed_currencies||[]).join(' / ')}`:'';
   return b;
 };
 window.loadPurchaseBranchProducts=async function(){
   const u=window.currentUser,b=branch();if(!u?.business_id||!b)throw new Error('Select a purchase branch first.');
   const [pr,ir]=await Promise.all([
     supabaseClient.from('products').select('id,business_id,branch_id,name,size,color,cost_price,stock,is_active').eq('business_id',u.business_id).eq('branch_id',b.id).eq('is_active',true).order('name'),
     supabaseClient.from('inventory_levels').select('product_id,variant_id,quantity').eq('business_id',u.business_id).eq('branch_id',b.id)
   ]);
   if(pr.error)throw pr.error;if(ir.error)throw ir.error;
   const prods=pr.data||[],ids=prods.map(p=>p.id);let variants=[];
   if(ids.length){const vr=await supabaseClient.from('product_variants').select('id,business_id,product_id,variant_name,cost_price,is_active').eq('business_id',u.business_id).eq('is_active',true).in('product_id',ids).order('created_at');if(vr.error)throw vr.error;variants=vr.data||[];}
   const stockMap=new Map((ir.data||[]).map(x=>[`${x.product_id}:${x.variant_id||'simple'}`,Number(x.quantity||0)]));
   const byProduct={};variants.forEach(v=>{(byProduct[v.product_id]??=[]).push({...v,stock:stockMap.get(`${v.product_id}:${v.id}`)||0});});
   window.purchaseBranchProducts=prods.map(p=>{const vs=byProduct[p.id]||[];return {...p,id:String(p.id),costPrice:Number(p.cost_price||0),stock:vs.length?vs.reduce((a,v)=>a+v.stock,0):(stockMap.get(`${p.id}:simple`)||0),variants:vs};});
   return window.purchaseBranchProducts;
 };
 window.changePurchaseBranch=async function(id){if(!canAdmin())return; if(!window.purchaseBranches.some(b=>String(b.id)===String(id)))return;window.purchaseBranchId=id;try{await loadPurchasesModule();showToast(`Purchases now showing ${branch()?.name}.`,'success');}catch(e){console.error(e);showToast(e.message||'Could not change purchase branch.','error');}};
 window.openPurchaseModal=async function(){
   if(!window.currentUser?.business_id){showToast('Business context missing.','error');return;}
   if(!canAdmin()){showToast('Only Admin or SuperAdmin can create purchases.','error');return;}
   try{await window.ensurePurchaseBranchContext();await window.loadPurchaseBranchProducts();}catch(e){showToast(e.message||'Could not load selected branch products.','error');return;}
   $('purchase-supplier').value='';$('purchase-date').value=today();$('purchase-discount').value='0';$('purchase-paid').value='0';$('purchase-lines').innerHTML='';window.purchaseRows=[];
   $('purchase-modal-branch').textContent=branch()?.name||'—';populateCurrencySelect('purchase-currency');updateCurrencyLabels();addPurchaseLine();
   const m=$('purchase-modal');m.classList.remove('hidden');m.classList.add('flex');
 };
 window.closePurchaseModal=function(){const m=$('purchase-modal');m.classList.add('hidden');m.classList.remove('flex');};
 window.addPurchaseLine=function(){
   const id='pl_'+Math.random().toString(36).slice(2,10);window.purchaseRows.push(id);
   const products=window.purchaseBranchProducts||[];const options=products.map(p=>`<option value="${esc(p.id)}" data-cost="${Number(p.costPrice||0)}">${esc(p.name)}${p.size?' · '+esc(p.size):''} (Stock: ${Number(p.stock||0)})</option>`).join('');
   const tr=document.createElement('tr');tr.id=id;tr.className='border-t border-white/5';tr.innerHTML=`<td class="p-2 min-w-[190px]"><select class="purchase-product w-full bg-dark-950 border border-white/10 rounded-lg p-2" onchange="purchaseLineChanged('${id}')"><option value="">Select product</option>${options}</select></td><td class="p-2 min-w-[130px]"><select class="purchase-variant hidden w-full bg-dark-950 border border-white/10 rounded-lg p-2"><option value="">Default option</option></select></td><td class="p-2"><input class="purchase-qty w-16 bg-dark-950 border border-white/10 rounded-lg p-2 text-center" type="number" min="1" step="1" value="1" oninput="updatePurchaseTotals()"></td><td class="p-2"><input class="purchase-cost w-24 bg-dark-950 border border-white/10 rounded-lg p-2 text-right" type="number" min="0" step="0.01" value="0" oninput="updatePurchaseTotals()"></td><td class="p-2 text-right purchase-line-total">${money(0,selectedCurrency('purchase-currency'))}</td><td class="p-2"><button onclick="removePurchaseLine('${id}')" class="text-rose-400">✕</button></td>`;
   $('purchase-lines').appendChild(tr);updatePurchaseTotals();
 };
 window.purchaseLineChanged=function(id){const r=$(id);if(!r)return;const p=(window.purchaseBranchProducts||[]).find(x=>String(x.id)===String(r.querySelector('.purchase-product').value));const vs=r.querySelector('.purchase-variant');if(p?.variants?.length){vs.innerHTML=p.variants.map(v=>`<option value="${esc(v.id)}" data-cost="${Number(v.cost_price??p.costPrice??0)}">${esc(v.variant_name)} (Stock: ${Number(v.stock||0)})</option>`).join('');vs.classList.remove('hidden');}else{vs.innerHTML='<option value="">Default option</option>';vs.classList.add('hidden');}r.querySelector('.purchase-cost').value=Number(vs.selectedOptions[0]?.dataset.cost??p?.costPrice??0);updatePurchaseTotals();};
 window.removePurchaseLine=function(id){$(id)?.remove();window.purchaseRows=window.purchaseRows.filter(x=>x!==id);updatePurchaseTotals();};
 window.updatePurchaseTotals=function(){const c=selectedCurrency('purchase-currency');updateCurrencyLabels();let subtotal=0;document.querySelectorAll('#purchase-lines tr').forEach(r=>{const q=Math.max(0,Number(r.querySelector('.purchase-qty').value||0)),cost=Math.max(0,Number(r.querySelector('.purchase-cost').value||0)),t=q*cost;subtotal+=t;r.querySelector('.purchase-line-total').textContent=money(t,c);});const d=Math.max(0,Number($('purchase-discount').value||0)),total=Math.max(0,subtotal-d),paid=Math.max(0,Number($('purchase-paid').value||0));$('purchase-modal-total').textContent=money(total,c);$('purchase-modal-balance').textContent=money(Math.max(0,total-paid),c);};
 window.savePurchase=async function(){
   const btn=$('purchase-save-btn');if(btn.disabled)return;
   try{
     const user=window.currentUser,branchId=window.purchaseBranchId,currency=selectedCurrency('purchase-currency');if(!user?.business_id||!branchId)throw new Error('Business or purchase branch is missing.');if(!canAdmin())throw new Error('Only Admin or SuperAdmin can create purchases.');
     const supplierName=$('purchase-supplier').value.trim();if(!supplierName)throw new Error('Enter supplier name.');
     const rawItems=[...document.querySelectorAll('#purchase-lines tr')].map(r=>({product_id:r.querySelector('.purchase-product').value,variant_id:r.querySelector('.purchase-variant').value||null,quantity:Number(r.querySelector('.purchase-qty').value),unit_cost:Number(r.querySelector('.purchase-cost').value)})).filter(x=>x.product_id);
     if(!rawItems.length)throw new Error('Add at least one product.');if(rawItems.some(x=>!Number.isInteger(x.quantity)||x.quantity<1||!Number.isFinite(x.unit_cost)||x.unit_cost<0))throw new Error('Check item quantities and costs.');
     const subtotal=rawItems.reduce((a,x)=>a+x.quantity*x.unit_cost,0),discount=Math.max(0,Number($('purchase-discount').value||0)),total=subtotal-discount,paid=Math.max(0,Number($('purchase-paid').value||0));
     if(discount>subtotal)throw new Error('Discount cannot exceed subtotal.');if(paid>total)throw new Error('Paid amount cannot exceed purchase total.');if(total<=0)throw new Error('Purchase total must be greater than zero.');
     const factor=total/subtotal,items=rawItems.map(x=>({...x,unit_cost:Number((x.unit_cost*factor).toFixed(6))}));
     btn.disabled=true;btn.textContent='Saving...';
     let supplierId=null;const {data:existing,error:findErr}=await supabaseClient.from('suppliers').select('id').eq('business_id',user.business_id).eq('branch_id',branchId).ilike('name',supplierName).limit(1).maybeSingle();if(findErr)throw findErr;
     if(existing?.id)supplierId=existing.id;else{const {data:created,error:createErr}=await supabaseClient.from('suppliers').insert([{business_id:user.business_id,branch_id:branchId,name:supplierName}]).select('id').single();if(createErr)throw createErr;supplierId=created.id;}
     const number='PUR-'+new Date().toISOString().replace(/[-:T.Z]/g,'').slice(0,14)+'-'+Math.random().toString(36).slice(2,6).toUpperCase();
     const {data,error}=await supabaseClient.rpc('process_purchase_for_branch',{p_purchase_number:number,p_supplier_id:supplierId,p_purchase_date:$('purchase-date').value,p_items:items,p_paid_amount:paid,p_payment_method:$('purchase-payment-method').value,p_branch_id:branchId,p_currency:currency});
     if(error)throw error;if(!data?.success)throw new Error(data?.message||'Purchase was not confirmed.');
     closePurchaseModal();await Promise.all([loadPurchasesModule(),branchId===user.branch_id?loadProductsFromSupabase({force:true}):Promise.resolve()]);showToast(`Purchase saved for ${branch()?.name||'selected branch'} in ${currency}. Stock and supplier balance updated.`,'success');playBeep('success');
   }catch(e){console.error('Purchase save failed',e);showToast(e.message||'Purchase could not be saved.','error');playBeep('error');}
   finally{btn.disabled=false;btn.textContent='Save Purchase';}
 };
 window.loadPurchasesModule=async function(){
   try{await window.ensurePurchaseBranchContext();const u=window.currentUser,bid=window.purchaseBranchId;await window.loadPurchaseBranchProducts();
     const [pr,sr]=await Promise.all([supabaseClient.from('purchases').select('*').eq('business_id',u.business_id).eq('branch_id',bid).order('purchase_date',{ascending:false}),supabaseClient.from('suppliers').select('*').eq('business_id',u.business_id).eq('branch_id',bid).order('name')]);
     if(pr.error)throw pr.error;if(sr.error)throw sr.error;window.purchaseData=pr.data||[];window.purchaseSuppliers=sr.data||[];renderPurchasesTable();
   }catch(e){console.error(e);showToast(e.message||'Purchases could not load for the selected branch.','error');}
 };
 window.openingStockDraft=null;
 window.closeOpeningStockModal=function(){const m=$('opening-stock-modal');m.classList.add('hidden');m.classList.remove('flex');window.openingStockDraft=null;};
 window.snapshotExistingStock=async function(){
   if(!canAdmin())return showToast('Only Admin or SuperAdmin can record opening stock.','error');
   try{await window.ensurePurchaseBranchContext();await window.loadPurchaseBranchProducts();const products=window.purchaseBranchProducts||[];if(!products.length)return showToast('No products are available in the selected branch.','error');const items=[];
     for(const p of products){const qty=Number(p.stock||0),cost=Number(p.costPrice||0);if(!Number.isFinite(qty)||qty<=0||!Number.isFinite(cost)||cost<0){if(qty===0)continue;throw new Error(`Invalid stock or cost for ${p.name}.`);}if(Array.isArray(p.variants)&&p.variants.length){const sum=p.variants.reduce((a,v)=>a+Number(v.stock||0),0);if(sum!==qty)throw new Error(`Variant stock does not match total stock for ${p.name}.`);for(const v of p.variants){const vq=Number(v.stock||0);if(vq>0)items.push({product_id:String(p.id),variant_id:String(v.id),quantity:vq,unit_cost:Number(v.cost_price??cost)});}}else items.push({product_id:String(p.id),variant_id:null,quantity:qty,unit_cost:cost});}
     const totalQty=items.reduce((a,x)=>a+x.quantity,0),totalValue=items.reduce((a,x)=>a+x.quantity*x.unit_cost,0);if(!items.length||totalQty<=0)return showToast('There is no valid existing stock to record.','info');window.openingStockDraft={items,totalQty,totalValue,productCount:new Set(items.map(x=>x.product_id)).size};$('opening-stock-products').textContent=String(window.openingStockDraft.productCount);$('opening-stock-units').textContent=String(totalQty);$('opening-stock-branch').textContent=branch()?.name||'—';populateCurrencySelect('opening-stock-currency',branch()?.base_currency);$('opening-stock-value').textContent=money(totalValue,selectedCurrency('opening-stock-currency'));const m=$('opening-stock-modal');m.classList.remove('hidden');m.classList.add('flex');
   }catch(e){console.error(e);showToast(e.message||'Opening stock could not be prepared.','error');}
 };
 window.confirmOpeningStockSnapshot=async function(){if(!window.openingStockDraft)return;const btn=$('opening-stock-confirm-btn');btn.disabled=true;btn.textContent='Recording...';try{const d=window.openingStockDraft,bid=window.purchaseBranchId,currency=selectedCurrency('opening-stock-currency'),number='OPENING-'+today().replace(/-/g,'')+'-'+String(branch()?.code||'BR').toUpperCase();const {data,error}=await supabaseClient.rpc('process_opening_stock_for_branch',{p_purchase_number:number+'-'+Math.random().toString(36).slice(2,6).toUpperCase(),p_items:d.items,p_purchase_date:today(),p_branch_id:bid,p_currency:currency});if(error)throw error;if(!data?.success)throw new Error(data?.message||'Opening stock not confirmed.');closeOpeningStockModal();await loadPurchasesModule();showToast(`Opening Stock recorded for ${branch()?.name} in ${currency}. Inventory was not increased.`, 'success');playBeep('success');}catch(e){console.error(e);showToast(e.message||'Opening stock could not be recorded.','error');playBeep('error');}finally{btn.disabled=false;btn.textContent='Record Opening Stock';}};
 window.currentPurchasePayment=null;
 window.closePurchasePayModal=function(){const m=$('purchase-pay-modal');m.classList.add('hidden');m.classList.remove('flex');window.currentPurchasePayment=null;};
 window.payPurchaseBalance=function(id){const p=(window.purchaseData||[]).find(x=>String(x.id)===String(id));if(!p)return;const due=Number(p.total_amount||0)-Number(p.paid_amount||0);if(due<=0)return showToast('This purchase is already fully paid.','info');window.currentPurchasePayment=p;$('purchase-pay-supplier').textContent=p.supplier_name||'Supplier';$('purchase-pay-currency').textContent=p.currency||'USD';$('purchase-pay-remaining').textContent=money(due,p.currency||'USD');const a=$('purchase-pay-amount');a.value=due.toFixed(2);a.max=due.toFixed(2);$('purchase-pay-method').value='Cash';const m=$('purchase-pay-modal');m.classList.remove('hidden');m.classList.add('flex');};
 window.savePurchasePayment=async function(){const p=window.currentPurchasePayment,btn=$('purchase-pay-save-btn');if(!p||btn.disabled)return;const due=Number(p.total_amount||0)-Number(p.paid_amount||0),amount=Number($('purchase-pay-amount').value),method=$('purchase-pay-method').value;if(!Number.isFinite(amount)||amount<=0||amount>due)return showToast('Enter a valid amount not greater than the remaining balance.','error');btn.disabled=true;btn.textContent='Recording...';try{const {data,error}=await supabaseClient.rpc('process_purchase_payment',{p_purchase_id:p.id,p_amount:amount,p_payment_method:method});if(error)throw error;if(!data?.success)throw new Error(data?.message||'Payment not confirmed.');closePurchasePayModal();await loadPurchasesModule();showToast(`Supplier payment recorded in ${p.currency||'USD'}.`,'success');}catch(e){console.error(e);showToast(e.message||'Could not record supplier payment.','error');}finally{btn.disabled=false;btn.textContent='Record Payment';}};
 function groupMoney(rows,key){const sums={};rows.forEach(x=>{const c=x.currency||'USD';sums[c]=(sums[c]||0)+Number(x[key]||0);});return Object.entries(sums).map(([c,v])=>money(v,c)).join(' · ')||money(0,branch()?.base_currency||'USD');}
 window.renderPurchasesTable=function(){const rows=window.purchaseData||[],q=($('purchase-search')?.value||'').toLowerCase();const filtered=rows.filter(x=>`${x.supplier_name||''} ${x.purchase_number||''}`.toLowerCase().includes(q));const tb=$('purchases-tbody');if(!tb)return;tb.innerHTML=filtered.map(x=>{const c=x.currency||'USD',balance=x.is_opening_stock?0:Number(x.total_amount||0)-Number(x.paid_amount||0);return `<tr class="border-b border-white/5"><td class="p-3">${esc(x.purchase_date||'')}</td><td class="p-3 font-mono">${esc(x.purchase_number||'')}</td><td class="p-3">${esc(x.supplier_name||'')}</td><td class="p-3 text-right">${money(x.total_amount,c)}</td><td class="p-3 text-right text-emerald-400">${money(x.paid_amount,c)}</td><td class="p-3 text-right text-rose-400">${money(balance,c)}</td><td class="p-3">${x.is_opening_stock?'Opening Stock':(Number(x.paid_amount||0)>=Number(x.total_amount||0)?'PAID':Number(x.paid_amount||0)>0?'PARTIAL':'UNPAID')} ${!x.is_opening_stock&&balance>0?`<button onclick="payPurchaseBalance('${x.id}')" class="ml-2 text-gold-400 underline">Pay</button>`:''}</td></tr>`;}).join('')||'<tr><td colspan="7" class="p-4 text-center text-slate-500">No purchases found for this branch.</td></tr>';
   const actual=rows.filter(x=>!x.is_opening_stock);$('purchase-total-card').textContent=groupMoney(actual,'total_amount');$('purchase-paid-card').textContent=groupMoney(actual,'paid_amount');const balances=actual.map(x=>({...x,balance:Number(x.total_amount||0)-Number(x.paid_amount||0)}));$('purchase-balance-card').textContent=groupMoney(balances,'balance');
   const sums={};actual.forEach(x=>{const k=(x.supplier_name||'Unknown')+'|'+(x.currency||'USD');sums[k]??={name:x.supplier_name||'Unknown',currency:x.currency||'USD',total:0,paid:0};sums[k].total+=Number(x.total_amount||0);sums[k].paid+=Number(x.paid_amount||0);});$('purchase-suppliers-tbody').innerHTML=Object.values(sums).map(v=>`<tr class="border-b border-white/5"><td class="p-3">${esc(v.name)}</td><td class="p-3 text-right">${money(v.total,v.currency)}</td><td class="p-3 text-right text-emerald-400">${money(v.paid,v.currency)}</td><td class="p-3 text-right text-rose-400">${money(v.total-v.paid,v.currency)}</td></tr>`).join('')||'<tr><td colspan="4" class="p-3 text-center text-slate-500">No supplier balances for this branch.</td></tr>';
 };
})();
