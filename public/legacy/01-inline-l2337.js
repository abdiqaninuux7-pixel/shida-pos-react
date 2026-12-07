/* SHIDA legacy runtime: inline script (original line 2337). */
window.showDebtConfirmation = function(customerName, total) {
        const modal = document.getElementById('debt-confirm-modal');
        if (!modal) return Promise.resolve(false);
        document.getElementById('debt-confirm-customer').textContent = customerName || 'Walk-in Customer';
        document.getElementById('debt-confirm-total').textContent = `$${Number(total || 0).toFixed(2)}`;
        modal.classList.remove('hidden'); modal.classList.add('flex');
        document.body.classList.add('overflow-hidden');
        return new Promise(resolve => { window._resolveDebtConfirmation = resolve; });
    };
    window.closeDebtConfirmation = function(confirmed) {
        const modal = document.getElementById('debt-confirm-modal');
        if (modal) { modal.classList.add('hidden'); modal.classList.remove('flex'); }
        document.body.classList.remove('overflow-hidden');
        const resolve = window._resolveDebtConfirmation;
        window._resolveDebtConfirmation = null;
        if (typeof resolve === 'function') resolve(Boolean(confirmed));
    };
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && document.getElementById('debt-confirm-modal')?.classList.contains('flex')) window.closeDebtConfirmation(false);
    });
