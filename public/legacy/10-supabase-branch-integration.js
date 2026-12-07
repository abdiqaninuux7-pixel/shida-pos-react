/* SHIDA legacy runtime: shida-supabase-branch-integration (original line 6764). */
(function () {
    const $ = (id) => document.getElementById(id);

    window.loadShidaBranches = async function () {
        const user = window.currentUser;
        const holder = $('shida-branch-context');
        const select = $('shida-branch-select');
        if (!user?.business_id || !holder || !select) return;

        const { data, error } = await supabaseClient
            .from('branches')
            .select('id,name,code,base_currency,allowed_currencies,usd_to_slsh_rate,gbp_to_usd_rate,rate_updated_at')
            .eq('business_id', user.business_id)
            .order('name', { ascending: true });

        if (error) throw error;
        const branches = data || [];
        if (!branches.length) throw new Error('No branch has been assigned to this account.');

        const assigned = branches.find(b => b.id === user.branch_id);
        if (!assigned) {
            if (branches.length === 1) user.branch_id = branches[0].id;
            else throw new Error('Your account does not have a default branch assigned.');
        }

        select.innerHTML = branches.map(b =>
            `<option value="${b.id}">${String(b.name).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}</option>`
        ).join('');
        select.value = user.branch_id;

        const canSwitch = ['SuperAdmin', 'Admin'].includes(user.role);
        select.disabled = !canSwitch || branches.length < 2;
        holder.classList.remove('hidden');
        holder.classList.add('flex');

        if (!select.dataset.bound) {
            select.addEventListener('change', async () => {
                const nextBranch = select.value;
                if (!nextBranch || nextBranch === window.currentUser?.branch_id) return;
                if (!['SuperAdmin', 'Admin'].includes(window.currentUser?.role)) return;

                select.disabled = true;
                try {
                    window.currentUser.branch_id = nextBranch;
                    window.activeShift = null;
                    window.cart = [];
                    window.shidaAccountStateReady = false;
                    await window.loadShidaAccountState();
                    await window.initPosData();
                    window.switchTab('dashboard');
                    showToast('Branch changed. Data now shows the selected branch.', 'success');
                } catch (e) {
                    showToast('Could not switch branch: ' + (e.message || 'Unknown error'), 'error');
                } finally {
                    select.disabled = !['SuperAdmin', 'Admin'].includes(window.currentUser?.role) ||
                        select.options.length < 2;
                }
            });
            select.dataset.bound = '1';
        }
    };

    if (typeof window.handleLogin === 'function' && !window.handleLogin.__shidaSupabaseWrapped) {
        const original = window.handleLogin;
        const wrapped = async function (event) {
            await original.call(this, event);
            if (window.currentUser) {
                try {
                    await window.loadShidaBranches();
                } catch (e) {
                    console.error('Branch initialization failed:', e);
                    showToast(e.message || 'Branch setup is incomplete.', 'error');
                    await supabaseClient.auth.signOut();
                    window.currentUser = null;
                    $('login-modal')?.classList.remove('hidden');
                    $('login-modal')?.classList.add('flex');
                }
            }
        };
        wrapped.__shidaSupabaseWrapped = true;
        window.handleLogin = wrapped;
    }

    // Explicit login is required. Do not silently restore a previous user session.
    window.restoreShidaSession = async function () { return null; };

    // Demo login and demo browser database are removed. Supabase Auth is the sole login provider.
})();
