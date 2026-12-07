// LoginScreen — converted from <div id="login-modal"> (original line 1333).
// Static markup: legacy SHIDA logic finds these elements by id and updates them.
export default function LoginScreen() {
  return (
    <div id="login-modal" className="fixed inset-0 z-50 flex items-center justify-center p-4 rg-login-overlay">
      <div className="rg-login-shell">
        <section className="rg-login-brand rg-brand-minimal" aria-label="SHIDA POS brand">
          <div className="rg-brand-person-icon shida-logo-emblem shida-logo-trigger" data-shida-logo-trigger="" role="button" tabIndex="0" title="Change SHIDA logo" aria-label="Change SHIDA logo">
            <img data-shida-logo="" alt="SHIDA logo" loading="eager" decoding="async" />
            <i className="fa-solid fa-crown text-3xl" data-shida-logo-fallback="" aria-hidden="true"></i>
          </div>
          <div className="rg-brand-lockup rg-brand-lockup-minimal">
            <div>
              <div className="rg-brand-name">
                SHIDA
              </div>
              <div className="rg-brand-system">
                POS SYSTEM
              </div>
            </div>
          </div>
        </section>
        <section className="rg-login-card" aria-label="Login form">
          <div className="rg-card-orb">
            <i className="fa-solid fa-user"></i>
          </div>
          <div className="rg-welcome">
            {"Welcome "}
            <span>
              Back!
            </span>
          </div>
          <p className="rg-login-subline" id="login-subtitle">
            Sign in to your SHIDA POS account
          </p>
          <div id="login-error-banner" className="hidden rg-login-error" role="alert"></div>
          <form data-legacy-onsubmit="handleLogin(event)" id="login-form-container" className="rg-login-form">
            <label className="rg-field-label" htmlFor="login-email">
              Email Address
            </label>
            {" "}
            <div className="rg-input-wrap">
              <i className="fa-solid fa-user"></i>
              <input type="email" id="login-email" required autoComplete="username" placeholder="Username or Email" />
            </div>
            {" "}
            <label className="rg-field-label" htmlFor="login-pass">
              Password
            </label>
            {" "}
            <div className="rg-input-wrap">
              <i className="fa-solid fa-lock"></i>
              <input type="password" id="login-pass" required autoComplete="current-password" placeholder="Enter your password" />
              <button type="button" className="rg-password-toggle" id="rg-toggle-password" aria-label="Show password" title="Show password">
                <i className="fa-regular fa-eye"></i>
              </button>
            </div>
            {" "}
            <button type="submit" id="login-submit-btn" className="rg-login-submit">
              <i className="fa-solid fa-right-to-bracket"></i>
              <span id="login-btn-text">
                LOGIN SYSTEM
              </span>
            </button>
          </form>
          <div className="rg-login-bottom">
            <span>
              SHIDA POS SYSTEM
            </span>
            <i></i>
          </div>
          <p className="rg-login-motto">
            Built for a Smarter Tomorrow
          </p>
        </section>
      </div>
    </div>
  );
}
