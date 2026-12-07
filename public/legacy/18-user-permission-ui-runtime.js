/* SHIDA legacy runtime: shida-user-permission-ui-runtime (original line 10483). */
(function(){
  'use strict';
  const $=id=>document.getElementById(id);
  const client=()=>window.supabaseClient||supabaseClient;
  const toast=(m,t='info')=>(window.showToast||window.showToastMessage||console.log)(m,t);
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const navMap={dashboard:'dashboard',pos:'pos',inventory:'inventory',transfers:'transfers',purchases:'purchases',sales:'sales',customers:'customers',debts:'debts',expenses:'expenses',reports:'reports'};
  let permissionRow=null;
  function allowed(module,action='view'){
    if(window.currentUser?.role==='SuperAdmin')return true;
    if(!permissionRow)return true; // legacy users retain their original role-based access
    const p=permissionRow.permissions||{};
    return p.all===true||p[module]?.all===true||p[module]?.[action]===true;
  }
  function applyUi(){
    if(window.currentUser?.role==='SuperAdmin'||!permissionRow)return;
    Object.entries(navMap).forEach(([tab,module])=>{
      const b=$('tab-btn-'+tab);if(!b)return;
      const ok=allowed(module,'view');b.style.display=ok?'':'none';b.classList.toggle('hidden',!ok);
    });
    ['header-add-btn','pos-add-btn','inv-add-btn','manage-categories-btn'].forEach(id=>{
      const n=$(id);if(n&&!allowed('inventory','create'))n.style.display='none';
    });
  }
  window.refreshShidaBranchPermissions=async function(){
    permissionRow=null;
    const u=window.currentUser;const branchId=$('shida-branch-select')?.value||u?.branch_id;
    if(!u?.id||!branchId||u.role==='SuperAdmin'){applyUi();return;}
    const {data:allRows,error}=await client().from('user_branch_permissions').select('business_id,branch_id,permissions').eq('user_id',u.id);
    if(error)throw error;
    const businessRows=(allRows||[]).filter(x=>x.business_id===u.business_id);
    const match=businessRows.find(x=>x.branch_id===branchId);
    permissionRow=match|| (businessRows.length?{permissions:{}}:null);
    window.shidaCurrentBranchPermissions=permissionRow?.permissions||null;applyUi();
  };
  const priorLogin=window.handleLogin;
  if(priorLogin&&!priorLogin.__permissionRefreshWrapped){
    const wrapped=async function(){const r=await priorLogin.apply(this,arguments);if(window.currentUser?.id){try{await window.refreshShidaBranchPermissions();}catch(e){console.error(e);toast('Could not load user permissions: '+e.message,'error');}}return r;};
    wrapped.__permissionRefreshWrapped=true;window.handleLogin=wrapped;
  }
  const priorSwitch=window.switchTab;
  if(priorSwitch&&!priorSwitch.__permissionGuardWrapped){
    const wrapped=function(tab){const module=navMap[tab];if(module&&!allowed(module,'view')){toast('Access denied: this module is not assigned to your account.','error');return;}return priorSwitch.apply(this,arguments);};
    wrapped.__permissionGuardWrapped=true;window.switchTab=wrapped;
  }
  document.addEventListener('DOMContentLoaded',()=>{
    $('shida-branch-select')?.addEventListener('change',()=>window.refreshShidaBranchPermissions().catch(e=>toast(e.message,'error')));
  });
  window.loadPlatformUsers=async function(){
    if(window.currentUser?.role!=='SuperAdmin')return;
    const c=client();
    const [u,b,br,perms]=await Promise.all([
      c.from('profiles').select('id,email,full_name,role,business_id,branch_id,is_platform_admin').order('created_at',{ascending:false}),
      c.from('businesses').select('id,name'),
      c.from('branches').select('id,business_id,name'),
      c.from('user_branch_permissions').select('user_id,branch_id,permissions')
    ]);
    for(const x of [u,b,br,perms])if(x.error)throw x.error;
    const businesses=b.data||[],branches=br.data||[],rows=u.data||[],p=perms.data||[];
    const host=$('pc-user-rows');if(!host)return;
    host.innerHTML=rows.map(x=>{
      const biz=businesses.find(y=>y.id===x.business_id);
      const assigned=p.filter(y=>y.user_id===x.id);
      const branchNames=assigned.length?assigned.map(y=>branches.find(z=>z.id===y.branch_id)?.name||'Unknown').join(', '):(branches.find(y=>y.id===x.branch_id)?.name||'—');
      const access=assigned.some(y=>y.permissions?.all===true)?'All permissions':assigned.length?'Custom permissions':'Legacy role access';
      return `<tr><td>${esc(x.full_name||'—')}</td><td>${esc(x.email||'—')}</td><td>${esc(x.role||'—')}</td><td>${esc(biz?.name||'Platform')}</td><td>${esc(branchNames)}</td><td>${esc(access)}</td></tr>`;
    }).join('')||'<tr><td colspan="6">No users.</td></tr>';
  };
})();
