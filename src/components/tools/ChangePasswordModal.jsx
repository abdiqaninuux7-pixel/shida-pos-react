// Change password: re-verifies the current password before updating (same rules as the original).
import { useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useToast } from '../../lib/toast';
import { playBeep } from '../../lib/sound';
import Modal, { ModalHeader } from '../ui/Modal';

function PassInput({ id, label, value, onChange }) {
  const [show, setShow] = useState(false);
  return (
    <label className="block text-xs text-slate-400">{label}
      <div className="mt-1 flex items-center rounded-xl border border-white/10 bg-dark-950"><input id={id} type={show ? 'text' : 'password'} autoComplete="new-password" value={value} onChange={(e) => onChange(e.target.value)} className="flex-1 bg-transparent px-3 py-2.5 text-white outline-none" /><button type="button" onClick={() => setShow((s) => !s)} className="px-3 text-slate-400"><i className={`fa-solid ${show ? 'fa-eye-slash' : 'fa-eye'}`}></i></button></div>
    </label>
  );
}

export default function ChangePasswordModal({ email, onClose }) {
  const toast = useToast();
  const [f, setF] = useState({ old: '', next: '', confirm: '' });
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    if (!f.old || !f.next || !f.confirm) { toast('Fadlan buuxi saddexda meelood.', 'error'); return; }
    if (f.next.length < 6) { toast('Password-ka cusub ugu yaraan 6 xaraf ha ahaado.', 'error'); return; }
    if (f.next !== f.confirm) { toast('Labada password ee cusub isma laha. Fadlan hubi.', 'error'); return; }
    if (f.next === f.old) { toast('Password-ka cusub waa inuu ka duwanaadaa kii hore.', 'error'); return; }
    setBusy(true);
    try {
      const { error: v } = await supabase.auth.signInWithPassword({ email, password: f.old });
      if (v) throw new Error('Password-kii hore waa khalad. Fadlan mar kale hubi.');
      const { error } = await supabase.auth.updateUser({ password: f.next }); if (error) throw error;
      toast('Password-ka si guul leh ayaa loo beddelay!', 'success'); playBeep('success'); onClose();
    } catch (err) { toast(`Password lama beddelin: ${err.message || 'Khalad ayaa dhacay.'}`, 'error'); playBeep('error'); }
    finally { setBusy(false); }
  }
  return (
    <Modal id="change-pass-modal" onClose={busy ? undefined : onClose} className="bg-dark-900 border border-white/10 text-white max-w-sm w-full rounded-3xl p-6 shadow-2xl space-y-4 animate-fade">
      <ModalHeader title="Change Password" subtitle={email} onClose={busy ? undefined : onClose} />
      <form onSubmit={submit} className="space-y-3">
        <PassInput id="current-password" label="Current password" value={f.old} onChange={(v) => setF({ ...f, old: v })} />
        <PassInput id="new-password" label="New password" value={f.next} onChange={(v) => setF({ ...f, next: v })} />
        <PassInput id="confirm-new-password" label="Confirm new password" value={f.confirm} onChange={(v) => setF({ ...f, confirm: v })} />
        <button id="change-password-submit" disabled={busy} className="w-full gold-gradient text-black font-extrabold py-3 rounded-xl text-xs">{busy ? 'Updating...' : 'Update Password'}</button>
      </form>
    </Modal>
  );
}
