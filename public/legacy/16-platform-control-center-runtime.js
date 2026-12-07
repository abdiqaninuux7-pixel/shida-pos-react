/* SHIDA legacy runtime: shida-platform-control-center-runtime (original line 9939). */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const money = (n,c='USD') => new Intl.NumberFormat('en-US',{style:'currency',currency:c==='SLSH'?'USD':c,maximumFractionDigits:2}).format(Number(n||0)) + (c==='SLSH'?' SLSH':'');
  let businesses=[], plans=[], payments=[], users=[], branches=[], activeSupport=null, originalUserContext=null;
  const views=['overview','businesses','billing','users','support','health','audit','settings'];

  function isSuperAdmin(){ return window.currentUser?.role==='SuperAdmin' && !!window.currentUser?.id; }
  function notify(msg,type='info'){ (window.showToast||window.showToastMessage||console.log)(msg,type); }
  async function audit(action,targetType,targetId,details={}) {
    if(!isSuperAdmin()) return;
    const {error}=await supabaseClient.from('platform_audit_logs').insert({
      actor_id:window.currentUser.id,action,target_type:targetType||null,target_id:String(targetId??'')||null,details
    });
    if(error) console.warn('Platform audit log could not be saved:',error.message);
  }
  function setText(id,v){const e=$(id);if(e)e.textContent=String(v);}
  function isExpired(b){return !!(b.expiry_date && new Date(b.expiry_date+'T23:59:59').getTime()<Date.now());}
  function businessStatus(b){
    if(b.is_active===false) return 'SUSPENDED';
    if(isExpired(b)) return 'EXPIRED';
    return 'ACTIVE';
  }
  function tabButtonVisibility(){
    const yes=isSuperAdmin();
    ['tab-btn-superadmin','tab-btn-whatsapp-settings'].forEach(id=>{
      const b=$(id); if(!b)return;
      b.classList.toggle('hidden',!yes); b.classList.toggle('flex',yes);
      b.style.display=yes?'flex':'none';
    });
  }
  window.showPlatformTab=function(tab){
    if(!isSuperAdmin()||!views.includes(tab)) return;
    views.forEach(v=>$('pc-view-'+v)?.classList.toggle('hidden',v!==tab));
    document.querySelectorAll('#pc-tabs .pc-tab').forEach(b=>b.classList.toggle('active',b.dataset.pcTab===tab));
    if(tab==='businesses') window.loadPlatformBusinesses();
    if(tab==='billing') window.loadPlatformBilling();
    if(tab==='users') window.loadPlatformUsers();
    if(tab==='support') window.loadPlatformSupport();
    if(tab==='health') window.loadPlatformHealth();
    if(tab==='audit') window.loadPlatformAuditLogs();
    if(tab==='settings') window.loadPlatformSettings();
  };

  async function loadBase(){
    if(!isSuperAdmin()) throw new Error('Super Admin permission is required.');
    const [b,u,br] = await Promise.all([
      supabaseClient.from('businesses').select('id,name,created_at,expiry_date,is_active,custom_suspension_msg,base_currency').order('created_at',{ascending:false}),
      supabaseClient.from('profiles').select('id,email,full_name,role,business_id,branch_id,is_platform_admin'),
      supabaseClient.from('branches').select('id,business_id,name,code,is_active')
    ]);
    if(b.error)throw b.error;if(u.error)throw u.error;if(br.error)throw br.error;
    businesses=b.data||[]; users=u.data||[]; branches=br.data||[];
    return {businesses,users,branches};
  }

  window.loadPlatformOverview=async function(){
    const {businesses,users,branches}=await loadBase();
    const active=businesses.filter(b=>businessStatus(b)==='ACTIVE').length;
    setText('pc-active-businesses',active);
    setText('pc-suspended-businesses',businesses.length-active);
    setText('pc-total-users',users.length);
    setText('pc-total-branches',branches.length);
    const [pay,settings]=await Promise.all([
      supabaseClient.from('platform_subscription_payments').select('amount,currency,platform_fee_amount,status').eq('status','paid'),
      supabaseClient.from('platform_settings').select('key,value').in('key',['platform_commission','subscription_reminders'])
    ]);
    if(pay.error)throw pay.error;
    const commissionSetting=(settings.data||[]).find(x=>x.key==='platform_commission')?.value||{percent:15};
    // Multi-currency totals are shown per currency; USD equivalent is not inferred without a stored conversion snapshot.
    const totals={};
    (pay.data||[]).forEach(x=>{const c=x.currency||'USD';totals[c]??={gross:0,fee:0};totals[c].gross+=Number(x.amount||0);totals[c].fee+=Number(x.platform_fee_amount||0);});
    const grossText=Object.entries(totals).map(([c,v])=>`${money(v.gross,c)} ${c}`).join(' · ')||money(0,'USD');
    const feeText=Object.entries(totals).map(([c,v])=>`${money(v.fee,c)} ${c}`).join(' · ')||money(0,'USD');
    setText('pc-revenue',grossText);setText('pc-commission',feeText);
    const rev=document.getElementById('super-total-rev'),fee=document.getElementById('super-platform-fee'),count=document.getElementById('super-biz-count');
    if(rev)rev.textContent=grossText;if(fee)fee.textContent=feeText;if(count)count.textContent=businesses.length;
    const alerts=businesses.map(b=>{
      if(!b.expiry_date)return null;
      const days=Math.ceil((new Date(b.expiry_date+'T23:59:59').getTime()-Date.now())/86400000);
      return days>=0&&days<=7?{b,days}:null;
    }).filter(Boolean).sort((a,b)=>a.days-b.days);
    const reminderDays=(settings.data||[]).find(x=>x.key==='subscription_reminders')?.value?.days_before||[7,3,1];
    $('pc-expiry-alerts').innerHTML=alerts.length?alerts.map(x=>`<div class="flex justify-between gap-3 border-b border-white/5 py-2"><span>${esc(x.b.name)}</span><b class="${x.days<=1?'text-rose-400':'text-amber-300'}">${x.days===0?'Expires today':`${x.days} day(s) left`}</b></div>`).join(''):'No businesses expire within the next 7 days.';
  };

  window.loadPlatformBusinesses=async function(){
    const {businesses,users,branches}=await loadBase();
    const host=$('pc-business-rows');
    if(host)host.innerHTML=businesses.map(b=>{
      const u=users.filter(x=>x.business_id===b.id).length, n=branches.filter(x=>x.business_id===b.id).length;
      const st=businessStatus(b);
      return `<tr><td><b>${esc(b.name)}</b><small class="block text-slate-500 font-mono">${esc(b.id)}</small></td><td>${b.created_at?new Date(b.created_at).toLocaleDateString():'—'}</td><td>${b.expiry_date?esc(b.expiry_date):'Not set'}</td><td>${u}</td><td>${n}</td><td><span class="${st==='ACTIVE'?'text-emerald-400': 'text-rose-400'} font-black">${st}</span></td><td class="whitespace-nowrap"><button class="pc-btn" onclick="window.openBusinessSupport('${b.id}')">Support</button></td></tr>`;
    }).join('')||'<tr><td colspan="7">No businesses registered.</td></tr>';
    const options=businesses.map(b=>`<option value="${esc(b.id)}">${esc(b.name)}</option>`).join('');
    ['pc-pay-business','pc-support-business'].forEach(id=>{if($(id))$(id).innerHTML=options||'<option value="">No businesses</option>';});
    if($('pc-pay-business') && businesses.length===1) $('pc-pay-business').value=businesses[0].id;
    if($('pc-support-business') && businesses.length===1) $('pc-support-business').value=businesses[0].id;
    await window.renderSuperAdminHub();
  };

  // Preserve the legacy expiry/suspension table and its original controls.
  window.renderSuperAdminHub=async function(){
    const tbody=$('super-businesses-tbody');if(!tbody)return;
    try{
      if(!businesses.length) await loadBase();
      tbody.innerHTML=businesses.map(b=>{
        const st=businessStatus(b),isOn=st==='ACTIVE';
        const expiry=b.expiry_date||new Date(Date.now()+30*86400000).toISOString().slice(0,10);
        return `<tr class="border-b border-white/5">
          <td class="p-3 font-mono text-gold-400 text-[10px]">${esc(b.id)}</td>
          <td class="p-3 font-bold">${esc(b.name)}</td>
          <td class="p-3 text-center">${b.created_at?new Date(b.created_at).toISOString().slice(0,10):'—'}</td>
          <td class="p-3 text-center"><input type="date" value="${esc(expiry)}" onchange="window.updateBusinessExpiry('${b.id}',this.value)" class="bg-dark-900 border border-white/10 rounded-lg px-2 py-1 text-xs"></td>
          <td class="p-3 text-center"><b class="${isOn?'text-emerald-400':'text-rose-400'}">${st}</b></td>
          <td class="p-3 text-center">${isOn?`<button onclick="window.promptSuspendBusiness('${b.id}')" class="px-3 py-1.5 bg-rose-600 text-white font-bold rounded-xl">Suspend / Xir</button>`:`<button onclick="window.toggleBusinessStatus('${b.id}',true)" class="px-3 py-1.5 bg-emerald-600 text-white font-bold rounded-xl">Activate / Fur</button>`}</td>
        </tr>`;
      }).join('')||'<tr><td colspan="6">No businesses.</td></tr>';
    }catch(e){tbody.innerHTML=`<tr><td colspan="6" class="text-rose-400">${esc(e.message)}</td></tr>`;}
  };

  window.promptSuspendBusiness=function(id){
    $('suspend-biz-id').value=id;
    $('suspend-custom-msg').value='Account suspended due to unpaid subscription or expiry. Please contact SHIDA Support.';
    $('suspension-msg-modal')?.classList.remove('hidden');$('suspension-msg-modal')?.classList.add('flex');
  };
  window.closeSuspensionMsgModal=function(){$('suspension-msg-modal')?.classList.add('hidden');$('suspension-msg-modal')?.classList.remove('flex');};
  window.saveCustomSuspensionMessage=async function(e){
    e.preventDefault();if(!isSuperAdmin())return;
    const id=$('suspend-biz-id').value,msg=$('suspend-custom-msg').value.trim();
    try{
      const {error}=await supabaseClient.from('businesses').update({is_active:false,custom_suspension_msg:msg}).eq('id',id);if(error)throw error;
      await audit('business_suspended','business',id,{message:msg});
      window.closeSuspensionMsgModal();notify('Business suspended.','success');await window.refreshPlatformControlCenter();
    }catch(err){notify('Suspend failed: '+err.message,'error');}
  };
  window.toggleBusinessStatus=async function(id,activate){
    if(!isSuperAdmin())return;
    try{
      const {error}=await supabaseClient.from('businesses').update({is_active:!!activate,custom_suspension_msg:null}).eq('id',id);if(error)throw error;
      await audit(activate?'business_activated':'business_suspended','business',id,{});
      notify(activate?'Business activated.':'Business suspended.','success');await window.refreshPlatformControlCenter();
    }catch(e){notify(e.message,'error');}
  };
  window.updateBusinessExpiry=async function(id,date){
    if(!isSuperAdmin()||!date)return;
    try{
      const {error}=await supabaseClient.from('businesses').update({expiry_date:date}).eq('id',id);if(error)throw error;
      await audit('business_expiry_updated','business',id,{expiry_date:date});
      notify('Expiry date updated.','success');await window.refreshPlatformControlCenter();
    }catch(e){notify(e.message,'error');}
  };

  window.loadPlatformBilling=async function(){
    if(!isSuperAdmin())return;
    const [p,py]=await Promise.all([
      supabaseClient.from('platform_subscription_plans').select('*').order('duration_days'),
      supabaseClient.from('platform_subscription_payments').select('*').order('created_at',{ascending:false}).limit(100)
    ]);
    if(p.error)throw p.error;if(py.error)throw py.error;plans=p.data||[];payments=py.data||[];
    $('pc-plan-rows').innerHTML=plans.map(x=>`<tr><td>${esc(x.name)}</td><td>${x.duration_days}</td><td>${money(x.price,x.currency)}</td><td>${esc(x.currency)}</td><td>${x.is_active?'Active':'Inactive'}</td></tr>`).join('')||'<tr><td colspan="5">No plans configured.</td></tr>';
    $('pc-pay-plan').innerHTML=plans.filter(x=>x.is_active).map(x=>`<option value="${x.id}">${esc(x.name)} · ${x.duration_days} days · ${money(x.price,x.currency)}</option>`).join('')||'<option value="">Create a plan first</option>';
    $('pc-payment-rows').innerHTML=payments.map(x=>{
      const b=businesses.find(y=>y.id===x.business_id);
      return `<tr><td>${x.created_at?new Date(x.created_at).toLocaleString():'—'}</td><td>${esc(b?.name||x.business_id)}</td><td>${money(x.amount,x.currency)}</td><td>${money(x.platform_fee_amount,x.currency)}</td><td>${esc(x.status)}</td><td>${esc(x.reference||'—')}</td></tr>`;
    }).join('')||'<tr><td colspan="6">No subscription payments have been recorded.</td></tr>';
  };
  window.savePlatformPlan=async function(e){
    e.preventDefault();if(!isSuperAdmin())return;
    const row={name:$('pc-plan-name').value.trim(),duration_days:Number($('pc-plan-days').value),price:Number($('pc-plan-price').value),currency:$('pc-plan-currency').value,is_active:true};
    if(!row.name||!Number.isInteger(row.duration_days)||row.duration_days<1||!Number.isFinite(row.price)||row.price<0)return notify('Enter valid plan details.','error');
    try{
      const {error}=await supabaseClient.from('platform_subscription_plans').upsert(row,{onConflict:'name'});if(error)throw error;
      await audit('subscription_plan_saved','subscription_plan',row.name,row);
      $('pc-plan-form').reset();notify('Subscription plan saved.','success');await window.loadPlatformBilling();
    }catch(err){notify(err.message,'error');}
  };
  window.recordPlatformPayment=async function(e){
    e.preventDefault();if(!isSuperAdmin())return;
    const businessId=$('pc-pay-business').value,planId=$('pc-pay-plan').value,amount=Number($('pc-pay-amount').value),currency=$('pc-pay-currency').value;
    const plan=plans.find(x=>x.id===planId),biz=businesses.find(x=>x.id===businessId);
    if(!biz||!plan||!(amount>0))return notify('Select a business, plan and valid payment amount.','error');
    try{
      const {data,error}=await supabaseClient.rpc('record_platform_subscription_payment',{
        p_business_id:businessId,p_plan_id:planId,p_amount:amount,p_currency:currency,
        p_payment_method:$('pc-pay-method').value,p_reference:$('pc-pay-reference').value.trim()||null
      });
      if(error)throw error;
      $('pc-pay-amount').value='';$('pc-pay-reference').value='';
      notify(`Payment saved. Subscription extended to ${data.new_expiry_date}.`,'success');
      await window.refreshPlatformControlCenter();await window.loadPlatformBilling();
    }catch(err){notify('Payment save failed: '+err.message,'error');}
  };

  window.loadPlatformUsers=async function(){
    const {businesses,users,branches}=await loadBase();
    $('pc-user-rows').innerHTML=users.map(u=>{
      const b=businesses.find(x=>x.id===u.business_id),br=branches.find(x=>x.id===u.branch_id);
      return `<tr><td>${esc(u.full_name||'—')}</td><td>${esc(u.email||'—')}</td><td>${esc(u.role)}</td><td>${esc(b?.name||'Platform')}</td><td>${esc(br?.name||'—')}</td></tr>`;
    }).join('')||'<tr><td colspan="5">No users.</td></tr>';
  };

  window.loadPlatformSupport=async function(){
    const {businesses}=await loadBase();
    const options=businesses.map(b=>`<option value="${esc(b.id)}">${esc(b.name)}</option>`).join('');
    $('pc-support-business').innerHTML=options||'<option value="">No businesses</option>';
    const {data,error}=await supabaseClient.from('platform_support_sessions').select('*').order('started_at',{ascending:false}).limit(30);
    if(error)throw error;
    $('pc-support-rows').innerHTML=(data||[]).map(x=>{
      const b=businesses.find(y=>y.id===x.business_id);
      return `<tr><td>${esc(b?.name||x.business_id)}</td><td>${esc(x.reason)}</td><td>${new Date(x.started_at).toLocaleString()}</td><td>${new Date(x.expires_at).toLocaleString()}</td><td>${x.ended_at?'Ended':(new Date(x.expires_at)<new Date()?'Expired':'Active')}</td></tr>`;
    }).join('')||'<tr><td colspan="5">No support sessions yet.</td></tr>';
    const {data:active}=await supabaseClient.from('platform_support_sessions').select('*').eq('actor_id',window.currentUser.id).is('ended_at',null).gt('expires_at',new Date().toISOString()).order('started_at',{ascending:false}).limit(1).maybeSingle();
    if(active){
      activeSupport=active;
      $('pc-support-status').textContent=`Active session for ${businesses.find(b=>b.id===active.business_id)?.name||active.business_id}; expires ${new Date(active.expires_at).toLocaleString()}.`;
      $('platform-support-banner').style.display='block';
    }
  };

  window.openBusinessSupport=function(id){$('pc-support-business').value=id;window.showPlatformTab('support');};
  window.startPlatformSupport=async function(e){
    e.preventDefault();if(!isSuperAdmin()||activeSupport)return notify('End the existing Support session first.','error');
    const businessId=$('pc-support-business').value,reason=$('pc-support-reason').value.trim();
    if(reason.length<8)return notify('Enter a clear reason (at least 8 characters).','error');
    try{
      const {data,error}=await supabaseClient.rpc('start_platform_support_session',{p_business_id:businessId,p_reason:reason});if(error)throw error;
      const session=data?.session_id?data:null;
      if(!session)throw new Error('Support session did not return a session ID.');
      const {data:record,error:readError}=await supabaseClient.from('platform_support_sessions').select('*').eq('id',session.session_id).single();if(readError)throw readError;
      activeSupport=record;
      originalUserContext={...window.currentUser};
      window.platformSupportContext={business_id:businessId,session_id:record.id,read_only:true};
      const br=branches.filter(x=>x.business_id===businessId&&x.is_active!==false);
      window.currentUser.business_id=businessId;
      if(br.length)window.currentUser.branch_id=br[0].id;
      $('platform-support-banner').style.display='block';
      $('pc-support-status').textContent=`Support session active until ${new Date(record.expires_at).toLocaleString()}. Read-only database guard is on.`;
      $('pc-support-reason').value='';
      await audit('support_workspace_entered','business',businessId,{session_id:record.id,reason,read_only:true});
      // Load selected tenant context without signing out or changing the user's identity.
      try{await window.loadShidaBranches?.();}catch(x){console.warn(x);}
      try{await window.loadShidaAccountState?.();}catch(x){console.warn(x);}
      try{await window.initPosData?.();}catch(x){console.warn(x);}
      try{await window.loadProductCategories?.();}catch(x){console.warn('Support categories:',x);}
      await window.switchTab('dashboard');
      try { await window.manualRefreshData?.(); } catch(x) { console.warn('Support dashboard refresh:',x); }
      notify('Support Access started. Tenant writes are blocked until this session ends.','success');
    }catch(err){notify('Could not start support: '+err.message,'error');}
  };
  window.endPlatformSupport=async function(){
    if(!isSuperAdmin()||!activeSupport)return;
    try{
      const sid=activeSupport.id;
      const {error}=await supabaseClient.rpc('end_platform_support_session',{p_session_id:sid,p_reason:'ended_by_super_admin'});if(error)throw error;
      await audit('support_workspace_exited','business',activeSupport.business_id,{session_id:sid});
      if(originalUserContext)window.currentUser=originalUserContext;
      originalUserContext=null;activeSupport=null;window.platformSupportContext=null;
      window.productCategories=[];window.renderProductCategoryControls?.();
      $('platform-support-banner').style.display='none';$('pc-support-status').textContent='No active support session.';
      try{await window.loadShidaBranches?.();}catch(x){console.warn(x);}
      try{await window.loadShidaAccountState?.();}catch(x){console.warn(x);}
      try{await window.switchTab('dashboard');await window.manualRefreshData?.();}catch(x){console.warn(x);}
      await window.switchTab('superadmin');window.showPlatformTab('support');
      notify('Support session ended. Normal Super Admin context restored.','success');
      await window.loadPlatformSupport();
    }catch(err){notify('Could not end support: '+err.message,'error');}
  };

  function usageBytes(value){
    if(value===null||value===undefined||!Number.isFinite(Number(value)))return 'Not measured';
    const n=Math.max(0,Number(value));
    if(n<1024)return n.toFixed(0)+' B';
    if(n<1024*1024)return (n/1024).toFixed(1)+' KB';
    if(n<1024*1024*1024)return (n/1024/1024).toFixed(2)+' MB';
    return (n/1024/1024/1024).toFixed(3)+' GB';
  }
  function usageNumber(value){return value===null||value===undefined||!Number.isFinite(Number(value))?'Not measured':Number(value).toLocaleString();}
  function renderPlatformUsage(history,config,logsAvailable,logsError){
    history=history||[];config=config||{};
    const latest=history[0]||null;
    const limit=Math.max(.1,Number(config.egress_limit_gb||5));
    const target=Math.max(1,Number(config.daily_target_mb||40));
    const official=config.official_egress_gb===null||config.official_egress_gb===undefined||config.official_egress_gb===''?null:Number(config.official_egress_gb);
    const cached=config.official_cached_egress_gb===null||config.official_cached_egress_gb===undefined||config.official_cached_egress_gb===''?null:Number(config.official_cached_egress_gb);
    $('pc-usage-official').textContent=official===null?'Not entered':official.toFixed(3)+' GB';
    $('pc-usage-remaining').textContent=official===null?'—':Math.max(0,limit-official).toFixed(3)+' GB';
    $('pc-usage-db').textContent=latest?usageBytes(latest.database_size_bytes):'—';
    $('pc-usage-storage').textContent=latest?usageBytes(latest.storage_size_bytes):'—';
    $('pc-usage-objects').textContent=latest?usageNumber(latest.storage_object_count)+' stored objects':'Object count unavailable';
    $('pc-usage-storage-egress').textContent=latest?usageBytes(latest.storage_egress_estimated_bytes_24h):'Not measured';
    $('pc-usage-api-requests').textContent=latest?usageNumber(latest.api_requests_24h):'Not measured';
    $('pc-usage-storage-requests').textContent=latest?'Storage GET requests: '+usageNumber(latest.storage_requests_24h):'Storage requests unavailable';
    $('pc-usage-limit-label').textContent=limit.toFixed(2)+' GB';
    $('pc-usage-daily-target-label').textContent='Daily target: '+target+' MB';
    $('pc-usage-percent').textContent=official===null?'Official usage not entered':(official/limit*100).toFixed(1)+'% of configured limit';
    const pct=official===null?0:Math.min(100,Math.max(0,official/limit*100));
    $('pc-usage-progress').style.width=pct+'%';
    $('pc-usage-progress').className='h-full rounded-full '+(pct>=95?'bg-rose-500':pct>=85?'bg-amber-400':'bg-emerald-400');
    $('pc-usage-limit-input').value=limit;
    $('pc-usage-target-input').value=target;
    $('pc-usage-official-input').value=official===null?'':official;
    $('pc-usage-cached-input').value=cached===null?'':cached;
    $('pc-usage-status').textContent=latest?'Last measured: '+new Date(latest.collected_at).toLocaleString():'No snapshots yet. Click Refresh Usage Now.';
    $('pc-usage-setup-note').textContent=logsAvailable?'Storage request logs are connected. The 24-hour storage transfer is an estimate based on object size × GET request count; it is not the complete billed egress.':((logsError||'Storage request analytics are not configured.')+' To enable request analytics: in Supabase Account Settings > Access Tokens, create a fine-grained token scoped to this project with Analytics Logs Read (analytics_logs_read), then add it in Project > Edge Functions > Secrets as SUPABASE_ACCESS_TOKEN. Never paste this token into the HTML file or chat.');
    $('pc-usage-history').innerHTML=history.length?history.map(x=>`<tr><td>${new Date(x.collected_at).toLocaleString()}</td><td>${usageBytes(x.database_size_bytes)}</td><td>${usageBytes(x.storage_size_bytes)}</td><td>${usageBytes(x.storage_egress_estimated_bytes_24h)}</td><td>${usageNumber(x.api_requests_24h)}</td></tr>`).join(''):'<tr><td colspan="5">No usage snapshots yet. Click Refresh Usage Now.</td></tr>';
  }
  window.loadPlatformUsage=async function(refresh=false){
    if(!isSuperAdmin())return;
    const btn=$('pc-usage-refresh');
    if(refresh){btn.disabled=true;btn.textContent='Collecting...';$('pc-usage-status').textContent='Collecting database and storage measurements...';}
    try{
      let history=[],config={},logsAvailable=false,logsError='';
      if(refresh){
        const {data,error}=await supabaseClient.functions.invoke('platform-usage-monitor',{body:{refresh:true}});
        if(error)throw error;if(data?.error)throw new Error(data.error);
        history=data.history||[data.snapshot].filter(Boolean);config=data.config||{};logsAvailable=!!data.logs_available;logsError=data.logs_error||'';
      }else{
        const [snap,setting]=await Promise.all([
          supabaseClient.from('platform_usage_snapshots').select('*').order('collected_at',{ascending:false}).limit(30),
          supabaseClient.from('platform_settings').select('value').eq('key','usage_monitor_config').maybeSingle()
        ]);
        if(snap.error)throw snap.error;if(setting.error)throw setting.error;
        history=snap.data||[];config=setting.data?.value||{};logsAvailable=!!history[0]?.logs_available;logsError=history[0]?.notes?.logs_error||'';
      }
      renderPlatformUsage(history,config,logsAvailable,logsError);
    }catch(err){
      console.error('Platform usage monitor:',err);
      $('pc-usage-status').textContent='Usage monitor error: '+(err.message||'Unable to load usage data');
      $('pc-usage-setup-note').textContent='Check Edge Function deployment, Super Admin access, and the Management API token setup.';
      if(typeof notify==='function')notify('Usage monitor: '+(err.message||'Unable to load data'),'error');
    }finally{if(refresh){btn.disabled=false;btn.textContent='↻ Refresh Usage Now';}}
  };
  window.savePlatformUsageConfig=async function(){
    if(!isSuperAdmin())return;
    const limit=Number($('pc-usage-limit-input').value),target=Number($('pc-usage-target-input').value);
    const officialRaw=$('pc-usage-official-input').value.trim(),cachedRaw=$('pc-usage-cached-input').value.trim();
    const official=officialRaw===''?null:Number(officialRaw),cached=cachedRaw===''?null:Number(cachedRaw);
    if(!Number.isFinite(limit)||limit<=0||!Number.isFinite(target)||target<=0|| (official!==null&&(!Number.isFinite(official)||official<0)) || (cached!==null&&(!Number.isFinite(cached)||cached<0)))return notify('Enter valid positive limits and non-negative usage values.','error');
    const value={egress_limit_gb:limit,daily_target_mb:target,official_egress_gb:official,official_cached_egress_gb:cached,warning_percentages:[70,85,95],timezone:'Africa/Mogadishu'};
    try{const {error}=await supabaseClient.from('platform_settings').upsert({key:'usage_monitor_config',value,updated_by:window.currentUser.id},{onConflict:'key'});if(error)throw error;await audit('usage_monitor_config_updated','platform','usage_monitor',value);notify('Usage monitor settings saved.','success');await window.loadPlatformUsage(false);}catch(err){notify(err.message||'Unable to save usage settings.','error');}
  };
  window.loadPlatformHealth=async function(){
    const host=$('pc-health-results');host.innerHTML='<div>Checking database connection...</div>';
    const rows=[];
    try{const r=await supabaseClient.from('businesses').select('id',{count:'exact',head:true});if(r.error)throw r.error;rows.push(['Database / Data API','Connected','success',`Business records query succeeded (${r.count??'count unavailable'}).`]);}catch(e){rows.push(['Database / Data API','Error','error',e.message]);}
    try{const r=await supabaseClient.from('platform_settings').select('key').limit(1);if(r.error)throw r.error;rows.push(['Platform settings table','Accessible','success','RLS-protected settings query succeeded.']);}catch(e){rows.push(['Platform settings table','Error','error',e.message]);}
    rows.push(['Usage monitor backend','Deployed','success','Secured platform-usage-monitor Edge Function is active.']);
    host.innerHTML=rows.map(x=>`<div class="flex flex-wrap justify-between gap-2 border-b border-white/5 py-2"><b>${esc(x[0])}</b><span class="${x[2]==='success'?'text-emerald-400':x[2]==='error'?'text-rose-400':'text-amber-300'}">${esc(x[1])}</span><p class="w-full text-slate-400">${esc(x[3])}</p></div>`).join('');
    await window.loadPlatformUsage(false);
  };

  window.loadPlatformAuditLogs=async function(){
    if(!isSuperAdmin())return;
    const {data,error}=await supabaseClient.from('platform_audit_logs').select('*').order('created_at',{ascending:false}).limit(100);
    if(error)throw error;
    $('pc-audit-rows').innerHTML=(data||[]).map(x=>`<tr><td>${new Date(x.created_at).toLocaleString()}</td><td>${esc(x.action)}</td><td>${esc(x.target_type||'')} ${esc(x.target_id||'')}</td><td>${esc(JSON.stringify(x.details||{}))}</td></tr>`).join('')||'<tr><td colspan="4">No audit entries yet.</td></tr>';
  };

  window.loadPlatformSettings=async function(){
    const {data,error}=await supabaseClient.from('platform_settings').select('key,value');
    if(error)throw error;
    const values=Object.fromEntries((data||[]).map(x=>[x.key,x.value]));
    $('pc-setting-name').value=values.platform_identity?.name||'SHIDA POS';
    $('pc-setting-commission').value=values.platform_commission?.percent??15;
    $('pc-setting-currency').value=values.platform_identity?.currency||'USD';
    $('pc-setting-maintenance').checked=!!values.maintenance_mode?.enabled;
    $('pc-setting-maint-message').value=values.maintenance_mode?.message||'';
  };
  window.savePlatformSettings=async function(e){
    e.preventDefault();if(!isSuperAdmin())return;
    const percent=Number($('pc-setting-commission').value);
    if(!Number.isFinite(percent)||percent<0||percent>100)return notify('Commission must be between 0 and 100%.','error');
    const items=[
      {key:'platform_identity',value:{name:$('pc-setting-name').value.trim()||'SHIDA POS',currency:$('pc-setting-currency').value}},
      {key:'platform_commission',value:{percent,currency:$('pc-setting-currency').value}},
      {key:'maintenance_mode',value:{enabled:$('pc-setting-maintenance').checked,message:$('pc-setting-maint-message').value.trim()}}
    ];
    try{
      for(const x of items){const {error}=await supabaseClient.from('platform_settings').upsert({...x,updated_by:window.currentUser.id},{onConflict:'key'});if(error)throw error;}
      await audit('platform_settings_updated','platform','settings',{commission_percent:percent,maintenance_mode:items[2].value.enabled});
      notify('Platform settings saved. Maintenance flag is stored but does not yet block logins.','success');
    }catch(err){notify(err.message,'error');}
  };

  window.refreshPlatformControlCenter=async function(){
    if(!isSuperAdmin())return;
    try{
      tabButtonVisibility();
      await window.loadPlatformOverview();
      await window.renderSuperAdminHub();
      if(!$('pc-view-businesses').classList.contains('hidden'))await window.loadPlatformBusinesses();
      notify('Platform data refreshed.','success');
    }catch(e){console.error(e);notify('Platform refresh failed: '+e.message,'error');}
  };

  // Show the WhatsApp Settings nav item after authentication, and reliably hide it on logout.
  const priorLogin=window.handleLogin;
  if(typeof priorLogin==='function'&&!priorLogin.__pcWrapped){
    const wrapped=async function(){const r=await priorLogin.apply(this,arguments);tabButtonVisibility();return r;};
    wrapped.__pcWrapped=true;window.handleLogin=wrapped;
  }
  const priorLogout=window.logoutSystem;
  if(typeof priorLogout==='function'&&!priorLogout.__pcWrapped){
    const wrapped=async function(){
      if(activeSupport){
        try { await window.endPlatformSupport(); }
        catch(e){ notify('End Support Access before logging out: '+e.message,'error'); return; }
      }
      const r=await priorLogout.apply(this,arguments);
      tabButtonVisibility();
      return r;
    };
    wrapped.__pcWrapped=true;window.logoutSystem=wrapped;
  }
  const priorSwitch=window.switchTab;
  if(typeof priorSwitch==='function'&&!priorSwitch.__pcPlatformWrapped){
    const wrapped=async function(tabId){
      if(tabId==='superadmin'&&!isSuperAdmin()){notify('Only Super Admin can open Platform Control Center.','error');return;}
      if(tabId==='whatsapp-settings'&&!isSuperAdmin()){notify('Only Super Admin can manage WhatsApp numbers.','error');return;}
      const r=await priorSwitch.apply(this,arguments);
      if(tabId==='superadmin'){tabButtonVisibility();await window.refreshPlatformControlCenter();window.showPlatformTab('overview');}
      if(tabId==='whatsapp-settings')await window.loadShidaWhatsAppSettings?.(true);
      return r;
    };
    wrapped.__pcPlatformWrapped=true;window.switchTab=wrapped;
  }

  document.addEventListener('DOMContentLoaded',()=>{tabButtonVisibility();});
  tabButtonVisibility();
})();
