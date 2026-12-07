/* SHIDA legacy runtime: shida-button-icon-enhancer (original line 6714). */
(function(){
  const rules = [
    [/^add new$/i, 'fa-plus'],
    [/^filter$/i, 'fa-filter'],
    [/^reset$/i, 'fa-rotate-left'],
    [/^record opening stock/i, 'fa-box-open'],
    [/^show all products$/i, 'fa-boxes-stacked'],
    [/^manage categories$/i, 'fa-tags'],
    [/^new purchase$/i, 'fa-cart-plus'],
    [/^refresh$/i, 'fa-rotate'],
    [/^clear$/i, 'fa-trash-can'],
    [/^save/i, 'fa-floppy-disk'],
    [/^cancel$/i, 'fa-xmark'],
    [/^close$/i, 'fa-xmark'],
    [/^search$/i, 'fa-magnifying-glass'],
    [/^export/i, 'fa-file-export'],
    [/^print/i, 'fa-print'],
    [/^download/i, 'fa-download'],
    [/^edit/i, 'fa-pen-to-square'],
    [/^delete/i, 'fa-trash-can'],
    [/^view/i, 'fa-eye'],
    [/^update/i, 'fa-arrows-rotate'],
    [/^add /i, 'fa-plus'],
    [/^apply$/i, 'fa-check'],
    [/^back$/i, 'fa-arrow-left'],
    [/^next$/i, 'fa-arrow-right']
  ];
  function enhance(){
    document.querySelectorAll('button').forEach(btn => {
      if (btn.querySelector('i,svg') || btn.classList.contains('sidebar-nav-btn')) return;
      const label = (btn.innerText || btn.getAttribute('aria-label') || btn.title || '').trim().replace(/\s+/g,' ');
      if (!label) return;
      const match = rules.find(([rx]) => rx.test(label));
      if (!match) return;
      const icon = document.createElement('i');
      icon.className = 'fa-solid ' + match[1] + ' shida-added-icon';
      icon.setAttribute('aria-hidden','true');
      btn.insertBefore(icon, btn.firstChild);
      btn.classList.add('shida-icon-added');
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', enhance);
  else enhance();
  const observer = new MutationObserver(() => enhance());
  observer.observe(document.documentElement, {childList:true,subtree:true});
})();
