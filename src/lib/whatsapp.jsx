// WhatsApp helpers: per-branch number settings (branch_whatsapp_settings), phone normalising, message composer.
import { createContext, useCallback, useContext, useState } from 'react';
import { supabase, must } from './supabase';
import { useToast } from './toast';
import { useSession } from '../context/SessionContext';
import { formatMoney } from './money';
import Modal from '../components/ui/Modal';

export const dialCode = (branch) => (branch?.code === 'UK' ? '44' : branch?.code === 'HGE' ? '252' : '');

export function normalisePhone(raw, branch) {
  const value = String(raw || '').trim(); if (!value) return '';
  const intl = value.startsWith('+') || value.startsWith('00');
  let d = value.replace(/\D/g, ''); if (d.startsWith('00')) d = d.slice(2); if (!d) return '';
  if (!intl) { const dial = dialCode(branch) || '252'; if (!d.startsWith(dial)) { if (d.startsWith('0')) d = d.slice(1); if (d.length <= 10) d = dial + d; } }
  return /^[1-9][0-9]{7,14}$/.test(d) ? d : '';
}

export const saleMessage = (sale, branchName) => {
  const lines = (sale.items || []).slice(0, 25).map((i) => `• ${i.name}${i.variantName ? ` · ${i.variantName}` : ''} x${Number(i.qty || 1)}`).join('\n');
  const type = sale.method === 'Quotation' ? 'Quotation' : 'Receipt';
  return `Hello ${sale.customerName || 'Customer'},\n\nSHIDA ${type}\nReference: ${sale.invoiceNumber || sale.id}\nDate: ${sale.date || new Date().toLocaleDateString()}\n${lines}\n\nTotal: ${formatMoney(sale.total, sale.currency || 'USD')}\n${sale.method === 'Debt' ? `Outstanding balance: ${formatMoney(sale.total, sale.currency || 'USD')}` : `Payment: ${sale.method || 'Receipt'}`}\n\nThank you for choosing ${branchName}.`;
};
export const debtMessage = (d, branchName) => `Hello ${d.customerName},\n\nThis is a friendly reminder from ${branchName}.\nOutstanding balance: ${formatMoney(d.total, d.currency)} (original ${formatMoney(d.originalTotal, d.currency)}).\n\nThank you.`;
export const customerMessage = (name, branchName) => `Hello ${name || 'there'},\n\nThank you for choosing ${branchName}. Please let us know if you need any assistance.`;

const Ctx = createContext(null);

export function WhatsAppProvider({ children }) {
  const { user, branch } = useSession();
  const toast = useToast();
  const [compose, setCompose] = useState(null);

  // The branch number must be configured and enabled by Super Admin before messages can be sent.
  const open = useCallback(async (phone, message) => {
    const popup = window.open('about:blank', '_blank');
    if (!popup) { toast('Allow pop-ups for SHIDA POS to open WhatsApp.', 'error'); return; }
    try { popup.opener = null; } catch { /* ignore */ }
    try {
      const cfg = must(await supabase.from('branch_whatsapp_settings').select('phone_e164,is_enabled').eq('branch_id', user.branch_id).maybeSingle());
      if (!cfg?.is_enabled || !cfg?.phone_e164) throw new Error(`WhatsApp number for ${branch?.name || 'this branch'} is not configured yet. Contact Super Admin.`);
      const target = normalisePhone(phone, branch);
      if (!target) throw new Error('The destination phone number is missing or invalid.');
      popup.location.href = `https://wa.me/${target}?text=${encodeURIComponent(message || '')}`;
    } catch (e) { try { popup.close(); } catch { /* ignore */ } toast(e.message || 'WhatsApp could not open.', 'error'); }
  }, [user.branch_id, branch, toast]);

  const share = useCallback((phone, message, title = 'Prepare WhatsApp Message') => setCompose({ phone: phone && phone !== '-' ? phone : '', message, title }), []);
  return (
    <Ctx.Provider value={{ share, open, branchName: branch?.name || 'SHIDA' }}>
      {children}
      {compose && (
        <Modal id="shida-wa-compose-modal" onClose={() => setCompose(null)} z="z-[80]" className="w-full max-w-lg rounded-3xl border border-emerald-500/25 bg-dark-900 text-white p-5 shadow-2xl space-y-4">
          <div className="flex items-center gap-3 border-b border-white/10 pb-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-500/10 text-emerald-300"><i className="fa-brands fa-whatsapp text-xl"></i></div><h3 className="font-black text-sm">{compose.title}</h3></div>
          <label className="block text-xs text-slate-400">Phone number<input type="tel" value={compose.phone} onChange={(e) => setCompose((c) => ({ ...c, phone: e.target.value }))} placeholder="63 1234567" className="mt-1 w-full rounded-xl border border-white/10 bg-dark-950 px-3 py-2.5 text-sm text-white" /></label>
          <label className="block text-xs text-slate-400">Message<textarea rows="8" value={compose.message} onChange={(e) => setCompose((c) => ({ ...c, message: e.target.value }))} className="mt-1 w-full rounded-xl border border-white/10 bg-dark-950 p-3 text-xs text-white" /></label>
          <div className="flex justify-end gap-2">
            <button onClick={() => setCompose(null)} className="rounded-xl border border-white/10 px-4 py-2.5 text-xs font-bold">Cancel</button>
            <button onClick={() => { if (!normalisePhone(compose.phone, branch)) { toast('Geli phone number sax ah.', 'error'); return; } const c = compose; setCompose(null); open(c.phone, c.message); }} className="rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-2.5 text-xs font-black"><i className="fa-brands fa-whatsapp mr-1"></i>Open WhatsApp</button>
          </div>
        </Modal>
      )}
    </Ctx.Provider>
  );
}
export const useWhatsApp = () => useContext(Ctx);

export function WhatsAppButton({ onClick, title }) {
  return <button type="button" onClick={(e) => { e.stopPropagation(); onClick(); }} title={title} className="rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-2 py-1 text-[10px] font-bold text-emerald-300"><i className="fa-brands fa-whatsapp"></i></button>;
}
