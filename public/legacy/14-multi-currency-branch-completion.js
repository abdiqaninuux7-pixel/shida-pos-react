/* SHIDA legacy runtime: shida-multi-currency-branch-completion (original line 8792). */
(function(){
  'use strict';
  const $ = id => document.getElementById(id);
  const symbols = {USD:'$', GBP:'£', SLSH:'SLSH '};
  const currencyNames = {USD:'US Dollar', GBP:'British Pound', SLSH:'Somaliland Shilling'};
  const state = window.shidaCurrencyState = window.shidaCurrencyState || {branch:null,current:'USD',loading:false};

  window.shidaGetBranchCurrency = function(){ return state.branch || {}; };
  window.getShidaPosCurrency = function(){
    const el = $('pos-currency-select');
    const allowed = state.branch?.allowed_currencies || ['USD'];
    const c = String(el?.value || state.current || state.branch?.base_currency || 'USD').toUpperCase();
    return allowed.includes(c) ? c : (allowed.includes('USD') ? 'USD' : allowed[0]);
  };
  window.shidaRateToUSD = function(currency){
    const c = String(currency || 'USD').toUpperCase();
    const b = state.branch || {};
    if (c === 'GBP') return Number(b.gbp_to_usd_rate || 1.3348);
    if (c === 'SLSH') return 1 / Math.max(1, Number(b.usd_to_slsh_rate || 11600));
    return 1;
  };
  window.shidaFxFactor = function(currency){ return 1 / Math.max(0.00000001, window.shidaRateToUSD(currency || window.getShidaPosCurrency())); };
  window.shidaFormatMoney = function(value,currency){
    const c = String(currency || window.getShidaPosCurrency()).toUpperCase();
    const n = Number(value || 0);
    const formatted = n.toLocaleString('en-US',{minimumFractionDigits:c==='SLSH'?0:2,maximumFractionDigits:2});
    return (symbols[c] || (c+' ')) + formatted;
  };
  window.shidaConvertAmount = function(value,fromCurrency,toCurrency){
    const usd = Number(value || 0) * window.shidaRateToUSD(fromCurrency);
    return usd / Math.max(0.00000001,window.shidaRateToUSD(toCurrency));
  };

  function renderRateHeader(){
    const b = state.branch || {};
    const input = $('global-rate');
    const label = $('global-rate-label');
    const suffix = $('global-rate-suffix');
    const canEdit = ['Admin','SuperAdmin'].includes(window.currentUser?.role);
    if (!input || !b.code) return;
    if (b.code === 'UK') {
      if(label) label.textContent = 'RATE (£1 =):';
      if(suffix) suffix.textContent = 'USD';
      input.value = Number(b.gbp_to_usd_rate || 1.3348).toFixed(4);
      input.step = '0.0001'; input.min = '0.5'; input.max = '3';
    } else {
      if(label) label.textContent = 'RATE ($1 =):';
      if(suffix) suffix.textContent = 'SLSH';
      input.value = Number(b.usd_to_slsh_rate || 11600).toLocaleString('en-US',{maximumFractionDigits:2}).replace(/,/g,'');
      input.step = '1'; input.min = '100'; input.max = '1000000';
    }
    input.disabled = !canEdit;
    input.title = canEdit ? 'Admin can change this branch exchange rate' : 'Exchange rate is controlled by Admin';
  }
  function populatePosCurrency(preferred){
    const select = $('pos-currency-select');
    if (!select) return;
    const allowed = Array.isArray(state.branch?.allowed_currencies) && state.branch.allowed_currencies.length
      ? state.branch.allowed_currencies : ['USD'];
    select.innerHTML = allowed.map(c => `<option value="${c}">${c} · ${currencyNames[c] || c}</option>`).join('');
    const baseCurrency = String(state.branch?.base_currency || allowed[0] || 'USD').toUpperCase();
    const choice = allowed.includes(preferred) ? preferred : (allowed.includes(baseCurrency) ? baseCurrency : (allowed.includes('USD') ? 'USD' : allowed[0]));
    select.value = choice; state.current = choice;
    const label = $('cart-discount-label'); if(label) label.textContent = `Discount (${choice})`;
    const totalLabel = $('cashtype-entered-label'); if(totalLabel) totalLabel.textContent = `Total Entered (${baseCurrency} primary):`;
  }
  window.renderShidaRateHeader = renderRateHeader;
  window.loadShidaCurrencyBranch = async function(preferredCurrency){
    const user = window.currentUser;
    if (!user?.business_id || !user?.branch_id) return null;
    if (state.loading) return state.branch;
    state.loading = true;
    try {
      const client = window.supabaseClient || supabaseClient;
      const {data,error} = await client.from('branches')
        .select('id,business_id,name,code,base_currency,allowed_currencies,usd_to_slsh_rate,gbp_to_usd_rate,rate_updated_at')
        .eq('id',user.branch_id).eq('business_id',user.business_id).maybeSingle();
      if(error) throw error;
      if(!data) throw new Error('Active branch currency settings could not be loaded.');
      const branchChanged = !!state.branch?.id && state.branch.id !== data.id;
      state.branch = data;
      if (branchChanged) { window.cart = []; window.saveShidaCartToSupabase?.(); }
      populatePosCurrency(preferredCurrency || data.base_currency || (data.allowed_currencies||[])[0] || 'USD');
      renderRateHeader();
      if(typeof window.renderCart === 'function') window.renderCart();
      if(typeof window.renderCatalog === 'function') window.renderCatalog();
      return data;
    } catch(e) {
      console.error('Branch currency setup failed:',e);
      if(typeof window.showToast === 'function') window.showToast('Currency settings could not be loaded: '+(e.message||'Unknown error'),'error');
      throw e;
    } finally { state.loading = false; }
  };

  const originalInitPosData = window.initPosData;
  if(typeof originalInitPosData === 'function' && !originalInitPosData.__shidaCurrencyWrapped){
    const wrapped = async function(){
      const result = await originalInitPosData.apply(this,arguments);
      try { await window.loadShidaCurrencyBranch(); } catch(e){ console.error(e); }
      return result;
    };
    wrapped.__shidaCurrencyWrapped = true;
    window.initPosData = wrapped;
  }
  const originalLoadBranches = window.loadShidaBranches;
  if(typeof originalLoadBranches === 'function' && !originalLoadBranches.__shidaCurrencyWrapped){
    const wrapped = async function(){
      const result = await originalLoadBranches.apply(this,arguments);
      try { await window.loadShidaCurrencyBranch(); } catch(e){ console.error(e); }
      return result;
    };
    wrapped.__shidaCurrencyWrapped = true;
    window.loadShidaBranches = wrapped;
  }
  window.updateExchangeRate = async function(value){
    const b = state.branch;
    const field = $('global-rate');
    const rate = Number(value);
    if(!b?.id || !['Admin','SuperAdmin'].includes(window.currentUser?.role)){
      renderRateHeader();
      if(window.showToast) window.showToast('Only Admin or SuperAdmin can change branch exchange rates.','error');
      return;
    }
    const type = b.code === 'UK' ? 'GBP_USD' : 'USD_SLSH';
    const valid = Number.isFinite(rate) && (type==='GBP_USD' ? rate>=0.5 && rate<=3 : rate>=100 && rate<=1000000);
    if(!valid){ renderRateHeader(); window.showToast('Enter a valid exchange rate.','error'); return; }
    if(field) field.disabled=true;
    try{
      const {data,error} = await supabaseClient.rpc('update_branch_exchange_rate',{p_branch_id:b.id,p_rate_type:type,p_rate:rate});
      if(error) throw error;
      if(!data?.success) throw new Error(data?.message || 'Exchange rate was not saved.');
      if(type==='GBP_USD') state.branch.gbp_to_usd_rate=rate; else state.branch.usd_to_slsh_rate=rate;
      state.branch.rate_updated_at=new Date().toISOString();
      window.exchangeRate = type==='GBP_USD' ? rate : rate;
      renderRateHeader();
      if(window.renderCart) window.renderCart();
      if(window.renderCatalog) window.renderCatalog();
      if(window.showToast) window.showToast(`Exchange rate updated for ${b.name}.`,'success');
    }catch(e){
      console.error('Rate update failed:',e); renderRateHeader();
      if(window.showToast) window.showToast(e.message||'Could not save exchange rate.','error');
    }finally{ if(field) field.disabled=!['Admin','SuperAdmin'].includes(window.currentUser?.role); }
  };

  window.onPosCurrencyChange = function(currency){
    const allowed=state.branch?.allowed_currencies||['USD'];
    if(!allowed.includes(currency)){ populatePosCurrency('USD'); return; }
    state.current=currency;
    const label=$('cart-discount-label'); if(label) label.textContent=`Discount (${currency})`;
    if($('cart-discount')) $('cart-discount').placeholder=`Discount (${currency})`;
    if(window.renderCart) window.renderCart();
    if(window.renderCatalog) window.renderCatalog();
    if(window.updateCurrencyLabels) window.updateCurrencyLabels();
  };

  // Product master prices and minimum-price thresholds are stored in USD. The POS converts only for display/input.
  window.renderCart = function(){
    const container=$('cart-items-container'); if(!container)return;
    const currency=window.getShidaPosCurrency(),factor=window.shidaFxFactor(currency);
    let subtotal=0;
    container.innerHTML=(window.cart||[]).map((item,index)=>{
      const unitUsd=Number(item.price||0),regularUsd=Number(item.regularPrice??item.price??0);
      const unit=unitUsd*factor,regular=regularUsd*factor,qty=Number(item.qty||1),line=unit*qty;
      subtotal+=line;
      const option=item.variantName||item.variant_name ? `<div class="text-[10px] text-gold-300">Option: ${window.escapeShidaHTML(item.variantName||item.variant_name)}</div>`:'';
      const meta=item.discountIsActive&&regular>unit
        ? `<span class="discount-old-price mr-1">${window.shidaFormatMoney(regular,currency)}</span><span class="discount-new-price">${window.shidaFormatMoney(unit,currency)}</span><span class="glass-chip ml-1">${window.getProductDiscountLabel(item.discountType,item.discountValue)}</span>`
        : `<span class="text-gold-400 font-bold">${window.shidaFormatMoney(unit,currency)}</span>`;
      return `<div class="cart-line-item flex flex-col gap-1.5 text-xs bg-dark-950 p-2.5 rounded-xl border border-white/5 animate-fade">
        <div class="flex justify-between items-center"><span class="font-bold">${window.escapeShidaHTML(item.name)}</span><button type="button" onclick="removeFromCart(${index})" class="text-rose-400 hover:text-rose-300 cursor-pointer"><i class="fa-solid fa-xmark"></i></button></div>
        ${option}
        <div class="grid grid-cols-2 gap-2 mt-1">
          <div class="rounded-xl border border-white/10 bg-slate-900/70 p-2.5">
            <label class="block text-[9px] tracking-wider font-extrabold text-slate-400 mb-2">QUANTITY</label>
            <div class="flex items-center justify-between gap-1">
              <button type="button" onclick="changeCartItemQty(${index},-1)" class="w-8 h-8 rounded-lg bg-white/10 hover:bg-rose-500/20 text-white font-black text-lg transition" aria-label="Decrease quantity">−</button>
              <input type="number" min="1" step="1" max="${Number(item.stock)||''}" value="${qty}" onchange="updateCartItemQty(${index},this.value)" class="w-full min-w-0 h-8 rounded-lg bg-slate-950 border border-white/15 text-center text-white font-extrabold text-sm outline-none focus:border-amber-300" aria-label="Edit quantity">
              <button type="button" onclick="changeCartItemQty(${index},1)" class="w-8 h-8 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-lg transition" aria-label="Increase quantity">+</button>
            </div>
          </div>
          <div class="rounded-xl border border-amber-300/20 bg-amber-300/5 p-2.5">
            <label class="block text-[9px] tracking-wider font-extrabold text-amber-200/80 mb-2">UNIT PRICE · ${currency}</label>
            <div class="flex items-center gap-1 rounded-lg bg-slate-950 border border-amber-300/30 px-2 h-8 focus-within:border-amber-300">
              <span class="text-amber-300 text-xs font-bold">${currency==='USD'?'$':currency==='GBP'?'£':'SL'}</span>
              <input type="number" step="any" min="0" value="${unit.toFixed(2)}" onchange="updateCartItemPrice(${index},this.value)" class="w-full min-w-0 bg-transparent text-amber-200 font-extrabold text-right font-mono text-sm outline-none" aria-label="Edit unit price">
            </div>
            <div class="text-[9px] text-slate-400 mt-1">Tap to change price</div>
          </div>
        </div>
        <div class="flex justify-between items-center text-[10px] text-slate-400"><span>Applied unit price:</span><span id="cart-applied-price-${index}">${meta}</span></div>
        <div class="flex justify-between items-center text-[10px] pt-2 border-t border-white/10 text-slate-300"><span>ITEM TOTAL · ${qty} × ${window.shidaFormatMoney(unit,currency)}</span><span id="cart-line-total-${index}" class="text-amber-200 font-black font-mono text-sm">${window.shidaFormatMoney(line,currency)}</span></div>
      </div>`;
    }).join('');
    const discount=Number($('cart-discount')?.value||0),total=Math.max(0,subtotal-discount);
    if($('cart-subtotal')) $('cart-subtotal').textContent=window.shidaFormatMoney(subtotal,currency);
    if($('cart-grand-total')) $('cart-grand-total').textContent=window.shidaFormatMoney(total,currency);
    if($('cart-discount-label')) $('cart-discount-label').textContent=`Discount (${currency})`;
    if($('cart-item-count')) $('cart-item-count').textContent=`${(window.cart||[]).reduce((s,x)=>s+Number(x.qty||0),0)} items`;
  };
  window.updateCartItemPrice=function(index,value){
    const item=window.cart?.[index],parsed=Number(value),factor=window.shidaFxFactor();
    if(!item||!Number.isFinite(parsed)||parsed<0)return;
    item.price=parsed/factor; // Keep the stored cart price in USD.
    item.discountIsActive=item.discountIsActive===true&&Number(item.regularPrice||0)>Number(item.price||0);
    window.saveShidaCartToSupabase?.();
    window.renderCart();
  };


  window.copyShidaReceiptId=async function(){
    const value=$('rcpt-id')?.textContent?.trim();if(!value)return;
    try{await navigator.clipboard.writeText(value);window.showToast?.('Receipt ID copied.','success');}
    catch(e){const el=document.createElement('textarea');el.value=value;document.body.appendChild(el);el.select();try{document.execCommand('copy');window.showToast?.('Receipt ID copied.','success');}catch(_){window.showToast?.('Could not copy Receipt ID.','error');}el.remove();}
  };
  window.showReceiptModal=function(sale,docType='Receipt'){
    const c=sale.currency||window.getShidaPosCurrency(),rate=Number(sale.exchangeRateToUsd||window.shidaRateToUSD(c));
    const total=Number(sale.total||0),discount=Number(sale.discount||0);
    const subtotal=(sale.items||[]).reduce((sum,i)=>sum+Number(i.price||0)*Number(i.qty||1),0);
    const paid=sale.method==='Debt'||sale.method==='Invoice'?0:total;
    const set=(id,value)=>{if($(id))$(id).textContent=value;};
    set('rcpt-title-type',docType==='Quotation'?'SHIDA QUOTATION':'SHIDA STORE');
    set('rcpt-doc-type',docType);set('rcpt-date',sale.date||new Date().toLocaleString());set('rcpt-id',sale.invoiceNumber||sale.id||'—');
    set('rcpt-customer',sale.customerName||'Walk-in');set('rcpt-phone',sale.phone||'-');set('rcpt-staff',sale.soldByName||window.currentUser?.fullName||'-');
    set('rcpt-total',window.shidaFormatMoney(total,c));set('rcpt-subtotal',window.shidaFormatMoney(subtotal,c));set('rcpt-discount',window.shidaFormatMoney(discount,c));
    set('rcpt-payment',docType||sale.method||'Receipt');set('rcpt-paid',window.shidaFormatMoney(paid,c));set('rcpt-balance',window.shidaFormatMoney(Math.max(0,total-paid),c));
    let tenderEl=$('rcpt-payment-breakdown');
    if(!tenderEl){tenderEl=document.createElement('div');tenderEl.id='rcpt-payment-breakdown';tenderEl.className='text-[10px] text-slate-500 text-center mt-1';$('rcpt-paid')?.parentElement?.appendChild(tenderEl);}
    const tenderRows=Array.isArray(sale.paymentRows)?sale.paymentRows.filter(x=>Number(x.amount)>0):[];
    if(tenderEl)tenderEl.innerHTML=tenderRows.length?`Payment mix: ${tenderRows.map(x=>`${window.escapeShidaHTML(String(x.method||'other').replace(/_/g,' ').toUpperCase())} ${window.shidaFormatMoney(Number(x.amount||0),x.currency||c)}`).join(' · ')}`:'';
    let usdEl=$('rcpt-usd-equivalent');
    if(!usdEl){usdEl=document.createElement('p');usdEl.id='rcpt-usd-equivalent';usdEl.className='text-[10px] text-slate-500 text-center mt-1';$('rcpt-total')?.parentElement?.appendChild(usdEl);}
    if(usdEl)usdEl.textContent=`USD equivalent: ${window.shidaFormatMoney(Number(sale.totalUsd??total*rate),'USD')} · Rate ${c} → USD ${rate.toFixed(4)}`;
    const list=$('rcpt-items-list');if(list){list.innerHTML='';(sale.items||[]).forEach(i=>{
      const qty=Number(i.qty||1),price=Number(i.price||0),regular=Number(i.regularPrice??price),hasDiscount=regular>price;
      const variant=i.variantName?`<small style="display:block;color:#666">Option: ${window.escapeShidaHTML(i.variantName)}</small>`:'';
      const unitMeta=variant+(hasDiscount?`<small style="display:block;color:#777;text-decoration:line-through">${window.shidaFormatMoney(regular,c)} each</small><small style="display:block;color:#8b650c">Discounted: ${window.shidaFormatMoney(price,c)} each</small>`:'');
      list.innerHTML+=`<div class="flex justify-between gap-2"><span>${window.escapeShidaHTML(i.name)} (x${qty})${unitMeta}</span><span>${window.shidaFormatMoney(price*qty,c)}</span></div>`;
    });}
    $('receipt-modal')?.classList.remove('hidden');$('receipt-modal')?.classList.add('flex');
  };

  function currencyMethodList(){ return state.branch?.code==='UK' ? ['cash','card','bank','other'] : state.branch?.code==='HGE' ? ['zaad','edahab','sucaad_phone','sucaad_wallet'] : ['zaad','edahab']; }
  function buildPaymentFields(){
    const holder=$('branch-payment-fields');if(!holder)return;
    const b=state.branch||{},currencies=b.allowed_currencies||['USD'];
    const isUK=b.code==='UK',isHargeisa=b.code==='HGE';
    const methods=isUK
      ?[['cash','CASH','fa-money-bill-wave'],['card','CARD','fa-credit-card'],['bank','BANK TRANSFER','fa-building-columns'],['other','OTHER','fa-wallet']]
      :isHargeisa
        ?[['zaad','ZAAD SERVICE','fa-mobile-screen-button'],['edahab','EDAHAB SERVICE','fa-mobile-screen-button'],['sucaad_phone','SUCAAD PHONE','fa-mobile-screen-button'],['sucaad_wallet','SUCAAD WALLET','fa-wallet']]
        :[['zaad','ZAAD SERVICE','fa-mobile-screen-button'],['edahab','EDAHAB SERVICE','fa-mobile-screen-button']];
    holder.className='grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs';
    holder.innerHTML=methods.map(([method,title,icon])=>{
      const fieldCurrencies=method==='sucaad_wallet'?['USD']:(method==='sucaad_phone'?['USD','SLSH']:currencies);
      const tone=method==='zaad'?'text-gold-400':method==='edahab'?'text-blue-400':method==='sucaad_phone'?'text-emerald-300':method==='sucaad_wallet'?'text-violet-300':'text-emerald-300';
      return `<div class="bg-dark-950 p-3.5 rounded-2xl border border-white/5 space-y-2"><div class="font-bold flex items-center gap-2 ${tone}"><i class="fa-solid ${icon}"></i><span>${title}</span></div>${fieldCurrencies.map(c=>`<div><label class="block text-[10px] text-slate-400 mb-0.5">${currencyNames[c]||c} (${symbols[c]||c})</label><input type="number" step="any" min="0" data-pay-method="${method}" data-pay-currency="${c}" oninput="calculateIndependentCashEntered()" class="w-full bg-dark-900 border border-white/10 rounded-xl px-2.5 py-1.5 text-white font-mono" placeholder="0.00"></div>`).join('')}</div>`;
    }).join('');
  }
  window.openCashTypeModal=function(type){
    if(type==='Quotation'){
      const cart=window.cart||[];if(!cart.length)return window.showToast('Cart is empty.','error');
      if(!window.validateCartMinimumPrices())return;
      const c=window.getShidaPosCurrency(),factor=window.shidaFxFactor(c),discount=Number($('cart-discount')?.value||0);
      const items=cart.map(i=>({...i,price:Number(i.price||0)*factor,regularPrice:Number(i.regularPrice??i.price??0)*factor}));
      const subtotal=items.reduce((sum,i)=>sum+i.price*Number(i.qty||1),0);
      const sale={id:'QUOT-'+Date.now(),customerName:$('customer-name')?.value.trim()||'Walk-in',phone:$('customer-phone')?.value.trim()||'-',items,total:Math.max(0,subtotal-discount),discount,method:'Quotation',date:new Date().toLocaleString(),currency:c,exchangeRateToUsd:window.shidaRateToUSD(c),totalUsd:Math.max(0,subtotal-discount)*window.shidaRateToUSD(c)};
      window.showReceiptModal(sale,'Quotation');setTimeout(()=>window.print(),300);return;
    }
    if(type==='Invoice'||type==='Debt'){window.processDebtCheckout();return;}
    if(!window.activeShift){window.showToast('Open daily register first!','error');return;}
    if(!(window.cart||[]).length){window.showToast('Cart is empty.','error');return;}
    if(!window.validateCartMinimumPrices())return;
    window.currentCheckoutAction=type;
    const c=window.getShidaPosCurrency(),factor=window.shidaFxFactor(c);
    const subtotal=(window.cart||[]).reduce((sum,i)=>sum+Number(i.price||0)*factor*Number(i.qty||1),0);
    const discount=Number($('cart-discount')?.value||0),total=Math.max(0,subtotal-discount);
    if($('cashtype-title'))$('cashtype-title').textContent=`${type} Payment`;
    if($('cashtype-subtitle'))$('cashtype-subtitle').textContent=`Total: ${window.shidaFormatMoney(total,c)}`;
    buildPaymentFields();
    $('cashtype-error-msg')?.classList.add('hidden');
    const baseCurrency=state.branch?.base_currency||'USD';
    const label=$('cashtype-entered-label');if(label)label.textContent=`Total Entered (${baseCurrency} primary):`;
    if($('cashtype-entered-total'))$('cashtype-entered-total').textContent=window.shidaFormatMoney(0,baseCurrency);
    const modal=$('cashtype-modal');modal?.classList.remove('hidden');modal?.classList.add('flex');
  };
  window.onGatewayInput=function(){window.calculateIndependentCashEntered();};
  window.calculateIndependentCashEntered=function(){
    const c=window.getShidaPosCurrency(),factor=window.shidaFxFactor(c);
    const subtotal=(window.cart||[]).reduce((sum,i)=>sum+Number(i.price||0)*factor*Number(i.qty||1),0);
    const discount=Number($('cart-discount')?.value||0),totalNative=Math.max(0,subtotal-discount),totalUsd=totalNative*window.shidaRateToUSD(c);
    let enteredUsd=0;
    document.querySelectorAll('#branch-payment-fields input[data-pay-method]').forEach(input=>{
      const amount=Number(input.value||0),curr=input.dataset.payCurrency;
      if(amount>0)enteredUsd+=amount*window.shidaRateToUSD(curr);
    });
    const baseCurrency=state.branch?.base_currency||'USD',baseEntered=enteredUsd/window.shidaRateToUSD(baseCurrency);
    if($('cashtype-entered-total'))$('cashtype-entered-total').textContent=window.shidaFormatMoney(baseEntered,baseCurrency);
    const error=$('cashtype-error-msg');
    if(error){
      if(enteredUsd<totalUsd-0.02){error.textContent=`Entered amount is short by ${window.shidaFormatMoney((totalUsd-enteredUsd)/window.shidaRateToUSD(c),c)}.`;error.classList.remove('hidden');}
      else if(enteredUsd>totalUsd+0.02){error.textContent=`Entered amount exceeds total by ${window.shidaFormatMoney((enteredUsd-totalUsd)/window.shidaRateToUSD(c),c)}.`;error.classList.remove('hidden');}
      else error.classList.add('hidden');
    }
    return {totalNative,totalUsd,enteredUsd};
  };
  window.closeCashTypeModal=function(){$('cashtype-modal')?.classList.add('hidden');$('cashtype-modal')?.classList.remove('flex');};

  function getCartNativeItems(currency){
    const factor=window.shidaFxFactor(currency);
    return (window.cart||[]).map(i=>({id:i.id,qty:Number(i.qty||1),price:Number(i.price||0)*factor,variant_id:i.variantId||i.variant_id||null,variant_name:i.variantName||i.variant_name||null}));
  }
  function isCartPriceAllowed(){
    for(const item of window.cart||[]){
      const p=(window.products||[]).find(x=>String(x.id)===String(item.id));
      const minimum=p?.minPrice??item.minPrice;
      if(minimum!==null&&minimum!==undefined&&!(item.discountIsActive===true||p?.discountIsActive===true)&&Number(item.price||0)<Number(minimum)-0.000001){
        window.showToast(`Price for ${item.name} is below its minimum USD price ${window.shidaFormatMoney(minimum,'USD')}.`,'error');return false;
      }
    }
    return true;
  }
  async function persistSale({method,paymentRows,showReceipt=true}){
    const user=window.currentUser,branchId=user?.branch_id,currency=window.getShidaPosCurrency();
    if(!user?.business_id||!branchId)throw new Error('Branch or business is missing.');
    if(!window.activeShift)throw new Error('Open daily register first.');
    if(!(window.cart||[]).length)throw new Error('Cart is empty.');
    if(!isCartPriceAllowed())throw new Error('Please correct the minimum selling price.');
    const saleId=window.crypto?.randomUUID?window.crypto.randomUUID():null;if(!saleId)throw new Error('This browser must support secure UUID generation.');
    const customerName=$('customer-name')?.value.trim()||'Walk-in',phone=$('customer-phone')?.value.trim()||'-';
    const discount=Number($('cart-discount')?.value||0),items=getCartNativeItems(currency);
    const subtotal=items.reduce((sum,i)=>sum+i.price*i.qty,0),total=Math.max(0,subtotal-discount),rate=window.shidaRateToUSD(currency),totalUsd=total*rate;
    const shift=window.activeShift;
    const payload={
      p_sale_id:saleId,p_branch_id:branchId,p_currency:currency,p_customer_name:customerName,p_phone:phone,
      p_discount:discount,p_method:method,p_date:new Date().toLocaleString(),p_payment_rows:paymentRows||[],
      p_shift_type:shift.shiftType||'Daily',p_shift_employee_id:user.id,p_shift_employee_name:user.fullName||user.email,
      p_shift_opened_at:shift.openedAt||new Date().toISOString(),p_items:items
    };
    const btn=$('checkout-confirm-btn');if(btn){btn.disabled=true;btn.innerHTML='<i class="fa-solid fa-spinner fa-spin"></i> Saving...';}
    window.isProcessingCheckout=true;
    try{
      const {data,error}=await supabaseClient.rpc('process_sale_checkout_for_branch',payload);
      if(error)throw error;if(!data?.success)throw new Error(data?.message||'Sale was not confirmed by the database.');
      const {data:savedSaleMeta,error:savedSaleMetaError}=await supabaseClient.from('sales').select('invoice_number').eq('id',saleId).single();
      if(savedSaleMetaError)throw savedSaleMetaError;
      const saleItems=(window.cart||[]).map(i=>({...i,price:Number(i.price||0)*window.shidaFxFactor(currency),regularPrice:Number(i.regularPrice??i.price??0)*window.shidaFxFactor(currency)}));
      const sale={id:saleId,invoiceNumber:savedSaleMeta?.invoice_number||saleId,customerName,phone,items:saleItems,total,discount,method,currency,exchangeRateToUsd:rate,totalUsd,paidAmount:method==='Debt'||method==='Invoice'?0:total,paymentRows:paymentRows||[],date:payload.p_date,shiftType:shift.shiftType||'Daily',shiftEmployeeId:user.id,shiftEmployeeName:user.fullName||user.email,soldByName:user.fullName||user.email,shiftOpenedAt:shift.openedAt||null,createdAt:Date.now()};
      if(showReceipt)window.showReceiptModal(sale,method==='Invoice'?'Invoice':method==='Debt'?'Debt':'Receipt');
      window.closeCashTypeModal?.();
      window.cart=[];window.saveShidaCartToSupabase?.();
      if($('cart-discount'))$('cart-discount').value='0';
      if($('customer-name'))$('customer-name').value='';if($('customer-phone'))$('customer-phone').value='';
      await Promise.allSettled([
        window.loadSalesFromSupabase?.({force:true}),
        window.loadDebtsFromSupabase?.(),
        window.loadProductsFromSupabase?.({force:true}),
        window.loadDashboardTodayData?.(true)
      ]);
      window.renderCart?.();window.renderCatalog?.();window.renderInventoryTable?.();window.renderShiftReportWidget?.();window.renderDashboard?.();window.renderSalesTable?.();
      window.showToast(`Sale saved in ${currency}. USD equivalent: ${window.shidaFormatMoney(totalUsd,'USD')}.`,'success');window.playBeep?.('sale');
      return sale;
    } finally {
      window.isProcessingCheckout=false;
      if(btn){btn.disabled=false;btn.textContent='Save & Print';}
    }
  }
  window.confirmCheckoutAction=async function(){
    if(window.isProcessingCheckout)return;
    try{
      const c=window.getShidaPosCurrency(),factor=window.shidaFxFactor(c);
      const subtotal=(window.cart||[]).reduce((sum,i)=>sum+Number(i.price||0)*factor*Number(i.qty||1),0);
      const discount=Number($('cart-discount')?.value||0),totalUsd=Math.max(0,subtotal-discount)*window.shidaRateToUSD(c);
      const rows=[];document.querySelectorAll('#branch-payment-fields input[data-pay-method]').forEach(input=>{
        const amount=Number(input.value||0);if(amount>0)rows.push({method:input.dataset.payMethod,currency:input.dataset.payCurrency,amount});
      });
      if(!rows.length)throw new Error('Enter the payment amount before saving.');
      const enteredUsd=rows.reduce((sum,r)=>sum+r.amount*window.shidaRateToUSD(r.currency),0);
      if(Math.abs(enteredUsd-totalUsd)>0.02)throw new Error(`Payment total does not match. Expected USD equivalent ${window.shidaFormatMoney(totalUsd,'USD')}, entered ${window.shidaFormatMoney(enteredUsd,'USD')}.`);
      await persistSale({method:'Receipt',paymentRows:rows,showReceipt:true});
    }catch(e){
      console.error('Checkout failed:',e);if($('cashtype-error-msg')){$('cashtype-error-msg').textContent=e.message||'Checkout failed.';$('cashtype-error-msg').classList.remove('hidden');}
      window.showToast(e.message||'Checkout failed.','error');window.playBeep?.('error');
    }
  };
  window.showDebtConfirmation=function(customerName,total){
    const modal=$('debt-confirm-modal');if(!modal)return Promise.resolve(false);
    const c=window.getShidaPosCurrency();if($('debt-confirm-customer'))$('debt-confirm-customer').textContent=customerName||'Walk-in Customer';
    if($('debt-confirm-total'))$('debt-confirm-total').textContent=window.shidaFormatMoney(total,c);
    modal.classList.remove('hidden');modal.classList.add('flex');document.body.classList.add('overflow-hidden');
    return new Promise(resolve=>{window._resolveDebtConfirmation=resolve;});
  };
  window.processDebtCheckout=async function(){
    if(window.isProcessingCheckout)return;
    const customer=$('customer-name')?.value.trim();if(!customer){window.showToast('Enter customer name before creating debt.','error');return;}
    const c=window.getShidaPosCurrency(),factor=window.shidaFxFactor(c);
    const subtotal=(window.cart||[]).reduce((sum,i)=>sum+Number(i.price||0)*factor*Number(i.qty||1),0),discount=Number($('cart-discount')?.value||0),total=Math.max(0,subtotal-discount);
    if(!await window.showDebtConfirmation(customer,total))return;
    try{await persistSale({method:'Debt',paymentRows:[],showReceipt:true});}
    catch(e){window.showToast(e.message||'Debt could not be saved.','error');window.playBeep?.('error');}
  };

  window.loadDebtsFromSupabase=async function(){
    const u=window.currentUser;if(!u?.business_id||!u?.branch_id)return;
    const {data,error}=await supabaseClient.from('debts')
      .select('id,business_id,branch_id,sale_id,customer_name,phone,currency,exchange_rate_to_usd,original_amount,original_amount_usd,paid_amount,paid_amount_usd,total,status,date,created_at')
      .eq('business_id',u.business_id).eq('branch_id',u.branch_id).gt('total',0).order('created_at',{ascending:false});
    if(error)throw error;
    window.debts=(data||[]).map(d=>({id:String(d.id),saleId:d.sale_id,customerName:d.customer_name||'Customer',phone:d.phone||'-',currency:d.currency||'USD',exchangeRateToUsd:Number(d.exchange_rate_to_usd||1),originalAmountUsd:Number(d.original_amount_usd??Number(d.original_amount||0)*Number(d.exchange_rate_to_usd||1)),paidAmountUsd:Number(d.paid_amount_usd||0),total:Number(d.total||0),originalTotal:Number(d.original_amount||d.total||0),paidTotal:Number(d.paid_amount||0),status:d.status||'open',date:d.date||d.created_at}));
    window.renderDebtsTable?.();
  };
  window.renderDebtsTable=function(){
    const tb=$('debts-table-body');if(!tb)return;
    tb.innerHTML=(window.debts||[]).map(d=>{
      const sale=(window.sales||[]).find(x=>String(x.id)===String(d.saleId));
      const items=(sale?.items||[]).map(i=>`${window.escapeShidaHTML(i.name)}${i.variantName?` · ${window.escapeShidaHTML(i.variantName)}`:''} (x${Number(i.qty||1)})`).join(', ')||'Purchased items';
      const balance=window.shidaFormatMoney(d.total,d.currency),original=window.shidaFormatMoney(d.originalTotal,d.currency);
      return `<tr class="border-b border-white/5"><td class="p-3 font-mono">${window.escapeShidaHTML(d.id)}</td><td class="p-3">${window.escapeShidaHTML(d.customerName)}</td><td class="p-3">${window.escapeShidaHTML(d.phone||'-')}</td><td class="p-3 text-slate-300">${items}</td><td class="p-3 text-right font-bold text-rose-400 font-mono">${balance}<small class="block text-slate-500">${d.status==='partial'?'PARTIAL':d.status==='paid'?'PAID':'UNPAID'} · Original ${original}</small></td><td class="p-3 text-center">${window.escapeShidaHTML(d.date||'')}</td><td class="p-3 text-center space-x-1.5"><button onclick="payDebt('${d.id}')" class="px-2.5 py-1 bg-gold-500 text-black font-extrabold rounded-lg cursor-pointer">Pay</button><button onclick="openDebtHistoryModal('${d.id}')" class="px-2.5 py-1 bg-blue-500/20 text-blue-400 font-bold rounded-lg cursor-pointer">History</button></td></tr>`;
    }).join('')||'<tr><td colspan="7" class="p-4 text-center text-slate-500">No open debts for this branch.</td></tr>';
  };
  function setPaymentMethodOptions(select){
    if(!select)return;const methods=state.branch?.code==='UK'?[['cash','Cash'],['card','Card'],['bank','Bank Transfer'],['other','Other']]:[['cash','Cash'],['zaad','ZAAD'],['edahab','EDAHAB'],['bank','Bank Transfer'],['other','Other']];
    select.innerHTML=methods.map(([v,t])=>`<option value="${v}">${t}</option>`).join('');
  }
  window.payDebt=function(id){
    const d=(window.debts||[]).find(x=>String(x.id)===String(id));if(!d)return;
    $('pay-debt-id').value=d.id;$('pay-cust-name').textContent=d.customerName;$('pay-debt-receipt').textContent=d.id;
    const allowed=state.branch?.allowed_currencies||['USD'];
    $('pay-debt-currency').innerHTML=allowed.map(c=>`<option value="${c}">${c} (${currencyNames[c]||c})</option>`).join('');
    const primaryCurrency=state.branch?.base_currency||allowed[0];
    $('pay-debt-currency').value=allowed.includes(primaryCurrency)?primaryCurrency:(allowed.includes(d.currency)?d.currency:allowed[0]);
    setPaymentMethodOptions($('pay-debt-method'));
    $('pay-current-balance').textContent=window.shidaFormatMoney(d.total,d.currency);
    $('pay-amount-label').textContent=`Payment Amount (${ $('pay-debt-currency').value })`;
    $('pay-amount-input').value=(Number(d.total||0)*Number(d.exchangeRateToUsd||1)/window.shidaRateToUSD($('pay-debt-currency').value)).toFixed(2);
    $('pay-debt-error').classList.add('hidden');const modal=$('pay-debt-modal');modal.classList.remove('hidden');modal.classList.add('flex');
  };
  $('pay-debt-currency')?.addEventListener('change',()=>{
    const d=(window.debts||[]).find(x=>String(x.id)===String($('pay-debt-id')?.value));if(!d)return;
    const c=$('pay-debt-currency').value;$('pay-amount-label').textContent=`Payment Amount (${c})`;
    $('pay-amount-input').value=(Number(d.total||0)*Number(d.exchangeRateToUsd||1)/window.shidaRateToUSD(c)).toFixed(2);
  });
  window.executeDebtPayment=async function(event){
    event.preventDefault();const d=(window.debts||[]).find(x=>String(x.id)===String($('pay-debt-id').value));
    const amount=Number($('pay-amount-input').value),currency=$('pay-debt-currency').value,method=$('pay-debt-method').value;
    const error=$('pay-debt-error');
    if(!d||!Number.isFinite(amount)||amount<=0){error.textContent='Enter a valid payment amount.';error.classList.remove('hidden');return;}
    const paymentUsd=amount*window.shidaRateToUSD(currency),remainingUsd=d.total*Number(d.exchangeRateToUsd||1);
    if(paymentUsd>remainingUsd+0.02){error.textContent='Payment cannot exceed the remaining balance.';error.classList.remove('hidden');return;}
    try{
      const {data,error:rpcError}=await supabaseClient.rpc('process_debt_payment_for_branch',{p_debt_id:d.id,p_amount:amount,p_currency:currency,p_method:method,p_note:'Debt payment',p_branch_id:window.currentUser.branch_id});
      if(rpcError)throw rpcError;if(!data?.success)throw new Error(data?.message||'Payment was not saved.');
      window.closePayDebtModal();await Promise.all([window.loadDebtsFromSupabase(),window.loadSalesFromSupabase({force:true}),window.loadDashboardTodayData?.(true)]);
      window.renderDashboard?.();window.renderShiftReportWidget?.();window.renderReports?.();window.showToast(`Debt payment saved: ${window.shidaFormatMoney(amount,currency)}.`,'success');window.playBeep?.('success');
    }catch(e){error.textContent=e.message||'Payment failed.';error.classList.remove('hidden');window.playBeep?.('error');}
  };

  window.loadExpensesFromSupabase=async function(){
    const u=window.currentUser;if(!u?.business_id||!u?.branch_id)return;
    const expenseQuery=supabaseClient.from('expenses').select('id,business_id,branch_id,category,description,source,amount,currency,exchange_rate_to_usd,amount_usd,payment_method,expense_date,date,created_at').eq('business_id',u.business_id).eq('branch_id',u.branch_id).order('expense_date',{ascending:false});
    const data=[];let offset=0;for(;;){const {data:page,error}=await expenseQuery.range(offset,offset+999);if(error)throw error;data.push(...(page||[]));if(!page||page.length<1000)break;offset+=1000;if(offset>=100000)throw new Error('This branch has more than 100,000 expenses. Narrow the report period.');}
    window.expenses=data.map(x=>({id:x.id,desc:x.description||x.category||'Expense',source:x.source||x.payment_method||'Expense',amount:Number(x.amount||0),currency:x.currency||'USD',exchangeRateToUsd:Number(x.exchange_rate_to_usd||1),amountUsd:Number(x.amount_usd??Number(x.amount||0)*Number(x.exchange_rate_to_usd||1)),date:x.expense_date||x.date||x.created_at}));
    window.renderExpensesTable?.();
  };
  window.renderExpensesTable=function(){
    const tb=$('expenses-table-body');if(!tb)return;
    tb.innerHTML=(window.expenses||[]).map(e=>`<tr class="border-b border-white/5"><td class="p-3">${window.escapeShidaHTML(e.desc||'Expense')}</td><td class="p-3"><span class="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">${window.escapeShidaHTML(e.source||'Expense')}</span></td><td class="p-3 text-right text-rose-400 font-bold">${window.shidaFormatMoney(e.amount,e.currency)}<small class="block text-slate-500">≈ ${window.shidaFormatMoney(e.amountUsd??e.amount*e.exchangeRateToUsd,'USD')}</small></td><td class="p-3">${window.escapeShidaHTML(String(e.date||'').slice(0,10))}</td></tr>`).join('')||'<tr><td colspan="4" class="p-4 text-center text-slate-500">No expenses recorded for this branch.</td></tr>';
  };
  window.openExpenseModal=function(){
    const modal=$('expense-modal');modal.classList.remove('hidden');modal.classList.add('flex');
    const allowed=state.branch?.allowed_currencies||['USD'];
    $('exp-currency').innerHTML=allowed.map(c=>`<option value="${c}">${c} (${currencyNames[c]||c})</option>`).join('');const primaryCurrency=state.branch?.base_currency||allowed[0];$('exp-currency').value=allowed.includes(primaryCurrency)?primaryCurrency:allowed[0];
    setPaymentMethodOptions($('exp-method'));
    const source=$('exp-source'),uk=state.branch?.code==='UK';if(source){const opts=uk?[['Cash Account','Cash Account'],['Card/Bank Account','Card / Bank Account'],['Other','Other']]:[['Cash Account','Cash Account'],['Merchant (Zaad/Edahab)','Merchant (ZAAD / EDAHAB)'],['Other','Other']];const prior=source.value;source.innerHTML=opts.map(([v,t])=>`<option value="${v}">${t}</option>`).join('');source.value=opts.some(x=>x[0]===prior)?prior:opts[0][0];}
    updateExpenseCurrencyLabel();
  };
  function updateExpenseCurrencyLabel(){const c=$('exp-currency')?.value||'USD';if($('exp-amount-label'))$('exp-amount-label').textContent=`Amount (${c})`;}
  $('exp-currency')?.addEventListener('change',updateExpenseCurrencyLabel);
  window.saveExpense=async function(event){
    event.preventDefault();const user=window.currentUser,branch=state.branch;
    const description=$('exp-desc').value.trim(),amount=Number($('exp-amount').value),currency=$('exp-currency').value,method=$('exp-method').value,source=$('exp-source').value;
    if(!description||!Number.isFinite(amount)||amount<=0)return window.showToast('Enter a description and a valid expense amount.','error');
    if(!(branch?.allowed_currencies||[]).includes(currency))return window.showToast('Currency is not allowed for this branch.','error');
    const allowedMethods=branch.code==='UK'?['cash','card','bank','other']:['cash','zaad','edahab','bank','other'];
    if(!allowedMethods.includes(method))return window.showToast('Payment method is not available for this branch.','error');
    try{
      const {error}=await supabaseClient.from('expenses').insert([{business_id:user.business_id,branch_id:user.branch_id,category:source||'General',description,amount,currency,payment_method:method,source,expense_date:new Date().toISOString().slice(0,10),date:new Date().toLocaleDateString()}]);
      if(error)throw error;
      window.closeExpenseModal();$('exp-desc').value='';$('exp-amount').value='';
      await window.loadExpensesFromSupabase();window.renderReports?.();window.showToast(`Expense saved: ${window.shidaFormatMoney(amount,currency)}.`,'success');window.playBeep?.('success');
    }catch(e){window.showToast('Failed to save expense: '+(e.message||'Unknown error'),'error');window.playBeep?.('error');}
  };

  window.loadReportSalesForPeriod=async function(){
    const u=window.currentUser;if(!u?.business_id||!u?.branch_id)return;
    const month=$('reports-month-select')?.value||'all',year=$('reports-year-select')?.value||'all';
    let query=supabaseClient.from('sales').select('id,business_id,branch_id,customer_name,customer_phone,phone,total,currency,exchange_rate_to_usd,total_usd,discount,method,date,created_at');
    query=query.eq('business_id',u.business_id).eq('branch_id',u.branch_id).neq('method','Quotation');
    if(year!=='all'){
      const y=Number(year),m=month==='all'?0:Number(month);
      const start=new Date(y,m,1),end=month==='all'?new Date(y+1,0,1):new Date(y,m+1,1);
      query=query.gte('created_at',start.toISOString()).lt('created_at',end.toISOString());
    }else if(month!=='all'){
      const y=new Date().getFullYear(),m=Number(month),start=new Date(y,m,1),end=new Date(y,m+1,1);
      query=query.gte('created_at',start.toISOString()).lt('created_at',end.toISOString());
    }
    const orderedQuery=query.order('created_at',{ascending:false}),rows=[];let offset=0;for(;;){const {data:page,error}=await orderedQuery.range(offset,offset+999);if(error)throw error;rows.push(...(page||[]));if(!page||page.length<1000)break;offset+=1000;if(offset>=100000)throw new Error('This report exceeds 100,000 sales. Narrow the date filters for a complete report.');}
    const ids=rows.map(x=>x.id),items=[],returns=[];
    for(let i=0;i<ids.length;i+=100){const batch=ids.slice(i,i+100);const [{data:its,error:ie},{data:ret,error:re}]=await Promise.all([
      supabaseClient.from('sale_items').select('sale_id,product_id,variant_id,name,product_name,qty,quantity,price,unit_price,cost_price,unit_cost,variant_name').in('sale_id',batch),
      supabaseClient.from('sale_returns').select('id,sale_id,total,total_amount,returned_at').in('sale_id',batch)
    ]);if(ie)throw ie;if(re)throw re;items.push(...(its||[]));returns.push(...(ret||[]));}
    const returnIds=(returns||[]).map(r=>r.id),returnItemRows=[];for(let i=0;i<returnIds.length;i+=100){const batch=returnIds.slice(i,i+100);const {data:returnedItems,error}=await supabaseClient.from('sale_return_items').select('return_id,product_id,variant_id,qty,quantity').in('return_id',batch);if(error)throw error;returnItemRows.push(...(returnedItems||[]));}
    const itemMap={};items.forEach(i=>{(itemMap[i.sale_id]||(itemMap[i.sale_id]=[])).push({id:String(i.product_id),variantId:i.variant_id||null,name:i.name||i.product_name||'Product',qty:Number(i.qty??i.quantity??1),price:Number(i.price??i.unit_price??0),cost_price:Number(i.cost_price??i.unit_cost??0),unit_cost:Number(i.unit_cost??i.cost_price??0),variantName:i.variant_name||null});});
    const soldCostIndex={};items.forEach(i=>{const key=`${i.sale_id}:${i.product_id}:${i.variant_id||''}`;const q=Number(i.qty??i.quantity??1),cost=Number(i.cost_price??i.unit_cost??0);if(!soldCostIndex[key])soldCostIndex[key]={qty:0,costTotal:0};soldCostIndex[key].qty+=q;soldCostIndex[key].costTotal+=q*cost;});
    const returnCogsById={};returnItemRows.forEach(i=>{const saleId=(returns||[]).find(r=>String(r.id)===String(i.return_id))?.sale_id;const key=`${saleId}:${i.product_id}:${i.variant_id||''}`;const sold=soldCostIndex[key];const unitCost=sold&&sold.qty>0?sold.costTotal/sold.qty:0;const q=Number(i.qty??i.quantity??1);returnCogsById[i.return_id]=(returnCogsById[i.return_id]||0)+q*unitCost;});
    window.reportSales=(rows||[]).map(s=>({id:s.id,customerName:s.customer_name||'Walk-in',phone:s.phone||s.customer_phone||'-',total:Number(s.total||0),currency:s.currency||'USD',exchangeRateToUsd:Number(s.exchange_rate_to_usd||1),totalUsd:Number(s.total_usd??Number(s.total||0)*Number(s.exchange_rate_to_usd||1)),discount:Number(s.discount||0),method:s.method||'Cash',date:s.date||s.created_at,createdAt:s.created_at?new Date(s.created_at).getTime():0,items:itemMap[s.id]||[],branch_id:s.branch_id,business_id:s.business_id}));
    window.reportSaleReturns=(returns||[]).map(r=>({saleId:r.sale_id,total:Number(r.total??r.total_amount??0),returnCogsUsd:Number(returnCogsById[r.id]||0),createdAt:r.returned_at}));
  };
  window.refreshShidaReports=async function(){try{await Promise.all([window.loadReportSalesForPeriod?.(),window.loadExpensesFromSupabase?.(),window.loadPurchaseReportSummary?.()]);window.renderReports?.();}catch(e){console.error('Report refresh failed:',e);window.showToast(e.message||'Reports could not be refreshed.','error');}};

  window.renderReports=function(){
    const c=$('reports-summary');if(!c)return;
    const month=$('reports-month-select')?.value||'all',year=$('reports-year-select')?.value||'all';
    const filterDate=(value)=>{const d=new Date(value||'');if(Number.isNaN(d.getTime()))return true;return (month==='all'||String(d.getMonth())===month)&&(year==='all'||String(d.getFullYear())===year);};
    const sales=(window.reportSales||window.sales||[]).filter(s=>s.method!=='Quotation'&&filterDate(s.createdAt||s.date));
    const expenses=(window.expenses||[]).filter(e=>!/^\s*Stock Purchase:/i.test(String(e.desc||''))&&filterDate(e.date));
    const purchases=(window.purchaseReportRows||[]).filter(p=>filterDate(p.date));
    const purchasesUsd=purchases.reduce((n,p)=>n+Number(p.totalUsd||0),0);
    const supplierBalanceUsd=purchases.reduce((n,p)=>n+Math.max(0,Number(p.totalUsd||0)-Number(p.paidUsd||0)),0);
    const revenue=sales.reduce((sum,s)=>{
      const returned=(window.reportSaleReturns||window.saleReturns||[]).filter(r=>String(r.saleId||r.sale_id)===String(s.id)).reduce((n,r)=>n+Number(r.total||0),0);
      const rate=Number(s.exchangeRateToUsd||1);return sum+Math.max(0,Number(s.totalUsd??Number(s.total||0)*rate)-returned*rate);
    },0);
    const soldCogs=sales.reduce((sum,s)=>(sum+(s.items||[]).reduce((n,i)=>n+Number(i.qty||1)*Number(i.cost_price||i.unit_cost||0),0)),0);
    const saleIdsForCogs=new Set(sales.map(s=>String(s.id)));
    const returnedCogs=(window.reportSaleReturns||[]).filter(r=>saleIdsForCogs.has(String(r.saleId||r.sale_id))).reduce((sum,r)=>sum+Number(r.returnCogsUsd||0),0);
    const cogs=Math.max(0,soldCogs-returnedCogs);
    const operating=expenses.reduce((sum,e)=>sum+Number(e.amountUsd??Number(e.amount||0)*Number(e.exchangeRateToUsd||1)),0);
    const gross=revenue-cogs,net=gross-operating;
    const baseCurrency=String(state.branch?.base_currency||'USD').toUpperCase();
    const baseRate=Math.max(0.00000001,window.shidaRateToUSD(baseCurrency));
    const fmtPrimary=usd=>window.shidaFormatMoney(Number(usd||0)/baseRate,baseCurrency);
    const fmtUSD=usd=>window.shidaFormatMoney(Number(usd||0),'USD');
    const nativeTotals={};sales.forEach(s=>{const currency=s.currency||'USD';const returned=(window.reportSaleReturns||[]).filter(r=>String(r.saleId||r.sale_id)===String(s.id)).reduce((n,r)=>n+Number(r.total||0),0);nativeTotals[currency]=(nativeTotals[currency]||0)+Math.max(0,Number(s.total||0)-returned);});
    const nativeLine=Object.entries(nativeTotals).map(([cur,val])=>window.shidaFormatMoney(val,cur)).join(' · ')||'No sales';
    const branchName=state.branch?.name||'Current branch';
    const h2=$('tab-reports')?.querySelector('h2');if(h2)h2.textContent=`Branch Profit & Loss Reports (${baseCurrency} primary · USD equivalent)`;
    const card=(label,value,color,usd)=>`<div class="bg-dark-950 p-4 rounded-2xl border border-white/5"><div class="text-slate-400">${label}</div><div class="text-xl font-bold ${color} mt-1">${fmtPrimary(value)}</div><small class="block text-slate-500 mt-1">USD equivalent: ${fmtUSD(value)}</small></div>`;
    c.innerHTML=`<div class="col-span-full text-[10px] text-slate-500 mb-1">${window.escapeShidaHTML(branchName)} · Primary reporting currency: <b class="text-slate-300">${baseCurrency}</b>. Historical transactions retain their saved exchange rates. Native net sales: <b class="text-slate-300">${nativeLine}</b></div>
      ${card(`Net Revenue (${baseCurrency})`,revenue,'text-gold-400')}
      ${card(`Net COGS (${baseCurrency})`,cogs,'text-amber-400')}
      ${card(`Gross Profit (${baseCurrency})`,gross,'text-gold-300')}
      ${card(`Operating Expenses (${baseCurrency})`,operating,'text-rose-500')}
      ${card(`Net Profit (${baseCurrency})`,net,'text-amber-500')}
      <div class="bg-dark-950 p-4 rounded-2xl border border-white/5"><div class="text-slate-400">Supplier Purchases (${baseCurrency})</div><div class="text-xl font-bold text-sky-400 mt-1">${fmtPrimary(purchasesUsd)}</div><small class="block text-slate-500 mt-1">USD equivalent: ${fmtUSD(purchasesUsd)} · Informational, not deducted again from profit</small></div>
      <div class="bg-dark-950 p-4 rounded-2xl border border-white/5"><div class="text-slate-400">Supplier Balance Due (${baseCurrency})</div><div class="text-xl font-bold text-orange-400 mt-1">${fmtPrimary(supplierBalanceUsd)}</div><small class="block text-slate-500 mt-1">USD equivalent: ${fmtUSD(supplierBalanceUsd)}</small></div>`;
    const canvas=$('reportsBarChart');if(canvas){if(window.reportsBarChartInstance)window.reportsBarChartInstance.destroy();window.reportsBarChartInstance=new Chart(canvas,{type:'bar',data:{labels:['Net Revenue','Net COGS','Gross Profit','Operating Expenses','Net Profit'],datasets:[{label:baseCurrency,data:[revenue/baseRate,cogs/baseRate,gross/baseRate,operating/baseRate,net/baseRate],backgroundColor:['#D4A017','#F59E0B','#FFE896','#F43F5E','#B6840F'],borderRadius:8}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false},tooltip:{callbacks:{label:ctx=>`${baseCurrency}: ${window.shidaFormatMoney(ctx.parsed.y,baseCurrency)}`}}},scales:{x:{grid:{color:'rgba(255,255,255,0.05)'},ticks:{color:'#94a3b8'}},y:{grid:{color:'rgba(255,255,255,0.05)'},ticks:{color:'#94a3b8',callback:v=>window.shidaFormatMoney(v,baseCurrency)}}}}});}
  };

  window.renderSalesTable=function(){
    const tb=$('sales-table-body');if(!tb)return;
    const from=$('sales-filter-from')?.value,to=$('sales-filter-to')?.value;
    let list=window.sales||[];
    if(from){const f=new Date(from).setHours(0,0,0,0);list=list.filter(s=>new Date(s.createdAt||s.date).setHours(0,0,0,0)>=f);}
    if(to){const t=new Date(to).setHours(23,59,59,999);list=list.filter(s=>new Date(s.createdAt||s.date).setHours(0,0,0,0)<=t);}
    let totalUsd=0;
    tb.innerHTML=list.map(s=>{
      const c=s.currency||'USD',rate=Number(s.exchangeRateToUsd||1);
      const returns=(window.saleReturns||[]).filter(r=>String(r.saleId||r.sale_id)===String(s.id));
      const ret=returns.reduce((n,r)=>n+Number(r.total||0),0),net=Math.max(0,Number(s.total||0)-ret);
      totalUsd+=Math.max(0,Number(s.totalUsd??Number(s.total||0)*rate)-ret*rate);
      const sold=(s.items||[]).reduce((n,i)=>n+Number(i.qty||1),0),returned=returns.reduce((n,r)=>n+(r.items||[]).reduce((x,i)=>x+Number(i.qty||1),0),0);
      const status=returned>=sold&&returned>0?'<span class="text-rose-400">Fully Returned</span>':returned>0?'<span class="text-amber-400">Partially Returned</span>':'<span class="text-emerald-400">Completed</span>';
      const itemNames=(s.items||[]).map(i=>window.escapeShidaHTML(i.name)).join(', ');
      const id=String(s.id).replace(/'/g,"\\'");
      return `<tr class="border-b border-white/5"><td class="p-3 font-mono">${window.escapeShidaHTML(s.invoiceNumber||s.id)}</td><td class="p-3">${window.escapeShidaHTML(s.date||'-')}</td><td class="p-3">${window.escapeShidaHTML(s.customerName||'Walk-in')}</td><td class="p-3">${itemNames}</td><td class="p-3">${window.escapeShidaHTML(s.method||'-')}</td><td class="p-3 text-right font-bold text-gold-400">${window.shidaFormatMoney(net,c)}${ret>0?`<small class="block text-rose-400">RETURN -${window.shidaFormatMoney(ret,c)}</small>`:''}</td><td class="p-3 text-center">${status}</td><td class="p-3 text-center space-x-1.5"><button onclick="viewSaleReceipt('${id}')" class="px-2.5 py-1 bg-blue-500/20 text-blue-400 rounded-lg text-xs font-bold">View</button>${s.method==='Quotation'?'':((Date.now()-new Date(s.createdAt||s.created_at||0).getTime()>48*60*60*1000)?'<span class="text-slate-400 text-[10px]"><i class="fa-solid fa-lock"></i> Locked</span>':`<button onclick="openReturnModal('${id}')" class="px-2.5 py-1 bg-rose-500/20 text-rose-300 rounded">Return</button>`)}</td></tr>`;
    }).join('')||'<tr><td colspan="8" class="p-4 text-center text-slate-500">No sales found for selected dates.</td></tr>';
    const primaryCurrency=state.branch?.base_currency||'USD',primaryRate=window.shidaRateToUSD(primaryCurrency);
    if($('sales-table-total-rev'))$('sales-table-total-rev').textContent=window.shidaFormatMoney(totalUsd/primaryRate,primaryCurrency)+' · '+window.shidaFormatMoney(totalUsd,'USD')+' USD eq.';
  };

  // Branch-correct shift and register reporting: normalize money to USD while preserving native tender details.
  window.renderShiftReportWidget=function(){
    const container=$('pos-shift-summary');
    const actions=$('pos-shift-action-container');
    const badge=$('pos-shift-badge');
    if(!container || !actions || !badge) return;

    if(!window.activeShift){
      badge.textContent='No Shift';
      badge.className='text-[9px] uppercase font-bold px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-400';
      container.innerHTML='<span class="text-slate-400">Register is not open</span>';
      actions.innerHTML='<button onclick="startExplicitShift(\'Daily\')" class="gold-gradient text-black font-extrabold px-3.5 py-2 rounded-xl text-[10px] whitespace-nowrap"><i class="fa-solid fa-play mr-1"></i> Open Shift</button>';
      return;
    }

    const activeSales=(window.sales||[]).filter(s=>
      s.method!=='Quotation' &&
      s.shiftType===window.activeShift.shiftType &&
      window.sameTimestamp(s.shiftOpenedAt,window.activeShift.openedAt)
    );
    const revenue=activeSales.reduce((sum,s)=>{
      const rate=Number(s.exchangeRateToUsd||1);
      const returns=(window.saleReturns||[])
        .filter(r=>String(r.saleId||r.sale_id)===String(s.id))
        .reduce((n,r)=>n+Number(r.total||0),0);
      return sum+Math.max(0,Number(s.totalUsd??Number(s.total||0)*rate)-returns*rate);
    },0);

    const primaryCurrency=state.branch?.base_currency||'USD';
    const primaryRate=window.shidaRateToUSD(primaryCurrency);
    badge.textContent=`${window.activeShift.shiftType} Active`;
    badge.className='text-[9px] uppercase font-bold px-2 py-0.5 rounded-full bg-gold-500/20 text-gold-400';
    container.innerHTML=
      `<span><b class="text-gold-300">${activeSales.length}</b> Sales</span>`+
      `<span><b class="text-gold-300">${window.shidaFormatMoney(revenue/primaryRate,primaryCurrency)}</b> Revenue</span>`+
      `<span class="text-slate-500">USD eq. ${window.shidaFormatMoney(revenue,'USD')}</span>`;
    actions.innerHTML='<button type="button" onclick="window.handleShiftDetailsClick()" class="bg-blue-600 hover:bg-blue-700 text-white font-bold px-3.5 py-2 rounded-xl text-[10px] whitespace-nowrap"><i class="fa-solid fa-chart-column mr-1"></i> Shift Details</button>';
  };

  window.openRegisterModal=async function(){
    if(!window.activeShift)return;
    const baseCurrency=state.branch?.base_currency||'USD',baseRate=window.shidaRateToUSD(baseCurrency);const title=$('reg-modal-title'),date=$('reg-modal-date');if(title)title.textContent=`Branch Register · ${baseCurrency} Primary`;if(date)date.textContent=`${new Date().toISOString().slice(0,10)} · ${state.branch?.name||'Selected Branch'}`;
    const branchId=window.currentUser?.branch_id,shift=window.activeShift;
    const {data:rows,error}=await supabaseClient.from('sales').select('id,total,total_usd,currency,exchange_rate_to_usd,method,shift_type,shift_opened_at,created_at').eq('business_id',window.currentUser.business_id).eq('branch_id',branchId).eq('shift_type',shift.shiftType).eq('shift_opened_at',shift.openedAt).neq('method','Quotation').order('created_at',{ascending:true}).limit(5000);
    if(error)throw error;
    const sales=rows||[],ids=sales.map(x=>x.id),itemRows=[],paymentRows=[];
    for(let i=0;i<ids.length;i+=100){
      const batch=ids.slice(i,i+100);
      const [{data:its,error:ie},{data:pays,error:pe}]=await Promise.all([
        supabaseClient.from('sale_items').select('sale_id,name,product_name,qty,quantity,price,unit_price,variant_name').in('sale_id',batch),
        supabaseClient.from('sale_payments').select('sale_id,amount,currency,payment_method,amount_usd,exchange_rate_to_usd').in('sale_id',batch)
      ]);
      if(ie)throw ie;if(pe)throw pe;itemRows.push(...(its||[]));paymentRows.push(...(pays||[]));
    }
    let returnRows=[],returnItemRows=[];
    if(ids.length){
      const {data:rr,error:re}=await supabaseClient.from('sale_returns').select('id,sale_id,total,total_amount,returned_at').in('sale_id',ids);
      if(re)throw re;returnRows=rr||[];
      const returnIds=returnRows.map(r=>r.id);
      for(let i=0;i<returnIds.length;i+=100){
        const batch=returnIds.slice(i,i+100);
        const {data:ris,error:rie}=await supabaseClient.from('sale_return_items').select('return_id,quantity,qty,unit_price,price,product_name,variant_name').in('return_id',batch);
        if(rie)throw rie;returnItemRows.push(...(ris||[]));
      }
    }
    const saleRate=new Map(sales.map(x=>[String(x.id),Number(x.exchange_rate_to_usd||1)]));
    const returnBySale={};
    returnRows.forEach(r=>{const sid=String(r.sale_id);const rate=saleRate.get(sid)||1;(returnBySale[sid]||(returnBySale[sid]=0));returnBySale[sid]+=Number(r.total??r.total_amount??0)*rate;});
    const returnedItems={};
    returnItemRows.forEach(ri=>{
      const ret=returnRows.find(r=>String(r.id)===String(ri.return_id));if(!ret)return;
      const key=`${ri.product_name||'Product'}::${ri.variant_name||''}`;
      if(!returnedItems[key])returnedItems[key]={qty:0,totalUsd:0};
      const qty=Number(ri.quantity??ri.qty??0),price=Number(ri.unit_price??ri.price??0);
      returnedItems[key].qty+=qty;
      returnedItems[key].totalUsd+=qty*price*(saleRate.get(String(ret.sale_id))||1);
    });
    const itemMap={};itemRows.forEach(i=>{(itemMap[i.sale_id]||(itemMap[i.sale_id]=[])).push({name:i.name||i.product_name||'Product',qty:Number(i.qty??i.quantity??1),price:Number(i.price??i.unit_price??0),variantName:i.variant_name||''});});
    // Build the actual tender labels for each sale so the product report never shows the generic 'Net shift'.
    const paymentLabelsBySale={};
    paymentRows.forEach(p=>{
      const sid=String(p.sale_id),method=String(p.payment_method||'other').toLowerCase(),currency=String(p.currency||'USD').toUpperCase();
      const prettyMethod=method.replace(/[_-]+/g,' ').replace(/\b\w/g,ch=>ch.toUpperCase());
      const label=`${prettyMethod} ${currency}`;
      (paymentLabelsBySale[sid]||(paymentLabelsBySale[sid]=new Set())).add(label);
    });
    let grossSalesUsd=0,grossDebtUsd=0;const agg={};
    sales.forEach(s=>{
      const rate=Number(s.exchange_rate_to_usd||1),usd=Number(s.total_usd??Number(s.total||0)*rate);
      grossSalesUsd+=usd;if(['Debt','Invoice'].includes(s.method))grossDebtUsd+=usd;
      let saleTenderLabels=[...(paymentLabelsBySale[String(s.id)]||[])];
      if(!saleTenderLabels.length && ['Debt','Invoice'].includes(s.method))saleTenderLabels=[s.method];
      if(!saleTenderLabels.length) saleTenderLabels=[s.method||'Unspecified'];
      (itemMap[s.id]||[]).forEach(i=>{
        const key=`${i.name}::${i.variantName}`;
        if(!agg[key])agg[key]={name:i.name+(i.variantName?` · ${i.variantName}`:''),qty:0,totalUsd:0,paymentTypes:new Set()};
        agg[key].qty+=i.qty;agg[key].totalUsd+=i.qty*i.price*rate;
        saleTenderLabels.forEach(label=>agg[key].paymentTypes.add(label));
      });
    });
    let totalReturnsUsd=Object.values(returnBySale).reduce((n,v)=>n+v,0);
    Object.entries(returnedItems).forEach(([key,r])=>{if(agg[key]){agg[key].qty=Math.max(0,agg[key].qty-r.qty);agg[key].totalUsd=Math.max(0,agg[key].totalUsd-r.totalUsd);}});
    const payments={};paymentRows.forEach(p=>{const c=p.currency||'USD',m=(p.payment_method||'other').toUpperCase(),k=`${m} ${c}`;if(!payments[k])payments[k]={native:0,currency:c,usd:0};payments[k].native+=Number(p.amount||0);payments[k].usd+=Number(p.amount_usd??Number(p.amount||0)*Number(p.exchange_rate_to_usd||1));});
    const grossPaidUsd=Object.values(payments).reduce((n,p)=>n+p.usd,0);
    const debtReturnsUsd=sales.filter(s=>['Debt','Invoice'].includes(s.method)).reduce((n,s)=>{
      const saleUsd=Number(s.total_usd??Number(s.total||0)*Number(s.exchange_rate_to_usd||1));
      return n+Math.min(Number(returnBySale[String(s.id)]||0),saleUsd);
    },0);
    const totalUsd=Math.max(0,grossSalesUsd-totalReturnsUsd);
    const paidUsd=Math.max(0,grossPaidUsd-Math.max(0,totalReturnsUsd-debtReturnsUsd));
    const debtUsd=Math.max(0,grossDebtUsd-debtReturnsUsd);
    const grid=$('register-modal-content')?.querySelector('.grid.grid-cols-2.sm\\:grid-cols-4');
    if(grid){
      if(baseCurrency==='USD' && state.branch?.code==='HGE'){
        const buckets={'ZAAD USD':{native:0,usd:0,currency:'USD'},'ZAAD SLSH':{native:0,usd:0,currency:'SLSH'},'EDAHAB USD':{native:0,usd:0,currency:'USD'},'EDAHAB SLSH':{native:0,usd:0,currency:'SLSH'},'SUCAAD PHONE USD':{native:0,usd:0,currency:'USD'},'SUCAAD PHONE SLSH':{native:0,usd:0,currency:'SLSH'},'SUCAAD WALLET USD':{native:0,usd:0,currency:'USD'}};
        paymentRows.forEach(p=>{const method=String(p.payment_method||'').toUpperCase(),curr=String(p.currency||'USD').toUpperCase();const gateway=method.includes('ZAAD')?'ZAAD':method.includes('EDAHAB')||method.includes('E-DAHAB')?'EDAHAB':method.includes('SUCAAD_PHONE')?'SUCAAD PHONE':method.includes('SUCAAD_WALLET')?'SUCAAD WALLET':'';const key=gateway&&buckets[`${gateway} ${curr}`]?`${gateway} ${curr}`:'';if(key){buckets[key].native+=Number(p.amount||0);buckets[key].usd+=Number(p.amount_usd??Number(p.amount||0)*Number(p.exchange_rate_to_usd||1));}});
        grid.className='grid grid-cols-2 sm:grid-cols-4 gap-2';
        grid.innerHTML=Object.entries(buckets).map(([label,v])=>`<div class="bg-[#111722] p-2.5 rounded-xl border border-white/10"><span class="text-[10px] text-slate-400">${label}</span><div class="text-sm font-bold text-amber-300 mt-1">${window.shidaFormatMoney(v.native,v.currency)}</div></div>`).join('');
      }else{
        grid.innerHTML=Object.entries(payments).map(([k,v])=>`<div class="bg-[#111722] p-2.5 rounded-xl border border-white/10"><span class="text-[10px] text-slate-400">${window.escapeShidaHTML(k)}</span><div class="text-sm font-bold text-amber-300 mt-1">${window.shidaFormatMoney(v.native,v.currency)}</div></div>`).join('')||'<div class="col-span-full text-slate-500 text-xs">No payment rows recorded for this shift.</div>';
      }
    }
    const head=$('reg-products-tbody')?.closest('table')?.querySelector('thead tr');if(head){const th=head.querySelectorAll('th');if(th[3])th[3].textContent=`Average Price (${baseCurrency})`;if(th[4])th[4].textContent=`Total (${baseCurrency})`;}
    const tb=$('reg-products-tbody');if(tb)tb.innerHTML=Object.values(agg).filter(i=>i.qty>0.00001).map((i,n)=>{const tender=state.branch?.code==='HGE'?([...(i.paymentTypes||[])].sort().join(' + ')||'Unspecified'):'Net shift';return `<tr class="border-b border-white/5"><td class="p-2.5">${n+1}</td><td class="p-2.5 font-bold">${window.escapeShidaHTML(i.name)}</td><td class="p-2.5 text-center">${i.qty.toFixed(0)}</td><td class="p-2.5 text-right font-mono">${window.shidaFormatMoney((i.qty?i.totalUsd/i.qty:0)/baseRate,baseCurrency)}</td><td class="p-2.5 text-right font-mono font-bold text-amber-300">${window.shidaFormatMoney(i.totalUsd/baseRate,baseCurrency)}</td><td class="p-2.5 text-center text-[10px]">${window.escapeShidaHTML(tender)}</td></tr>`;}).join('')||'<tr><td colspan="6" class="p-4 text-center text-slate-500">No remaining sold items in this shift.</td></tr>';
    if($('reg-grand-total-display'))$('reg-grand-total-display').textContent=window.shidaFormatMoney(totalUsd/baseRate,baseCurrency);
    if($('reg-total-paid-display'))$('reg-total-paid-display').textContent=window.shidaFormatMoney(paidUsd/baseRate,baseCurrency);
    if($('reg-total-debt-display'))$('reg-total-debt-display').textContent=window.shidaFormatMoney(debtUsd/baseRate,baseCurrency);
    if($('reg-total-returns-display'))$('reg-total-returns-display').textContent=window.shidaFormatMoney(totalReturnsUsd/baseRate,baseCurrency);
    $('register-modal')?.classList.remove('hidden');$('register-modal')?.classList.add('flex');
  };

  window.openDebtHistoryModal=async function(id){
    const d=(window.debts||[]).find(x=>String(x.id)===String(id));if(!d)return;
    $('hist-cust-name').textContent=d.customerName||'Customer';$('hist-debt-receipt').textContent=d.id;
    $('hist-orig-debt').textContent=window.shidaFormatMoney(d.originalTotal,d.currency);
    $('hist-total-paid').textContent=window.shidaFormatMoney(d.paidTotal,d.currency);
    $('hist-remaining').textContent=window.shidaFormatMoney(d.total,d.currency);
    const tb=$('debt-history-tbody');if(tb)tb.innerHTML='<tr><td colspan="4" class="p-3 text-center text-slate-400">Loading payment history...</td></tr>';
    $('debt-history-modal')?.classList.remove('hidden');$('debt-history-modal')?.classList.add('flex');
    try{const {data,error}=await supabaseClient.from('debt_payments').select('amount,currency,payment_method,method,note,paid_at,amount_usd,exchange_rate_to_usd').eq('debt_id',d.id).order('paid_at',{ascending:false});if(error)throw error;
      if(tb)tb.innerHTML=(data||[]).map(x=>`<tr class="border-b border-white/5"><td class="p-2">${window.escapeShidaHTML(new Date(x.paid_at).toLocaleString())}</td><td class="p-2 text-right font-bold">${window.shidaFormatMoney(x.amount,x.currency||d.currency)}<small class="block text-slate-500">${window.shidaFormatMoney(x.amount_usd??Number(x.amount||0)*Number(x.exchange_rate_to_usd||1),'USD')} eq.</small></td><td class="p-2">${window.escapeShidaHTML(x.payment_method||x.method||'-')}</td><td class="p-2">${window.escapeShidaHTML(x.note||'')}</td></tr>`).join('')||'<tr><td colspan="4" class="p-3 text-center text-slate-500">No payment history.</td></tr>';
    }catch(e){if(tb)tb.innerHTML=`<tr><td colspan="4" class="p-3 text-center text-rose-400">${window.escapeShidaHTML(e.message||'Could not load payment history.')}</td></tr>`;}
  };

  window.loadPurchaseReportSummary=async function(){
    const u=window.currentUser;if(!u?.business_id||!u?.branch_id)return;
    const purchaseQuery=supabaseClient.from('purchases').select('id,purchase_date,currency,total_amount,total_usd,paid_amount,paid_amount_usd,exchange_rate_to_usd').eq('business_id',u.business_id).eq('branch_id',u.branch_id).eq('is_opening_stock',false).order('purchase_date',{ascending:false});
    const data=[];let offset=0;for(;;){const {data:page,error}=await purchaseQuery.range(offset,offset+999);if(error)throw error;data.push(...(page||[]));if(!page||page.length<1000)break;offset+=1000;if(offset>=100000)throw new Error('This branch has more than 100,000 purchases. Narrow the report period.');}
    window.purchaseReportRows=data.map(p=>({date:p.purchase_date||'',currency:p.currency||'USD',totalUsd:Number(p.total_usd??Number(p.total_amount||0)*Number(p.exchange_rate_to_usd||1)),paidUsd:Number(p.paid_amount_usd??Number(p.paid_amount||0)*Number(p.exchange_rate_to_usd||1))}));
  };

  function applyPurchasePaymentMethods(){
    const uk=purchaseBranchConfig().code==='UK';
    const options=uk?[['Cash','Cash'],['Card','Card'],['Bank','Bank Transfer'],['Other','Other']]:[['Cash','Cash'],['Zaad','ZAAD'],['eDahab','EDAHAB'],['Bank','Bank Transfer'],['Other','Other']];
    ['purchase-payment-method','purchase-pay-method'].forEach(id=>{const el=$(id);if(!el)return;const current=el.value;el.innerHTML=options.map(([v,t])=>`<option value="${v}">${t}</option>`).join('');el.value=options.some(x=>x[0]===current)?current:options[0][0];});
  }
  function updateSupplierPayAmount(){
    const p=window.currentPurchasePayment,select=$('purchase-pay-currency'),amount=$('purchase-pay-amount');
    if(!p||!select||!amount)return;
    const due=Math.max(0,Number(p.total_amount||0)-Number(p.paid_amount||0));
    const toRate=purchaseRateToUSD(select.value||p.currency||'USD');
    const fromRate=Number(p.exchange_rate_to_usd||1);
    amount.value=(due*fromRate/Math.max(0.00000001,toRate)).toFixed(2);
    const label=$('purchase-pay-currency-label');if(label)label.textContent=select.value;
  }
  window.payPurchaseBalance=function(id){
    const p=(window.purchaseData||[]).find(x=>String(x.id)===String(id));if(!p)return;
    const due=Number(p.total_amount||0)-Number(p.paid_amount||0);if(due<=0)return window.showToast('This purchase is already fully paid.','info');
    window.currentPurchasePayment=p;
    if($('purchase-pay-supplier'))$('purchase-pay-supplier').textContent=p.supplier_name||'Supplier';
    const select=$('purchase-pay-currency'),allowed=purchaseBranchConfig().allowed_currencies||[p.currency||'USD'];
    if(select){select.innerHTML=allowed.map(c=>`<option value="${c}">${c}</option>`).join('');const primaryCurrency=purchaseBranchConfig().base_currency||allowed[0];select.value=allowed.includes(primaryCurrency)?primaryCurrency:(allowed.includes(p.currency)?p.currency:allowed[0]);}
    if($('purchase-pay-remaining'))$('purchase-pay-remaining').textContent=window.shidaFormatMoney(due,p.currency||'USD');
    applyPurchasePaymentMethods();updateSupplierPayAmount();
    const m=$('purchase-pay-modal');m.classList.remove('hidden');m.classList.add('flex');
  };
  $('purchase-pay-currency')?.addEventListener('change',updateSupplierPayAmount);
  window.savePurchasePayment=async function(){
    const p=window.currentPurchasePayment,btn=$('purchase-pay-save-btn');if(!p||btn.disabled)return;
    const currency=$('purchase-pay-currency')?.value||p.currency||'USD',amount=Number($('purchase-pay-amount').value),method=$('purchase-pay-method').value;
    const due=Number(p.total_amount||0)-Number(p.paid_amount||0),expectedUsd=due*Number(p.exchange_rate_to_usd||1),enteredUsd=amount*purchaseRateToUSD(currency);
    if(!Number.isFinite(amount)||amount<=0||enteredUsd>expectedUsd+0.02)return window.showToast('Enter a valid payment that does not exceed the remaining balance.','error');
    btn.disabled=true;btn.textContent='Recording...';
    try{
      const {data,error}=await supabaseClient.rpc('process_purchase_payment_for_branch',{p_purchase_id:p.id,p_amount:amount,p_currency:currency,p_payment_method:method,p_branch_id:window.purchaseBranchId});
      if(error)throw error;if(!data?.success)throw new Error(data?.message||'Payment not confirmed.');
      window.closePurchasePayModal();await window.loadPurchasesModule();
      window.showToast(`Supplier payment recorded: ${window.shidaFormatMoney(amount,currency)} (${window.shidaFormatMoney(data.amount_usd,'USD')} USD equivalent).`,'success');
    }catch(e){console.error(e);window.showToast(e.message||'Could not record supplier payment.','error');}
    finally{btn.disabled=false;btn.textContent='Record Payment';}
  };
  const originalLoadPurchasesModule=window.loadPurchasesModule;
  if(typeof originalLoadPurchasesModule==='function')window.loadPurchasesModule=async function(){const result=await originalLoadPurchasesModule.apply(this,arguments);applyPurchasePaymentMethods();return result;};
  const originalPurchaseLineChanged=window.purchaseLineChanged;
  if(typeof originalPurchaseLineChanged==='function')window.purchaseLineChanged=function(id){const result=originalPurchaseLineChanged.apply(this,arguments);const row=$(id),currency=$('purchase-currency')?.value||'USD';if(row&&currency!=='USD'){const cost=row.querySelector('.purchase-cost');if(cost){const rate=purchaseRateToUSD(currency);cost.value=(Number(cost.value||0)*Math.max(0.00000001,1/rate)).toFixed(2);}}return result;};
  // Purchases accepts USD as canonical product cost; switching to GBP/SLSH converts the editable form values.
  function purchaseBranchConfig(){return (window.purchaseBranches||[]).find(b=>String(b.id)===String(window.purchaseBranchId))||state.branch||{};}
  function purchaseRateToUSD(currency){const b=purchaseBranchConfig(),c=String(currency||'USD').toUpperCase();if(c==='GBP')return Number(b.gbp_to_usd_rate||1.3348);if(c==='SLSH')return 1/Math.max(1,Number(b.usd_to_slsh_rate||11600));return 1;}
  function convertPurchaseFieldSet(rootSelector,from,to,selectors){if(from===to)return;const factor=purchaseRateToUSD(from)/purchaseRateToUSD(to);document.querySelectorAll(rootSelector).forEach(root=>selectors.forEach(sel=>{const el=root.querySelector(sel);if(el&&el.value!==''&&Number.isFinite(Number(el.value)))el.value=(Number(el.value)*factor).toFixed(2);}));}
  let lastPurchaseCurrency='USD',lastOpeningCurrency='USD';
  const originalOpenPurchaseModal=window.openPurchaseModal;
  if(typeof originalOpenPurchaseModal==='function')window.openPurchaseModal=async function(){const r=await originalOpenPurchaseModal.apply(this,arguments);lastPurchaseCurrency=$('purchase-currency')?.value||'USD';return r;};
  $('purchase-currency')?.addEventListener('change',()=>{const next=$('purchase-currency').value;convertPurchaseFieldSet('#purchase-lines',''+lastPurchaseCurrency,next,['.purchase-cost']);convertPurchaseFieldSet('#purchase-modal',''+lastPurchaseCurrency,next,['#purchase-discount','#purchase-paid']);lastPurchaseCurrency=next;window.updatePurchaseTotals?.();});
  const originalSnapshotStock=window.snapshotExistingStock;
  if(typeof originalSnapshotStock==='function')window.snapshotExistingStock=async function(){const r=await originalSnapshotStock.apply(this,arguments);lastOpeningCurrency=$('opening-stock-currency')?.value||'USD';return r;};
  $('opening-stock-currency')?.addEventListener('change',()=>{const next=$('opening-stock-currency').value,d=window.openingStockDraft;if(d&&lastOpeningCurrency!==next){const factor=purchaseRateToUSD(lastOpeningCurrency)/purchaseRateToUSD(next);d.items=d.items.map(i=>({...i,unit_cost:Number((Number(i.unit_cost||0)*factor).toFixed(6))}));d.totalValue=d.items.reduce((a,i)=>a+Number(i.quantity||0)*Number(i.unit_cost||0),0);if($('opening-stock-value'))$('opening-stock-value').textContent=window.shidaFormatMoney(d.totalValue,next);}lastOpeningCurrency=next;});

  // Keep expense and debt panels branch-scoped and currency-aware on refresh.
  const originalSwitchTab=window.switchTab;
  if(typeof originalSwitchTab==='function')window.switchTab=async function(tab){const result=await originalSwitchTab.apply(this,arguments);if(tab==='debts'){await window.loadDebtsFromSupabase?.();}if(tab==='expenses'){await window.loadExpensesFromSupabase?.();}if(tab==='reports'){await Promise.all([window.loadReportSalesForPeriod?.(),window.loadExpensesFromSupabase?.(),window.loadPurchaseReportSummary?.()]);window.renderReports?.();}return result;};

  // Refresh dashboard/reports on the selected branch after branch context is reloaded.
  const originalManualRefresh=window.manualRefreshData;
  if(typeof originalManualRefresh==='function')window.manualRefreshData=async function(){await window.loadShidaCurrencyBranch?.();const result=await originalManualRefresh.apply(this,arguments);await window.loadPurchaseReportSummary?.();window.renderReports?.();return result;};


  // Dashboard figures use the selected branch primary currency (GBP for UK) and retain USD equivalents.
  const originalDashboardRender=window.renderDashboard;
  if(typeof originalDashboardRender==='function'){
    window.renderDashboard=function(){
      const result=originalDashboardRender.apply(this,arguments);
      const salesList=Array.isArray(window.dashboardTodaySales)?window.dashboardTodaySales:(Array.isArray(window.sales)?window.sales:[]);
      const returnsList=Array.isArray(window.dashboardTodayReturns)?window.dashboardTodayReturns:(Array.isArray(window.saleReturns)?window.saleReturns:[]);
      const todayKey=window.shidaLocalDateKey(new Date());
      const bySale=new Map();returnsList.forEach(r=>{const k=String(r.saleId??r.sale_id??'');if(k)bySale.set(k,(bySale.get(k)||0)+Number(r.total||0));});
      const today=salesList.filter(s=>s.method!=='Quotation'&&window.shidaSaleDateKey(s)===todayKey);
      const revenueUsd=today.reduce((sum,s)=>{const rate=Number(s.exchangeRateToUsd||1);const gross=Number(s.totalUsd??Number(s.total||0)*rate);return sum+Math.max(0,gross-Number(bySale.get(String(s.id))||0)*rate);},0);
      const currency=window.shidaGetBranchCurrency?.().base_currency||'USD',rate=Math.max(0.00000001,window.shidaRateToUSD?.(currency)||1);
      const el=document.getElementById('dash-revenue');if(el)el.innerHTML=`${window.shidaFormatMoney(revenueUsd/rate,currency)}<small class="block text-[10px] text-slate-500 font-normal">USD eq. ${window.shidaFormatMoney(revenueUsd,'USD')}</small>`;
      return result;
    };
  }
  const originalChartsRender=window.renderCharts;
  if(typeof originalChartsRender==='function'){
    window.renderCharts=function(){
      const result=originalChartsRender.apply(this,arguments);
      const canvas=document.getElementById('revenueChart');if(!canvas)return result;
      const currency=window.shidaGetBranchCurrency?.().base_currency||'USD',rate=Math.max(0.00000001,window.shidaRateToUSD?.(currency)||1);
      const sales=Array.isArray(window.sales)?window.sales:[],returns=Array.isArray(window.saleReturns)?window.saleReturns:[];
      const returned=new Map();returns.forEach(r=>{const k=String(r.saleId??r.sale_id??'');if(k)return;returned.set(k,(returned.get(k)||0)+Number(r.total||0));});
      const labels=[],values=[];
      for(let i=6;i>=0;i--){const d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()-i);const key=window.shidaLocalDateKey(d);labels.push(d.toLocaleDateString('en-US',{weekday:'short'}));const usd=sales.reduce((sum,s)=>{if(s.method==='Quotation'||window.shidaSaleDateKey(s)!==key)return sum;const fx=Number(s.exchangeRateToUsd||1),gross=Number(s.totalUsd??Number(s.total||0)*fx),ret=Number(returned.get(String(s.id))||0)*fx;return sum+Math.max(0,gross-ret);},0);values.push(Number((usd/rate).toFixed(2)));}
      if(window.revChart)window.revChart.destroy();
      window.revChart=new Chart(canvas,{type:'line',data:{labels,datasets:[{label:`Revenue (${currency})`,data:values,borderColor:'#D4A017',borderWidth:3,fill:true,backgroundColor:'rgba(212,160,23,0.1)',tension:0.3}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false},tooltip:{callbacks:{label:ctx=>`${currency}: ${window.shidaFormatMoney(ctx.parsed.y,currency)}`}}},scales:{x:{grid:{color:'rgba(255,255,255,0.05)'},ticks:{color:'#94a3b8',maxRotation:0,autoSkip:true}},y:{beginAtZero:true,grid:{color:'rgba(255,255,255,0.05)'},ticks:{color:'#94a3b8',callback:v=>window.shidaFormatMoney(v,currency)}}}}});
      return result;
    };
  }

  // Initial UI labels and exchange-rate header are refreshed after the browser finishes restoring the page.
  document.addEventListener('DOMContentLoaded',()=>{if(window.currentUser?.branch_id)window.loadShidaCurrencyBranch().catch(()=>{});});
})();
