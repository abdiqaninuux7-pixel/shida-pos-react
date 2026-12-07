import { useState } from 'react';
import { useSession } from '../../context/SessionContext';
import { useToast } from '../../lib/toast';

export default function Login() {
  const { login } = useSession();
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      const u = await login(email, password);
      toast(`Logged in as ${u.role}!`, 'success');
    } catch (err) {
      setError(err.message || 'Login failed.');
      toast(err.message || 'Login failed.', 'error');
    } finally { setBusy(false); }
  }

  return (
    <div id="login-modal" className="fixed inset-0 z-50 flex items-center justify-center p-4 rg-login-overlay">
      <div className="rg-login-shell">
        <section className="rg-login-brand rg-brand-minimal" aria-label="SHIDA POS brand">
          <div className="rg-brand-person-icon shida-logo-emblem">
            <i className="fa-solid fa-crown text-3xl" aria-hidden="true"></i>
          </div>
          <div className="rg-brand-lockup rg-brand-lockup-minimal">
            <div><div className="rg-brand-name">SHIDA</div><div className="rg-brand-system">POS SYSTEM</div></div>
          </div>
        </section>
        <section className="rg-login-card" aria-label="Login form">
          <div className="rg-card-orb"><i className="fa-solid fa-user"></i></div>
          <div className="rg-welcome">Welcome <span>Back!</span></div>
          <p className="rg-login-subline">Sign in to your SHIDA POS account</p>
          {error && <div className="rg-login-error" role="alert">{error}</div>}
          <form onSubmit={submit} className="rg-login-form">
            <label className="rg-field-label" htmlFor="login-email">Email Address</label>
            <div className="rg-input-wrap">
              <i className="fa-solid fa-user"></i>
              <input type="email" id="login-email" required autoComplete="username" placeholder="Username or Email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <label className="rg-field-label" htmlFor="login-pass">Password</label>
            <div className="rg-input-wrap">
              <i className="fa-solid fa-lock"></i>
              <input type={show ? 'text' : 'password'} id="login-pass" required autoComplete="current-password" placeholder="Enter your password" value={password} onChange={(e) => setPassword(e.target.value)} />
              <button type="button" className="rg-password-toggle" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'}>
                <i className={show ? 'fa-regular fa-eye-slash' : 'fa-regular fa-eye'}></i>
              </button>
            </div>
            <button type="submit" className="rg-login-submit" disabled={busy}>
              <i className={busy ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-right-to-bracket'}></i>
              <span>{busy ? 'LOADING...' : 'LOGIN SYSTEM'}</span>
            </button>
          </form>
          <div className="rg-login-bottom"><span>SHIDA POS SYSTEM</span><i></i></div>
          <p className="rg-login-motto">Built for a Smarter Tomorrow</p>
        </section>
      </div>
    </div>
  );
}
