// Sales history helpers (sales + items + returns), ported from legacy 11-device-cache-and-history-limits.js.
import { supabase, must } from './supabase';

export const SALE_COLS = 'id,business_id,branch_id,invoice_number,customer_name,customer_phone,phone,total,discount,method,date,currency,exchange_rate_to_usd,total_usd,shift_type,shift_employee_id,shift_employee_name,shift_opened_at,created_at';

async function inBatches(ids, fn) {
  const out = [];
  for (let i = 0; i < ids.length; i += 100) out.push(...(must(await fn(ids.slice(i, i + 100))) || []));
  return out;
}

export function mapSale(s, items = []) {
  return {
    id: s.id, invoiceNumber: s.invoice_number || s.id, customerName: s.customer_name || 'Walk-in', phone: s.phone || s.customer_phone || '-',
    total: Number(s.total || 0), currency: s.currency || 'USD', exchangeRateToUsd: Number(s.exchange_rate_to_usd || 1),
    totalUsd: Number(s.total_usd ?? Number(s.total || 0) * Number(s.exchange_rate_to_usd || 1)), discount: Number(s.discount || 0),
    method: s.method || 'Cash', date: s.date || (s.created_at ? new Date(s.created_at).toLocaleString() : '-'),
    items, shiftType: s.shift_type || 'Daily', shiftEmployeeName: s.shift_employee_name || 'Staff', soldByName: s.shift_employee_name || '-',
    shiftOpenedAt: s.shift_opened_at || null, branch_id: s.branch_id, createdAt: s.created_at ? new Date(s.created_at).getTime() : 0,
  };
}

export async function fetchReturns(saleIds) {
  if (!saleIds.length) return [];
  const rows = await inBatches(saleIds, (b) => supabase.from('sale_returns').select('id,sale_id,reason,total,total_amount,returned_at').in('sale_id', b).order('returned_at', { ascending: false }));
  const items = rows.length ? await inBatches(rows.map((r) => r.id), (b) => supabase.from('sale_return_items').select('return_id,product_id,product_name,qty,quantity,price,unit_price,variant_id,variant_name').in('return_id', b)) : [];
  const byReturn = {};
  items.forEach((i) => (byReturn[i.return_id] ||= []).push({ id: String(i.product_id), name: i.product_name || 'Product', qty: Number(i.qty ?? i.quantity ?? 1), price: Number(i.price ?? i.unit_price ?? 0), variantId: i.variant_id || null, variantName: i.variant_name || null }));
  return rows.map((r) => ({ id: r.id, saleId: r.sale_id, reason: r.reason, total: Number(r.total ?? r.total_amount ?? 0), returnedAt: r.returned_at, items: byReturn[r.id] || [] }));
}

// Takes raw sale rows, returns { sales, returns } with items attached.
export async function hydrateSales(rows) {
  const ids = rows.map((s) => s.id);
  const [items, returns] = await Promise.all([
    inBatches(ids, (b) => supabase.from('sale_items').select('sale_id,product_id,name,product_name,qty,quantity,price,unit_price,cost_price,unit_cost,variant_id,variant_name').in('sale_id', b)),
    fetchReturns(ids),
  ]);
  const byId = {};
  items.forEach((i) => (byId[i.sale_id] ||= []).push({ id: String(i.product_id), name: i.name || i.product_name || 'Product', qty: Number(i.qty ?? i.quantity ?? 1), price: Number(i.price ?? i.unit_price ?? 0), costPrice: Number(i.cost_price ?? i.unit_cost ?? 0), variantId: i.variant_id || null, variantName: i.variant_name || null }));
  return { sales: rows.map((s) => mapSale(s, byId[s.id] || [])), returns };
}

export const returnedTotal = (returns, saleId) => returns.filter((r) => String(r.saleId) === String(saleId)).reduce((n, r) => n + r.total, 0);
