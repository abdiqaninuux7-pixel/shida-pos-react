/* SHIDA legacy runtime: shida-multi-business-runtime (original line 10374). */
(function(){
  'use strict';
  const el=id=>document.getElementById(id);
  const client=()=>window.supabaseClient||supabaseClient;
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const toast=(m,t='info')=>(window.showToast||window.showToastMessage||console.log)(m,t);
  const isSA=()=>window.currentUser?.role==='SuperAdmin'&&!!window.currentUser?.id;
  const modules={
    dashboard:['view'],pos:['view','create','edit','delete'],sales:['view','create','edit','delete'],
    inventory:['view','create','edit','delete'],purchases:['view','create','edit','delete'],
    customers:['view','create','edit','delete'],debts:['view','create','edit','delete'],
    expenses:['view','create','edit','delete'],shifts:['view','create','edit','delete'],
    reports:['view'],transfers:['view','create','edit','delete'],settings:['view','edit'],users:['view']
  };
  const moduleLabels={dashboard:'Dashboard',pos:'POS / Sales Screen',sales:'Sales & Sales History',inventory:'Inventory & Products',purchases:'Purchases & Suppliers',customers:'Customers',debts:'Debts & Payments',expenses:'Expenses',shifts:'Cash Shifts',reports:'Reports',transfers:'Stock Transfers',settings:'Business Settings',users:'View Users'};
  function permissionGrid(){
    const host=el('pc-new-user-permission-grid'); if(!host)return;
    host.innerHTML=Object.entries(modules).map(([mod,acts])=>`<div class="rounded-lg border border-white/10 p-2"><div class="text-xs font-bold mb-2">${moduleLabels[mod]}</div><div class="flex flex-wrap gap-x-3 gap-y-1">${acts.map(a=>`<label class="inline-flex items-center gap-1 text-[10px]"><input type="checkbox" data-permission-module="${mod}" data-permission-action="${a}" checked> ${a}</label>`).join('')}</div></div>`).join('');
  }
  async function getBusinessBranches(){
    const c=client();
    const [b,br]=await Promise.all([c.from('businesses').select('id,name').order('name'),c.from('branches').select('id,business_id,name,code,is_active,base_currency,allowed_currencies').order('name')]);
    if(b.error)throw b.error;if(br.error)throw br.error;return {businesses:b.data||[],branches:br.data||[]};
  }
  function selectedCurrencies(id,fallback){
    const node=el(id);const vals=node?[...node.selectedOptions].map(o=>o.value):[];
    if(fallback&&!vals.includes(fallback))vals.push(fallback);
    return vals.length?vals:[fallback||'USD'];
  }
  async function populateDirectory(){
    if(!isSA())return;
    const {businesses,branches}=await getBusinessBranches();
    const opts=businesses.map(b=>`<option value="${esc(b.id)}">${esc(b.name)}</option>`).join('')||'<option value="">No businesses</option>';
    ['pc-new-branch-business','pc-new-user-business'].forEach(id=>{const n=el(id);if(n){const old=n.value;n.innerHTML=opts;if(businesses.some(b=>b.id===old))n.value=old;}});
    const host=el('pc-branch-directory');
    if(host)host.innerHTML=businesses.map(b=>{
      const list=branches.filter(x=>x.business_id===b.id);
      return `<div class="rounded-xl border border-white/10 p-3"><div class="font-bold text-xs mb-2">${esc(b.name)} <span class="text-slate-500">(${list.length})</span></div>${list.map(x=>`<div class="flex items-center justify-between gap-2 border-t border-white/5 py-2"><div class="min-w-0"><div class="text-xs font-semibold">${esc(x.name)}</div><div class="text-[10px] text-slate-500">${esc(x.code||'')} · ${esc(x.base_currency||'USD')}</div></div><button type="button" class="pc-btn" onclick="window.togglePlatformBranch('${x.id}',${x.is_active===false?'true':'false'})">${x.is_active===false?'Activate':'Suspend'}</button></div>`).join('')||'<div class="text-[10px] text-slate-500">No branches.</div>'}</div>`;
    }).join('')||'<div class="text-xs text-slate-400">No businesses yet.</div>';
    await populateUserBranches();
  }
  async function populateUserBranches(){
    const businessId=el('pc-new-user-business')?.value;const host=el('pc-new-user-branches');if(!host)return;
    if(!businessId){host.innerHTML='<span class="text-slate-400">Choose a business first.</span>';return;}
    const {data,error}=await client().from('branches').select('id,name,code,is_active').eq('business_id',businessId).eq('is_active',true).order('name');
    if(error)throw error;
    host.innerHTML=(data||[]).map((b,i)=>`<label class="flex items-center gap-2 rounded-lg border border-white/10 p-2"><input type="checkbox" data-user-branch="${b.id}" ${i===0?'checked':''}> <span>${esc(b.name)} <small class="text-slate-500">${esc(b.code||'')}</small></span></label>`).join('')||'<span class="text-rose-300">This business has no active branches.</span>';
  }
  async function createBusiness(e){
    e.preventDefault();if(!isSA())return;
    const name=el('pc-new-business-name').value.trim(),base=el('pc-new-business-base-currency').value,branch=el('pc-new-business-main-branch').value.trim(),currency=el('pc-new-business-branch-currency').value,rate=Number(el('pc-new-business-rate').value);
    try{
      const {data,error}=await client().rpc('platform_create_business',{p_name:name,p_base_currency:base,p_initial_branch_name:branch,p_branch_currency:currency,p_allowed_currencies:selectedCurrencies('pc-new-business-currencies',currency),p_exchange_rate:rate});
      if(error)throw error;
      el('pc-create-business-form').reset();el('pc-new-business-rate').value='11600';
      toast('Business iyo initial branch waa la abuuray.','success');
      await populateDirectory();await window.refreshPlatformControlCenter();await window.loadPlatformBusinesses();
    }catch(err){console.error(err);toast('Business creation failed: '+err.message,'error');}
  }
  async function createBranch(e){
    e.preventDefault();if(!isSA())return;
    const businessId=el('pc-new-branch-business').value,name=el('pc-new-branch-name').value.trim(),currency=el('pc-new-branch-currency').value;
    try{
      const {data,error}=await client().rpc('platform_create_branch',{p_business_id:businessId,p_name:name,p_code:el('pc-new-branch-code').value.trim()||null,p_address:el('pc-new-branch-address').value.trim()||null,p_phone:el('pc-new-branch-phone').value.trim()||null,p_base_currency:currency,p_allowed_currencies:selectedCurrencies('pc-new-branch-currencies',currency),p_usd_to_slsh_rate:Number(el('pc-new-branch-rate').value||11600),p_gbp_to_usd_rate:Number(el('pc-new-branch-gbp-rate').value||1.3366)});
      if(error)throw error;el('pc-create-branch-form').reset();el('pc-new-branch-rate').value='11600';el('pc-new-branch-gbp-rate').value='1.3366';
      toast('Branch cusub waa la abuuray.','success');await populateDirectory();await window.refreshPlatformControlCenter();await window.loadPlatformBusinesses();
    }catch(err){console.error(err);toast('Branch creation failed: '+err.message,'error');}
  }
  window.togglePlatformBranch=async function(id,active){
    if(!isSA())return;
    try{const {error}=await client().from('branches').update({is_active:active}).eq('id',id);if(error)throw error;toast(active?'Branch activated.':'Branch suspended.','success');await populateDirectory();await window.refreshPlatformControlCenter();}
    catch(err){toast('Branch update failed: '+err.message,'error');}
  };
  function collectPermissions(){
    if(el('pc-new-user-all-permissions')?.checked)return {all:true};
    const out={};document.querySelectorAll('#pc-new-user-permission-grid input[data-permission-module]:checked').forEach(n=>{out[n.dataset.permissionModule]??={};out[n.dataset.permissionModule][n.dataset.permissionAction]=true;});return out;
  }
  async function createUser(e){
    e.preventDefault();if(!isSA())return;
    const branchIds=[...document.querySelectorAll('[data-user-branch]:checked')].map(n=>n.dataset.userBranch);
    if(!branchIds.length)return toast('Dooro ugu yaraan hal branch.','error');
    const payload={full_name:el('pc-new-user-name').value.trim(),email:el('pc-new-user-email').value.trim(),business_id:el('pc-new-user-business').value,role:el('pc-new-user-role').value,branch_ids:branchIds,permissions:collectPermissions()};
    try{
      const {data,error}=await client().functions.invoke('platform-user-admin',{body:payload});if(error)throw error;if(data?.error)throw new Error(data.error);
      toast('Invitation waa la diray: '+payload.email,'success');el('pc-create-user-form').reset();el('pc-new-user-all-permissions').checked=true;el('pc-new-user-permission-grid').classList.add('hidden');permissionGrid();await populateDirectory();await window.loadPlatformUsers();await window.refreshPlatformControlCenter();
    }catch(err){console.error(err);toast('User creation failed: '+(err.message||'Unknown error'),'error');}
  }
  const oldLoadBusinesses=window.loadPlatformBusinesses;
  window.loadPlatformBusinesses=async function(){if(oldLoadBusinesses)await oldLoadBusinesses();await populateDirectory();};
  const oldLoadUsers=window.loadPlatformUsers;
  window.loadPlatformUsers=async function(){if(oldLoadUsers)await oldLoadUsers();await populateDirectory();};
  document.addEventListener('DOMContentLoaded',()=>{
    permissionGrid();
    el('pc-create-business-form')?.addEventListener('submit',createBusiness);
    el('pc-create-branch-form')?.addEventListener('submit',createBranch);
    el('pc-create-user-form')?.addEventListener('submit',createUser);
    el('pc-new-user-business')?.addEventListener('change',()=>populateUserBranches().catch(e=>toast(e.message,'error')));
    el('pc-new-user-all-permissions')?.addEventListener('change',e=>el('pc-new-user-permission-grid')?.classList.toggle('hidden',e.target.checked));
    el('pc-new-business-branch-currency')?.addEventListener('change',e=>{const n=el('pc-new-business-currencies');if(n){[...n.options].forEach(o=>o.selected=o.value===e.target.value||o.selected);}});
    el('pc-new-branch-currency')?.addEventListener('change',e=>{const n=el('pc-new-branch-currencies');if(n){[...n.options].forEach(o=>o.selected=o.value===e.target.value||o.selected);}});
  });
  const oldShow=window.showPlatformTab;
  if(oldShow&&!oldShow.__multiBusinessWrapped){
    const wrapped=function(tab){const r=oldShow.apply(this,arguments);if(tab==='businesses'||tab==='users')populateDirectory().catch(e=>toast('Could not load business directory: '+e.message,'error'));return r;};
    wrapped.__multiBusinessWrapped=true;window.showPlatformTab=wrapped;
  }
})();
