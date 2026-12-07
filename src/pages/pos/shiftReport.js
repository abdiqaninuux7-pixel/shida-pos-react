// Shift register report + close, ported from the latest legacy logic (14-multi-currency-branch-completion.js / 02-main.js).
import { supabase, must } from '../../lib/supabase';
import { rateToUSD } from '../../lib/money';

async function inBatches(ids, fn) {
  const out = [];
  for (let i = 0; i < ids.length; i += 100) out.push(...(must(await fn(ids.slice(i, i + 100))) || []));
  return out;
}

export async function loadShiftReport(user, shift) {
  const sales = must(await supabase.from('sales')
    .select('id,total,total_usd,currency,exchange_rate_to_usd,method,created_at')
    .eq('business_id', user.business_id).eq('branch_id', user.branch_id)
    .eq('shift_type', shift.shiftType).eq('shift_opened_at', shift.openedAt)
    .neq('method', 'Quotation').order('created_at', { ascending: true }).limit(5000)) || [];
  if (sales.length >= 5000) throw new Error('This shift contains 5,000 or more sales. Contact support before closing.');
  const ids = sales.map((s) => s.id);
  const [itemRows, paymentRows, returnRows] = ids.length ? await Promise.all([
    inBatches(ids, (b) => supabase.from('sale_items').select('sale_id,name,product_name,qty,quantity,price,unit_price,variant_name').in('sale_id', b)),
    inBatches(ids, (b) => supabase.from('sale_payments').select('sale_id,amount,currency,payment_method,amount_usd,exchange_rate_to_usd').in('sale_id', b)),
    inBatches(ids, (b) => supabase.from('sale_returns').select('id,sale_id,total,total_amount').in('sale_id', b)),
  ]) : [[], [], []];
  const returnItemRows = returnRows.length
    ? await inBatches(returnRows.map((r) => r.id), (b) => supabase.from('sale_return_items').select('return_id,quantity,qty,unit_price,price,product_name,variant_name').in('return_id', b))
    : [];

  const saleRate = new Map(sales.map((s) => [String(s.id), Number(s.exchange_rate_to_usd || 1)]));
  const returnBySale = {};
  returnRows.forEach((r) => { const sid = String(r.sale_id); returnBySale[sid] = (returnBySale[sid] || 0) + Number(r.total ?? r.total_amount ?? 0) * (saleRate.get(sid) || 1); });
  const returnedItems = {};
  returnItemRows.forEach((ri) => {
    const ret = returnRows.find((r) => String(r.id) === String(ri.return_id)); if (!ret) return;
    const key = `${ri.product_name || 'Product'}::${ri.variant_name || ''}`;
    const qty = Number(ri.quantity ?? ri.qty ?? 0); const price = Number(ri.unit_price ?? ri.price ?? 0);
    returnedItems[key] = returnedItems[key] || { qty: 0, totalUsd: 0 };
    returnedItems[key].qty += qty; returnedItems[key].totalUsd += qty * price * (saleRate.get(String(ret.sale_id)) || 1);
  });

  const labelsBySale = {};
  paymentRows.forEach((p) => {
    const m = String(p.payment_method || 'other').toLowerCase().replace(/[_-]+/g, ' ').replace(/\b\w/g, (ch) => ch.toUpperCase());
    (labelsBySale[String(p.sale_id)] ||= new Set()).add(`${m} ${String(p.currency || 'USD').toUpperCase()}`);
  });
  const itemMap = {};
  itemRows.forEach((i) => (itemMap[i.sale_id] ||= []).push({ name: i.name || i.product_name || 'Product', qty: Number(i.qty ?? i.quantity ?? 1), price: Number(i.price ?? i.unit_price ?? 0), variantName: i.variant_name || '' }));

  let grossSalesUsd = 0; let grossDebtUsd = 0; const agg = {};
  sales.forEach((s) => {
    const rate = Number(s.exchange_rate_to_usd || 1); const usd = Number(s.total_usd ?? Number(s.total || 0) * rate);
    grossSalesUsd += usd; if (['Debt', 'Invoice'].includes(s.method)) grossDebtUsd += usd;
    let labels = [...(labelsBySale[String(s.id)] || [])];
    if (!labels.length) labels = [s.method || 'Unspecified'];
    (itemMap[s.id] || []).forEach((i) => {
      const key = `${i.name}::${i.variantName}`;
      agg[key] ||= { key, name: i.name + (i.variantName ? ` · ${i.variantName}` : ''), qty: 0, totalUsd: 0, paymentTypes: new Set() };
      agg[key].qty += i.qty; agg[key].totalUsd += i.qty * i.price * rate;
      labels.forEach((l) => agg[key].paymentTypes.add(l));
    });
  });
  Object.entries(returnedItems).forEach(([key, r]) => { if (agg[key]) { agg[key].qty = Math.max(0, agg[key].qty - r.qty); agg[key].totalUsd = Math.max(0, agg[key].totalUsd - r.totalUsd); } });
  const returnsUsd = Object.values(returnBySale).reduce((n, v) => n + v, 0);
  const payments = {};
  paymentRows.forEach((p) => {
    const c = p.currency || 'USD'; const label = `${String(p.payment_method || 'other').replace(/_/g, ' ').toUpperCase()} ${c}`;
    payments[label] ||= { label, native: 0, currency: c, usd: 0 };
    payments[label].native += Number(p.amount || 0);
    payments[label].usd += Number(p.amount_usd ?? Number(p.amount || 0) * Number(p.exchange_rate_to_usd || 1));
  });
  const grossPaidUsd = Object.values(payments).reduce((n, p) => n + p.usd, 0);
  const debtReturnsUsd = sales.filter((s) => ['Debt', 'Invoice'].includes(s.method))
    .reduce((n, s) => n + Math.min(Number(returnBySale[String(s.id)] || 0), Number(s.total_usd ?? Number(s.total || 0) * Number(s.exchange_rate_to_usd || 1))), 0);

  return {
    salesCount: sales.length,
    totalUsd: Math.max(0, grossSalesUsd - returnsUsd),
    paidUsd: Math.max(0, grossPaidUsd - Math.max(0, returnsUsd - debtReturnsUsd)),
    debtUsd: Math.max(0, grossDebtUsd - debtReturnsUsd),
    returnsUsd,
    payments: Object.values(payments),
    items: Object.values(agg).map((a) => ({ ...a, paymentTypes: [...a.paymentTypes] })).sort((a, b) => b.totalUsd - a.totalUsd),
  };
}

export async function closeShift(user, branch, shift) {
  const report = await loadShiftReport(user, shift);
  const currency = branch?.base_currency || 'USD';
  const rate = Math.max(0.00000001, rateToUSD(branch, currency));
  const summary = {};
  report.items.forEach((i) => { summary[i.name] = { qty: i.qty, totalUsd: Number(i.totalUsd.toFixed(2)), total: Number((i.totalUsd / rate).toFixed(2)) }; });
  must(await supabase.from('closed_shifts').insert([{
    business_id: user.business_id, branch_id: user.branch_id,
    employee_id: user.id, employee_name: user.fullName || user.email,
    opened_by_id: shift.employeeId, opened_by_name: shift.employeeName,
    closed_by_id: user.id, closed_by_name: user.fullName || user.email,
    shift_type: shift.shiftType, sales_count: report.salesCount,
    total_revenue: report.totalUsd, total_revenue_native: Number((report.totalUsd / rate).toFixed(2)),
    currency, exchange_rate_to_usd: rate, items_summary: summary, date: new Date().toLocaleString(),
  }]));
  must(await supabase.from('active_shifts').delete().eq('business_id', user.business_id).eq('branch_id', user.branch_id));
}
