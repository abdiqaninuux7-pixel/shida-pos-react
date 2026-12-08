// Shared modal overlay: Escape / backdrop click closes, body scroll locked while open.
import { useEffect } from 'react';

export default function Modal({ id, onClose, children, z = 'z-50', className = 'bg-dark-900 border border-white/10 text-white max-w-lg w-full rounded-3xl p-6 shadow-2xl relative space-y-4 animate-fade max-h-[92vh] overflow-y-auto' }) {
  useEffect(() => {
    document.body.classList.add('overflow-hidden');
    const onKey = (e) => { if (e.key === 'Escape') onClose?.(); };
    window.addEventListener('keydown', onKey);
    return () => { document.body.classList.remove('overflow-hidden'); window.removeEventListener('keydown', onKey); };
  }, [onClose]);
  return (
    <div id={id} className={`fixed inset-0 ${z} bg-black/85 backdrop-blur-sm flex items-center justify-center p-4`} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose?.(); }}>
      <div className={className}>{children}</div>
    </div>
  );
}

export function ModalHeader({ title, subtitle, onClose }) {
  return (
    <div className="flex items-center justify-between pb-3 border-b border-white/10">
      <div><h3 className="font-extrabold text-base text-gold-400">{title}</h3>{subtitle && <p className="text-[10px] text-slate-400">{subtitle}</p>}</div>
      {onClose && <button type="button" onClick={onClose} className="text-slate-400 hover:text-white cursor-pointer"><i className="fa-solid fa-xmark text-lg"></i></button>}
    </div>
  );
}

export function ConfirmModal({ title, message, confirmLabel = 'Confirm', danger = true, busy, onClose, onConfirm }) {
  return (
    <Modal onClose={busy ? undefined : onClose} z="z-[60]" className="bg-dark-900 border border-white/10 text-white max-w-sm w-full rounded-3xl p-6 shadow-2xl animate-fade space-y-4 text-center">
      <div className={`w-14 h-14 mx-auto rounded-2xl flex items-center justify-center text-2xl ${danger ? 'bg-rose-500/15 text-rose-400' : 'bg-gold-500/15 text-gold-400'}`}><i className={`fa-solid ${danger ? 'fa-triangle-exclamation' : 'fa-circle-question'}`}></i></div>
      <div><h3 className="font-extrabold text-base">{title}</h3><div className="text-[11px] text-slate-400 mt-1">{message}</div></div>
      <div className="flex gap-2">
        <button type="button" onClick={onClose} disabled={busy} className="flex-1 bg-white/5 hover:bg-white/10 font-bold py-2.5 rounded-xl text-xs">Cancel</button>
        <button type="button" onClick={onConfirm} disabled={busy} className={`flex-1 font-bold py-2.5 rounded-xl text-xs disabled:opacity-60 ${danger ? 'bg-rose-600 hover:bg-rose-700' : 'gold-gradient text-black'}`}>{busy ? <i className="fa-solid fa-spinner fa-spin"></i> : confirmLabel}</button>
      </div>
    </Modal>
  );
}
