/* SHIDA legacy runtime: inline script (original line 10817). */
/* SHIDA branch-native product pricing + Hargeisa four-channel shift details */
(function(){
  const $ = id => document.getElementById(id);
  const currency = () => String(window.shidaGetBranchCurrency?.().base_currency || window.shidaCurrencyState?.branch?.base_currency || 'USD').toUpperCase();
  const rate = c => Math.max(0.00000001, Number(window.shidaRateToUSD?.(c) || 1));
  const fmt = (v,c) => window.shidaFormatMoney ? window.shidaFormatMoney(v,c) : `${c} ${Number(v||0).toFixed(2)}`;
  function setProductCurrencyLabels(){
    const c=currency();
    const costLabel=$('prod-cost')?.closest('div')?.querySelector('label');
    const priceLabel=$('prod-price')?.closest('div')?.querySelector('label');
    const minLabel=$('prod-min-price')?.closest('div')?.querySelector('label');
    const fixedOption=$('prod-discount-type')?.querySelector('option[value="fixed"]');
    if(costLabel) costLabel.textContent=`Estimated Cost Price (${c})`;
    if(priceLabel) priceLabel.textContent=`Selling Price (${c})`;
    if(minLabel) minLabel.textContent=`Minimum Selling Price (${c}) [Optional]`;
    if(fixedOption) fixedOption.textContent=`Fixed Amount (${c})`;
    const note=$('prod-cost')?.parentElement?.querySelector('p');
    if(note) note.textContent=`Qiimaha waxaa lagu kaydinayaa USD base; halkan waxaad ku gelinaysaa ${c}.`;
    const discLabel=$('prod-discount-value')?.closest('div')?.querySelector('label');
    if(discLabel) discLabel.textContent=`Discount Value (${ $('prod-discount-type')?.value==='fixed' ? c : '%' })`;
  }
  function toUSDFields(){
    const c=currency(); if(c==='USD') return null;
    const ids=['prod-cost','prod-price','prod-min-price'];
    const old={currency:c,values:{}};
    ids.forEach(id=>{const el=$(id);if(el && el.value!==''){old.values[id]=el.value;el.value=(Number(el.value)*rate(c)).toFixed(6);}});
    const type=$('prod-discount-type')?.value,disc=$('prod-discount-value');
    if(type==='fixed' && disc && disc.value!==''){old.values['prod-discount-value']=disc.value;disc.value=(Number(disc.value)*rate(c)).toFixed(6);}
    return old;
  }
  function restoreNativeFields(old){if(!old)return;Object.entries(old.values).forEach(([id,v])=>{if($(id))$(id).value=v;});}
  const originalOpen=window.openAddProductModal;
  if(typeof originalOpen==='function'){
    window.openAddProductModal=function(){const result=originalOpen.apply(this,arguments);setProductCurrencyLabels();window.updateProductDiscountPreview?.();return result;};
  }
  const originalSave=window.saveProduct;
  if(typeof originalSave==='function'){
    window.saveProduct=async function(event){
      const old=toUSDFields();
      try{return await originalSave.call(this,event);}
      finally{restoreNativeFields(old);setProductCurrencyLabels();window.updateProductDiscountPreview?.();}
    };
  }
  const originalPreview=window.updateProductDiscountPreview;
  if(typeof originalPreview==='function'){
    window.updateProductDiscountPreview=function(){
      const result=originalPreview.apply(this,arguments);
      const c=currency(),factor=rate(c);
      const price=Number($('prod-price')?.value||0),type=$('prod-discount-type')?.value||'percentage',value=Number($('prod-discount-value')?.value||0),active=$('prod-discount-active')?.checked;
      const sale=type==='percentage'?price*(1-Math.min(value,100)/100):price-(active?value:0);
      if($('prod-discount-regular'))$('prod-discount-regular').textContent=fmt(price,c);
      if($('prod-discount-preview'))$('prod-discount-preview').textContent=fmt(Math.max(0,sale),c);
      const min=$('prod-min-price')?.value;
      const warning=$('prod-discount-warning');
      if(warning && min!==undefined && min!=='' && !active && price<Number(min)-0.000001){warning.classList.remove('hidden');warning.textContent=`Selling price must be at least ${fmt(Number(min),c)}.`;}
      const dl=$('prod-discount-value')?.closest('div')?.querySelector('label');
      if(dl)dl.textContent=`Discount Value (${type==='fixed'?c:'%'})`;
      return result;
    };
  }
  document.addEventListener('change',e=>{if(e.target?.id==='prod-discount-type')setProductCurrencyLabels();});
  // On edit, stored prices are USD-base. Convert the editable fields to the branch currency.
  ['editProduct','editProductImageOnly'].forEach(name=>{
    const original=window[name]; if(typeof original!=='function')return;
    window[name]=function(){const result=original.apply(this,arguments);const c=currency();if(c!=='USD'){
      ['prod-cost','prod-price','prod-min-price'].forEach(id=>{const el=$(id);if(el&&el.value!=='')el.value=(Number(el.value)/rate(c)).toFixed(2);});
      if($('prod-discount-type')?.value==='fixed'&&$('prod-discount-value'))$('prod-discount-value').value=(Number($('prod-discount-value').value)/rate(c)).toFixed(2);
    }setProductCurrencyLabels();window.updateProductDiscountPreview?.();return result;};
  });
  // Repaint Hargeisa register details as four fixed mobile-money buckets, including zero values.
  const oldOpenRegister=window.openRegisterModal;
  if(typeof oldOpenRegister==='function'){
    window.openRegisterModal=async function(){
      const result=await oldOpenRegister.apply(this,arguments);
      const c=currency();
      if(c==='GBP')return result;
      const rows=window.__shidaLastRegisterPaymentRows||[];
      return result;
    };
  }
  // Replace register renderer's payment-card generation while preserving exact amounts from sale_payments.
  const originalRegisterSource=window.openRegisterModal;
  if(typeof originalRegisterSource==='function' && !originalRegisterSource.__shidaFourTender){
    // Hook the Supabase query result through a lightweight wrapper around the payment cards after render.
    const wrapped=async function(){
      const out=await originalRegisterSource.apply(this,arguments);
      const c=currency();
      if(c==='GBP'||window.shidaGetBranchCurrency?.().code!=='HGE')return out;
      const grid=$('register-modal-content')?.querySelector('.grid.grid-cols-2.sm\\:grid-cols-4');
      if(grid){
        const cards=[
          ['ZAAD USD','Zaad USD','$0.00','gold'],['ZAAD SLSH','Zaad SLSH','0 SLSH','gold'],
          ['EDAHAB USD','eDahab USD','$0.00','blue'],['EDAHAB SLSH','eDahab SLSH','0 SLSH','blue'],
          ['SUCAAD PHONE USD','Sucaad Phone USD','$0.00','green'],['SUCAAD PHONE SLSH','Sucaad Phone SLSH','0 SLSH','green'],
          ['SUCAAD WALLET USD','Sucaad Wallet USD','$0.00','violet']
        ];
        const parsed={};
        grid.querySelectorAll('div').forEach(card=>{
          const label=(card.querySelector('span')?.textContent||'').toUpperCase();
          const amount=card.querySelector('.text-sm')?.textContent||'';
          const key=label.includes('SUCAAD PHONE')?(label.includes('SLSH')?'SUCAAD PHONE SLSH':label.includes('USD')?'SUCAAD PHONE USD':''):label.includes('SUCAAD WALLET')?'SUCAAD WALLET USD':label.includes('ZAAD')?(label.includes('SLSH')?'ZAAD SLSH':label.includes('USD')?'ZAAD USD':''):label.includes('EDAHAB')?(label.includes('SLSH')?'EDAHAB SLSH':label.includes('USD')?'EDAHAB USD':''):'';
          if(key)parsed[key]=amount;
        });
        const allText=[...grid.querySelectorAll('div')].map(x=>x.textContent||'').join(' ');
        // Prefer payment values surfaced by the current report; absent channels remain visibly zero.
        const findAmount=(key)=>{const card=[...grid.querySelectorAll('div')].find(x=>(x.querySelector('span')?.textContent||'').toUpperCase()===key);return card?.querySelector('.text-sm')?.textContent|| (key.endsWith('SLSH')?'0 SLSH':'$0.00');};
        grid.className='grid grid-cols-2 sm:grid-cols-4 gap-2';
        grid.innerHTML=cards.map(([key,label,zero,tone])=>{
          const amount=findAmount(key);const border=tone==='blue'?'border-blue-500/30':tone==='green'?'border-emerald-500/30':tone==='violet'?'border-violet-500/30':'border-gold-500/30';const color=tone==='blue'?'text-blue-400':tone==='green'?'text-emerald-400':tone==='violet'?'text-violet-400':'text-gold-400';
          return `<div class="bg-dark-950 p-3 rounded-2xl border ${border}"><span class="text-[10px] text-slate-400">${label}</span><div class="text-sm font-bold ${color} mt-1">${amount||zero}</div><small class="text-slate-500">Payments received before returns</small></div>`;
        }).join('');
      }
      return out;
    };
    wrapped.__shidaFourTender=true;window.openRegisterModal=wrapped;
  }
  // Force the register/report surface to follow SHIDA's dark + gold theme, not the old white panel.
  const style=document.createElement('style');
  style.textContent=`#register-modal #register-modal-content{background:linear-gradient(145deg,#171d27 0%,#0b1018 100%)!important;color:#e8edf5!important;border:1px solid rgba(212,160,23,.28)!important;box-shadow:0 24px 80px rgba(0,0,0,.62)!important}#register-modal .max-w-3xl,#register-modal-content{background:linear-gradient(145deg,#181d27 0%,#080b12 100%)!important;color:#f8fafc!important;border:1px solid rgba(245,197,83,.38)!important;box-shadow:0 24px 80px rgba(0,0,0,.58)!important}#register-modal-content .bg-white,#register-modal-content [style*="background: white"],#register-modal-content [style*="background-color: white"]{background:#111722!important;color:#f8fafc!important}#register-modal-content .bg-dark-950{background:#080d15!important}#register-modal-content table th{background:rgba(245,197,83,.13)!important;color:#ffe08a!important}#register-modal-content table td{color:#e5eaf2!important;border-color:rgba(255,255,255,.09)!important}#register-modal-content .text-slate-400,#register-modal-content .text-slate-500{color:#aab6c8!important}`;
  document.head.appendChild(style);

  // Reliable Shift Details click handler: surface database/query errors instead of silently failing.
  window.handleShiftDetailsClick = async function(){
    const btn = document.querySelector('#pos-shift-action-container button');
    if(btn){ btn.disabled = true; btn.classList.add('opacity-60'); }
    try {
      if(typeof window.openRegisterModal !== 'function') {
        throw new Error('Shift Details function is not available. Please refresh SHIDA.');
      }
      await window.openRegisterModal();
      const modal = document.getElementById('register-modal');
      if(!modal || modal.classList.contains('hidden')) {
        throw new Error('Shift report did not open. Please check the active shift and Supabase permissions.');
      }
    } catch(err) {
      console.error('SHIDA Shift Details failed:', err);
      const message = err?.message || 'Could not load Shift Details.';
      if(typeof window.showToast === 'function') window.showToast('Shift Details: ' + message, 'error');
      else alert('Shift Details: ' + message);
    } finally {
      if(btn){ btn.disabled = false; btn.classList.remove('opacity-60'); }
    }
  };

    setProductCurrencyLabels();
})();
