// Boots the original SHIDA business logic on top of the React-rendered layout.
//
// The React components render the full static markup once. The legacy runtime
// (public/legacy/*.js, in the original order) then finds elements by id, loads
// data from Supabase and updates the DOM exactly like the single-file version.
import { createClient } from '@supabase/supabase-js';
import Chart from 'chart.js/auto';
import manifest from './manifest.json';
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from '../config/supabase';

const LEGACY_EVENTS = ['onclick', 'onchange', 'oninput', 'onkeydown', 'onsubmit', 'onerror'];
let booted = false;

// JSX cannot carry inline string handlers, so the converter stored them as
// data-legacy-on* attributes. Restore them as native inline handlers so the
// original behaviour (e.g. native `change` vs React's per-keystroke onChange)
// is kept exactly.
function attachLegacyHandlers(root = document) {
  const selector = LEGACY_EVENTS.map((e) => `[data-legacy-${e}]`).join(',');
  root.querySelectorAll(selector).forEach((el) => {
    LEGACY_EVENTS.forEach((e) => {
      const code = el.getAttribute(`data-legacy-${e}`);
      if (code === null) return;
      el.setAttribute(e, code);
      el.removeAttribute(`data-legacy-${e}`);
    });
  });
}

function loadClassicScript(src) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.async = false;
    script.onload = resolve;
    script.onerror = () => reject(new Error(`Could not load ${src}`));
    document.body.appendChild(script);
  });
}

function showBootError(message) {
  const box = document.createElement('div');
  box.style.cssText =
    'position:fixed;inset:auto 16px 16px 16px;z-index:99999;padding:14px 16px;border-radius:12px;' +
    'background:#7f1d1d;color:#fff;font:600 13px system-ui;box-shadow:0 10px 30px rgba(0,0,0,.4)';
  box.textContent = message;
  document.body.appendChild(box);
}

export async function bootLegacyRuntime() {
  if (booted) return;
  booted = true;

  const url = SUPABASE_URL;
  const key = SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    showBootError('Supabase lama habeyn: hubi src/config/supabase.js ama faylka .env.');
    return;
  }

  // Globals the legacy runtime expects (previously provided by CDN <script> tags).
  window.supabase = { createClient };
  window.Chart = Chart;
  window.SHIDA_SUPABASE_URL = url;
  window.SHIDA_SUPABASE_PUBLISHABLE_KEY = key;

  attachLegacyHandlers();

  try {
    const base = import.meta.env.BASE_URL;
    for (const file of manifest) {
      await loadClassicScript(`${base}legacy/${file}`);
    }
  } catch (err) {
    console.error(err);
    showBootError(`SHIDA runtime error: ${err.message}`);
    return;
  }

  // The legacy scripts register DOMContentLoaded handlers; the real event has
  // already fired by the time React mounts, so replay it once.
  document.dispatchEvent(new Event('DOMContentLoaded', { bubbles: true }));
}
