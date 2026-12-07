/* SHIDA legacy runtime: shida-stock-transfer-ui (original line 8198). */
(function () {
    'use strict';
    const BRANCHES = {
        'd53abdbf-731c-4d35-9a97-09fff2afb0a8': 'Hargeysa',
        '5804e3f8-efab-43f0-b09a-18357d0c9ecc': 'UK'
    };
    const $ = (id) => document.getElementById(id);
    const esc = (value) => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const moneyQty = (value) => Number(value || 0).toLocaleString(undefined, {maximumFractionDigits: 3});
    const moneyPrice = (value) => Number(value || 0).toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2});
    const oppositeBranch = (branchId) => Object.keys(BRANCHES).find(id => id !== branchId) || '';
    const branchName = (branchId) => BRANCHES[branchId] || 'Other branch';
    const isBusinessAdmin = () => ['SuperAdmin','Admin'].includes(window.currentUser?.role);
    let draft = [];
    let draftBranchId = '';
    let approvalState = null;
    let receiveState = null;

    function toast(message, type='info') {
        if (typeof window.showToast === 'function') window.showToast(message, type);
        else console.warn('[SHIDA Stock Transfer]', message);
    }

    // Keep every stock-transfer confirmation inside SHIDA POS instead of
    // opening native browser alert/confirm/prompt dialogs.
    function askTransferAction({title='Confirm action', message='', confirmText='Confirm', cancelText='Back', danger=false, reasonLabel='', reasonPlaceholder='Enter reason (optional)'}) {
        return new Promise(resolve => {
            $('shida-transfer-action-dialog')?.remove();
            const overlay = document.createElement('div');
            overlay.id = 'shida-transfer-action-dialog';
            overlay.className = 'fixed inset-0 z-[10050] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4';
            overlay.innerHTML = `
                <div class="w-full max-w-md rounded-2xl border border-white/10 bg-[#101116] shadow-2xl overflow-hidden" role="dialog" aria-modal="true" aria-labelledby="shida-transfer-action-title">
                    <div class="flex items-center gap-3 border-b border-white/10 px-5 py-4">
                        <div class="grid h-9 w-9 place-items-center rounded-xl ${danger ? 'bg-rose-500/10 text-rose-300' : 'bg-gold-500/10 text-gold-300'}"><i class="fa-solid ${danger ? 'fa-triangle-exclamation' : 'fa-circle-question'}"></i></div>
                        <div id="shida-transfer-action-title" class="text-sm font-black text-white">${esc(title)}</div>
                        <button type="button" data-action-cancel aria-label="Close" class="ml-auto rounded-lg px-2 py-1 text-slate-400 hover:bg-white/10 hover:text-white"><i class="fa-solid fa-xmark"></i></button>
                    </div>
                    <div class="space-y-4 p-5">
                        <p class="whitespace-pre-line text-xs leading-6 text-slate-300">${esc(message)}</p>
                        ${reasonLabel ? `<label class="block space-y-2"><span class="text-[11px] font-bold text-slate-300">${esc(reasonLabel)}</span><textarea data-action-reason rows="3" maxlength="500" placeholder="${esc(reasonPlaceholder)}" class="w-full rounded-xl border border-white/10 bg-black/30 p-3 text-xs text-white outline-none focus:border-gold-400"></textarea></label>` : ''}
                        <div class="flex justify-end gap-2 pt-1">
                            <button type="button" data-action-cancel class="rounded-xl border border-white/10 px-4 py-2.5 text-xs font-bold text-slate-300 hover:bg-white/5">${esc(cancelText)}</button>
                            <button type="button" data-action-confirm class="rounded-xl px-4 py-2.5 text-xs font-black text-white ${danger ? 'bg-rose-600 hover:bg-rose-500' : 'bg-emerald-600 hover:bg-emerald-500'}">${esc(confirmText)}</button>
                        </div>
                    </div>
                </div>`;
            document.body.appendChild(overlay);
            const finish = result => {
                document.removeEventListener('keydown', onKeydown);
                overlay.remove();
                resolve(result);
            };
            const onKeydown = event => { if (event.key === 'Escape') finish({confirmed:false, reason:''}); };
            document.addEventListener('keydown', onKeydown);
            overlay.querySelectorAll('[data-action-cancel]').forEach(button => button.addEventListener('click', () => finish({confirmed:false, reason:''})));
            overlay.querySelector('[data-action-confirm]')?.addEventListener('click', () => {
                finish({confirmed:true, reason:overlay.querySelector('[data-action-reason]')?.value || ''});
            });
            overlay.addEventListener('click', event => { if (event.target === overlay) finish({confirmed:false, reason:''}); });
            overlay.querySelector('[data-action-reason]')?.focus();
        });
    }

    function currentRoute() {
        const user = window.currentUser || {};
        return { from: user.branch_id || '', to: oppositeBranch(user.branch_id || '') };
    }

    function updateRouteLabels() {
        const route = currentRoute();
        const from = branchName(route.from);
        const to = branchName(route.to);
        ['transfer-from-branch-label','transfer-from-branch-card'].forEach(id => { if ($(id)) $(id).textContent = from; });
        ['transfer-to-branch-label','transfer-to-branch-card'].forEach(id => { if ($(id)) $(id).textContent = to; });
        const help = $('transfer-branch-help');
        if (help) help.textContent = isBusinessAdmin()
            ? 'Admin/SuperAdmin: ka dooro branch-ka diraya selector-ka kore. Codsiga waxaa ansixinaya Admin/SuperAdmin ka hor inta stock-ga aan laga jarin.'
            : 'Cashier: codsi wareejin ka dir branch-kaaga oo keliya. Stock-ga lama jarayo ilaa Admin/SuperAdmin oggolaado.';
        if (!route.from || !route.to) {
            const btn = $('transfer-submit-btn'); if (btn) btn.disabled = true;
        }
    }

    function updateProductSelect() {
        const select = $('transfer-product-select');
        if (!select) return;
        const products = (window.products || []).filter(p => p && Number(p.stock || 0) > 0);
        select.innerHTML = '<option value="">Select product</option>' + products.map(p =>
            `<option value="${esc(p.id)}">${esc(p.name)} · ${esc(moneyQty(p.stock))} available</option>`
        ).join('');
        if (!products.length) select.innerHTML = '<option value="">No available stock in this branch</option>';
        updateShidaTransferVariantOptions();
    }

    window.updateShidaTransferVariantOptions = function () {
        const productId = $('transfer-product-select')?.value;
        const product = (window.products || []).find(p => String(p.id) === String(productId));
        const wrap = $('transfer-variant-wrap');
        const select = $('transfer-variant-select');
        const stock = $('transfer-available-stock');
        if (!product || !select || !wrap) {
            if (wrap) wrap.classList.add('hidden');
            if (stock) stock.textContent = 'Choose a product to see available stock.';
            return;
        }
        if (product.hasVariants && Array.isArray(product.variants) && product.variants.length) {
            wrap.classList.remove('hidden');
            select.innerHTML = '<option value="">Select size / variant</option>' + product.variants.map(v =>
                `<option value="${esc(v.id)}">${esc(v.variant_name || 'Variant')} · ${esc(moneyQty(v.stock))} available</option>`
            ).join('');
            select.onchange = () => {
                const v = product.variants.find(x => String(x.id) === String(select.value));
                if (stock) stock.textContent = v ? `${moneyQty(v.stock)} available for ${v.variant_name || 'selected variant'}.` : 'Choose a variant.';
            };
            if (stock) stock.textContent = 'Choose a size / variant.';
        } else {
            wrap.classList.add('hidden');
            select.innerHTML = '<option value="">No variant</option>';
            if (stock) stock.textContent = `${moneyQty(product.stock)} available.`;
        }
    };

    function renderDraft() {
        const holder = $('transfer-draft-items');
        const count = $('transfer-draft-count');
        const submit = $('transfer-submit-btn');
        if (count) count.textContent = `${draft.length} item${draft.length === 1 ? '' : 's'}`;
        if (submit) submit.disabled = !draft.length || !currentRoute().from || !currentRoute().to;
        if (!holder) return;
        if (!draft.length) {
            holder.innerHTML = '<div class="text-center text-slate-500 py-4 bg-dark-950 rounded-xl">No items added yet.</div>';
            return;
        }
        holder.innerHTML = draft.map((item, index) => `
            <div class="flex items-center justify-between gap-3 bg-dark-950 border border-white/5 rounded-xl p-3">
                <div class="min-w-0"><div class="font-bold text-slate-100 truncate">${esc(item.product_name)}</div><div class="text-[10px] text-slate-500">${esc(item.variant_name || 'Standard')} · Qty ${esc(moneyQty(item.quantity))}</div></div>
                <button type="button" onclick="window.removeShidaTransferDraftItem(${index})" class="shrink-0 text-rose-300 hover:bg-rose-500/10 rounded-lg px-2.5 py-2 text-[10px] font-bold"><i class="fa-solid fa-trash"></i></button>
            </div>`).join('');
    }

    window.removeShidaTransferDraftItem = function (index) {
        draft.splice(Number(index), 1);
        renderDraft();
    };

    window.addShidaTransferDraftItem = function () {
        const productId = $('transfer-product-select')?.value;
        const product = (window.products || []).find(p => String(p.id) === String(productId));
        const qty = Number($('transfer-quantity')?.value || 0);
        if (!product) return toast('Choose a product first.', 'error');
        let variant = null;
        if (product.hasVariants) {
            const variantId = $('transfer-variant-select')?.value;
            variant = (product.variants || []).find(v => String(v.id) === String(variantId));
            if (!variant) return toast('Choose the size / variant to transfer.', 'error');
        }
        const available = Number(variant ? variant.stock : product.stock) || 0;
        if (!Number.isFinite(qty) || qty <= 0) return toast('Enter a quantity greater than zero.', 'error');
        const existing = draft.find(x => x.product_id === String(product.id) && x.variant_id === (variant?.id || null));
        const already = existing ? Number(existing.quantity || 0) : 0;
        if (qty + already > available) return toast(`Not enough stock. Available: ${moneyQty(available - already)}.`, 'error');
        if (existing) existing.quantity += qty;
        else draft.push({
            product_id: String(product.id),
            variant_id: variant?.id || null,
            product_name: product.name,
            variant_name: variant?.variant_name || null,
            quantity: qty,
            available_stock: available
        });
        $('transfer-quantity').value = '1';
        renderDraft();
        toast('Item added to transfer request.', 'success');
    };

    window.submitShidaStockTransfer = async function () {
        const user = window.currentUser;
        const route = currentRoute();
        const button = $('transfer-submit-btn');
        if (!user?.id || !route.from || !route.to) return toast('Branch information is not available.', 'error');
        if (!draft.length) return toast('Add at least one product to the transfer request.', 'error');
        if (draftBranchId && draftBranchId !== route.from) return toast('Your active branch changed. Recheck the transfer items.', 'error');
        if (button) { button.disabled = true; button.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-1.5"></i>Submitting request...'; }
        try {
            const { data, error } = await supabaseClient.rpc('create_stock_transfer', {
                p_from_branch_id: route.from,
                p_to_branch_id: route.to,
                p_items: draft.map(x => ({product_id:x.product_id,variant_id:x.variant_id,quantity:x.quantity})),
                p_notes: $('transfer-notes')?.value || null
            });
            if (error) throw error;
            if (!data?.success || !data?.transfer_id) throw new Error(data?.message || 'The transfer request was not created.');
            draft = [];
            draftBranchId = route.from;
            if ($('transfer-notes')) $('transfer-notes').value = '';
            renderDraft();
            await window.loadShidaStockTransfers(true);
            toast(`Request ${data.transfer_number || ''} submitted. Stock has NOT been deducted; Admin approval is required.`, 'success');
        } catch (error) {
            console.error('SHIDA stock transfer request failed:', error);
            toast(error.message || 'Could not submit stock transfer request.', 'error');
        } finally {
            if (button) { button.innerHTML = '<i class="fa-solid fa-paper-plane mr-1.5"></i>Submit for Admin Approval'; renderDraft(); }
        }
    };

    function statusLabel(status) {
        const map = {
            pending_approval: ['Pending Approval','bg-violet-500/10 border-violet-500/20 text-violet-300'],
            in_transit: ['Approved · In Transit','bg-amber-500/10 border-amber-500/20 text-amber-300'],
            received: ['Received','bg-emerald-500/10 border-emerald-500/20 text-emerald-300'],
            rejected: ['Rejected','bg-rose-500/10 border-rose-500/20 text-rose-300'],
            cancelled: ['Cancelled','bg-white/5 border-white/10 text-slate-400']
        };
        return map[status] || [status || 'Unknown','bg-white/5 border-white/10 text-slate-300'];
    }

    function renderTransferLines(items, status) {
        return items.map(line => {
            const cost = line.approved_cost_price == null ? line.unit_cost : line.approved_cost_price;
            const selling = line.approved_selling_price == null ? line.source_selling_price : line.approved_selling_price;
            const priceLabel = status === 'pending_approval' ? 'Source prices' : 'Receiving branch prices';
            return `<div class="flex flex-col gap-1.5 text-[10px] border-b border-white/5 pb-2 last:border-0 last:pb-0">
                <div class="flex justify-between items-center gap-3"><span class="text-slate-300 min-w-0 truncate">${esc(line.product_name)}${line.variant_name ? ` <span class="text-slate-500">(${esc(line.variant_name)})</span>` : ''}</span><span class="font-bold text-white shrink-0">× ${esc(moneyQty(line.quantity))}</span></div>
                <div class="text-[9px] text-slate-500">${priceLabel}: Cost ${esc(moneyPrice(cost))} · Selling ${esc(moneyPrice(selling))}</div>
            </div>`;
        }).join('') || '<div class="text-slate-500 text-[10px]">No line items found.</div>';
    }

    window.loadShidaStockTransfers = async function () {
        const user = window.currentUser;
        const holder = $('stock-transfer-history');
        if (!user?.business_id || !holder) return;
        holder.innerHTML = '<div class="text-center text-slate-500 py-8 text-xs"><i class="fa-solid fa-spinner fa-spin mr-2"></i>Loading transfers...</div>';
        try {
            const { data: transfers, error } = await supabaseClient.from('stock_transfers')
                .select('id,business_id,from_branch_id,to_branch_id,transfer_number,status,notes,created_by,created_at,dispatched_at,approved_by,approved_at,rejected_by,rejected_at,rejection_reason,received_by,received_at,cancelled_by,cancelled_at')
                .eq('business_id', user.business_id)
                .order('created_at', {ascending:false})
                .limit(100);
            if (error) throw error;
            const rows = transfers || [];
            window.shidaStockTransferRows = rows;
            const ids = rows.map(t => t.id);
            let lines = [];
            if (ids.length) {
                const { data, error: lineError } = await supabaseClient.from('stock_transfer_items')
                    .select('id,transfer_id,source_product_id,source_variant_id,destination_product_id,destination_variant_id,product_name,variant_name,quantity,unit_cost,source_selling_price,approved_cost_price,approved_selling_price')
                    .in('transfer_id', ids)
                    .order('created_at', {ascending:true});
                if (lineError) throw lineError;
                lines = data || [];
            }
            const byTransfer = {};
            lines.forEach(line => { (byTransfer[line.transfer_id] ||= []).push(line); });
            window.shidaStockTransferLines = lines;
            if (!rows.length) {
                holder.innerHTML = '<div class="text-center text-slate-500 py-10 text-xs"><i class="fa-solid fa-right-left text-2xl block mb-2 opacity-40"></i>Weli ma jiraan stock transfer requests.</div>';
                return;
            }
            holder.innerHTML = rows.map(t => {
                const legacyNeedsReview = t.status === 'in_transit' && !t.approved_by;
                const [baseLabel, baseBadgeClass] = statusLabel(t.status);
                const label = legacyNeedsReview ? 'Admin Price Review Needed' : baseLabel;
                const badgeClass = legacyNeedsReview ? 'bg-violet-500/10 border-violet-500/20 text-violet-300' : baseBadgeClass;
                const isOutgoing = t.from_branch_id === user.branch_id;
                const isIncoming = t.to_branch_id === user.branch_id;
                const items = byTransfer[t.id] || [];
                const actions = [];
                actions.push(`<button type="button" onclick="window.shidaWhatsAppNotifyTransfer('${t.id}')" class="rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-3 py-2 text-[10px] font-bold text-emerald-300 hover:bg-emerald-500/20"><i class="fa-brands fa-whatsapp mr-1"></i>WhatsApp Branch Update</button>`);
                const needsAdminReview = t.status === 'pending_approval' || legacyNeedsReview;
                if (needsAdminReview && isBusinessAdmin()) {
                    actions.push(`<button type="button" onclick="window.openShidaApproveTransfer('${t.id}')" class="bg-violet-500/15 hover:bg-violet-500/25 border border-violet-500/25 text-violet-200 font-bold rounded-lg px-3 py-2 text-[10px]"><i class="fa-solid fa-clipboard-check mr-1"></i>${legacyNeedsReview ? 'Set Prices & Complete Admin Review' : 'Review Prices & Approve'}</button>`);
                    if (!legacyNeedsReview) actions.push(`<button type="button" onclick="window.rejectShidaStockTransfer('${t.id}')" class="bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-300 font-bold rounded-lg px-3 py-2 text-[10px]"><i class="fa-solid fa-xmark mr-1"></i>Reject</button>`);
                }
                if ((t.status === 'pending_approval' && ((isOutgoing && t.created_by === user.id) || isBusinessAdmin())) || (legacyNeedsReview && (isOutgoing || isBusinessAdmin()))) {
                    actions.push(`<button type="button" onclick="window.cancelShidaStockTransfer('${t.id}')" class="bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 font-bold rounded-lg px-3 py-2 text-[10px]"><i class="fa-solid fa-ban mr-1"></i>${legacyNeedsReview ? 'Cancel & Restore Stock' : 'Cancel Request'}</button>`);
                }
                if (t.status === 'in_transit' && !!t.approved_by && isIncoming) actions.push(`<button type="button" onclick="window.openShidaReceiveTransfer('${t.id}')" class="bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/25 text-emerald-300 font-bold rounded-lg px-3 py-2 text-[10px]"><i class="fa-solid fa-box-open mr-1"></i>Confirm Receipt</button>`);
                if (t.status === 'in_transit' && isOutgoing && !legacyNeedsReview) actions.push(`<button type="button" onclick="window.cancelShidaStockTransfer('${t.id}')" class="bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-300 font-bold rounded-lg px-3 py-2 text-[10px]"><i class="fa-solid fa-rotate-left mr-1"></i>Cancel & Restore Stock</button>`);
                const direction = `${branchName(t.from_branch_id)} <i class="fa-solid fa-arrow-right text-gold-400 mx-1"></i> ${branchName(t.to_branch_id)}`;
                return `
                <article class="bg-dark-950 border border-white/5 rounded-2xl p-3 sm:p-4 space-y-3">
                    <div class="flex flex-wrap justify-between items-start gap-2">
                        <div><div class="font-black text-white text-xs">${esc(t.transfer_number)}</div><div class="text-[10px] text-slate-400 mt-1">${direction}</div><div class="text-[9px] text-slate-600 mt-1">${esc(new Date(t.created_at).toLocaleString())}${isOutgoing ? ' · Sent by your branch' : isIncoming ? ' · Incoming to your branch' : ''}</div></div>
                        <span class="px-2.5 py-1 rounded-full border text-[9px] font-bold ${badgeClass}">${label}</span>
                    </div>
                    <div class="border-t border-white/5 pt-2 space-y-2">${renderTransferLines(items,t.status)}</div>
                    ${t.notes ? `<div class="text-[10px] text-slate-500 italic">${esc(t.notes)}</div>` : ''}
                    ${legacyNeedsReview ? `<div class="text-[10px] text-violet-300">Wareejintan waxaa la diray habkii hore; Admin waa inuu dejiyo Cost Price iyo Selling Price ka hor qaabilaadda.</div>` : ''}
                    ${t.approved_at ? `<div class="text-[9px] text-amber-300">Approved ${esc(new Date(t.approved_at).toLocaleString())}</div>` : ''}
                    ${t.rejection_reason ? `<div class="text-[10px] text-rose-300">Reason: ${esc(t.rejection_reason)}</div>` : ''}
                    ${t.received_at ? `<div class="text-[9px] text-emerald-400">Received ${esc(new Date(t.received_at).toLocaleString())}</div>` : ''}
                    ${t.cancelled_at ? `<div class="text-[9px] text-slate-400">Cancelled ${esc(new Date(t.cancelled_at).toLocaleString())}</div>` : ''}
                    ${actions.length ? `<div class="flex flex-wrap gap-2 pt-1">${actions.join('')}</div>` : ''}
                </article>`;
            }).join('');
        } catch (error) {
            console.error('SHIDA stock transfer list failed:', error);
            holder.innerHTML = `<div class="text-center text-rose-300 py-6 text-xs">Transfers could not be loaded: ${esc(error.message || 'Unknown error')}</div>`;
        }
    };

    window.openShidaApproveTransfer = async function (transferId) {
        if (!isBusinessAdmin()) return toast('Only Admin or SuperAdmin can approve transfer requests.', 'error');
        const modal = $('shida-transfer-approve-modal');
        const list = $('transfer-approve-price-list');
        const button = $('transfer-approve-submit-btn');
        if (!modal || !list) return;
        list.innerHTML = '<div class="text-center text-slate-400 py-6 text-xs"><i class="fa-solid fa-spinner fa-spin mr-2"></i>Loading items and current prices...</div>';
        modal.classList.remove('hidden'); modal.classList.add('flex');
        if (button) button.disabled = true;
        try {
            const {data: transfer,error: transferError} = await supabaseClient.from('stock_transfers')
                .select('id,transfer_number,from_branch_id,to_branch_id,status,created_by,approved_by,dispatched_at')
                .eq('id',transferId).single();
            if (transferError) throw transferError;
            const isLegacyReview = transfer.status === 'in_transit' && !transfer.approved_by && !!transfer.dispatched_at;
            if (transfer.status !== 'pending_approval' && !isLegacyReview) throw new Error('This request is no longer waiting for Admin review.');
            const {data: lines,error: lineError} = await supabaseClient.from('stock_transfer_items')
                .select('id,product_name,variant_name,quantity,unit_cost,source_selling_price')
                .eq('transfer_id',transferId).order('created_at',{ascending:true});
            if (lineError) throw lineError;
            if (!lines?.length) throw new Error('This transfer request has no items.');
            approvalState = {transfer,lines};
            const subtitle = $('transfer-approve-subtitle');
            if (subtitle) subtitle.textContent = `${transfer.transfer_number} · ${branchName(transfer.from_branch_id)} → ${branchName(transfer.to_branch_id)}${isLegacyReview ? ' · Legacy dispatch: stock was already deducted' : ''}`;
            list.innerHTML = lines.map(line => `
                <div class="bg-dark-950 border border-white/10 rounded-xl p-3 space-y-3">
                    <div class="flex justify-between items-start gap-3"><div class="font-bold text-white text-xs">${esc(line.product_name)}${line.variant_name ? ` · ${esc(line.variant_name)}` : ''}</div><div class="text-xs font-black text-gold-300 shrink-0">× ${esc(moneyQty(line.quantity))}</div></div>
                    <div class="text-[10px] text-slate-500">Source prices · Cost: ${esc(moneyPrice(line.unit_cost))} · Selling: ${esc(moneyPrice(line.source_selling_price))}</div>
                    <div class="grid grid-cols-2 gap-2">
                        <div class="space-y-1"><label for="transfer-approve-cost-${line.id}" class="block text-[10px] font-bold text-slate-300">New Cost Price</label><input id="transfer-approve-cost-${line.id}" type="number" min="0" step="0.01" value="${esc(Number(line.unit_cost || 0).toFixed(2))}" class="w-full bg-dark-900 border border-white/10 rounded-lg px-3 py-2.5 text-white text-xs focus:border-gold-400 outline-none" /></div>
                        <div class="space-y-1"><label for="transfer-approve-selling-${line.id}" class="block text-[10px] font-bold text-slate-300">New Selling Price</label><input id="transfer-approve-selling-${line.id}" type="number" min="0" step="0.01" value="${esc(Number(line.source_selling_price || 0).toFixed(2))}" class="w-full bg-dark-900 border border-white/10 rounded-lg px-3 py-2.5 text-white text-xs focus:border-gold-400 outline-none" /></div>
                    </div>
                </div>`).join('');
            if (button) button.disabled = false;
        } catch (error) {
            console.error('SHIDA transfer approval form failed:',error);
            list.innerHTML = `<div class="text-rose-300 text-xs">Could not open approval form: ${esc(error.message || 'Unknown error')}</div>`;
            if (button) button.disabled = true;
        }
    };

    window.closeShidaApproveTransferModal = function () {
        const modal = $('shida-transfer-approve-modal');
        if (modal) { modal.classList.add('hidden'); modal.classList.remove('flex'); }
        approvalState = null;
    };

    window.submitShidaApproveTransfer = async function () {
        if (!approvalState || !isBusinessAdmin()) return;
        const button = $('transfer-approve-submit-btn');
        const prices = [];
        for (const line of approvalState.lines) {
            const cost = Number($(`transfer-approve-cost-${line.id}`)?.value);
            const selling = Number($(`transfer-approve-selling-${line.id}`)?.value);
            if (!Number.isFinite(cost) || cost < 0) return toast(`Enter a valid Cost Price for ${line.product_name}.`, 'error');
            if (!Number.isFinite(selling) || selling < 0) return toast(`Enter a valid Selling Price for ${line.product_name}.`, 'error');
            prices.push({transfer_line_id:line.id,cost_price:cost,selling_price:selling});
        }
        if (button) { button.disabled = true; button.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-1.5"></i>Approving and dispatching...'; }
        try {
            const {data,error} = await supabaseClient.rpc('approve_stock_transfer',{
                p_transfer_id:approvalState.transfer.id,
                p_prices:prices
            });
            if (error) throw error;
            if (!data?.success) throw new Error(data?.message || 'Transfer approval failed.');

            let imageWarnings = 0;
            for (const job of (data.image_copies || [])) {
                try {
                    const {error:copyError} = await supabaseClient.storage.from(window.PRODUCT_IMAGE_BUCKET || 'product-images').copy(job.source_path,job.target_path);
                    if (copyError) throw copyError;
                    const {error:updateError} = await supabaseClient.from('products')
                        .update({image_path:job.target_path})
                        .eq('id',job.destination_product_id)
                        .eq('branch_id',approvalState.transfer.to_branch_id);
                    if (updateError) throw updateError;
                } catch (imageError) {
                    imageWarnings++;
                    console.warn('SHIDA transfer image copy did not complete:',imageError);
                }
            }

            const number = approvalState.transfer.transfer_number;
            const destinationBranchName = branchName(approvalState.transfer.to_branch_id);
            window.closeShidaApproveTransferModal();
            await window.loadProductsFromSupabase?.({force:true});
            updateProductSelect();
            await window.loadShidaStockTransfers(true);
            toast(imageWarnings
                ? `Transfer ${number} reviewed. ${imageWarnings} product image(s) could not be copied; update them in the destination branch.`
                : (data.legacy_review
                    ? `Legacy transfer ${number} reviewed. Cost and Selling Prices saved for ${destinationBranchName}; stock was not deducted again.`
                    : `Transfer ${number} approved. Cost and Selling Prices saved for ${destinationBranchName}. Stock is now in transit.`),
                imageWarnings ? 'warning' : 'success');
        } catch (error) {
            console.error('SHIDA stock transfer approval failed:',error);
            toast(error.message || 'Could not approve stock transfer.', 'error');
        } finally {
            if (button) { button.disabled = false; button.innerHTML = '<i class="fa-solid fa-check-double mr-1.5"></i>Approve & Dispatch Stock'; }
        }
    };

    window.rejectShidaStockTransfer = async function (transferId) {
        if (!isBusinessAdmin()) return toast('Only Admin or SuperAdmin can reject requests.', 'error');
        const decision = await askTransferAction({
            title:'Diid codsiga wareejinta',
            message:'Ma hubtaa inaad diidayso codsigan? Stock-ga lagama jarayo branch-ka diraya.',
            reasonLabel:'Sababta diidmada (ikhtiyaari)',
            reasonPlaceholder:'Qor sababta haddii loo baahdo…',
            confirmText:'Haa, Diid',
            danger:true
        });
        if (!decision.confirmed) return;
        try {
            const {data,error} = await supabaseClient.rpc('reject_stock_transfer',{p_transfer_id:transferId,p_reason:decision.reason.trim()});
            if (error) throw error;
            if (!data?.success) throw new Error(data?.message || 'Request could not be rejected.');
            await window.loadShidaStockTransfers(true);
            toast('Codsiga waa la diiday. Stock-ga lama jarin.','success');
        } catch (error) {
            console.error('SHIDA transfer rejection failed:',error);
            toast(error.message || 'Could not reject request.','error');
        }
    };

    window.cancelShidaStockTransfer = async function (transferId) {
        const decision = await askTransferAction({
            title:'Jooji wareejinta',
            message:'Ma hubtaa inaad joojinayso codsigan/wareejintan? Haddii stock-ga hore loo diray, waxaa dib loogu celin doonaa branch-ka diray.',
            confirmText:'Haa, Jooji',
            danger:true
        });
        if (!decision.confirmed) return;
        try {
            const {data,error} = await supabaseClient.rpc('cancel_stock_transfer',{p_transfer_id:transferId});
            if (error) throw error;
            if (!data?.success) throw new Error(data?.message || 'Transfer could not be cancelled.');
            if (data.stock_restored) {
                await window.loadProductsFromSupabase?.({force:true});
                updateProductSelect();
            }
            await window.loadShidaStockTransfers(true);
            toast(data.stock_restored ? 'Wareejinta waa la joojiyay; stock-gii waa lagu celiyay branch-kii diray.' : 'Codsiga waa la joojiyay; stock lama beddelin.','success');
        } catch (error) {
            console.error('SHIDA transfer cancellation failed:',error);
            toast(error.message || 'Could not cancel transfer.','error');
        }
    };

    window.openShidaReceiveTransfer = async function (transferId) {
        const user = window.currentUser;
        if (!user?.branch_id) return toast('Your active branch is missing.','error');
        const modal = $('shida-transfer-receive-modal');
        const list = $('transfer-receive-mapping-list');
        const submit = $('transfer-receive-submit-btn');
        if (!modal || !list) return;
        list.innerHTML = '<div class="text-center text-slate-400 py-6 text-xs"><i class="fa-solid fa-spinner fa-spin mr-2"></i>Loading approved transfer...</div>';
        modal.classList.remove('hidden'); modal.classList.add('flex');
        if (submit) submit.disabled = true;
        try {
            const {data:transfer,error:transferError} = await supabaseClient.from('stock_transfers')
                .select('id,transfer_number,from_branch_id,to_branch_id,status,business_id')
                .eq('id',transferId).single();
            if (transferError) throw transferError;
            if (transfer.to_branch_id !== user.branch_id && !isBusinessAdmin()) throw new Error('This transfer is not addressed to your branch.');
            if (transfer.status !== 'in_transit') throw new Error('This transfer has not been approved or is no longer in transit.');
            const {data:lines,error:lineError} = await supabaseClient.from('stock_transfer_items')
                .select('id,product_name,variant_name,quantity,approved_cost_price,approved_selling_price,destination_product_id,destination_variant_id')
                .eq('transfer_id',transferId).order('created_at',{ascending:true});
            if (lineError) throw lineError;
            if (!lines?.length || lines.some(line => !line.destination_product_id)) throw new Error('Admin approval is incomplete. Contact Admin.');
            // Preview the receiving branch's current balance before adding the incoming quantity.
            // The database receive RPC performs the actual atomic addition (existing quantity + incoming quantity).
            const destinationProductIds = [...new Set(lines.map(line => line.destination_product_id).filter(Boolean))];
            const destinationStock = new Map();
            let destinationStockReadable = true;
            if (destinationProductIds.length) {
                const {data:stockRows,error:stockError} = await supabaseClient.from('inventory_levels')
                    .select('product_id,variant_id,quantity')
                    .eq('branch_id',transfer.to_branch_id)
                    .in('product_id',destinationProductIds);
                if (stockError) {
                    destinationStockReadable = false;
                    console.warn('Could not load receiving branch stock preview:',stockError);
                } else {
                    (stockRows || []).forEach(row => destinationStock.set(`${row.product_id}:${row.variant_id || 'simple'}`,Number(row.quantity || 0)));
                }
            }
            receiveState = {transfer,lines};
            const subtitle = $('transfer-receive-subtitle');
            if (subtitle) subtitle.textContent = `${transfer.transfer_number} · ${branchName(transfer.from_branch_id)} → ${branchName(transfer.to_branch_id)}`;
            list.innerHTML = `<div class="bg-emerald-500/10 border border-emerald-500/20 text-emerald-200 rounded-xl p-3 text-[11px]">Admin/SuperAdmin wuu oggolaaday wareejintan. Hubi tirada aad dhab ahaan heshay, kadib xaqiiji qaabilaadda. Haddii alaabta/variant-ku hore uga jiro branch-kan, tirada cusub waxaa lagu darayaa stock-gii hore; tusaale 10 + 5 = 15. Product labaad oo isku mid ah lama samaynayo.</div>` + lines.map(line => {
                const stockKey = `${line.destination_product_id}:${line.destination_variant_id || 'simple'}`;
                const currentStock = destinationStock.get(stockKey) || 0;
                const incomingQty = Number(line.quantity || 0);
                return `<div class="bg-dark-950 border border-white/5 rounded-xl p-3 space-y-2">
                    <div class="flex justify-between gap-3"><div class="text-xs font-bold text-white">${esc(line.product_name)}${line.variant_name ? ` · ${esc(line.variant_name)}` : ''}</div><div class="text-xs font-black text-gold-300">+ ${esc(moneyQty(line.quantity))}</div></div>
                    <div class="grid grid-cols-3 gap-2">
                        <div class="rounded-lg bg-white/5 p-2"><div class="text-[9px] text-slate-500">Stock hore</div><div class="text-xs font-bold text-white">${destinationStockReadable ? esc(moneyQty(currentStock)) : '—'}</div></div>
                        <div class="rounded-lg bg-white/5 p-2"><div class="text-[9px] text-slate-500">Soo galaya</div><div class="text-xs font-bold text-gold-300">+ ${esc(moneyQty(incomingQty))}</div></div>
                        <div class="rounded-lg bg-emerald-500/10 p-2"><div class="text-[9px] text-emerald-300">Kadib qaabilaad</div><div class="text-xs font-black text-emerald-300">${destinationStockReadable ? esc(moneyQty(currentStock + incomingQty)) : '—'}</div></div>
                    </div>
                    <div class="text-[10px] text-slate-400">Cost Price: ${esc(moneyPrice(line.approved_cost_price))} · Selling Price: ${esc(moneyPrice(line.approved_selling_price))}</div>
                </div>`;
            }).join('');
            if (submit) submit.disabled = false;
        } catch (error) {
            console.error('SHIDA transfer receipt form failed:',error);
            list.innerHTML = `<div class="text-rose-300 text-xs">Could not open receipt form: ${esc(error.message || 'Unknown error')}</div>`;
            if (submit) submit.disabled = true;
        }
    };

    window.closeShidaTransferReceiveModal = function () {
        const modal = $('shida-transfer-receive-modal');
        if (modal) { modal.classList.add('hidden'); modal.classList.remove('flex'); }
        receiveState = null;
    };

    window.submitShidaReceiveTransfer = async function () {
        if (!receiveState) return;
        const button = $('transfer-receive-submit-btn');
        // The receive modal itself is the in-app confirmation. Do not show a
        // second native browser confirm() after the cashier presses its button.
        if (button) { button.disabled = true; button.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-1.5"></i>Saving receipt...'; }
        try {
            const {data,error} = await supabaseClient.rpc('receive_stock_transfer',{
                p_transfer_id:receiveState.transfer.id,
                p_mappings:[]
            });
            if (error) throw error;
            if (!data?.success) throw new Error(data?.message || 'Receipt was not confirmed.');
            window.closeShidaTransferReceiveModal();
            await window.loadProductsFromSupabase?.({force:true});
            updateProductSelect();
            await window.loadShidaStockTransfers(true);
            toast('Transfer received. Destination branch stock has been updated.','success');
        } catch (error) {
            console.error('SHIDA transfer receive failed:',error);
            toast(error.message || 'Could not receive stock transfer.','error');
        } finally {
            if (button) { button.disabled = false; button.innerHTML = '<i class="fa-solid fa-check mr-1.5"></i>Confirm Received & Add Stock'; }
        }
    };

    window.loadShidaStockTransfersView = async function () {
        const user = window.currentUser;
        if (!user?.business_id || !user?.branch_id) return;
        if (draftBranchId && draftBranchId !== user.branch_id) draft = [];
        draftBranchId = user.branch_id;
        updateRouteLabels();
        renderDraft();
        try {
            await window.loadProductsFromSupabase?.();
            updateProductSelect();
            await window.loadShidaStockTransfers();
        } catch (error) {
            console.error('SHIDA transfer tab initialization failed:',error);
            toast(error.message || 'Stock transfer screen could not be loaded.','error');
        }
    };

    const originalSwitchTab = window.switchTab;
    if (typeof originalSwitchTab === 'function' && !originalSwitchTab.__shidaStockTransferWrapped) {
        const wrapped = async function (tabId) {
            const result = await originalSwitchTab.apply(this, arguments);
            if (tabId === 'transfers') await window.loadShidaStockTransfersView();
            return result;
        };
        wrapped.__shidaStockTransferWrapped = true;
        window.switchTab = wrapped;
    }

    document.addEventListener('change',(event) => {
        if (event.target?.id === 'shida-branch-select') {
            draft = [];
            draftBranchId = event.target.value || '';
            updateRouteLabels();
            renderDraft();
            if (document.getElementById('tab-transfers')?.classList.contains('hidden') === false) {
                window.loadShidaStockTransfersView();
            }
        }
    });
})();
