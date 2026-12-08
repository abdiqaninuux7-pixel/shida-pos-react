// Print one section of the page (uses the .shida-print-active rules in legacy.css).
export function printSection(elementId) {
  const target = document.getElementById(elementId);
  if (!target) return;
  document.querySelectorAll('.shida-print-active').forEach((el) => el.classList.remove('shida-print-active'));
  let head = target.querySelector(':scope > .shida-print-brand-header');
  if (!head) {
    head = document.createElement('div');
    head.className = 'shida-print-brand-header hidden';
    head.innerHTML = '<div class="shida-print-brand-name">SHIDA <span>POS</span></div><div class="shida-print-brand-sub">FASHION • BEAUTY • LIFESTYLE</div><div class="shida-print-brand-rule"></div>';
    target.insertBefore(head, target.firstChild);
  }
  head.classList.remove('hidden');
  target.classList.add('shida-print-active');
  const cleanup = () => { target.classList.remove('shida-print-active'); head.classList.add('hidden'); window.removeEventListener('afterprint', cleanup); };
  window.addEventListener('afterprint', cleanup);
  window.print();
  setTimeout(cleanup, 1800);
}
