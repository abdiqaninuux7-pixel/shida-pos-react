/* SHIDA legacy runtime: shida-sales-history-enhancements (original line 11068). */
(function(){
  'use strict';
  const $=id=>document.getElementById(id);
  const fmt=(n,c)=>window.shidaFormatMoney?window.shidaFormatMoney(n,c):`${c||'USD'} ${Number(n||0).toFixed(2)}`;
  const original=window.renderSalesTable;
  if(typeof original==='function'){
    window.renderSalesTable=function(){
      const result=original.apply(this,arguments);
      const from=$('sales-filter-from')?.value,to=$('sales-filter-to')?.value;
      let rows=Array.isArray(window.sales)?window.sales.slice():[];
      if(from){const f=new Date(from).setHours(0,0,0,0);rows=rows.filter(x=>new Date(x.createdAt||x.created_at||x.date).setHours(0,0,0,0)>=f);}
      if(to){const t=new Date(to).setHours(23,59,59,999);rows=rows.filter(x=>new Date(x.createdAt||x.created_at||x.date).setHours(0,0,0,0)<=t);}
      let itemCount=0,returnCount=0,netUsd=0;
      const returns=Array.isArray(window.saleReturns)?window.saleReturns:[];
      rows.forEach(s=>{
        itemCount+=(s.items||[]).reduce((n,i)=>n+Number(i.qty||1),0);
        const rr=returns.filter(r=>String(r.saleId||r.sale_id)===String(s.id));
        returnCount+=rr.reduce((n,r)=>n+(r.items||[]).reduce((x,i)=>x+Number(i.qty||1),0),0);
        const ret=rr.reduce((n,r)=>n+Number(r.total||0),0),rate=Number(s.exchangeRateToUsd||s.exchange_rate_to_usd||1);
        netUsd+=Math.max(0,Number(s.totalUsd??s.total_usd??(Number(s.total||0)*rate))-ret*rate);
      });
      const primary=window.shidaGetBranchCurrency?.().base_currency||'USD';
      const rate=Math.max(.00000001,window.shidaRateToUSD?.(primary)||1);
      if($('shida-sales-count'))$('shida-sales-count').textContent=String(rows.length);
      if($('shida-sales-items'))$('shida-sales-items').textContent=String(itemCount);
      if($('shida-sales-returns'))$('shida-sales-returns').textContent=String(returnCount);
      if($('shida-sales-net'))$('shida-sales-net').textContent=fmt(netUsd/rate,primary);
      return result;
    };
  }
})();
