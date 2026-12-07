/* SHIDA legacy runtime: shida-whatsapp-integration (original line 9626). */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const esc = value => (window.escapeShidaHTML ? window.escapeShidaHTML(String(value ?? '')) : String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])));
  const state = window.shidaWhatsAppState = window.shidaWhatsAppState || { settings: {}, branches: [], loaded: false, lastSale: null, composer: null };
  const notify = (message, type='info') => window.showToast ? window.showToast(message, type) : console.warn(message);
  const activeBranchId = () => {
    const selected = window.shidaGetBranchCurrency?.() || {};
    return selected.id || $('shida-branch-select')?.value || window.currentUser?.branch_id || '';
  };
  const branchCode = branchId => {
    const rows = state.branches || [];
    const b = rows.find(x => String(x.id) === String(branchId));
    if (b?.code) return String(b.code).toUpperCase();
    if (String(branchId) === 'd53abdbf-731c-4d35-9a97-09fff2afb0a8') return 'HGE';
    if (String(branchId) === '5804e3f8-efab-43f0-b09a-18357d0c9ecc') return 'UK';
    const ctx = window.shidaGetBranchCurrency?.() || {};
    return String(ctx.code || '').toUpperCase();
  };
  const branchName = branchId => state.branches.find(x => String(x.id) === String(branchId))?.name || (branchCode(branchId)==='UK'?'UK':'Hargeysa');
  const defaultDialCode = branchId => branchCode(branchId)==='UK' ? '44' : '252';
  const currencyText = (amount, currency) => window.shidaFormatMoney ? window.shidaFormatMoney(Number(amount||0),currency||'USD') : `${currency||'USD'} ${Number(amount||0).toFixed(2)}`;

  function normalisePhone(raw, branchId) {
    let value = String(raw || '').trim();
    if (!value) return '';
    const hadInternationalMarker = value.startsWith('+') || value.startsWith('00');
    let digits = value.replace(/\D/g,'');
    if (digits.startsWith('00')) digits = digits.slice(2);
    if (!digits) return '';
    if (!hadInternationalMarker) {
      const dial = defaultDialCode(branchId);
      if (digits.startsWith(dial)) return digits;
      if (digits.startsWith('0')) digits = digits.slice(1);
      if (digits.length <= 10) digits = dial + digits;
    }
    if (!/^[1-9][0-9]{7,14}$/.test(digits)) return '';
    return digits;
  }

  async function loadSettings(force=false) {
    const user = window.currentUser;
    if (!user?.id || !user?.business_id) return [];
    if (state.loaded && !force) return Object.values(state.settings);
    const [branchResult, settingsResult] = await Promise.all([
      supabaseClient.from('branches').select('id,name,code').eq('business_id',user.business_id).eq('is_active',true).order('name'),
      supabaseClient.from('branch_whatsapp_settings').select('branch_id,business_id,phone_e164,display_label,is_enabled,updated_at').eq('business_id',user.business_id)
    ]);
    if (branchResult.error) throw branchResult.error;
    if (settingsResult.error) throw settingsResult.error;
    state.branches = branchResult.data || [];
    state.settings = {};
    (settingsResult.data || []).forEach(row => { state.settings[row.branch_id] = row; });
    state.loaded = true;
    return Object.values(state.settings);
  }
  window.loadShidaWhatsAppSettings = async function(force=false) {
    if (window.currentUser?.role !== 'SuperAdmin') {
      notify('WhatsApp numbers can only be configured by Super Admin.','error');
      return;
    }
    const holder = $('shida-whatsapp-branch-cards');
    if (holder) holder.innerHTML = '<div class="bg-dark-900 border border-white/5 rounded-2xl p-5 text-xs text-slate-400"><i class="fa-solid fa-spinner fa-spin mr-2"></i>Loading branch settings...</div>';
    try {
      await loadSettings(true);
      const total = state.branches.length;
      const configured = state.branches.filter(b => { const x=state.settings[b.id]; return !!(x?.phone_e164 && x?.is_enabled); }).length;
      if ($('shida-whatsapp-summary')) $('shida-whatsapp-summary').innerHTML = `
        <div class="bg-dark-900 border border-white/5 rounded-2xl p-4"><p class="text-[10px] text-slate-400">Active Branch Numbers</p><p class="text-2xl font-black text-emerald-300">${configured} / ${total}</p></div>
        <div class="bg-dark-900 border border-white/5 rounded-2xl p-4"><p class="text-[10px] text-slate-400">Waiting for Numbers</p><p class="text-2xl font-black text-amber-300">${total-configured}</p></div>
        <div class="bg-dark-900 border border-white/5 rounded-2xl p-4"><p class="text-[10px] text-slate-400">Chat Entry Points</p><p class="text-2xl font-black text-gold-300">10</p></div>`;
      if (!holder) return;
      holder.innerHTML = state.branches.map(branch => {
        const cfg = state.settings[branch.id] || {};
        const dial = branch.code==='UK'?'44':branch.code==='HGE'?'252':'';
        const saved = String(cfg.phone_e164 || '');
        const local = saved.startsWith(dial) ? saved.slice(dial.length) : saved;
        const configured = !!(saved && cfg.is_enabled);
        return `<article class="bg-dark-900 border ${configured?'border-emerald-500/25':'border-amber-500/20'} rounded-3xl p-5 space-y-4">
          <div class="flex items-start justify-between gap-3"><div><h3 class="font-black text-sm text-white">${esc(branch.name)} Branch</h3><p class="text-[10px] text-slate-500 mt-1">Country calling code: +${dial || 'Enter full international number'}</p></div><span class="rounded-full border px-2.5 py-1 text-[9px] font-black ${configured?'border-emerald-500/30 bg-emerald-500/10 text-emerald-300':'border-amber-500/25 bg-amber-500/10 text-amber-300'}">${configured?'ACTIVE':'NOT CONFIGURED'}</span></div>
          <label class="block space-y-1.5"><span class="text-[10px] font-bold text-slate-400">WhatsApp Number</span><div class="flex items-center rounded-xl border border-white/10 bg-dark-950 overflow-hidden"><span class="px-3 py-2.5 text-xs font-black text-emerald-300 bg-white/5">+${dial}</span><input id="shida-wa-phone-${esc(branch.id)}" type="tel" inputmode="tel" autocomplete="tel-national" value="${esc(local)}" placeholder="${branch.code==='UK'?'7700 900123':'63 1234567'}" class="min-w-0 flex-1 bg-transparent px-3 py-2.5 text-sm text-white outline-none"></div><small class="block text-[9px] text-slate-500">Geli lambarka gudaha adigoo ka saaraya eberka bilowga; dalka code-ka +${dial} ayaa lagu darayaa. Lambarka buuxa ee international-ka ahna waad geli kartaa.</small></label>
          <label class="block space-y-1.5"><span class="text-[10px] font-bold text-slate-400">Display Name (optional)</span><input id="shida-wa-label-${esc(branch.id)}" type="text" maxlength="80" value="${esc(cfg.display_label || ('SHIDA '+branch.name))}" class="w-full rounded-xl border border-white/10 bg-dark-950 px-3 py-2.5 text-xs text-white outline-none focus:border-emerald-500/40"></label>
          <label class="flex items-center gap-2 text-xs text-slate-300"><input id="shida-wa-enabled-${esc(branch.id)}" type="checkbox" ${cfg.is_enabled?'checked':''} class="accent-emerald-500"> Enable WhatsApp for this branch</label>
          <div class="flex flex-wrap gap-2"><button type="button" onclick="window.saveShidaWhatsAppBranch('${esc(branch.id)}')" class="rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-black text-white hover:bg-emerald-500"><i class="fa-solid fa-floppy-disk mr-1"></i>Save Number</button><button type="button" onclick="window.testShidaWhatsAppBranch('${esc(branch.id)}')" class="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-xs font-bold text-slate-200 hover:bg-white/10"><i class="fa-brands fa-whatsapp mr-1"></i>Test Link</button></div>
          <p class="text-[9px] text-slate-500">${cfg.updated_at ? 'Last updated: '+esc(new Date(cfg.updated_at).toLocaleString()) : 'No number saved yet.'}</p>
        </article>`;
      }).join('') || '<div class="bg-dark-900 rounded-2xl p-5 text-xs text-slate-400">No active branches found for this business.</div>';
    } catch (error) {
      console.error('WhatsApp settings load failed:',error);
      if (holder) holder.innerHTML = `<div class="bg-dark-900 border border-rose-500/20 rounded-2xl p-5 text-xs text-rose-300">WhatsApp settings could not load: ${esc(error.message || 'Unknown error')}</div>`;
      notify(error.message || 'WhatsApp settings could not load.','error');
    }
  };

  window.saveShidaWhatsAppBranch = async function(branchId) {
    if (window.currentUser?.role !== 'SuperAdmin') return notify('Only Super Admin can change WhatsApp numbers.','error');
    const branch = state.branches.find(b => String(b.id)===String(branchId));
    if (!branch) return notify('Branch not found. Refresh the WhatsApp settings.','error');
    const dial = branch.code==='UK'?'44':branch.code==='HGE'?'252':'';
    const raw = $('shida-wa-phone-'+branchId)?.value || '';
    let digits = raw.replace(/\D/g,'');
    if (digits.startsWith('00')) digits = digits.slice(2);
    if (dial && !digits.startsWith(dial)) { if (digits.startsWith('0')) digits=digits.slice(1); digits=dial+digits; }
    if (digits && !/^[1-9][0-9]{7,14}$/.test(digits)) return notify('Geli lambar sax ah oo leh 8 ilaa 15 lambar, tusaale +'+dial+'...','error');
    const enabled = $('shida-wa-enabled-'+branchId)?.checked === true;
    if (enabled && !digits) return notify('Geli WhatsApp number ka hor inta aadan Enable samayn.','error');
    const row = {branch_id:branchId,business_id:window.currentUser.business_id,phone_e164:digits||null,display_label:$('shida-wa-label-'+branchId)?.value.trim()||('SHIDA '+branch.name),is_enabled:enabled,updated_by:window.currentUser.id,updated_at:new Date().toISOString()};
    try {
      const {error} = await supabaseClient.from('branch_whatsapp_settings').upsert(row,{onConflict:'branch_id'});
      if (error) throw error;
      state.loaded=false;
      await window.loadShidaWhatsAppSettings(true);
      notify(branch.name+' WhatsApp settings saved.','success');
    } catch(error) {
      console.error('WhatsApp settings save failed:',error);
      notify(error.message || 'Could not save WhatsApp number.','error');
    }
  };

  async function getBranchSettings(branchId) {
    await loadSettings(false);
    let cfg = state.settings[branchId];
    if (!cfg) {
      const {data,error} = await supabaseClient.from('branch_whatsapp_settings').select('branch_id,phone_e164,display_label,is_enabled').eq('branch_id',branchId).maybeSingle();
      if (error) throw error;
      cfg = data || null;
      if (cfg) state.settings[branchId]=cfg;
    }
    return cfg;
  }
  function makeWaUrl(phone,message) { return `https://wa.me/${phone}?text=${encodeURIComponent(message || '')}`; }
  async function completeWhatsAppOpen(popup, branchId, targetPhone, message, useBranchNumber=false) {
    try {
      const cfg = await getBranchSettings(branchId);
      if (!cfg?.is_enabled || !cfg?.phone_e164) throw new Error(`WhatsApp number for ${branchName(branchId)} is not configured yet. Contact Super Admin.`);
      let target = useBranchNumber ? cfg.phone_e164 : normalisePhone(targetPhone,branchId);
      if (!target) throw new Error('The destination phone number is missing or invalid.');
      popup.location.href = makeWaUrl(target,message);
    } catch(error) {
      try { popup.close(); } catch(_) {}
      notify(error.message || 'WhatsApp could not open.','error');
    }
  }
  window.openShidaWhatsApp = function(phone,message,branchId) {
    const bid = branchId || activeBranchId();
    if (!bid) return notify('Select a branch before opening WhatsApp.','error');
    const popup = window.open('about:blank','_blank');
    if (!popup) return notify('Allow pop-ups for SHIDA POS to open WhatsApp.','error');
    try { popup.opener = null; } catch (_) {}
    completeWhatsAppOpen(popup,bid,phone,message,false);
  };
  window.shidaWhatsAppContactBranch = function(branchId) {
    const bid = branchId || activeBranchId();
    if (!bid) return notify('Branch information is not available.','error');
    const popup = window.open('about:blank','_blank');
    if (!popup) return notify('Allow pop-ups for SHIDA POS to open WhatsApp.','error');
    try { popup.opener = null; } catch (_) {}
    completeWhatsAppOpen(popup,bid,'','Hello, I would like to contact '+branchName(bid)+'.',true);
  };

  function ensureComposer() {
    if ($('shida-wa-compose-modal')) return;
    const wrap = document.createElement('div');
    wrap.id='shida-wa-compose-modal';
    wrap.className='hidden fixed inset-0 z-[13000] items-center justify-center bg-black/80 backdrop-blur-sm p-4';
    wrap.innerHTML=`<div class="w-full max-w-lg rounded-3xl border border-emerald-500/25 bg-dark-900 p-5 shadow-2xl space-y-4" role="dialog" aria-modal="true" aria-labelledby="shida-wa-compose-title"><div class="flex items-center gap-3 border-b border-white/10 pb-3"><div class="grid h-10 w-10 place-items-center rounded-xl bg-emerald-500/10 text-emerald-300"><i class="fa-brands fa-whatsapp text-xl"></i></div><div class="min-w-0 flex-1"><h3 id="shida-wa-compose-title" class="text-sm font-black text-white">Prepare WhatsApp Message</h3><p class="text-[10px] text-slate-400">Hubi lambarka iyo fariinta ka hor inta WhatsApp la furin.</p></div><button type="button" onclick="window.closeShidaWhatsAppComposer()" class="rounded-lg px-2 py-1 text-slate-400 hover:bg-white/10"><i class="fa-solid fa-xmark"></i></button></div><label class="block space-y-1.5"><span class="text-[10px] font-bold text-slate-300">Customer / Recipient Phone</span><input id="shida-wa-compose-phone" type="tel" inputmode="tel" placeholder="Enter phone number" class="w-full rounded-xl border border-white/10 bg-dark-950 px-3 py-3 text-sm text-white outline-none focus:border-emerald-500/40"></label><label class="block space-y-1.5"><span class="text-[10px] font-bold text-slate-300">Message</span><textarea id="shida-wa-compose-message" rows="7" maxlength="3500" class="w-full resize-y rounded-xl border border-white/10 bg-dark-950 px-3 py-3 text-xs leading-5 text-white outline-none focus:border-emerald-500/40"></textarea></label><div class="flex flex-wrap justify-end gap-2"><button type="button" onclick="window.closeShidaWhatsAppComposer()" class="rounded-xl border border-white/10 px-4 py-2.5 text-xs font-bold text-slate-300">Cancel</button><button type="button" onclick="window.sendShidaWhatsAppComposer()" class="rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-black text-white hover:bg-emerald-500"><i class="fa-brands fa-whatsapp mr-1"></i>Open WhatsApp</button></div></div>`;
    document.body.appendChild(wrap);
  }
  window.composeShidaWhatsApp = function(phone,message,branchId,title='Prepare WhatsApp Message') {
    ensureComposer();
    state.composer={branchId:branchId||activeBranchId(),phone:phone||'',message:message||''};
    $('shida-wa-compose-title').textContent=title;
    $('shida-wa-compose-phone').value=phone||'';
    $('shida-wa-compose-message').value=message||'';
    $('shida-wa-compose-modal').classList.remove('hidden');$('shida-wa-compose-modal').classList.add('flex');
    if (!phone) $('shida-wa-compose-phone').focus();
  };
  window.closeShidaWhatsAppComposer = function(){ $('shida-wa-compose-modal')?.classList.add('hidden');$('shida-wa-compose-modal')?.classList.remove('flex'); };
  window.sendShidaWhatsAppComposer = function(){
    const cfg=state.composer||{}, phone=$('shida-wa-compose-phone')?.value||'', message=$('shida-wa-compose-message')?.value||'';
    if (!normalisePhone(phone,cfg.branchId)) return notify('Geli phone number sax ah.','error');
    window.closeShidaWhatsAppComposer();
    window.openShidaWhatsApp(phone,message,cfg.branchId);
  };

  window.waShareCustomer = function(name,phone,branchId) {
    const msg=`Hello ${name||'there'},\n\nThank you for choosing ${branchName(branchId||activeBranchId())}. Please let us know if you need any assistance.`;
    if (phone && normalisePhone(phone,branchId||activeBranchId())) return window.openShidaWhatsApp(phone,msg,branchId);
    window.composeShidaWhatsApp(phone||'',msg,branchId,'Contact Customer');
  };
  window.waShareSale = function(saleId) {
    const sale=(window.sales||[]).find(x=>String(x.id)===String(saleId));
    if(!sale)return notify('Sale or quotation was not found.','error');
    const c=sale.currency||window.getShidaPosCurrency?.()||'USD';
    const lines=(sale.items||[]).slice(0,25).map(i=>`• ${i.name||'Item'} x${Number(i.qty||1)}`).join('\n');
    const type=sale.method==='Quotation'?'Quotation':'Receipt';
    const msg=`Hello ${sale.customerName||'Customer'},\n\nSHIDA ${type}\nReference: ${sale.invoiceNumber||sale.id}\nDate: ${sale.date||new Date().toLocaleDateString()}\n${lines}\n\nTotal: ${currencyText(sale.total,c)}\n${sale.method==='Debt'?'Outstanding balance: '+currencyText(sale.total,c):'Payment: '+(sale.method||'Receipt')}\n\nThank you for choosing ${branchName(sale.branchId||activeBranchId())}.`;
    window.composeShidaWhatsApp(sale.phone==='-'?'':sale.phone||'',msg,sale.branchId||activeBranchId(),`Send ${type} via WhatsApp`);
  };
  window.waShareDebt = function(debtId) {
    const d=(window.debts||[]).find(x=>String(x.id)===String(debtId));
    if(!d)return notify('Debt record was not found.','error');
    const msg=`Hello ${d.customerName||'Customer'},\n\nThis is a friendly reminder from SHIDA ${branchName(d.branchId||activeBranchId())}.\nReceipt: ${d.id}\nOriginal amount: ${currencyText(d.originalTotal,d.currency)}\nPaid: ${currencyText(d.paidAmount,d.currency)}\nRemaining balance: ${currencyText(d.total,d.currency)}\n\nPlease contact us if you have already paid. Thank you.`;
    window.composeShidaWhatsApp(d.phone==='-'?'':d.phone||'',msg,d.branchId||activeBranchId(),'Send Debt Reminder');
  };
  window.waShareProduct = function(productId) {
    const p=(window.products||[]).find(x=>String(x.id)===String(productId));
    if(!p)return notify('Product was not found.','error');
    const c=window.getShidaPosCurrency?.()||'USD', factor=window.shidaFxFactor?.(c)||1;
    const price=Number(p.price||0)*factor;
    const msg=`Hello,\n\n${p.name}\nCategory: ${p.category||'Fashion'}\nPrice: ${currencyText(price,c)}\n${p.description?String(p.description).slice(0,300)+'\n':''}\nAvailable at SHIDA ${branchName(activeBranchId())}. Contact us for more details.`;
    window.composeShidaWhatsApp('',msg,activeBranchId(),'Share Product');
  };
  window.waShareSupplier = function(supplierName,phone,branchId) {
    const msg=`Hello ${supplierName||'Supplier'},\n\nThis is ${branchName(branchId||window.purchaseBranchId||activeBranchId())} branch of SHIDA. We would like to contact you regarding our purchase / supply account. Thank you.`;
    window.composeShidaWhatsApp(phone||'',msg,branchId||window.purchaseBranchId||activeBranchId(),'Contact Supplier');
  };
  window.waNotifyTransfer = async function(transferId) {
    const t=(window.shidaStockTransferRows||[]).find(x=>String(x.id)===String(transferId));
    if(!t)return notify('Stock transfer request was not found. Refresh the transfer list.','error');
    const items=(window.shidaStockTransferLines||[]).filter(x=>String(x.transfer_id)===String(t.id)).map(x=>`• ${x.product_name||'Product'}${x.variant_name?' · '+x.variant_name:''} x${Number(x.quantity||0)}`).join('\n');
    const msg=`Hello ${branchName(t.to_branch_id)} team,\n\nSHIDA stock transfer update\nReference: ${t.transfer_number}\nFrom: ${branchName(t.from_branch_id)}\nTo: ${branchName(t.to_branch_id)}\nStatus: ${String(t.status||'').replaceAll('_',' ')}\n${items}\n\nPlease check the Stock Transfers section in SHIDA POS for details.`;
    try {
      const cfg=await getBranchSettings(t.to_branch_id);
      if(!cfg?.is_enabled||!cfg?.phone_e164) return notify(`WhatsApp number for ${branchName(t.to_branch_id)} is not configured yet.`,'error');
      window.composeShidaWhatsApp(cfg.phone_e164,msg,t.to_branch_id,'Notify Destination Branch');
    } catch(error) { notify(error.message||'The destination branch WhatsApp number could not be loaded.','error'); }
  };
  window.testShidaWhatsAppBranch = function(branchId) { window.shidaWhatsAppContactBranch(branchId); };

  window.waShareCustomerFromRow = function(button) {
    const row=button?.closest('tr');if(!row)return;
    const name=row.cells?.[0]?.textContent.trim()||'Customer';
    const phone=row.cells?.[1]?.textContent.trim()||'';
    window.waShareCustomer(name,phone);
  };
  window.waShareSupplierFromRow = function(button) {
    const row=button?.closest('tr');if(!row)return;
    const name=row.cells?.[0]?.textContent.trim()||'Supplier';
    const supplier=(window.purchaseSuppliers||[]).find(x=>String(x.name||'').trim()===name);
    window.waShareSupplier(name,supplier?.phone||supplier?.phone_number||'',window.purchaseBranchId||activeBranchId());
  };

  function syncNav() {
    const btn=$('tab-btn-whatsapp-settings');
    const allowed=window.currentUser?.role==='SuperAdmin';
    if(btn){btn.classList.toggle('hidden',!allowed);btn.classList.toggle('flex',allowed);}
  }
  async function afterAuth() {
    syncNav();
    if(window.currentUser?.business_id) {
      try { await loadSettings(true); }
      catch(error) { console.warn('WhatsApp settings are not yet available:',error.message); }
    }
  }
  const originalHandleLogin=window.handleLogin;
  if(typeof originalHandleLogin==='function')window.handleLogin=async function(){const result=await originalHandleLogin.apply(this,arguments);await afterAuth();return result;};
  const originalRestoreSession=window.restoreShidaSession;
  if(typeof originalRestoreSession==='function')window.restoreShidaSession=async function(){const result=await originalRestoreSession.apply(this,arguments);await afterAuth();return result;};
  const originalSwitchTab=window.switchTab;
  if(typeof originalSwitchTab==='function')window.switchTab=async function(tabId){if(tabId==='whatsapp-settings'&&window.currentUser?.role!=='SuperAdmin'){notify('Only Super Admin can manage WhatsApp numbers.','error');return;}const result=await originalSwitchTab.apply(this,arguments);if(tabId==='whatsapp-settings')await window.loadShidaWhatsAppSettings(true);return result;};

  function ensureGlobalButtons() {
    const header=$('app-main')?.querySelector('header') || document.querySelector('header');
    if(header && !$('shida-header-whatsapp-btn')) {
      const target=header.querySelector('div.flex.items-center.space-x-2');
      if(target){const b=document.createElement('button');b.id='shida-header-whatsapp-btn';b.type='button';b.className='rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1.5 text-xs font-bold text-emerald-300 hover:bg-emerald-500/20';b.innerHTML='<i class="fa-brands fa-whatsapp mr-1"></i><span class="hidden sm:inline">WhatsApp</span>';b.title='Contact this branch on WhatsApp';b.onclick=()=>window.shidaWhatsAppContactBranch();target.insertBefore(b,target.firstChild);}
    }
    const phone=$('customer-phone');
    if(phone && ! $('shida-pos-whatsapp-btn')) {
      const row=phone.parentElement;
      if(row){row.classList.remove('grid-cols-2');row.classList.add('grid-cols-1','sm:grid-cols-[1fr_1fr_auto]');const b=document.createElement('button');b.id='shida-pos-whatsapp-btn';b.type='button';b.className='rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3 py-2 text-[10px] font-bold text-emerald-300';b.innerHTML='<i class="fa-brands fa-whatsapp mr-1"></i>Chat';b.onclick=()=>window.waShareCustomer($('customer-name')?.value||'Customer',$('customer-phone')?.value||'');row.appendChild(b);}
    }
    const receiptButtons=$('receipt-modal')?.querySelector('.no-print');
    if(receiptButtons && !$('shida-receipt-whatsapp-btn')) {
      const b=document.createElement('button');b.id='shida-receipt-whatsapp-btn';b.type='button';b.className='flex-1 rounded-xl bg-emerald-600 py-2 text-xs font-black text-white';b.innerHTML='<i class="fa-brands fa-whatsapp mr-1"></i>WhatsApp';b.onclick=()=>{const sale=state.lastSale;if(sale)window.waShareSale(sale.id);else notify('Open a saved receipt or quotation first.','info');};
      const close=receiptButtons.querySelector('button:last-child');receiptButtons.insertBefore(b,close||null);
    }
  }

  function addActionColumn(tableBodyId, headerSelector, label, buildHandler) {
    const tbody=$(tableBodyId); if(!tbody)return;
    const table=tbody.closest('table'); const head=table?.querySelector('thead tr');
    if(head && !head.querySelector('[data-shida-wa-head]')) { const th=document.createElement('th');th.dataset.shidaWaHead='1';th.className='p-3 text-center';th.textContent=label;head.appendChild(th); }
    [...tbody.querySelectorAll('tr')].forEach((tr,index)=>{
      if(tr.dataset.shidaWaAdded==='1')return;
      const action=buildHandler(tr,index); if(!action)return;
      const td=document.createElement('td');td.className='p-2 text-center whitespace-nowrap';td.innerHTML=action;tr.appendChild(td);tr.dataset.shidaWaAdded='1';
    });
  }
  const origRenderSales=window.renderSalesTable;
  if(typeof origRenderSales==='function')window.renderSalesTable=function(){const r=origRenderSales.apply(this,arguments);addActionColumn('sales-table-body',null,'WhatsApp',(tr)=>{const receipt=tr.cells?.[0]?.textContent.trim();const sale=(window.sales||[]).find(x=>String(x.invoiceNumber||x.invoice_number||x.id)===String(receipt)||String(x.id)===String(receipt));if(!sale)return '';const saleId=String(sale.id).replace(/'/g,"\\'");return `<button type="button" onclick="window.waShareSale('${esc(saleId)}')" class="rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-2 py-1 text-[10px] font-bold text-emerald-300" title="Share receipt via WhatsApp"><i class="fa-brands fa-whatsapp"></i></button>`;});return r;};
  const origRenderDebts=window.renderDebtsTable;
  if(typeof origRenderDebts==='function')window.renderDebtsTable=function(){const r=origRenderDebts.apply(this,arguments);addActionColumn('debts-table-body',null,'WhatsApp',(tr)=>{const id=tr.cells?.[0]?.textContent.trim();const d=(window.debts||[]).find(x=>String(x.id)===String(id));if(!d)return '';return `<button type="button" onclick="window.waShareDebt('${esc(id)}')" class="rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-2 py-1 text-[10px] font-bold text-emerald-300" title="Send debt reminder"><i class="fa-brands fa-whatsapp"></i></button>`;});return r;};
  const origRenderInventory=window.renderInventoryTable;
  if(typeof origRenderInventory==='function')window.renderInventoryTable=function(){const r=origRenderInventory.apply(this,arguments);addActionColumn('inventory-table-body',null,'Share',(tr,index)=>{const p=(window.products||[])[index];if(!p)return '';return `<button type="button" onclick="window.waShareProduct('${esc(p.id)}')" class="rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-2 py-1 text-[10px] font-bold text-emerald-300" title="Share product via WhatsApp"><i class="fa-brands fa-whatsapp"></i></button>`;});return r;};
  const origRenderCustomers=window.renderCustomersTable;
  if(typeof origRenderCustomers==='function')window.renderCustomersTable=async function(){const r=await origRenderCustomers.apply(this,arguments);addActionColumn('customers-table-body',null,'WhatsApp',(tr)=>{const name=tr.cells?.[0]?.textContent.trim(),phone=tr.cells?.[1]?.textContent.trim();if(!name||/no customer/i.test(name))return '';return `<button type="button" onclick="event.stopPropagation();window.waShareCustomerFromRow(this)" class="rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-2 py-1 text-[10px] font-bold text-emerald-300" title="Chat with customer"><i class="fa-brands fa-whatsapp"></i></button>`;});return r;};
  const origRenderPurchases=window.renderPurchasesTable;
  if(typeof origRenderPurchases==='function')window.renderPurchasesTable=function(){const r=origRenderPurchases.apply(this,arguments);addActionColumn('purchase-suppliers-tbody',null,'WhatsApp',(tr)=>{const name=tr.cells?.[0]?.textContent.trim();const supplier=(window.purchaseSuppliers||[]).find(x=>String(x.name||'').trim()===String(name||'').trim());if(!name||!supplier)return '';const phone=supplier.phone||supplier.phone_number||'';return `<button type="button" onclick="window.waShareSupplierFromRow(this)" class="rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-2 py-1 text-[10px] font-bold text-emerald-300" title="Contact supplier"><i class="fa-brands fa-whatsapp"></i></button>`;});return r;};
  const origShowReceipt=window.showReceiptModal;
  if(typeof origShowReceipt==='function')window.showReceiptModal=function(sale,docType){state.lastSale=sale;return origShowReceipt.apply(this,arguments);};
  const origOpenCustomerDetail=window.openShidaCustomerDetail;
  if(typeof origOpenCustomerDetail==='function')window.openShidaCustomerDetail=function(name,phone){const result=origOpenCustomerDetail.apply(this,arguments);setTimeout(()=>{const holder=$('shida-customer-detail');if(!holder||holder.querySelector('#shida-customer-detail-wa'))return;const actions=holder.querySelector('.flex.items-center.justify-between')||holder.querySelector('.flex.justify-between')||holder;const b=document.createElement('button');b.id='shida-customer-detail-wa';b.type='button';b.className='rounded-xl bg-emerald-600 px-3 py-2 text-[10px] font-black text-white';b.innerHTML='<i class="fa-brands fa-whatsapp mr-1"></i>WhatsApp';b.onclick=()=>window.waShareCustomer(name,phone);actions.appendChild(b);},0);return result;};

  // Populate branch-specific settings after login/session restore and reveal the SuperAdmin-only page.
  document.addEventListener('DOMContentLoaded',()=>{syncNav();ensureGlobalButtons();if(window.currentUser?.business_id)afterAuth();});
  ensureGlobalButtons();
})();
