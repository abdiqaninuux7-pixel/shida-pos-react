/* SHIDA legacy runtime: shida-accounting-workspace (original line 11733). */
(()=>{
 const BUSINESS='cdf8cb0b-f37b-4f52-aa01-4187619deed4';
 const $=id=>document.getElementById(id);
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const num=v=>Number(v||0);
 const fmt=(v,c)=>{let n=num(v);return (c==='SLSH'?'SLSH ':'')+n.toLocaleString('en-US',{minimumFractionDigits:c==='SLSH'?0:2,maximumFractionDigits:2})+(c==='GBP'?' GBP':c==='USD'?' USD':'')};
 let state={branch:null,branches:[],view:'overview',accounts:[],journals:[],ledger:[],trial:[],pl:[],bs:[],cash:[]};
 function table(rows,cols,empty='No records found for this branch.'){if(!rows?.length)return `<div class="p-6 text-center acct-muted text-xs">${empty}</div>`;return `<table class="acct-table"><thead><tr>${cols.map(c=>`<th>${c.label}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${cols.map(c=>`<td>${c.render?c.render(r):esc(r[c.key])}</td>`).join('')}</tr>`).join('')}</tbody></table>`;}
 function setStatus(msg,bad=false){$('acct-status').textContent=msg;$('acct-status').style.color=bad?'#fb7185':'';}
 window.showAccountingView=function(view){state.view=view;document.querySelectorAll('.acct-view').forEach(x=>x.classList.add('hidden'));$('acct-view-'+view)?.classList.remove('hidden');document.querySelectorAll('.acct-tab-btn').forEach(b=>b.classList.toggle('active',b.dataset.view===view));};
 async function loadRows(view,branchId){let q=window.supabaseClient.from(view).select('*').eq('business_id',BUSINESS);if(branchId)q=q.eq('branch_id',branchId);return await q;}
 window.loadAccountingWorkspace=async function(){
   if(!window.currentUser?.id||!window.supabaseClient){setStatus('Please sign in to view accounting.',true);return;}
   const user=window.currentUser;if(user.business_id!==BUSINESS){setStatus('Accounting is configured for SHIDA business only.',true);return;}
   setStatus('Loading accounting data…');
   try{
     const admin=['Admin','SuperAdmin','Super Admin'].includes(user.role);
     const br=await window.supabaseClient.from('branches').select('id,name,base_currency,allowed_currencies').eq('business_id',BUSINESS).eq('is_active',true).order('name');if(br.error)throw br.error;
     state.branches=br.data||[];const sel=$('acct-branch');
     const allowed=admin?state.branches:state.branches.filter(b=>b.id===user.branch_id);
     if(!allowed.length)throw new Error('No branch access is available for this account.');
     const previous=sel.value;sel.innerHTML=allowed.map(b=>`<option value="${esc(b.id)}">${esc(b.name)}</option>`).join('');
     sel.value=allowed.some(b=>b.id===previous)?previous:(allowed.find(b=>b.id===user.branch_id)?.id||allowed[0].id);sel.disabled=!admin||allowed.length<2;
     state.branch=allowed.find(b=>b.id===sel.value);const bid=state.branch.id,cur=state.branch.base_currency||'USD';
     $('acct-branch-meta').textContent=`${state.branch.name} · Base currency: ${cur} · Accepted: ${(state.branch.allowed_currencies||[]).join(' / ')}`;
     const names=['accounting_accounts','accounting_journals','accounting_general_ledger','accounting_trial_balance','accounting_profit_and_loss','accounting_balance_sheet','accounting_cash_movements'];
     const results=await Promise.all(names.map(async n=>{let q=window.supabaseClient.from(n).select('*').eq('business_id',BUSINESS);if(n!=='accounting_accounts')q=q.eq('branch_id',bid);if(n==='accounting_journals'||n==='accounting_general_ledger'||n==='accounting_cash_movements')q=q.order(n==='accounting_journals'?'entry_date':n==='accounting_general_ledger'?'entry_date':'entry_date',{ascending:false}).limit(250);return await q;}));
     for(let i=0;i<results.length;i++)if(results[i].error)throw new Error(`${names[i]}: ${results[i].error.message}`);
     [state.accounts,state.journals,state.ledger,state.trial,state.pl,state.bs,state.cash]=results.map(r=>r.data||[]);
     renderAll();setStatus(`Loaded ${state.accounts.length} accounts and ${state.journals.length} journal entries for ${state.branch.name}.`);
   }catch(e){console.error('Accounting workspace load failed',e);setStatus(e.message||'Could not load accounting data.',true);}
 };
 function renderAll(){const c=state.branch?.base_currency||'USD';const debit=state.trial.reduce((a,r)=>a+num(r.debit_base),0),credit=state.trial.reduce((a,r)=>a+num(r.credit_base),0);const revenue=state.pl.reduce((a,r)=>a+num(r.revenue_base),0),expense=state.pl.reduce((a,r)=>a+num(r.expense_base),0);const net=revenue-expense;
 $('acct-kpis').innerHTML=[['Accounts',state.accounts.length,'fa-list-check','accounts'],['Journal Entries',state.journals.length,'fa-book-open','journals'],['Total Debits',fmt(debit,c),'fa-arrow-trend-up','debits'],['Net Profit / (Loss)',fmt(net,c),'fa-chart-line','profit']].map(([l,v,ic,k])=>`<div class="acct-kpi acct-kpi-${k}"><div class="acct-kpi-top"><span>${l}</span><i class="fa-solid ${ic}"></i></div><div class="v">${v}</div><div class="acct-kpi-foot">${k==='profit'?(net>=0?'Current net position':'Current net loss'):k==='debits'?'Branch debit total':'Selected branch overview'}</div></div>`).join('');
 $('acct-setup-summary').innerHTML=`<div class="flex justify-between py-2 border-b border-white/10"><span>Branch</span><b>${esc(state.branch.name)}</b></div><div class="flex justify-between py-2 border-b border-white/10"><span>Base currency</span><b>${esc(c)}</b></div><div class="flex justify-between py-2 border-b border-white/10"><span>Active accounts</span><b>${state.accounts.filter(a=>a.is_active).length}</b></div><div class="flex justify-between py-2"><span>Trial balance difference</span><b class="${Math.abs(debit-credit)<0.01?'text-emerald-400':'text-rose-400'}">${fmt(debit-credit,c)}</b></div>`;
 const journalCols=[{label:'Date',key:'entry_date'},{label:'Entry #',key:'entry_number'},{label:'Description',key:'description'},{label:'Source',key:'source_type'},{label:'Status',render:r=>`<span class="font-bold ${r.status==='posted'?'text-emerald-400':'text-amber-300'}">${esc(r.status)}</span>`},{label:'Debit',render:r=>fmt(r.total_debit_base,c)}];
 $('acct-recent-journals').innerHTML=table(state.journals.slice(0,6),journalCols,'No journal entries yet.');$('acct-journals-table').innerHTML=table(state.journals,journalCols,'No journal entries have been recorded for this branch.');
 $('acct-coa-table').innerHTML=table(state.accounts.sort((a,b)=>String(a.account_code).localeCompare(String(b.account_code))),[{label:'Code',key:'account_code'},{label:'Account Name',key:'account_name'},{label:'Type',key:'account_type'},{label:'Normal Balance',key:'normal_balance'},{label:'System',render:r=>r.is_system?'Yes':'No'},{label:'Status',render:r=>r.is_active?'Active':'Inactive'}]);
 $('acct-ledger-table').innerHTML=table(state.ledger,[{label:'Date',key:'entry_date'},{label:'Entry #',key:'entry_number'},{label:'Account',render:r=>`${esc(r.account_code)} · ${esc(r.account_name)}`},{label:'Description',render:r=>esc(r.line_description||r.journal_description)},{label:'Currency',key:'currency'},{label:'Debit',render:r=>fmt(r.debit_base,c)},{label:'Credit',render:r=>fmt(r.credit_base,c)},{label:'Status',key:'status'}]);
 $('acct-trial-table').innerHTML=table(state.trial,[{label:'Code',key:'account_code'},{label:'Account',key:'account_name'},{label:'Type',key:'account_type'},{label:'Debit',render:r=>fmt(r.debit_base,c)},{label:'Credit',render:r=>fmt(r.credit_base,c)},{label:'Net Balance',render:r=>fmt(r.net_balance_base,c)}]);
 $('acct-pl-table').innerHTML=table(state.pl,[{label:'Code',key:'account_code'},{label:'Account',key:'account_name'},{label:'Type',key:'account_type'},{label:'Revenue',render:r=>fmt(r.revenue_base,c)},{label:'Expense',render:r=>fmt(r.expense_base,c)},{label:'Net',render:r=>fmt(r.net_balance_base,c)}]);
 $('acct-bs-table').innerHTML=table(state.bs,[{label:'Code',key:'account_code'},{label:'Account',key:'account_name'},{label:'Type',key:'account_type'},{label:'Debit',render:r=>fmt(r.debit_base,c)},{label:'Credit',render:r=>fmt(r.credit_base,c)},{label:'Balance',render:r=>fmt(r.net_balance_base,c)}]);
 $('acct-cash-table').innerHTML=table(state.cash,[{label:'Date',key:'entry_date'},{label:'Entry #',key:'entry_number'},{label:'Account',render:r=>`${esc(r.account_code)} · ${esc(r.account_name)}`},{label:'Description',key:'journal_description'},{label:'Currency',key:'currency'},{label:'Inflow',render:r=>fmt(r.credit_base,c)},{label:'Outflow',render:r=>fmt(r.debit_base,c)},{label:'Group',key:'cash_account_group'}]);
 }
 const prior=window.switchTab;if(typeof prior==='function'&&!prior.__accountingWrapped){const wrapped=async function(tab){const result=await prior.apply(this,arguments);if(tab==='accounting'){window.showAccountingView('overview');await window.loadAccountingWorkspace();}return result;};wrapped.__accountingWrapped=true;window.switchTab=wrapped;}
})();
