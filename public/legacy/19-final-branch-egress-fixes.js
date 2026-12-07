/* SHIDA legacy runtime: shida-final-branch-egress-fixes (original line 10555). */
(function(){
  'use strict';
  const $ = id => document.getElementById(id);
  const PAGE = 100;
  const esc = value => window.escapeShidaHTML ? window.escapeShidaHTML(value ?? '') : String(value ?? '');

  // Purchases: latest 100 by default, fetch another page only when requested.
  const purchaseBase = window.loadPurchasesModule;
  window.purchasePageOffset = 0;
  window.purchaseHasMore = false;
  window.loadPurchasesModule = async function(options={}){
    try {
      await window.ensurePurchaseBranchContext();
      const u=window.currentUser, bid=window.purchaseBranchId;
      if(!u?.business_id || !bid) throw new Error('Business / branch context is missing.');
      await window.loadPurchaseBranchProducts();
      const offset=options.append ? Number(window.purchasePageOffset||0) : 0;
      const [pr,sr] = await Promise.all([
        supabaseClient.from('purchases').select('*').eq('business_id',u.business_id).eq('branch_id',bid)
          .order('purchase_date',{ascending:false}).order('created_at',{ascending:false}).range(offset,offset+PAGE-1),
        offset===0 ? supabaseClient.from('suppliers').select('*').eq('business_id',u.business_id).eq('branch_id',bid).order('name').limit(200) : Promise.resolve({data:window.purchaseSuppliers||[],error:null})
      ]);
      if(pr.error) throw pr.error; if(sr.error) throw sr.error;
      const rows=pr.data||[];
      window.purchaseData = options.append ? [...(window.purchaseData||[]),...rows] : rows;
      window.purchaseSuppliers=sr.data||[];
      window.purchasePageOffset=offset+rows.length;
      window.purchaseHasMore=rows.length===PAGE;
      window.renderPurchasesTable?.();
    } catch(e){ console.error(e); window.showToast?.(e.message||'Purchases could not load for the selected branch.','error'); }
  };
  const oldRenderPurchases=window.renderPurchasesTable;
  window.renderPurchasesTable=function(){
    oldRenderPurchases?.apply(this,arguments);
    const tb=$('purchases-tbody'); if(!tb)return;
    tb.querySelector('[data-shida-more-purchases]')?.remove();
    if(window.purchaseHasMore){const tr=document.createElement('tr');tr.dataset.shidaMorePurchases='1';tr.innerHTML=`<td colspan="7" class="p-3 text-center"><button type="button" class="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-sm" onclick="window.loadPurchasesModule({append:true})">Load 100 more purchases</button></td>`;tb.appendChild(tr);}
  };

  // Debts: branch-scoped latest 100 with explicit load-more; payment/save refreshes reset page.
  window.debtPageOffset=0; window.debtHasMore=false;
  window.loadDebtsFromSupabase=async function(options={}){
    const u=window.currentUser;if(!u?.business_id||!u?.branch_id)return;
    const offset=options.append?Number(window.debtPageOffset||0):0;
    let q=supabaseClient.from('debts').select('id,business_id,branch_id,sale_id,customer_name,phone,currency,exchange_rate_to_usd,original_amount,original_amount_usd,paid_amount,paid_amount_usd,total,status,date,created_at')
      .eq('business_id',u.business_id).eq('branch_id',u.branch_id).gt('total',0).order('created_at',{ascending:false}).range(offset,offset+PAGE-1);
    const {data,error}=await q;if(error)throw error;const rows=data||[];
    const mapped=rows.map(d=>({id:String(d.id),saleId:d.sale_id,customerName:d.customer_name||'Customer',phone:d.phone||'-',currency:d.currency||'USD',exchangeRateToUsd:Number(d.exchange_rate_to_usd||1),originalAmountUsd:Number(d.original_amount_usd??Number(d.original_amount||0)*Number(d.exchange_rate_to_usd||1)),paidAmountUsd:Number(d.paid_amount_usd||0),total:Number(d.total||0),originalTotal:Number(d.original_amount||d.total||0),paidTotal:Number(d.paid_amount||0),status:d.status||'open',date:d.date||d.created_at}));
    window.debts=options.append?[...(window.debts||[]),...mapped]:mapped;window.debtPageOffset=offset+rows.length;window.debtHasMore=rows.length===PAGE;window.renderDebtsTable?.();
  };
  const oldRenderDebts=window.renderDebtsTable;
  window.renderDebtsTable=function(){oldRenderDebts?.apply(this,arguments);const tb=$('debts-table-body');if(!tb)return;tb.querySelector('[data-shida-more-debts]')?.remove();if(window.debtHasMore){const tr=document.createElement('tr');tr.dataset.shidaMoreDebts='1';tr.innerHTML='<td colspan="7" class="p-3 text-center"><button type="button" class="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-sm" onclick="window.loadDebtsFromSupabase({append:true})">Load 100 more debts</button></td>';tb.appendChild(tr);}};

  // Expenses: same bounded branch pagination. Reports see the latest loaded records, with more available on demand.
  window.expensePageOffset=0; window.expenseHasMore=false;
  window.loadExpensesFromSupabase=async function(options={}){
    const u=window.currentUser;if(!u?.business_id||!u?.branch_id)return;
    const offset=options.append?Number(window.expensePageOffset||0):0;
    const {data,error}=await supabaseClient.from('expenses').select('id,business_id,branch_id,category,description,source,amount,currency,exchange_rate_to_usd,amount_usd,payment_method,expense_date,date,created_at')
      .eq('business_id',u.business_id).eq('branch_id',u.branch_id).order('expense_date',{ascending:false}).order('created_at',{ascending:false}).range(offset,offset+PAGE-1);
    if(error)throw error;const rows=data||[];
    const mapped=rows.map(x=>({id:x.id,desc:x.description||x.category||'Expense',source:x.source||x.payment_method||'Expense',amount:Number(x.amount||0),currency:x.currency||'USD',exchangeRateToUsd:Number(x.exchange_rate_to_usd||1),amountUsd:Number(x.amount_usd??Number(x.amount||0)*Number(x.exchange_rate_to_usd||1)),date:x.expense_date||x.date||x.created_at}));
    window.expenses=options.append?[...(window.expenses||[]),...mapped]:mapped;window.expensePageOffset=offset+rows.length;window.expenseHasMore=rows.length===PAGE;window.renderExpensesTable?.();
  };
  const oldRenderExpenses=window.renderExpensesTable;
  window.renderExpensesTable=function(){oldRenderExpenses?.apply(this,arguments);const tb=$('expenses-table-body');if(!tb)return;tb.querySelector('[data-shida-more-expenses]')?.remove();if(window.expenseHasMore){const tr=document.createElement('tr');tr.dataset.shidaMoreExpenses='1';tr.innerHTML='<td colspan="4" class="p-3 text-center"><button type="button" class="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-sm" onclick="window.loadExpensesFromSupabase({append:true})">Load 100 more expenses</button></td>';tb.appendChild(tr);}};
})();
