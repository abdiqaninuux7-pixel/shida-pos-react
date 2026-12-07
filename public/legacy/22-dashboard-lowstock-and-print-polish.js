/* SHIDA legacy runtime: shida-dashboard-lowstock-and-print-polish (original line 10988). */
(function(){
  'use strict';
  const $=id=>document.getElementById(id);

  window.closeShidaLowStockModal=function(){
    const m=$('shida-low-stock-modal'); if(!m)return;
    m.classList.add('hidden'); m.classList.remove('flex');
  };
  window.openShidaLowStockModal=function(){
    const modal=$('shida-low-stock-modal'),host=$('shida-low-stock-list'),count=$('shida-low-stock-count');
    if(!modal||!host)return;
    const rows=(Array.isArray(window.products)?window.products:[])
      .filter(p=>Number(p.stock??0)<=3)
      .sort((a,b)=>Number(a.stock??0)-Number(b.stock??0));
    if(count)count.textContent=`${rows.length} product${rows.length===1?'':'s'}`;
    host.innerHTML=rows.length?`
      <div class="overflow-x-auto rounded-xl border border-white/10">
        <table class="w-full text-left text-xs">
          <thead class="bg-dark-850 text-slate-400 uppercase"><tr>
            <th class="p-3">Product</th><th class="p-3">Category</th><th class="p-3 text-right">Stock</th><th class="p-3 text-right">Status</th>
          </tr></thead>
          <tbody>${rows.map(p=>`<tr class="border-t border-white/5">
            <td class="p-3 font-bold text-slate-100">${window.escapeShidaHTML?.(p.name||'Unnamed product')||String(p.name||'Unnamed product')}</td>
            <td class="p-3 text-slate-400">${window.escapeShidaHTML?.(p.category||'—')||String(p.category||'—')}</td>
            <td class="p-3 text-right font-black ${Number(p.stock||0)<=0?'text-rose-400':'text-amber-300'}">${Number(p.stock||0)}</td>
            <td class="p-3 text-right"><span class="rounded-lg px-2 py-1 ${Number(p.stock||0)<=0?'bg-rose-500/15 text-rose-300':'bg-amber-500/15 text-amber-300'}">${Number(p.stock||0)<=0?'Out of stock':'Low stock'}</span></td>
          </tr>`).join('')}</tbody>
        </table>
      </div>`:'<div class="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-6 text-center text-sm text-emerald-300"><i class="fa-solid fa-circle-check mr-2"></i>No low-stock products in this branch.</div>';
    modal.classList.remove('hidden');modal.classList.add('flex');
  };

  // Replace only the low-stock click behavior; retain other dashboard KPI navigation.
  const original=window.filterDashboardMetric;
  window.filterDashboardMetric=function(type){
    if(type==='lowstock'){window.openShidaLowStockModal();return;}
    return original?.apply(this,arguments);
  };

  // Consistent printable identity across all section-based reports.
  const basePrint=window.printShidaSection;
  window.printShidaSection=function(elementId){
    const target=$(elementId);if(!target)return basePrint?.apply(this,arguments);
    let head=target.querySelector(':scope > .shida-print-brand-header');
    if(!head){
      head=document.createElement('div');
      head.className='shida-print-brand-header hidden';
      head.innerHTML='<div class="shida-print-brand-name">SHIDA <span>POS</span></div><div class="shida-print-brand-sub">FASHION • BEAUTY • LIFESTYLE</div><div class="shida-print-brand-rule"></div>';
      target.insertBefore(head,target.firstChild);
    }
    head.classList.remove('hidden');
    const after=()=>{head.classList.add('hidden');window.removeEventListener('afterprint',after);};
    window.addEventListener('afterprint',after);
    basePrint?.apply(this,arguments);
    setTimeout(after,1800);
  };

  document.addEventListener('keydown',e=>{if(e.key==='Escape')window.closeShidaLowStockModal();});
  $('shida-low-stock-modal')?.addEventListener('click',e=>{if(e.target===$('shida-low-stock-modal'))window.closeShidaLowStockModal();});
})();
