/* SHIDA legacy runtime: shida-whatsapp-pdf-message (original line 11436). */
(function(){
  'use strict';
  const safe = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function printableMessage(){
    const title = document.getElementById('shida-wa-compose-title')?.textContent?.trim() || 'SHIDA POS Message';
    const phone = document.getElementById('shida-wa-compose-phone')?.value?.trim() || '';
    const message = document.getElementById('shida-wa-compose-message')?.value || '';
    if(!message.trim()){window.showToast?.('Fariin ma jirto oo PDF laga sameeyo.','error');return;}
    const w = window.open('','_blank','width=850,height=900');
    if(!w){window.showToast?.('Fadlan oggolow pop-ups si PDF loo diyaariyo.','error');return;}
    const lines = safe(message).replace(/\r\n?/g,'\n').replace(/\n/g,'<br>');
    w.document.open();
    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${safe(title)}</title>
      <style>
      @page{size:auto;margin:18mm}
      *{box-sizing:border-box}
      body{font-family:Arial,sans-serif;color:#17263b;margin:0;background:#fff}
      .sheet{max-width:760px;margin:0 auto;padding:8px}
      .brand{display:flex;align-items:center;justify-content:space-between;border-bottom:3px solid #176e70;padding:0 0 16px;margin-bottom:24px}
      .brand strong{font-size:23px;letter-spacing:2px;color:#203b58}
      .brand span{font-size:11px;color:#61758a}
      h1{font-size:18px;margin:0 0 18px;color:#203b58}
      .meta{font-size:12px;color:#61758a;margin-bottom:18px}
      .message{font-size:13px;line-height:1.75;white-space:normal;border:1px solid #d9e1e9;border-radius:10px;padding:20px;background:#f8fafc;overflow-wrap:anywhere}
      footer{margin-top:30px;border-top:1px solid #d9e1e9;padding-top:12px;font-size:10px;color:#8293a5}
      @media print{.sheet{max-width:none}}
      </style></head><body><main class="sheet">
      <div class="brand"><strong>SHIDA</strong><span>POS · Fashion &amp; Lifestyle</span></div>
      <h1>${safe(title)}</h1>
      ${phone?`<div class="meta">Recipient: ${safe(phone)}</div>`:''}
      <div class="message">${lines}</div>
      <footer>Prepared using SHIDA POS · ${safe(new Date().toLocaleString())}</footer>
      </main><script>window.onload=()=>setTimeout(()=>window.print(),250);<\/script>
<style id="shida-light-mode-contrast-final">
/* Contrast repair: override legacy light-theme utility colors that remain too pale. */
body.light-theme,
body.light-theme #app-main,
body.light-theme #app-main main,
body.light-theme .main-content,
body.light-theme .content-area {
  background:#ffffff!important;
  color:#17263b!important;
}

/* Tables: force readable navy headers and alternating neutral rows. */
body.light-theme table thead th,
body.light-theme table thead tr th,
body.light-theme .overflow-x-auto thead th,
body.light-theme .overflow-auto thead th,
body.light-theme [class*="table"] thead th {
  background:#203b58!important;
  color:#ffffff!important;
  border-color:#34516e!important;
  opacity:1!important;
  text-shadow:none!important;
}
body.light-theme table tbody td,
body.light-theme .overflow-x-auto tbody td,
body.light-theme .overflow-auto tbody td {
  color:#24384e!important;
  opacity:1!important;
}
body.light-theme table tbody tr:nth-child(odd) td {background:#ffffff!important}
body.light-theme table tbody tr:nth-child(even) td {background:#eef3f7!important}
body.light-theme table tfoot td {
  background:#e4ebf1!important;color:#203b58!important;border-color:#d0dbe5!important;
}

/* Top bar: prevent pale text and pale controls from disappearing on white. */
body.light-theme header,
body.light-theme header * {text-shadow:none}
body.light-theme header button,
body.light-theme header a,
body.light-theme header select {
  color:#203b58!important;
  border-color:#c7d3df!important;
}
body.light-theme header button i,
body.light-theme header button svg {color:inherit!important}
body.light-theme header input,
body.light-theme header select {
  background:#f1f5f8!important;color:#203b58!important;
}
body.light-theme header input::placeholder {color:#718399!important;opacity:1!important}
body.light-theme header :is(.text-slate-300,.text-slate-400,.text-slate-500,.text-gray-300,.text-gray-400) {
  color:#52677e!important;
}

/* Keep primary teal actions clearly visible. */
body.light-theme button.bg-teal-700,
body.light-theme button.bg-teal-600,
body.light-theme .bg-teal-700,
body.light-theme .bg-teal-600 {
  background:#147b78!important;color:#ffffff!important;border-color:#147b78!important;
}
body.light-theme button.bg-blue-600,
body.light-theme button.bg-blue-500 {color:#ffffff!important}
body.light-theme button.bg-rose-600,
body.light-theme button.bg-red-600 {color:#ffffff!important}

/* User identity card and small labels in the sidebar. */
body.light-theme #app-sidebar .text-slate-400,
body.light-theme #app-sidebar .text-slate-500,
body.light-theme #app-sidebar small,
body.light-theme #app-sidebar .text-xs {
  color:#b9c8d8!important;
}
body.light-theme #app-sidebar .text-white,
body.light-theme #app-sidebar .text-slate-100 {color:#f5f8fc!important}
body.light-theme #app-sidebar button:hover {color:#ffffff!important}

/* Product details, sales history stats, and muted helper text. */
body.light-theme main .text-slate-400,
body.light-theme main .text-slate-500,
body.light-theme main .text-gray-400,
body.light-theme main .text-gray-500 {
  color:#61758a!important;opacity:1!important;
}
body.light-theme main .text-slate-100,
body.light-theme main .text-white,
body.light-theme main .text-gray-100 {
  color:#17263b!important;
}
body.light-theme main .bg-white,
body.light-theme main [class*="bg-white/"] {
  color:#17263b!important;
}

/* Modal headings and form labels must remain readable. */
body.light-theme [role="dialog"] label,
body.light-theme .modal label,
body.light-theme .modal h1,
body.light-theme .modal h2,
body.light-theme .modal h3 {
  color:#203b58!important;
}
body.light-theme [role="dialog"] input,
body.light-theme [role="dialog"] select,
body.light-theme [role="dialog"] textarea {
  background:#ffffff!important;color:#17263b!important;border-color:#bdcbd8!important;
}
</style>





<style id="shida-accounting-styles">
#tab-accounting{--acct-accent:#d7b45b;--acct-panel:#171923;--acct-border:rgba(255,255,255,.09);--acct-text:#f1f3f7;--acct-muted:#9aa4b5;color:var(--acct-text)}
#tab-accounting .acct-hero{position:relative;overflow:hidden;background:radial-gradient(circle at 85% 0%,rgba(215,180,91,.18),transparent 30%),linear-gradient(125deg,#171923 0%,#202331 55%,#171923 100%);border:1px solid rgba(215,180,91,.22);box-shadow:0 18px 48px rgba(0,0,0,.16)}
#tab-accounting .acct-hero-icon{width:58px;height:58px;display:grid;place-items:center;border-radius:18px;background:linear-gradient(145deg,#f1d68c,#b88c35);color:#211b10;font-size:23px;box-shadow:0 8px 24px rgba(215,180,91,.18)}
#tab-accounting .acct-eyebrow{font-size:9px;letter-spacing:.22em;font-weight:900;color:#d9b96b;margin-bottom:4px}#tab-accounting .acct-heading{color:#f4d98f;letter-spacing:-.035em}#tab-accounting .acct-subtitle{color:#aeb7c7}
#tab-accounting .acct-toolbar{background:rgba(5,8,15,.28);border:1px solid rgba(255,255,255,.08);padding:6px;border-radius:15px}
#tab-accounting .acct-select-wrap{display:flex;align-items:center;gap:9px;padding:0 10px;color:#d9b96b;background:rgba(255,255,255,.055);border-radius:10px}#tab-accounting .acct-select-wrap select{background:transparent;color:inherit;border:0;outline:0;padding:9px 2px;font-size:12px;font-weight:800;max-width:170px}#tab-accounting .acct-select-wrap option{color:#172033;background:#fff}
#tab-accounting .acct-refresh{background:linear-gradient(135deg,#f1d68c,#c69b45);color:#211b10;font-weight:900;font-size:11px;padding:11px 15px;border-radius:10px;transition:.2s}#tab-accounting .acct-refresh:hover{filter:brightness(1.06);transform:translateY(-1px)}
#tab-accounting .acct-meta-line{display:flex;align-items:center;gap:9px;color:#aeb7c7;font-size:11px;padding:0 2px}#tab-accounting .acct-live-dot{width:7px;height:7px;border-radius:50%;background:#39c99a;box-shadow:0 0 0 4px rgba(57,201,154,.12)}
#tab-accounting .acct-nav-wrap{border-top:1px solid rgba(255,255,255,.09);padding-top:14px}#tab-accounting .acct-nav-label{font-size:9px;letter-spacing:.16em;font-weight:900;color:#8490a4;margin:0 0 9px 3px}#tab-accounting #acct-nav{overflow-x:auto;flex-wrap:nowrap;padding:0 0 5px;scrollbar-width:thin;scrollbar-color:rgba(215,180,91,.35) transparent}
#tab-accounting .acct-tab-btn{display:inline-flex;align-items:center;gap:8px;white-space:nowrap;padding:10px 13px;border:1px solid var(--acct-border);border-radius:11px;background:rgba(255,255,255,.035);font-size:10px;font-weight:850;color:#bdc6d5;transition:all .18s}
#tab-accounting .acct-tab-btn i{font-size:11px;color:#aeb7c7}#tab-accounting .acct-tab-btn:hover{border-color:rgba(215,180,91,.38);background:rgba(215,180,91,.08)}#tab-accounting .acct-tab-btn.active{background:linear-gradient(135deg,rgba(215,180,91,.22),rgba(215,180,91,.09));border-color:rgba(215,180,91,.58);color:#f4d98f;box-shadow:inset 0 0 0 1px rgba(215,180,91,.08)}#tab-accounting .acct-tab-btn.active i{color:#f4d98f}
#tab-accounting .acct-kpi{position:relative;overflow:hidden;background:linear-gradient(145deg,#202432,#171a24);border:1px solid rgba(255,255,255,.085);border-radius:18px;padding:17px;box-shadow:0 8px 25px rgba(0,0,0,.10)}#tab-accounting .acct-kpi:after{content:"";position:absolute;width:90px;height:90px;border-radius:50%;right:-34px;top:-42px;background:rgba(215,180,91,.07)}#tab-accounting .acct-kpi-top{display:flex;justify-content:space-between;align-items:center;color:#aab4c5;font-size:11px;font-weight:800}#tab-accounting .acct-kpi-top i{font-size:16px;color:#d7b45b}#tab-accounting .acct-kpi .v{font-size:23px;font-weight:950;margin-top:13px;color:#f2d88f;letter-spacing:-.03em;overflow-wrap:anywhere}#tab-accounting .acct-kpi-foot{font-size:9px;color:#788397;margin-top:6px}
#tab-accounting .acct-panel,#tab-accounting .acct-view:not(#acct-view-overview){background:var(--acct-panel);border:1px solid var(--acct-border);border-radius:18px;box-shadow:0 8px 26px rgba(0,0,0,.08)}#tab-accounting .acct-panel-title{display:flex;align-items:center;gap:11px;margin-bottom:13px}#tab-accounting .acct-panel-icon{width:34px;height:34px;border-radius:11px;display:grid;place-items:center;color:#dfc071;background:rgba(215,180,91,.12)}#tab-accounting .acct-panel-hint{font-size:10px;color:var(--acct-muted);margin-top:3px}
#tab-accounting .acct-table{width:100%;border-collapse:separate;border-spacing:0;font-size:11px;min-width:620px}#tab-accounting .acct-table th{background:#252a36;color:#d7c58f;text-align:left;padding:13px 12px;white-space:nowrap;font-size:9px;text-transform:uppercase;letter-spacing:.07em}#tab-accounting .acct-table th:first-child{border-radius:9px 0 0 0}#tab-accounting .acct-table th:last-child{border-radius:0 9px 0 0}#tab-accounting .acct-table td{padding:12px;border-bottom:1px solid rgba(255,255,255,.065);color:#d5dbe5}#tab-accounting .acct-table tbody tr:hover td{background:rgba(215,180,91,.045)}#tab-accounting .acct-muted{color:#94a3b8}
body.light-theme #tab-accounting{--acct-panel:#fff;--acct-border:#e4e9ef;--acct-text:#172033;--acct-muted:#718096;color:#172033}
body.light-theme #tab-accounting .acct-hero{background:radial-gradient(circle at 85% 0%,rgba(215,180,91,.16),transparent 30%),linear-gradient(125deg,#fff 0%,#f5f8fc 60%,#fff 100%);border-color:#e7d9b7;box-shadow:0 12px 35px rgba(25,45,75,.07)}body.light-theme #tab-accounting .acct-heading{color:#203653}body.light-theme #tab-accounting .acct-subtitle,body.light-theme #tab-accounting .acct-meta-line{color:#64748b}body.light-theme #tab-accounting .acct-toolbar{background:#f1f5f9;border-color:#e2e8f0}body.light-theme #tab-accounting .acct-select-wrap{background:#fff;color:#334155;border:1px solid #e2e8f0}body.light-theme #tab-accounting .acct-nav-wrap{border-color:#e5eaf0}body.light-theme #tab-accounting .acct-nav-label{color:#94a3b8}
body.light-theme #tab-accounting .acct-tab-btn{background:#f8fafc;color:#526176;border-color:#e2e8f0}body.light-theme #tab-accounting .acct-tab-btn i{color:#8a96a8}body.light-theme #tab-accounting .acct-tab-btn.active{background:#fff7e5;border-color:#e5c77d;color:#765719;box-shadow:0 3px 10px rgba(160,120,35,.08)}body.light-theme #tab-accounting .acct-tab-btn.active i{color:#a77a25}
body.light-theme #tab-accounting .acct-kpi{background:linear-gradient(145deg,#fff,#f8fafc);border-color:#e4e9ef;box-shadow:0 7px 22px rgba(25,45,75,.045)}body.light-theme #tab-accounting .acct-kpi-top{color:#64748b}body.light-theme #tab-accounting .acct-kpi-top i{color:#b38a37}body.light-theme #tab-accounting .acct-kpi .v{color:#203653}body.light-theme #tab-accounting .acct-kpi-foot{color:#94a3b8}
body.light-theme #tab-accounting .acct-panel,body.light-theme #tab-accounting .acct-view:not(#acct-view-overview){background:#fff!important;border-color:#e3e9ef!important;color:#1f2937!important;box-shadow:0 7px 22px rgba(25,45,75,.04)}body.light-theme #tab-accounting .acct-panel-icon{background:#fff6df;color:#a77a25}body.light-theme #tab-accounting .acct-table th{background:#eef3f8;color:#334b68}body.light-theme #tab-accounting .acct-table td{color:#26364b;border-color:#e8edf3}body.light-theme #tab-accounting .acct-table tbody tr:hover td{background:#fffaf0}body.light-theme #tab-accounting .acct-muted{color:#718096}
@media(max-width:640px){#tab-accounting .acct-hero-icon{width:46px;height:46px;border-radius:14px;font-size:19px}#tab-accounting .acct-toolbar{width:100%}#tab-accounting .acct-select-wrap{flex:1}#tab-accounting .acct-select-wrap select{max-width:none;width:100%}#tab-accounting .acct-refresh{white-space:nowrap}#tab-accounting .acct-kpi{padding:14px}#tab-accounting .acct-kpi .v{font-size:20px}}
</style>





<style id="shida-accounting-table-card-polish">
/* Accounting report tables: each record reads as a distinct, softly elevated row card. */
#tab-accounting .acct-view { min-width:0; overflow:hidden; }
#tab-accounting .acct-view h3 { display:flex; align-items:center; gap:10px; font-size:15px; letter-spacing:-.02em; margin:0 0 16px; padding:12px 14px; border:1px solid var(--acct-border); border-radius:13px; background:linear-gradient(110deg,rgba(215,180,91,.12),rgba(255,255,255,.025)); }
#tab-accounting .acct-view > div[id$="-table"] { width:100%; overflow-x:auto; padding:2px 2px 8px; }
#tab-accounting .acct-view table,
#tab-accounting .acct-view table.acct-table { width:100%; min-width:680px; border-collapse:separate!important; border-spacing:0 8px!important; font-size:12px; }
#tab-accounting .acct-view table thead th { padding:12px 14px!important; background:#252b39!important; color:#e6cf91!important; border:0!important; text-transform:uppercase; font-size:10px!important; letter-spacing:.065em; white-space:nowrap; }
#tab-accounting .acct-view table thead th:first-child {border-radius:10px 0 0 10px!important;}
#tab-accounting .acct-view table thead th:last-child {border-radius:0 10px 10px 0!important;}
#tab-accounting .acct-view table tbody tr { filter:drop-shadow(0 3px 5px rgba(0,0,0,.10)); }
#tab-accounting .acct-view table tbody td { padding:13px 14px!important; background:#202532!important; color:#e1e6ef!important; border-top:1px solid rgba(255,255,255,.075)!important; border-bottom:1px solid rgba(255,255,255,.075)!important; white-space:nowrap; line-height:1.45; }
#tab-accounting .acct-view table tbody tr:nth-child(even) td { background:#242a38!important; }
#tab-accounting .acct-view table tbody td:first-child { border-left:1px solid rgba(255,255,255,.075)!important; border-radius:10px 0 0 10px; font-weight:750; }
#tab-accounting .acct-view table tbody td:last-child { border-right:1px solid rgba(255,255,255,.075)!important; border-radius:0 10px 10px 0; font-weight:750; }
#tab-accounting .acct-view table tbody tr:hover td { background:#303548!important; border-color:rgba(215,180,91,.25)!important; }
#tab-accounting .acct-view .acct-muted { padding:18px; border:1px dashed var(--acct-border); border-radius:12px; background:rgba(255,255,255,.025); }
body.light-theme #tab-accounting .acct-view h3 { background:linear-gradient(110deg,#fff8e8,#f4f7fb); border-color:#e7e2d4; color:#203653; }
body.light-theme #tab-accounting .acct-view table thead th { background:#e9eff6!important; color:#29445f!important; }
body.light-theme #tab-accounting .acct-view table tbody tr { filter:drop-shadow(0 3px 5px rgba(26,48,73,.06)); }
body.light-theme #tab-accounting .acct-view table tbody td,
body.light-theme #tab-accounting .acct-view table tbody tr:nth-child(even) td { background:#fff!important; color:#26364b!important; border-color:#e5eaf0!important; }
body.light-theme #tab-accounting .acct-view table tbody tr:nth-child(odd) td { background:#f7f9fc!important; }
body.light-theme #tab-accounting .acct-view table tbody tr:hover td { background:#fff8e9!important; border-color:#e8d7ad!important; }
body.light-theme #tab-accounting .acct-view table tbody td:first-child { border-left-color:#e5eaf0!important; }
body.light-theme #tab-accounting .acct-view table tbody td:last-child { border-right-color:#e5eaf0!important; }
body.light-theme #tab-accounting .acct-view .acct-muted { background:#f8fafc; color:#64748b; }
@media(max-width:700px){#tab-accounting .acct-view{padding:12px!important}#tab-accounting .acct-view h3{font-size:13px;padding:10px 11px}#tab-accounting .acct-view table{min-width:620px;font-size:11px}#tab-accounting .acct-view table tbody td{padding:11px!important}}
</style>


<style id="shida-laptop-display-optimization">
/* SHIDA POS — laptop-first sizing and responsive workspace */
@media screen and (min-width:1024px) {
  html { font-size: 15px; }
  body { min-width: 1024px; }
  #app-main { min-width:0; width:calc(100% - 238px); }
  #app-sidebar { width:238px; flex-basis:238px; padding:20px 13px 16px; }
  #app-main > header { min-height:70px; padding:12px clamp(16px,1.55vw,26px)!important; gap:14px; }
  #app-main > header > div:last-child { gap:clamp(6px,.65vw,11px); flex-wrap:nowrap; }
  #app-main > main { width:100%; max-width:1760px; padding:clamp(18px,1.7vw,30px)!important; margin-inline:auto; }
  .sidebar-nav { gap:6px; }
  .sidebar-nav-btn { min-height:45px; padding:11px 12px; font-size:12px; border-radius:13px; }
  .sidebar-nav-btn .sidebar-icon { font-size:15px; }
  #app-main main :is(input,select,textarea) { font-size:13px; }
  #app-main main table th { font-size:11px; }
  #app-main main table td { font-size:13px; }
  #app-main main .rounded-3xl { border-radius:20px; }
  #app-main main .grid { column-gap:clamp(14px,1.2vw,22px); row-gap:clamp(14px,1.2vw,22px); }
}
@media screen and (min-width:1024px) and (max-width:1399px) {
  #app-sidebar { width:220px; flex-basis:220px; padding-inline:11px; }
  #app-main { width:calc(100% - 220px); }
  #app-main > main { padding:18px!important; }
  #app-main > header { padding-inline:14px!important; }
  #app-main > header > div:last-child { gap:5px; }
  #app-main > header > div:last-child button { padding-inline:9px!important; }
  #app-main > header > div:last-child button span.hidden.lg\:inline { display:none!important; }
  .sidebar-nav-btn { font-size:11px; min-height:42px; gap:9px; }
}
@media screen and (min-width:1400px) {
  #app-sidebar { width:250px; flex-basis:250px; }
  #app-main { width:calc(100% - 250px); }
  #app-main > main { padding:clamp(22px,1.8vw,34px)!important; }
}
/* Keep the finance workspace navigation readable and clickable */
#tab-accounting .acct-nav, #tab-accounting nav[aria-label*="Finance"], #tab-accounting .finance-workspace-nav {
  display:flex!important; flex-wrap:wrap; align-items:center; gap:8px; margin:14px 0 18px;
}
#tab-accounting :is(.acct-nav,nav[aria-label*="Finance"],.finance-workspace-nav) button,
#tab-accounting .acct-view-nav button {
  display:inline-flex; align-items:center; justify-content:center; gap:8px;
  min-height:38px; padding:9px 13px!important; border:1px solid rgba(212,160,23,.22)!important;
  border-radius:11px!important; background:rgba(255,255,255,.045)!important;
  color:#dce3ed!important; font-size:12px!important; font-weight:700!important;
  white-space:nowrap; transition:all .18s ease;
}
#tab-accounting :is(.acct-nav,nav[aria-label*="Finance"],.finance-workspace-nav) button:hover,
#tab-accounting .acct-view-nav button:hover { background:rgba(212,160,23,.13)!important; border-color:rgba(212,160,23,.5)!important; }
body.light-theme #tab-accounting :is(.acct-nav,nav[aria-label*="Finance"],.finance-workspace-nav) button,
body.light-theme #tab-accounting .acct-view-nav button { background:#fff!important; color:#233b55!important; border-color:#dce5ed!important; box-shadow:0 2px 7px rgba(20,40,60,.05); }
@media screen and (min-width:1024px) {
  #tab-accounting .acct-view { padding:clamp(18px,1.5vw,26px)!important; }
  #tab-accounting .acct-view h3 { font-size:15px!important; padding:13px 16px!important; margin-bottom:14px!important; }
  #tab-accounting .acct-view table { width:100%; }
  #tab-accounting .acct-view table thead th { font-size:11px!important; padding:13px 15px!important; }
  #tab-accounting .acct-view table tbody td { font-size:13px!important; padding:13px 15px!important; }
}
/* Laptop-height refinement for 768px and 800px screens */
@media screen and (min-width:1024px) and (max-height:820px) {
  #app-sidebar { height:100dvh; }
  #app-sidebar .sidebar-brand { padding-bottom:13px; margin-bottom:10px; }
  #app-sidebar .sidebar-nav { gap:4px; }
  #app-sidebar .sidebar-nav-btn { min-height:39px; padding-block:8px; }
  #app-main > header { min-height:64px; }
  #app-main > main { padding-top:16px!important; }
}
</style>

</body></html>`);
    w.document.close();
    window.showToast?.('PDF document waa la diyaariyey. Dooro “Save as PDF”, kadib WhatsApp ku lifaaq.','success');
  }
  function addPdfButton(){
    const modal=document.getElementById('shida-wa-compose-modal');
    if(!modal)return;
    const buttons=modal.querySelector('.flex.flex-wrap.justify-end.gap-2');
    if(!buttons||buttons.querySelector('#shida-wa-pdf-btn'))return;
    const b=document.createElement('button');
    b.type='button';b.id='shida-wa-pdf-btn';
    b.className='rounded-xl border border-teal-600/30 bg-teal-700 px-4 py-2.5 text-xs font-black text-white hover:bg-teal-800';
    b.innerHTML='<i class="fa-solid fa-file-pdf mr-1"></i>Save as PDF';
    b.addEventListener('click',printableMessage);
    buttons.insertBefore(b,buttons.lastElementChild||null);
  }
  const observer=new MutationObserver(addPdfButton);
  observer.observe(document.documentElement,{childList:true,subtree:true});
  document.addEventListener('DOMContentLoaded',addPdfButton);
  window.shidaPrepareWhatsAppPDF=printableMessage;
})();
