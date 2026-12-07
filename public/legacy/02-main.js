/* SHIDA legacy runtime: inline script (original line 2745). */
const supabaseClient = window.supabase.createClient(
        window.SHIDA_SUPABASE_URL,
        window.SHIDA_SUPABASE_PUBLISHABLE_KEY,
        {
            auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false }
        }
    );
    window.supabaseClient = supabaseClient;

    // SHIDA Supabase account state: operational and user state is persisted in Supabase.
    // Auth session persistence and automatic refresh keep the POS signed in during normal work.
    window.shidaUserPrefs = { theme: 'dark', language: 'en', sidebar_collapsed: false, last_customer: null };
    window.shidaAccountStateReady = false;
    window.shidaRemoteSaveTimers = Object.create(null);
    window.shidaLegacyStorageKeys = [
        'shida_exchange_rate','shida_active_shift','shida_pos_cart','shida_theme',
        'shida_sidebar_collapsed','shida-language','shida_last_customer'
    ];
    window.shidaDebouncedRemoteSave = function(key, task, delay = 350) {
        clearTimeout(window.shidaRemoteSaveTimers[key]);
        window.shidaRemoteSaveTimers[key] = setTimeout(() => {
            Promise.resolve().then(task).catch(err => console.error('Local save failed (' + key + '):', err));
        }, delay);
    };
    window.saveShidaUserPrefs = async function(force = false) {
        const u = window.currentUser;
        if (!u?.id || (!window.shidaAccountStateReady && !force)) return;
        const prefs = window.shidaUserPrefs || {};
        const row = {
            user_id: u.id,
            business_id: u.business_id || null,
            theme: prefs.theme === 'light' ? 'light' : 'dark',
            language: prefs.language === 'so' ? 'so' : 'en',
            sidebar_collapsed: prefs.sidebar_collapsed === true,
            last_customer: prefs.last_customer || null,
            updated_at: new Date().toISOString()
        };
        const { error } = await supabaseClient.from('shida_user_preferences').upsert(row, { onConflict: 'user_id' });
        if (error) throw error;
    };
    window.saveShidaCartToSupabase = function() {
        const u = window.currentUser;
        if (!u?.id || !window.shidaAccountStateReady) return;
        const items = Array.isArray(window.cart) ? window.cart : [];
        const cartBusinessId = u.business_id || null;
        const cartBranchId = u.branch_id;
        window.shidaDebouncedRemoteSave('cart', async () => {
            const { error } = await supabaseClient.from('shida_pos_carts').upsert({
                user_id: u.id, business_id: cartBusinessId, branch_id: cartBranchId,
                items, updated_at: new Date().toISOString()
            }, { onConflict: 'user_id,branch_id' });
            if (error) throw error;
        }, 300);
    };
    window.loadShidaAccountState = async function() {
        const u = window.currentUser;
        if (!u?.id) throw new Error('Login is required before loading local settings.');
        window.shidaAccountStateReady = false;
        const [prefResult, cartResult] = await Promise.all([
            supabaseClient.from('shida_user_preferences').select('*').eq('user_id', u.id).maybeSingle(),
            supabaseClient.from('shida_pos_carts').select('items').eq('user_id', u.id).eq('branch_id', u.branch_id).maybeSingle()
        ]);
        if (prefResult.error) throw prefResult.error;
        if (cartResult.error) throw cartResult.error;

        // Real account preferences only. The old standalone demo cart is never imported.
        const localPrefs = prefResult.data || {
            theme: 'dark', language: 'en', sidebar_collapsed: false, last_customer: null
        };
        window.shidaUserPrefs = {
            theme: localPrefs.theme === 'light' ? 'light' : 'dark',
            language: localPrefs.language === 'so' ? 'so' : 'en',
            sidebar_collapsed: localPrefs.sidebar_collapsed === true,
            last_customer: localPrefs.last_customer || null
        };
        window.cart = Array.isArray(cartResult.data?.items) ? cartResult.data.items : [];

        if (!prefResult.data) await window.saveShidaUserPrefs(true);
        if (!cartResult.data) {
            const { error } = await supabaseClient.from('shida_pos_carts').upsert({
                user_id: u.id, business_id: u.business_id || null, branch_id: u.branch_id || null,
                items: window.cart, updated_at: new Date().toISOString()
            }, { onConflict: 'user_id,branch_id' });
            if (error) throw error;
        }

        // Exchange rate is business-wide, never read from a device's stale local copy.
        if (u.business_id) {
            const { data: businessSettings, error: rateError } = await supabaseClient
                .from('shida_business_settings').select('exchange_rate')
                .eq('business_id', u.business_id).maybeSingle();
            if (rateError) throw rateError;
            window.exchangeRate = Number(businessSettings?.exchange_rate) > 0 ? Number(businessSettings.exchange_rate) : 11600;
        } else {
            window.exchangeRate = 11600;
        }
        const rateInput = document.getElementById('global-rate');
        if (rateInput) rateInput.value = window.exchangeRate;
        window.applyTheme();
        if (typeof window.setShidaLanguage === 'function') window.setShidaLanguage(window.shidaUserPrefs.language, { localLoad: true });
        if (window.shidaUserPrefs.sidebar_collapsed && window.matchMedia('(min-width: 1024px)').matches) {
            document.body.classList.add('sidebar-collapsed');
            const icon = document.getElementById('sidebar-collapse-icon');
            if (icon) icon.className = 'fa-solid fa-angles-right';
        } else {
            document.body.classList.remove('sidebar-collapsed');
        }
        window.shidaAccountStateReady = true;
        // Remove only legacy SHIDA app-state keys after their migration has succeeded.
        window.shidaLegacyStorageKeys.forEach(key => { try { localStorage.removeItem(key); } catch (_) {} });
        if (window.shidaRealtimeChannel) { try { await supabaseClient.removeChannel(window.shidaRealtimeChannel); } catch (_) {} }
        let localChannel = supabaseClient.channel('shida-local-' + u.id)
            .on('postgres_changes', { event: '*', schema: 'public', table: 'shida_user_preferences', filter: 'user_id=eq.' + u.id }, payload => {
                if (!payload.new) return;
                window.shidaUserPrefs = { theme: payload.new.theme === 'light' ? 'light' : 'dark', language: payload.new.language === 'so' ? 'so' : 'en', sidebar_collapsed: payload.new.sidebar_collapsed === true, last_customer: payload.new.last_customer || null };
                window.applyTheme();
                if (typeof window.setShidaLanguage === 'function') window.setShidaLanguage(window.shidaUserPrefs.language, { localLoad: true });
            })
            .on('postgres_changes', { event: '*', schema: 'public', table: 'shida_pos_carts', filter: 'branch_id=eq.' + u.branch_id }, payload => {
                if (payload.new && String(payload.new.user_id) === String(u.id) && String(payload.new.branch_id) === String(window.currentUser?.branch_id) && Array.isArray(payload.new.items)) { window.cart = payload.new.items; if (typeof window.renderCart === 'function') window.renderCart(); }
            });
        if (u.business_id) localChannel = localChannel.on('postgres_changes', { event: '*', schema: 'public', table: 'shida_business_settings', filter: 'business_id=eq.' + u.business_id }, payload => {
            const rate = Number(payload.new?.exchange_rate);
            if (rate > 0) { window.exchangeRate = rate; if (window.shidaCurrencyState?.branch) window.renderShidaRateHeader?.(); else { const field = document.getElementById('global-rate'); if (field && document.activeElement !== field) field.value = rate; } }
        });
        window.shidaRealtimeChannel = localChannel.subscribe();
        if (typeof window.renderCart === 'function') window.renderCart();
        return true;
    };

    // Professional POS sound effects: short scanner, register, confirmation and alert cues.
    // Kept subtle and brief so they suit a business/accounting application.
    window.playBeep = function(type = 'success') {
        try {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return;
            const ctx = window.shidaAudioContext || (window.shidaAudioContext = new AudioCtx());
            if (ctx.state === 'suspended') ctx.resume().catch(() => {});
            const t0 = ctx.currentTime;

            const tone = (freq, at, duration, volume = 0.035, wave = 'sine', endFreq = null) => {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = wave;
                osc.frequency.setValueAtTime(freq, at);
                if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, at + duration);
                gain.gain.setValueAtTime(0.0001, at);
                gain.gain.exponentialRampToValueAtTime(volume, at + 0.008);
                gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
                osc.connect(gain); gain.connect(ctx.destination);
                osc.start(at); osc.stop(at + duration + 0.01);
            };

            const noiseClick = (at, duration = 0.025, volume = 0.012) => {
                const buffer = ctx.createBuffer(1, Math.max(1, Math.floor(ctx.sampleRate * duration)), ctx.sampleRate);
                const data = buffer.getChannelData(0);
                for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
                const source = ctx.createBufferSource();
                const gain = ctx.createGain();
                const filter = ctx.createBiquadFilter();
                filter.type = 'highpass'; filter.frequency.value = 1800;
                source.buffer = buffer; gain.gain.setValueAtTime(volume, at);
                gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
                source.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
                source.start(at); source.stop(at + duration);
            };

            switch (type) {
                case 'tab':
                case 'click':
                    noiseClick(t0, 0.018, 0.009);
                    tone(1150, t0, 0.035, 0.009, 'sine');
                    break;
                case 'login':
                    noiseClick(t0, 0.025, 0.012);
                    tone(520, t0 + 0.025, 0.085, 0.026, 'sine');
                    tone(780, t0 + 0.115, 0.11, 0.024, 'sine');
                    break;
                case 'sale':
                    // Register confirmation: mechanical tick followed by a warm two-part cash tone.
                    noiseClick(t0, 0.035, 0.025);
                    tone(880, t0 + 0.025, 0.11, 0.035, 'triangle');
                    tone(1174.66, t0 + 0.14, 0.16, 0.03, 'sine');
                    tone(1567.98, t0 + 0.14, 0.13, 0.012, 'sine');
                    break;
                case 'error':
                    tone(240, t0, 0.13, 0.035, 'square', 185);
                    tone(185, t0 + 0.16, 0.13, 0.03, 'square', 145);
                    break;
                case 'warning':
                    tone(440, t0, 0.10, 0.024, 'triangle');
                    tone(440, t0 + 0.15, 0.10, 0.024, 'triangle');
                    break;
                case 'success':
                default:
                    noiseClick(t0, 0.02, 0.012);
                    tone(740, t0 + 0.02, 0.075, 0.026, 'sine');
                    tone(988, t0 + 0.105, 0.09, 0.024, 'sine');
                    break;
            }
        } catch (e) {
            // Audio must never block a sale, payment, login, or other POS operation.
        }
    };

    window.products = []; window.sales = []; window.saleReturns = []; window.closedShifts = []; window.debts = []; window.expenses = [];
    window.exchangeRate = 11600; // Canonical rate is loaded from Supabase after login.
    window.currentCheckoutAction = 'Receipt'; window.posSubTab = 'All';
    window.currentUser = null;
    
    window.activeShift = null; // Shared branch shift is read only from Supabase.
    window.cart = []; // User cart is loaded from Supabase after login.
    window.pendingDeleteProductId = null;
    window.isProcessingCheckout = false;
    window.isSavingProduct = false;

    window.sameTimestamp = function(a, b) {
        if (!a || !b) return false;
        const ta = new Date(a).getTime();
        const tb = new Date(b).getTime();
        if (!Number.isFinite(ta) || !Number.isFinite(tb)) return false;
        return ta === tb;
    };

    window.addEventListener('DOMContentLoaded', () => {
        const rate = document.getElementById('global-rate');
        if (rate) rate.value = window.exchangeRate;
        applyTheme();
        const loginModal = document.getElementById('login-modal');
        if (loginModal) { loginModal.classList.remove('hidden'); loginModal.classList.add('flex'); }
        // SECURITY: a new page load must require an explicit email + password login.
        // Do not silently restore a browser-persisted Supabase session into the POS.
        // Sign out the previous persisted session before enabling the login form.
        setTimeout(async () => {
            try {
                await supabaseClient.auth.signOut({ scope: 'local' });
            } catch (authResetError) {
                console.error('Could not clear previous SHIDA login session:', authResetError);
            } finally {
                window.currentUser = null;
                window.activeShift = null;
                window.cart = [];
                window.shidaAccountStateReady = false;
                const modal = document.getElementById('login-modal');
                if (modal) { modal.classList.remove('hidden'); modal.classList.add('flex'); }
            }
        }, 0);
    });

    window.toggleTheme = function() {
        window.isDarkTheme = !window.isDarkTheme;
        window.shidaUserPrefs = window.shidaUserPrefs || {};
        window.shidaUserPrefs.theme = window.isDarkTheme ? 'dark' : 'light';
        applyTheme();
        if (window.shidaAccountStateReady) window.saveShidaUserPrefs();
    }
    window.applyTheme = function() {
        const icon = document.getElementById('theme-icon');
        const isDark = (window.shidaUserPrefs?.theme || 'dark') !== 'light';
        window.isDarkTheme = isDark;
        if(isDark) { document.body.classList.remove('light-theme'); if(icon) icon.className = 'fa-solid fa-sun'; }
        else { document.body.classList.add('light-theme'); if(icon) icon.className = 'fa-solid fa-moon'; }
    }

    window.openCalculatorModal = function() {
        const m = document.getElementById('calculator-modal');
        if(m) { m.classList.remove('hidden'); m.classList.add('flex'); }
    }
    window.closeCalculatorModal = function() {
        const m = document.getElementById('calculator-modal');
        if(m) { m.classList.add('hidden'); m.classList.remove('flex'); }
    }
    window.calcAppend = function(val) {
        const disp = document.getElementById('calc-display');
        if(disp.value === '0' || disp.value === 'Error') disp.value = val;
        else disp.value += val;
    }
    window.calcClear = function() {
        document.getElementById('calc-display').value = '0';
    }
    window.calcBack = function() {
        const disp = document.getElementById('calc-display');
        if(disp.value.length > 1) disp.value = disp.value.slice(0, -1);
        else disp.value = '0';
    }
    window.calcCompute = function() {
        const disp = document.getElementById('calc-display');
        try {
            disp.value = eval(disp.value.replace(/×/g, '*').replace(/÷/g, '/'));
        } catch(e) {
            disp.value = 'Error';
        }
    }

    window.initPosData = async function() {
        try {
            if (window.currentUser?.business_id && window.currentUser?.role !== 'SuperAdmin') {
                const { data: bizCheck } = await supabaseClient.from('businesses').select('is_active, custom_suspension_msg').eq('id', window.currentUser.business_id).maybeSingle();
                if (bizCheck && bizCheck.is_active === false) {
                    const msg = bizCheck.custom_suspension_msg || 'Account suspended. Please contact Super Admin.';
                    await logoutSystem();
                    throw new Error(msg);
                }
            }

            if (window.currentUser?.business_id && window.currentUser?.branch_id) {
                try {
                    const { data: activeShiftData } = await supabaseClient.from('active_shifts').select('*').eq('business_id', window.currentUser.business_id).eq('branch_id', window.currentUser.branch_id).maybeSingle();
                    if (activeShiftData) {
                        window.activeShift = {
                            shiftType: activeShiftData.shift_type || 'Daily',
                            employeeId: activeShiftData.employee_id,
                            employeeName: activeShiftData.employee_name,
                            openedAt: activeShiftData.opened_at,
                            shiftId: activeShiftData.id
                        };
                    } else {
                        window.activeShift = null;
                    }
                } catch(e) {
                    console.error("Shift load error:", e);
                }
            }

            await loadProductCategories();
            await loadProductsFromSupabase();
            window.renderProductCategoryControls();
            switchTab('dashboard');

            // Dashboard must render only after BOTH sales and returns are loaded.
            // Loading these independently caused device-dependent totals (race condition).
            setTimeout(async () => {
                try {
                    await Promise.all([
                        loadSalesFromSupabase(),
                        loadSaleReturnsFromSupabase()
                    ]);
                    renderDashboard();
                } catch (dashboardLoadError) {
                    console.error('Dashboard data sync failed:', dashboardLoadError);
                }
                // Dashboard needs the latest closed shifts, but not the full debt/expense histories.
                // Debts and expenses are loaded lazily when the user opens those tabs.
                await loadClosedShiftsFromSupabase();
                renderDashboard();
            }, 50);

        } catch (err) { 
            showToast(err.message || 'Initialization error.', 'error');
            console.error(err); 
        }
    }

    // OPTIMIZED MANUAL & INSTANT REFRESH WITH FULL STOCK & DATA SYNC
    window.manualRefreshData = async function() {
        showToast('Refreshing system & inventory stock...', 'success');
        try {
            const coreResults = await Promise.allSettled([
                loadProductsFromSupabase(),
                loadProductCategories(),
                loadSalesFromSupabase(),
                loadSaleReturnsFromSupabase()
            ]);
            await Promise.allSettled([
                loadDebtsFromSupabase(),
                loadExpensesFromSupabase(),
                loadClosedShiftsFromSupabase()
            ]);
            renderCatalog();
            renderInventoryTable();
            renderDashboard();
            renderShiftReportWidget();
            showToast('System data & stock refreshed successfully!', 'success');
            playBeep('success');
        } catch(e) {
            showToast('Refresh failed: ' + e.message, 'error');
            playBeep('error');
        }
    }

    window.handleLogin = async function(e) {
        e.preventDefault();
        const emailInput = document.getElementById('login-email').value.trim();
        const pass = document.getElementById('login-pass').value.trim();
        const loginBtn = document.getElementById('login-submit-btn');
        const loginBtnText = document.getElementById('login-btn-text');
        const errBanner = document.getElementById('login-error-banner');
        if(errBanner) errBanner.classList.add('hidden');
        
        if (loginBtn) loginBtn.disabled = true;
        if (loginBtnText) loginBtnText.innerHTML = `<i class="fa-solid fa-spinner fa-spin mr-2"></i> LOADING...`;

        try {
            const { data: authData, error: authErr } = await supabaseClient.auth.signInWithPassword({ email: emailInput, password: pass });
            if (authErr) throw authErr;
            const { data: profile, error: profileErr } = await supabaseClient.from('profiles').select('role, business_id, branch_id, full_name').eq('id', authData.user.id).single();
            if (profileErr || !profile) throw new Error('Profile not found.');

            if (profile.role !== 'SuperAdmin' && profile.business_id) {
                const { data: bizData } = await supabaseClient.from('businesses').select('is_active, expiry_date, custom_suspension_msg').eq('id', profile.business_id).maybeSingle();
                if (bizData) {
                    const now = new Date().getTime();
                    const isExpired = bizData.expiry_date ? new Date(bizData.expiry_date).getTime() < now : false;
                    if (bizData.is_active === false || isExpired) {
                        const customReason = bizData.custom_suspension_msg || 'Account suspended or monthly subscription expired. Please contact Super Admin.';
                        await supabaseClient.auth.signOut();
                        throw new Error(customReason);
                    }
                }
            }

            window.currentUser = { id: authData.user.id, email: authData.user.email, role: profile.role, business_id: profile.business_id, branch_id: profile.branch_id, fullName: profile.full_name || authData.user.email };
            document.getElementById('login-modal').classList.add('hidden'); document.getElementById('login-modal').classList.remove('flex');
            document.getElementById('user-role-badge').textContent = window.currentUser.role;

            const superAdminBtn = document.getElementById('tab-btn-superadmin');
            if (window.currentUser.role === 'SuperAdmin') {
                if(superAdminBtn) superAdminBtn.classList.remove('hidden');
                if(superAdminBtn) superAdminBtn.classList.add('flex');
            } else {
                if(superAdminBtn) superAdminBtn.classList.add('hidden');
                if(superAdminBtn) superAdminBtn.classList.remove('flex');
            }

            const expensesNavBtn = document.getElementById('tab-btn-expenses');
            if (window.currentUser.role === 'Cashier') {
                const addBtn1 = document.getElementById('header-add-btn'); if(addBtn1) addBtn1.style.display = 'none';
                const addBtn2 = document.getElementById('pos-add-btn'); if(addBtn2) addBtn2.style.display = 'none';
                const addBtn3 = document.getElementById('inv-add-btn'); if(addBtn3) addBtn3.style.display = 'none'; const catBtn = document.getElementById('manage-categories-btn'); if(catBtn) catBtn.style.display = 'none';
                if (expensesNavBtn) expensesNavBtn.style.display = 'none';
            } else {
                const addBtn1 = document.getElementById('header-add-btn'); if(addBtn1) addBtn1.style.display = 'flex';
                const addBtn2 = document.getElementById('pos-add-btn'); if(addBtn2) addBtn2.style.display = 'flex';
                const addBtn3 = document.getElementById('inv-add-btn'); if(addBtn3) addBtn3.style.display = 'flex'; const catBtn = document.getElementById('manage-categories-btn'); if(catBtn) catBtn.style.display = 'flex';
                if (expensesNavBtn) expensesNavBtn.style.display = 'flex';
            }

            showToast(`Logged in as ${profile.role}!`, 'success');
            playBeep('login');
            await window.loadShidaAccountState();
            await window.initPosData();
            renderShiftReportWidget();
        } catch (err) { 
            if(errBanner) {
                errBanner.textContent = err.message || 'Login failed.';
                errBanner.classList.remove('hidden');
            }
            showToast(err.message || 'Login failed.', 'error'); 
            playBeep('error'); 
        } finally {
            if (loginBtn) loginBtn.disabled = false;
            if (loginBtnText) loginBtnText.textContent = `LOGIN SYSTEM`;
        }
    }

    window.startExplicitShift = async function(shiftType) {
        if (!window.currentUser?.business_id || !window.currentUser?.branch_id) { showToast('Business or branch context not found.', 'error'); return; }
        try {
            // A branch has ONE shared register. Never delete/replace an open shift.
            const { data: existing, error: readError } = await supabaseClient.from('active_shifts').select('*')
                .eq('business_id', window.currentUser.business_id).eq('branch_id', window.currentUser.branch_id).maybeSingle();
            if (readError) throw readError;
            if (existing) {
                window.activeShift = { shiftType: existing.shift_type || 'Daily', employeeId: existing.employee_id,
                    employeeName: existing.employee_name, openedAt: existing.opened_at, shiftId: existing.id };
                renderShiftReportWidget();
                showToast(`Shared shift is already open by ${existing.employee_name || 'staff'}. You can work in this shift.`, 'success');
                return;
            }
            const openedTime = new Date().toISOString();
            const { data, error } = await supabaseClient.from('active_shifts').insert([{
                business_id: window.currentUser.business_id, branch_id: window.currentUser.branch_id,
                employee_id: window.currentUser.id, employee_name: window.currentUser.fullName,
                shift_type: shiftType, opened_at: openedTime
            }]).select('*').single();
            if (error) throw error;
            window.activeShift = { shiftType, employeeId: data.employee_id, employeeName: data.employee_name, openedAt: data.opened_at, shiftId: data.id };
            renderShiftReportWidget(); showToast(`${shiftType} shared shift opened successfully!`, 'success'); playBeep('success');
        } catch(e) { showToast('Shift was NOT saved: ' + e.message, 'error'); playBeep('error'); }
    }

    // Product photos are stored in Supabase Storage; products.image_path stores only the object path.
    window.PRODUCT_IMAGE_BUCKET = 'product-images';
    window.pendingProductImageFile = null;

    window.getProductImagePublicUrl = function(imagePath) {
        const value = String(imagePath || '').trim();
        if (!value) return '';
        // External URLs and inline data images remain supported. Supabase objects are private
        // and receive a short-lived signed URL in the branch-scoped product loader below.
        if (/^(https?:\/\/|data:image\/)/i.test(value)) return value;
        return '';
    };

    window.uploadProductImageToStorage = async function(file, productId, businessId, branchId) {
        const allowedTypes = {
            'image/jpeg': 'jpg',
            'image/png': 'png',
            'image/webp': 'webp',
            'image/gif': 'gif'
        };
        if (!file || !allowedTypes[file.type]) {
            throw new Error('Choose a JPG, PNG, WEBP, or GIF image.');
        }
        if (file.size > 5 * 1024 * 1024) {
            throw new Error('Product image must be 5 MB or smaller.');
        }
        if (!businessId || !branchId) {
            throw new Error('Business or branch context is missing. Sign in with an assigned SHIDA account.');
        }

        const extension = allowedTypes[file.type];
        const objectPath = `${businessId}/${branchId}/${productId}/${Date.now()}-${Math.random().toString(36).slice(2, 9)}.${extension}`;
        const { error } = await supabaseClient.storage
            .from(window.PRODUCT_IMAGE_BUCKET)
            .upload(objectPath, file, {
                cacheControl: '3600',
                contentType: file.type,
                upsert: false
            });
        if (error) throw error;
        return objectPath;
    };

    window.removeStoredProductImage = async function(objectPath) {
        const value = String(objectPath || '').trim();
        if (!value || /^(https?:\/\/|data:image\/)/i.test(value)) return;
        const { error } = await supabaseClient.storage
            .from(window.PRODUCT_IMAGE_BUCKET)
            .remove([value]);
        if (error) throw error;
    };

    
    window.loadProductsFromSupabase = async function() {
        try {
            const user = window.currentUser;
            if (!user?.business_id || !user?.branch_id) {
                window.products = [];
                renderCatalog();
                renderInventoryTable();
                return;
            }

            const [productResult, variantResult, inventoryResult] = await Promise.all([
                supabaseClient.from('products').select('id,business_id,branch_id,name,type,category,size,color,cost_price,selling_price,min_selling_price,discount_type,discount_value,discount_is_active,source,image_path,is_active,created_at')
                    .eq('business_id', user.business_id).eq('is_active', true),
                supabaseClient.from('product_variants').select('id,business_id,product_id,variant_name,is_active,created_at')
                    .eq('business_id', user.business_id).eq('is_active', true)
                    .order('created_at', { ascending: true }),
                supabaseClient.from('inventory_levels').select('product_id,variant_id,quantity')
                    .eq('business_id', user.business_id).eq('branch_id', user.branch_id)
            ]);
            if (productResult.error) throw productResult.error;
            if (variantResult.error) throw variantResult.error;
            if (inventoryResult.error) throw inventoryResult.error;

            const inventory = new Map();
            (inventoryResult.data || []).forEach(row => {
                inventory.set(`${row.product_id}:${row.variant_id || 'simple'}`, Number(row.quantity || 0));
            });

            const variantsByProduct = {};
            (variantResult.data || []).forEach(v => {
                const key = String(v.product_id);
                if (!variantsByProduct[key]) variantsByProduct[key] = [];
                variantsByProduct[key].push({
                    id: v.id,
                    variant_name: v.variant_name,
                    stock: inventory.get(`${v.product_id}:${v.id}`) || 0,
                    is_active: v.is_active === true
                });
            });

            window.products = (productResult.data || []).map(p => {
                const variants = variantsByProduct[String(p.id)] || [];
                const branchStock = variants.length
                    ? variants.reduce((sum, v) => sum + Number(v.stock || 0), 0)
                    : (inventory.get(`${p.id}:simple`) || 0);
                const regularPrice = Number(p.selling_price || 0);
                const discountType = p.discount_type || 'percentage';
                const discountValue = Number(p.discount_value || 0);
                const discountIsActive = p.discount_is_active === true;

                return {
                    id: String(p.id),
                    name: p.name,
                    type: p.type || 'fashion',
                    category: p.category || 'Accessories',
                    size: p.size || '',
                    color: variants.length ? variants.map(v => v.variant_name).join(', ') : (p.color || ''),
                    variants,
                    hasVariants: variants.length > 0,
                    costPrice: Number(p.cost_price || 0),
                    regularPrice,
                    discountType,
                    discountValue,
                    discountIsActive,
                    price: window.calculateProductSalePrice(regularPrice, discountType, discountValue, discountIsActive),
                    minPrice: p.min_selling_price !== null && p.min_selling_price !== undefined
                        ? Number(p.min_selling_price) : null,
                    stock: branchStock,
                    imagePath: p.image_path || '',
                    image: window.getProductImagePublicUrl(p.image_path),
                    source: p.source || 'Stock',
                    business_id: p.business_id,
                    branch_id: user.branch_id
                };
            });

            renderCatalog();
            renderInventoryTable();
            window.renderProductCategoryControls?.();
        } catch (e) {
            console.error('Error loading SHIDA products/inventory:', e);
            showToast('Products could not be loaded from Supabase: ' + (e.message || 'Unknown error'), 'error');
        }
    };

window.loadSalesFromSupabase = async function() {
        if (!window.currentUser?.business_id && window.currentUser?.role !== 'SuperAdmin') return;
        try {
            let query = supabaseClient.from('sales').select('id,business_id,branch_id,invoice_number,customer_name,customer_phone,phone,total,discount,method,date,currency,exchange_rate_to_usd,total_usd,zaad_usd,zaad_slsh,edahab_usd,edahab_slsh,shift_type,shift_employee_id,shift_employee_name,shift_opened_at,created_at').order('created_at', { ascending: false });
            if (window.currentUser?.role !== 'SuperAdmin' && window.currentUser?.business_id) {
                query = query.eq('business_id', window.currentUser.business_id)
                    .eq('branch_id', window.currentUser.branch_id);
            }
            const { data: salesData, error: sErr } = await query;
            if (sErr) throw sErr;
            if (!salesData) { window.sales = []; return; }
            
            const saleIds = salesData.map(s => s.id);
            const { data: itemsData, error: itemsErr } = await supabaseClient
                .from('sale_items').select('*').in('sale_id', saleIds);
            if (itemsErr) throw itemsErr;

            const itemsMap = {};
            if (itemsData) {
                itemsData.forEach(item => {
                    if (!itemsMap[item.sale_id]) itemsMap[item.sale_id] = [];
                    itemsMap[item.sale_id].push({ id: String(item.product_id), name: item.name, qty: item.qty, price: item.price, cost_price: item.cost_price || 0, originalPrice: item.original_price, discountType: item.discount_type || null, discountValue: item.discount_value || 0, discountAmount: item.discount_amount || 0, variantId: item.variant_id || null, variantName: item.variant_name || null });
                });
            }

            window.sales = salesData.map(s => {
                return {
                    id: s.id, customerName: s.customer_name || 'Walk-in', phone: s.phone || '-',
                    total: s.total, currency: s.currency || 'USD', exchangeRateToUsd: Number(s.exchange_rate_to_usd || 1), totalUsd: Number(s.total_usd ?? (Number(s.total || 0) * Number(s.exchange_rate_to_usd || 1))), discount: s.discount || 0, method: s.method, date: s.date,
                    zaadUsd: s.zaad_usd || 0, zaadSlsh: s.zaad_slsh || 0, edahabUsd: s.edahab_usd || 0, edahabSlsh: s.edahab_slsh || 0,
                    items: itemsMap[s.id] || [], shiftType: s.shift_type || 'Daily', shiftEmployeeId: s.shift_employee_id || null, shiftEmployeeName: s.shift_employee_name || 'Staff', shiftOpenedAt: s.shift_opened_at || null,
                    business_id: s.business_id, branch_id: s.branch_id,
                    createdAt: s.created_at ? new Date(s.created_at).getTime() : 0
                };
            });
            renderShiftReportWidget();
            renderSalesTable();
            // Do not render dashboard here: sale returns may still be loading.
        } catch (e) { console.error('Error loading sales:', e); }
    }

    window.loadSaleReturnsFromSupabase = async function() {
        if (!window.currentUser?.business_id && window.currentUser?.role !== 'SuperAdmin') return;
        try {
            let query = supabaseClient.from('sale_returns').select('*');
            if (window.currentUser?.role !== 'SuperAdmin' && window.currentUser?.business_id) {
                query = query.eq('business_id', window.currentUser.business_id)
                    .eq('branch_id', window.currentUser.branch_id);
            }
            const { data, error } = await query;
            if (error) throw error;
            const returnIds = (data || []).map(r => r.id);
            let retItemsData = [];
            if (returnIds.length) {
                const { data: returnItems, error: returnItemsError } = await supabaseClient
                    .from('sale_return_items').select('*').in('return_id', returnIds);
                if (returnItemsError) throw returnItemsError;
                retItemsData = returnItems || [];
            }
            const retItemsMap = {};
            if (retItemsData) {
                retItemsData.forEach(item => {
                    if (!retItemsMap[item.return_id]) retItemsMap[item.return_id] = [];
                    retItemsMap[item.return_id].push({ id: String(item.product_id), name: item.name, qty: item.qty, price: item.price, variantId: item.variant_id || null, variantName: item.variant_name || null });
                });
            }
            window.saleReturns = data ? data.map(r => ({ id: r.id, saleId: r.sale_id, reason: r.reason, total: r.total, returnedAt: r.returned_at, items: retItemsMap[r.id] || [] })) : [];
        } catch(e) { console.error(e); }
    }

    window.loadClosedShiftsFromSupabase = async function() {
        if (!window.currentUser?.business_id && window.currentUser?.role !== 'SuperAdmin') { window.closedShifts = []; return; }
        try {
            let query = supabaseClient.from('closed_shifts').select('id,business_id,branch_id,employee_id,employee_name,opened_by_name,closed_by_name,shift_type,sales_count,total_revenue,total_revenue_native,currency,exchange_rate_to_usd,items_summary,date,closed_at').order('closed_at', { ascending: false });
            if (window.currentUser?.role !== 'SuperAdmin' && window.currentUser?.business_id) {
                query = query.eq('business_id', window.currentUser.business_id);
            }
            const { data, error } = await query;
            if (error) throw error;
            window.closedShifts = data ? data.map(cs => ({
                id: cs.id, businessId: cs.business_id, branchId: cs.branch_id, employeeId: cs.employee_id, employeeName: cs.employee_name || 'Staff', openedByName: cs.opened_by_name || cs.employee_name || 'Staff', closedByName: cs.closed_by_name || cs.employee_name || 'Staff',
                shiftType: cs.shift_type || 'Daily', salesCount: Number(cs.sales_count || 0), totalRevenue: Number(cs.total_revenue || 0), totalRevenueNative: cs.total_revenue_native==null?null:Number(cs.total_revenue_native), currency:cs.currency||'USD', exchangeRateToUsd:Number(cs.exchange_rate_to_usd||1), itemsSummary: cs.items_summary || {}, date: cs.date || cs.closed_at || '-',
                createdAt: cs.closed_at ? new Date(cs.closed_at).getTime() : 0
            })) : [];
            renderDashboardClosedShiftsTable();
        } catch (err) { console.error(err); }
    }

    window.loadDebtsFromSupabase = async function() {
        if (!window.currentUser?.business_id && window.currentUser?.role !== 'SuperAdmin') return;
        try {
            let query = supabaseClient.from('debts')
                .select('id,business_id,branch_id,sale_id,customer_name,phone,currency,exchange_rate_to_usd,original_amount,original_amount_usd,paid_amount,paid_amount_usd,total,status,date,created_at')
                .gt('total', 0).order('created_at', { ascending: false });
            if (window.currentUser?.role !== 'SuperAdmin' && window.currentUser?.business_id) {
                query = query.eq('business_id', window.currentUser.business_id)
                    .eq('branch_id', window.currentUser.branch_id);
            }
            const { data, error } = await query;
            if (error) throw error;
            window.debts = data ? data.map(d => ({ id: String(d.id), saleId: d.sale_id || null, customerName: d.customer_name, phone: d.phone, currency: d.currency || 'USD', exchangeRateToUsd: Number(d.exchange_rate_to_usd || 1), originalAmountUsd: Number(d.original_amount_usd ?? (Number(d.original_amount || 0) * Number(d.exchange_rate_to_usd || 1))), paidAmountUsd: Number(d.paid_amount_usd || 0), total: Number(d.total||0), originalTotal: Number(d.original_amount ?? d.total ?? 0), paidTotal: Number(d.paid_amount||0), status: d.status || (Number(d.total||0)<=0?'PAID':'UNPAID'), date: d.date })) : [];
            renderDebtsTable();
        } catch(e) { console.error(e); }
    }

    window.loadExpensesFromSupabase = async function() {
        if (!window.currentUser?.business_id && window.currentUser?.role !== 'SuperAdmin') return;
        try {
            let query = supabaseClient.from('expenses')
                .select('id,business_id,branch_id,category,description,source,amount,currency,exchange_rate_to_usd,amount_usd,payment_method,expense_date,date,created_at')
                .order('date', { ascending: false });
            if (window.currentUser?.role !== 'SuperAdmin' && window.currentUser?.business_id) {
                query = query.eq('business_id', window.currentUser.business_id)
                    .eq('branch_id', window.currentUser.branch_id);
            }
            const { data, error } = await query;
            if (error) throw error;
            window.expenses = data ? data.map(ex => ({ id: ex.id, desc: ex.description, source: ex.source || ex.payment_method || 'Cash Account', amount: Number(ex.amount || 0), currency: ex.currency || 'USD', exchangeRateToUsd: Number(ex.exchange_rate_to_usd || 1), amountUsd: Number(ex.amount_usd ?? (Number(ex.amount || 0) * Number(ex.exchange_rate_to_usd || 1))), date: ex.expense_date || ex.date || ex.created_at })) : [];
            renderExpensesTable();
        } catch(e) { console.error(e); }
    }

    window.logoutSystem = async function() {
        try {
            const u = window.currentUser;
            if (u?.id && window.shidaAccountStateReady) {
                clearTimeout(window.shidaRemoteSaveTimers?.cart);
                await Promise.allSettled([
                    supabaseClient.from('shida_pos_carts').upsert({ user_id: u.id, business_id: u.business_id || null, branch_id: u.branch_id, items: Array.isArray(window.cart) ? window.cart : [], updated_at: new Date().toISOString() }, { onConflict: 'user_id,branch_id' }),
                    window.saveShidaUserPrefs()
                ]);
            }
            if (window.shidaRealtimeChannel) { try { await supabaseClient.removeChannel(window.shidaRealtimeChannel); } catch (_) {} window.shidaRealtimeChannel = null; }
        } catch (localSaveError) { console.warn('Local state flush before logout:', localSaveError); }
        const { error: signOutError } = await supabaseClient.auth.signOut({ scope: 'local' });
        if (signOutError) throw signOutError;
        window.currentUser = null; window.activeShift = null; window.cart = []; window.shidaAccountStateReady = false;
        window.products = []; window.sales = []; window.saleReturns = []; window.closedShifts = [];
        window.debts = []; window.expenses = []; window.dashboardTodaySales = []; window.dashboardTodayReturns = [];
        window.shidaUserPrefs = { theme: 'dark', language: 'en', sidebar_collapsed: false, last_customer: null };
        document.getElementById('user-role-badge') && (document.getElementById('user-role-badge').textContent = 'User');
        document.getElementById('shida-branch-context')?.classList.add('hidden');
        document.getElementById('tab-btn-superadmin')?.classList.add('hidden');
        document.getElementById('tab-btn-whatsapp-settings')?.classList.add('hidden');
        document.querySelectorAll('.tab-content').forEach(el => el.classList.add('hidden'));
        document.getElementById('login-error-banner')?.classList.add('hidden');
        document.getElementById('login-email') && (document.getElementById('login-email').value = '');
        document.getElementById('login-pass') && (document.getElementById('login-pass').value = '');
        document.getElementById('login-modal').classList.remove('hidden'); document.getElementById('login-modal').classList.add('flex');
        showToast('Logged out. Sign in again to continue.', 'success');
    }

    window.toggleChangePasswordVisibility = function(inputId, button) {
        const input = document.getElementById(inputId); if (!input) return;
        const show = input.type === 'password'; input.type = show ? 'text' : 'password';
        const icon = button?.querySelector('i'); if (icon) icon.className = show ? 'fa-regular fa-eye-slash' : 'fa-regular fa-eye';
        if (button) { button.title = show ? 'Hide password' : 'Show password'; button.setAttribute('aria-label', button.title); }
    };
    window.openChangePasswordModal = function() {
        ['current-password','new-password','confirm-new-password'].forEach(id => { const el=document.getElementById(id); if(el){el.value='';el.type='password';} });
        document.querySelectorAll('#change-pass-modal button[aria-label^="Show"],#change-pass-modal button[aria-label^="Hide"]').forEach(btn=>{const icon=btn.querySelector('i');if(icon)icon.className='fa-regular fa-eye';btn.title='Show password';btn.setAttribute('aria-label','Show password');});
        const m = document.getElementById('change-pass-modal'); if(m) { m.classList.remove('hidden'); m.classList.add('flex'); }
    }
    window.closeChangePasswordModal = function() { const m = document.getElementById('change-pass-modal'); if(m) { m.classList.add('hidden'); m.classList.remove('flex'); } }
    window.saveNewPassword = async function(e) {
        e.preventDefault();
        const oldPass=document.getElementById('current-password')?.value||'';
        const newPass=document.getElementById('new-password')?.value||'';
        const confirmPass=document.getElementById('confirm-new-password')?.value||'';
        const submit=document.getElementById('change-password-submit');
        const user=window.currentUser;
        if(!oldPass||!newPass||!confirmPass){showToast('Fadlan buuxi saddexda meelood.', 'error');return;}
        if(newPass.length<6){showToast('Password-ka cusub ugu yaraan 6 xaraf ha ahaado.', 'error');return;}
        if(newPass!==confirmPass){showToast('Labada password ee cusub isma laha. Fadlan hubi.', 'error');return;}
        if(newPass===oldPass){showToast('Password-ka cusub waa inuu ka duwanaadaa kii hore.', 'error');return;}
        if(!user?.email){showToast('Lama helin email-ka user-ka. Fadlan dib u gal.', 'error');return;}
        if(submit){submit.disabled=true;submit.textContent='Updating...';}
        try {
            // Re-authenticate first so the current password is genuinely verified before changing it.
            const {error:verifyError}=await supabaseClient.auth.signInWithPassword({email:user.email,password:oldPass});
            if(verifyError) throw new Error('Password-kii hore waa khalad. Fadlan mar kale hubi.');
            const {error:updateError}=await supabaseClient.auth.updateUser({password:newPass});
            if(updateError) throw updateError;
            closeChangePasswordModal();
            showToast('Password-ka si guul leh ayaa loo beddelay!', 'success'); playBeep('success');
        } catch (err) { showToast('Password lama beddelin: ' + (err.message||'Khalad ayaa dhacay.'), 'error'); playBeep('error'); }
        finally { if(submit){submit.disabled=false;submit.textContent='Update Password';} }
    }

    window.updateExchangeRate = function(val) {
        const r = parseFloat(val);
        if (!Number.isFinite(r) || r <= 0) return;
        window.exchangeRate = r;
        const u = window.currentUser;
        if (!u?.business_id || !window.shidaAccountStateReady) return;
        window.shidaDebouncedRemoteSave('exchange-rate', async () => {
            const { error } = await supabaseClient.from('shida_business_settings').upsert({
                business_id: u.business_id, exchange_rate: r, updated_by: u.id, updated_at: new Date().toISOString()
            }, { onConflict: 'business_id' });
            if (error) throw error;
            showToast('Exchange rate synced to all devices.', 'success');
        }, 650);
    }

    window.switchTab = async function(tabId) {
        if (!window.currentUser?.id) {
            const login = document.getElementById('login-modal');
            if (login) { login.classList.remove('hidden'); login.classList.add('flex'); }
            return;
        }
        if (tabId === 'expenses' && window.currentUser && window.currentUser.role === 'Cashier') {
            showPermissionModal();
            return;
        }

        document.querySelectorAll('.tab-content').forEach(el => el.classList.add('hidden'));
        document.querySelectorAll('.tab-button').forEach(btn => {
            btn.classList.remove('bg-gold-500', 'text-black', 'shadow-md');
            if(btn.id !== 'tab-btn-superadmin') {
                btn.classList.add('text-slate-400', 'hover:text-white', 'hover:bg-white/5');
            }
        });
        document.getElementById(`tab-${tabId}`).classList.remove('hidden');
        const targetBtn = document.getElementById(`tab-btn-${tabId}`);
        if(targetBtn) { 
            targetBtn.classList.add('bg-gold-500', 'text-black', 'shadow-md'); 
            targetBtn.classList.remove('text-slate-400', 'hover:text-white', 'hover:bg-white/5'); 
        }

        if(tabId === 'dashboard') renderDashboard();
        else if(tabId === 'pos') { renderCatalog(); renderCart(); renderShiftReportWidget(); }
        else if(tabId === 'inventory') renderInventoryTable();
        else if(tabId === 'purchases') loadPurchasesModule();
        else if(tabId === 'sales') { renderSalesTable(); }
        else if(tabId === 'customers') renderCustomersTable();
        else if(tabId === 'debts') renderDebtsTable();
        else if(tabId === 'expenses') renderExpensesTable();
        else if(tabId === 'reports') renderReports();
        else if(tabId === 'closed-shifts') renderDashboardClosedShiftsTable();
        else if(tabId === 'superadmin') renderSuperAdminHub();
    }

    window.renderSuperAdminHub = async function() {
        const tbody = document.getElementById('super-businesses-tbody');
        if(!tbody) return;
        try {
            const { data: businesses, error } = await supabaseClient.from('businesses').select('*');
            if(error) throw error;
            
            let totalSysRev = (window.sales || []).reduce((s, x) => s + (x.total || 0), 0);
            let platformFee = totalSysRev * 0.15;
            
            document.getElementById('super-total-rev').textContent = `$${totalSysRev.toFixed(2)}`;
            document.getElementById('super-platform-fee').textContent = `$${platformFee.toFixed(2)}`;
            document.getElementById('super-biz-count').textContent = businesses ? businesses.length : 1;

            if(!businesses || businesses.length === 0) {
                tbody.innerHTML = `<tr><td colspan="6" class="p-4 text-center text-slate-500">No businesses found in database.</td></tr>`;
                return;
            }

            let profilesMap = {};
            try {
                const { data: profs } = await supabaseClient.from('profiles').select('id, full_name, role');
                if (profs) {
                    profs.forEach(pr => { profilesMap[pr.id] = pr.full_name || pr.role || 'Staff'; });
                }
            } catch(e) {}

            let str = '';
            businesses.forEach(b => {
                const isActive = b.is_active !== false;
                const now = new Date().getTime();
                const expiry = b.expiry_date ? new Date(b.expiry_date).getTime() : (now + 30*24*60*60*1000);
                const isExpired = expiry < now;

                const statusBadge = (isActive && !isExpired)
                    ? `<span class="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-400 font-bold text-[10px] border border-emerald-500/30">ACTIVE</span>`
                    : `<span class="px-2.5 py-1 rounded-full bg-rose-500/20 text-rose-400 font-bold text-[10px] border border-rose-500/30">SUSPENDED / EXPIRED</span>`;
                
                const toggleBtn = (isActive && !isExpired)
                    ? `<button onclick="promptSuspendBusiness('${b.id}')" class="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl cursor-pointer shadow">Suspend / Xir</button>`
                    : `<button onclick="toggleBusinessStatus('${b.id}', true)" class="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl cursor-pointer shadow">Activate / Fur</button>`;

                const openedDateFormatted = b.created_at ? new Date(b.created_at).toISOString().slice(0, 10) : '2026-01-01';
                const expiryDateFormatted = b.expiry_date ? new Date(b.expiry_date).toISOString().slice(0, 10) : new Date(Date.now() + 30*24*60*60*1000).toISOString().slice(0, 10);

                str += `
                    <tr class="border-b border-white/5">
                        <td class="p-3 font-mono text-gold-400 text-[10px]">${b.id}</td>
                        <td class="p-3 font-bold">${b.name}</td>
                        <td class="p-3 text-center font-mono text-slate-300">${openedDateFormatted}</td>
                        <td class="p-3 text-center">
                            <input type="date" value="${expiryDateFormatted}" onchange="updateBusinessExpiry('${b.id}', this.value)" class="bg-dark-900 border border-white/10 rounded-lg px-2 py-1 text-xs text-gold-400 font-mono">
                        </td>
                        <td class="p-3 text-center">${statusBadge}</td>
                        <td class="p-3 text-center space-x-2">${toggleBtn}</td>
                    </tr>
                `;
            });
            tbody.innerHTML = str;
        } catch(e) {
            tbody.innerHTML = `<tr><td colspan="6" class="p-4 text-center text-rose-400">Error loading super admin hub: ${e.message}</td></tr>`;
        }
    }

    window.promptSuspendBusiness = function(bizId) {
        document.getElementById('suspend-biz-id').value = bizId;
        document.getElementById('suspend-custom-msg').value = 'Account suspended due to unpaid monthly subscription or expiry. Please contact Super Admin.';
        const m = document.getElementById('suspension-msg-modal');
        if(m) { m.classList.remove('hidden'); m.classList.add('flex'); }
    }
    window.closeSuspensionMsgModal = function() {
        const m = document.getElementById('suspension-msg-modal');
        if(m) { m.classList.add('hidden'); m.classList.remove('flex'); }
    }

    window.saveCustomSuspensionMessage = async function(e) {
        e.preventDefault();
        const bizId = document.getElementById('suspend-biz-id').value;
        const msg = document.getElementById('suspend-custom-msg').value.trim();
        closeSuspensionMsgModal();
        
        try {
            const { error } = await supabaseClient.from('businesses').update({ is_active: false, custom_suspension_msg: msg }).eq('id', bizId);
            if(error) throw error;
            
            showToast('Business suspended with custom message! Status updated successfully.', 'success');
            playBeep('success');
            await renderSuperAdminHub();
        } catch(e) {
            showToast('Failed to suspend: ' + e.message, 'error');
            playBeep('error');
        }
    }

    window.toggleBusinessStatus = async function(bizId, activate) {
        try {
            const { error } = await supabaseClient.from('businesses').update({ is_active: activate, custom_suspension_msg: null }).eq('id', bizId);
            if(error) throw error;
            showToast(activate ? 'Business activated successfully!' : 'Business suspended successfully!', 'success');
            playBeep('success');
            await renderSuperAdminHub();
        } catch(e) {
            showToast('Failed: ' + e.message, 'error');
            playBeep('error');
        }
    }

    window.updateBusinessExpiry = async function(bizId, newDateStr) {
        try {
            const { error } = await supabaseClient.from('businesses').update({ expiry_date: newDateStr }).eq('id', bizId);
            if(error) throw error;
            showToast('Expiry date updated successfully!', 'success');
            playBeep('success');
            await renderSuperAdminHub();
        } catch(e) {
            showToast('Failed to update expiry: ' + e.message, 'error');
            playBeep('error');
        }
    }

    // Business-wide product categories: stored in Supabase and shared across devices.
    // Super Admin can inspect categories only while an audited support session selects a business.
    window.productCategories = [];
    const DEFAULT_PRODUCT_CATEGORIES = ['Suudhadh', 'Shaadhadh', 'Surwaalo', 'Kabo', 'Accessories', 'Garments'];
    const categoryBusinessId = () => window.currentUser?.business_id || window.platformSupportContext?.business_id || null;
    const isSuperAdminCategoryView = () => window.currentUser?.role === 'SuperAdmin';
    window.renderProductCategoryControls = function() {
        const categories = [...new Set([...(window.productCategories || []).map(c => c.name), ...(window.products || []).map(p => p.category).filter(Boolean)])].sort((a,b) => a.localeCompare(b));
        const chips = document.getElementById('pos-category-chips');
        if (chips) chips.innerHTML = [`<button onclick="setPosCategoryFilter('All')" id="pos-cat-All" class="pos-cat-btn px-4 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer shadow">Dhammaan</button>`, ...categories.map(c => `<button onclick="setPosCategoryFilter(this.dataset.category)" data-category="${window.escapeShidaHTML(c)}" class="pos-cat-btn px-4 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition cursor-pointer border border-white/5">${window.escapeShidaHTML(c)}</button>`)].join('');
        const select = document.getElementById('prod-category');
        if (select) {
            const previous = select.value;
            select.innerHTML = categories.map(c => `<option value="${window.escapeShidaHTML(c)}">${window.escapeShidaHTML(c)}</option>`).join('') || '<option value="">No categories</option>';
            if (categories.includes(previous)) select.value = previous;
        }
        window.setPosCategoryFilter(window.posSubTab || 'All', true);
    };
    window.loadProductCategories = async function() {
        const businessId = categoryBusinessId();
        if (!businessId) {
            window.productCategories = [];
            window.renderProductCategoryControls();
            return;
        }
        try {
            const { data, error } = await supabaseClient.from('product_categories').select('id, name').eq('business_id', businessId).order('name');
            if (error) throw error;
            window.productCategories = data || [];
            // Only a business Admin may seed defaults; Super Admin support view is strictly read-only.
            if (!isSuperAdminCategoryView() && !window.productCategories.length) {
                const seed = DEFAULT_PRODUCT_CATEGORIES.map(name => ({ business_id: businessId, name }));
                const { error: seedError } = await supabaseClient.from('product_categories').upsert(seed, { onConflict: 'business_id,name', ignoreDuplicates: true });
                if (seedError) throw seedError;
                const refreshed = await supabaseClient.from('product_categories').select('id, name').eq('business_id', businessId).order('name');
                if (refreshed.error) throw refreshed.error;
                window.productCategories = refreshed.data || [];
            } else if (!isSuperAdminCategoryView() && !window.productCategories.some(c => c.name.toLowerCase() === 'garments')) {
                const { error: addGarmentsError } = await supabaseClient.from('product_categories').upsert({ business_id: businessId, name: 'Garments' }, { onConflict: 'business_id,name', ignoreDuplicates: true });
                if (!addGarmentsError) {
                    const refreshed = await supabaseClient.from('product_categories').select('id, name').eq('business_id', businessId).order('name');
                    if (!refreshed.error) window.productCategories = refreshed.data || window.productCategories;
                }
            }
            window.renderProductCategoryControls();
        } catch (e) {
            console.error('Category load failed:', e);
            showToast('Categories could not load. Check category read permissions for this business.', 'error');
            window.renderProductCategoryControls();
        }
    };
    window.openCategoryManager = async function() {
        const businessId = categoryBusinessId();
        if (!businessId) { showToast('Super Admin: first start an audited Support Access session and select a business.', 'error'); return; }
        if (window.currentUser?.role === 'Cashier') { showToast('Only business Admin can manage categories.', 'error'); return; }
        const modal = document.getElementById('category-manager-modal'); modal.classList.remove('hidden'); modal.classList.add('flex');
        const viewOnly = isSuperAdminCategoryView();
        const form = document.getElementById('category-add-form');
        const note = document.getElementById('category-view-only-note');
        const help = document.getElementById('category-manager-help');
        if (form) form.classList.toggle('hidden', viewOnly);
        if (note) note.classList.toggle('hidden', !viewOnly);
        if (help) help.classList.toggle('hidden', viewOnly);
        await window.loadProductCategories(); window.renderCategoryManagerList();
    };
    window.closeCategoryManager = function() { const modal=document.getElementById('category-manager-modal'); modal.classList.add('hidden'); modal.classList.remove('flex'); };
    window.renderCategoryManagerList = function() {
        const host=document.getElementById('category-manager-list'); if(!host) return;
        const viewOnly = isSuperAdminCategoryView();
        host.innerHTML=(window.productCategories||[]).map(c=>`<div class="category-manager-row flex items-center justify-between gap-3 bg-dark-950 border border-white/5 rounded-xl px-3 py-2"><span class="text-xs font-semibold">${window.escapeShidaHTML(c.name)}</span>${viewOnly ? '<span class="text-[10px] font-bold text-sky-300">View only</span>' : `<button type="button" onclick="deleteProductCategory('${String(c.id).replace(/'/g,"\'")}')" class="text-rose-400 hover:text-rose-300 text-xs font-bold px-2 py-1"><i class="fa-regular fa-trash-can mr-1"></i>Delete</button>`}</div>`).join('') || '<p class="text-xs text-slate-500">No categories yet for this business.</p>';
    };
    window.addProductCategory = async function(event) {
        event.preventDefault(); if (isSuperAdminCategoryView()) { showToast('Super Admin support view is read-only.', 'error'); return; }
        const input=document.getElementById('new-category-name'); const name=input.value.trim().replace(/\s+/g,' ');
        if(!name) return;
        if((window.productCategories||[]).some(c=>c.name.toLowerCase()===name.toLowerCase())) { showToast('This category already exists.', 'error'); return; }
        try {
            const { error }=await supabaseClient.from('product_categories').insert({ business_id:categoryBusinessId(), name });
            if(error) throw error;
            input.value=''; await window.loadProductCategories(); window.renderCategoryManagerList(); showToast('Category added and synced to all devices.', 'success');
        } catch(e) { showToast('Could not add category: '+e.message, 'error'); }
    };
    window.deleteProductCategory = async function(id) {
        if (isSuperAdminCategoryView()) { showToast('Super Admin support view is read-only.', 'error'); return; }
        const category=(window.productCategories||[]).find(c=>String(c.id)===String(id)); if(!category) return;
        try {
            const { count, error: checkError }=await supabaseClient.from('products').select('id',{count:'exact',head:true}).eq('business_id',categoryBusinessId()).eq('category',category.name);
            if(checkError) throw checkError;
            if(count>0) { showToast(`Cannot delete: ${count} product(s) use this category. Reassign them first.`, 'error'); return; }
            const { error }=await supabaseClient.from('product_categories').delete().eq('id',id).eq('business_id',categoryBusinessId());
            if(error) throw error;
            await window.loadProductCategories(); window.renderCategoryManagerList(); showToast('Category deleted.', 'success');
        } catch(e) { showToast('Could not delete category: '+e.message, 'error'); }
    };

    window.setPosCategoryFilter = function(cat, silent = false) {
        window.posSubTab = cat;
        document.querySelectorAll('#pos-category-chips .pos-cat-btn').forEach(btn => {
            const selected = (cat === 'All' && btn.id === 'pos-cat-All') || (btn.dataset.category || '') === cat;
            btn.className = selected
                ? 'pos-cat-btn px-4 py-1.5 rounded-xl text-xs font-bold bg-gold-500 text-black whitespace-nowrap transition cursor-pointer shadow'
                : 'pos-cat-btn px-4 py-1.5 rounded-xl text-xs font-medium bg-dark-950 text-slate-300 hover:bg-white/10 whitespace-nowrap transition cursor-pointer border border-white/5';
        });
        if (!silent) renderCatalog();
    }

    window.filterDashboardMetric = function(type) {
        const todayStr = new Date().toISOString().slice(0, 10);
        if(type === 'sales' || type === 'revenue') {
            document.getElementById('sales-filter-from').value = todayStr;
            document.getElementById('sales-filter-to').value = todayStr;
            renderSalesTable();
            switchTab('sales');
        } else if(type === 'products') {
            switchTab('inventory');
        } else if(type === 'lowstock') {
            window.inventoryOutOfStockOnly = true;
            switchTab('inventory');
            window.renderInventoryTable();
            const banner = document.getElementById('inventory-out-of-stock-banner');
            if (banner) banner.classList.remove('hidden');
        }
        if (type === 'products') {
            window.inventoryOutOfStockOnly = false;
            const banner = document.getElementById('inventory-out-of-stock-banner');
            if (banner) banner.classList.add('hidden');
            window.renderInventoryTable();
        }
    }

    // Use the database timestamp as the canonical event time.
    // Local calendar keys are computed consistently from that timestamp on every device.
    window.shidaLocalDateKey = function(value) {
        if (value === null || value === undefined || value === '') return '';
        const d = value instanceof Date ? value : new Date(value);
        if (Number.isNaN(d.getTime())) return '';
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
    };
    window.shidaSaleDateKey = function(sale) {
        if (sale?.createdAt) return window.shidaLocalDateKey(sale.createdAt);
        if (sale?.created_at) return window.shidaLocalDateKey(sale.created_at);
        // Legacy fallback: parse the stored sale date only if no DB timestamp exists.
        const parsed = sale?.date ? new Date(sale.date) : null;
        return parsed && !Number.isNaN(parsed.getTime()) ? window.shidaLocalDateKey(parsed) : '';
    };

    window.renderDashboard = function() {
        const salesList = Array.isArray(window.dashboardTodaySales) ? window.dashboardTodaySales : (Array.isArray(window.sales) ? window.sales : []);
        const returnsList = Array.isArray(window.dashboardTodayReturns) ? window.dashboardTodayReturns : (Array.isArray(window.saleReturns) ? window.saleReturns : []);
        const todayKey = window.shidaLocalDateKey(new Date());

        const todaySales = salesList.filter(s =>
            s.method !== 'Quotation' && window.shidaSaleDateKey(s) === todayKey
        );
        const returnedBySale = new Map();
        returnsList.forEach(r => {
            const key = String(r.saleId ?? r.sale_id ?? '');
            if (!key) return;
            returnedBySale.set(key, (returnedBySale.get(key) || 0) + Number(r.total || 0));
        });
        const todayNetRevenue = todaySales.reduce((sum, sale) => {
            const returned = returnedBySale.get(String(sale.id)) || 0;
            return sum + Math.max(0, Number(sale.total || 0) - returned);
        }, 0);

        const salesCountEl = document.getElementById('dash-sales-count');
        const revenueEl = document.getElementById('dash-revenue');
        const productsEl = document.getElementById('dash-products-count');
        const lowStockEl = document.getElementById('dash-low-stock');
        if (salesCountEl) salesCountEl.textContent = String(todaySales.length);
        if (revenueEl) revenueEl.textContent = `$${todayNetRevenue.toFixed(2)}`;
        if (productsEl) productsEl.textContent = String((window.products || []).length);
        if (lowStockEl) lowStockEl.textContent = String((window.products || []).filter(p => Number(p.stock) <= 3).length);

        renderCharts();
        renderDashboardClosedShiftsTable();
    };

    window.renderDashboardClosedShiftsTable = async function() {
        const tbody = document.getElementById('dashboard-closed-shifts-tbody');
        if(!tbody) return;
        const closedList = Array.isArray(window.closedShifts) ? window.closedShifts : [];
        
        const fromDateVal = document.getElementById('dash-shift-from')?.value;
        const toDateVal = document.getElementById('dash-shift-to')?.value;

        let filtered = closedList;
        if (fromDateVal) {
            const fDate = new Date(fromDateVal).setHours(0,0,0,0);
            filtered = filtered.filter(cs => {
                const csDate = cs.createdAt ? new Date(cs.createdAt) : new Date(cs.date);
                return csDate.setHours(0,0,0,0) >= fDate;
            });
        }
        if (toDateVal) {
            const tDate = new Date(toDateVal).setHours(23,59,59,999);
            filtered = filtered.filter(cs => {
                const csDate = cs.createdAt ? new Date(cs.createdAt) : new Date(cs.date);
                return csDate.setHours(0,0,0,0) <= tDate;
            });
        }

        if(filtered.length === 0) {
            tbody.innerHTML = `<tr><td colspan="6" class="p-4 text-center text-slate-500">No closed registers history found for selected date range.</td></tr>`;
            return;
        }

        let profilesMap = {};
        try {
            const { data: profs } = await supabaseClient.from('profiles').select('id, full_name, role');
            if (profs) {
                profs.forEach(pr => { profilesMap[pr.id] = pr.full_name || pr.role || 'Staff'; });
            }
        } catch(e) {}

        let str = '';
        filtered.forEach((cs, idx) => {
            const realIdx = closedList.findIndex(item => item.id === cs.id);
            
            let displayName = cs.employeeName || 'Staff';
            if (profilesMap[cs.employeeId]) {
                displayName = profilesMap[cs.employeeId];
            } else if (displayName.includes('@')) {
                displayName = 'Manager / Admin';
            }

            str += `<tr class="border-b border-white/5"><td class="p-3">${cs.date}</td><td class="p-3 font-bold text-gold-400">${cs.shiftType || 'Daily'}</td><td class="p-3 text-slate-300"><b>Opened:</b> ${cs.openedByName || displayName}<small class="block text-slate-500"><b>Closed:</b> ${cs.closedByName || displayName}</small></td><td class="p-3 text-center">${cs.salesCount}</td><td class="p-3 text-right font-bold text-gold-400 font-mono">${window.shidaFormatMoney(cs.totalRevenueNative??(Number(cs.totalRevenue||0)/Number(cs.exchangeRateToUsd||1)),cs.currency||'USD')}<small class="block text-slate-500">${window.shidaFormatMoney(cs.totalRevenue,'USD')} eq.</small></td><td class="p-3 text-center"><button onclick="printDashboardClosedShift(${realIdx})" class="px-2.5 py-1 bg-gold-500/20 text-gold-400 rounded-lg text-xs cursor-pointer"><i class="fa-solid fa-print"></i> Print</button></td></tr>`;
        });
        tbody.innerHTML = str;
    }

    window.resetDashShiftFilter = function() {
        document.getElementById('dash-shift-from').value = '';
        document.getElementById('dash-shift-to').value = '';
        renderDashboardClosedShiftsTable();
    }

    window.printDashboardClosedShift = function(idx) {
        const cs = window.closedShifts[idx];
        if(!cs) return;
        document.getElementById('print-shift-title').textContent = `DAILY REGISTER REPORT`;
        document.getElementById('shift-print-date').textContent = cs.date;
        document.getElementById('shift-print-meta').textContent = `Staff: ${cs.employeeName || 'Staff'} | Type: ${cs.shiftType}`;
        document.getElementById('shift-print-count').textContent = cs.salesCount;
        const shiftCurrency=cs.currency||'USD';
        document.getElementById('shift-print-revenue').textContent = window.shidaFormatMoney(cs.totalRevenueNative??(Number(cs.totalRevenue||0)/Number(cs.exchangeRateToUsd||1)),shiftCurrency)+' · USD eq. '+window.shidaFormatMoney(cs.totalRevenue,'USD');
        
        let sumGrandTotal = 0;
        let sumPaidTotal = 0;

        const listContainer = document.getElementById('shift-print-items-list');
        listContainer.innerHTML = '';
        for(let itemName in cs.itemsSummary) {
            const itemTotal = (cs.itemsSummary[itemName].total || 0);
            sumGrandTotal += itemTotal;
            listContainer.innerHTML += `<div class="flex justify-between"><span>${itemName} (x${cs.itemsSummary[itemName].qty})</span><span>${window.shidaFormatMoney(itemTotal,shiftCurrency)}</span></div>`;
        }

        sumPaidTotal = (cs.totalRevenue || 0);

        document.getElementById('shift-print-grand-total').textContent = window.shidaFormatMoney(sumGrandTotal,shiftCurrency);
        document.getElementById('shift-print-total-paid').textContent = window.shidaFormatMoney(sumPaidTotal/Number(cs.exchangeRateToUsd||1),shiftCurrency);
        document.getElementById('shift-print-total-debt').textContent = window.shidaFormatMoney(0,shiftCurrency);

        document.getElementById('shift-print-modal').classList.remove('hidden');
        document.getElementById('shift-print-modal').classList.add('flex');
    }
    window.closeShiftPrintModal = function() { document.getElementById('shift-print-modal').classList.add('hidden'); document.getElementById('shift-print-modal').classList.remove('flex'); }

    window.renderCharts = function() {
        const ctxRev = document.getElementById('revenueChart');
        const ctxPie = document.getElementById('salesPieChart');
        const salesList = Array.isArray(window.sales) ? window.sales : [];
        const returnsList = Array.isArray(window.saleReturns) ? window.saleReturns : [];

        const returnedBySale = new Map();
        returnsList.forEach(r => {
            const key = String(r.saleId ?? r.sale_id ?? '');
            if (!key) return;
            returnedBySale.set(key, (returnedBySale.get(key) || 0) + Number(r.total || 0));
        });

        const last7Days = [];
        const dataVals = [];
        for (let i = 6; i >= 0; i--) {
            const d = new Date();
            d.setHours(12, 0, 0, 0);
            d.setDate(d.getDate() - i);
            const dateKey = window.shidaLocalDateKey(d);
            last7Days.push(d.toLocaleDateString('en-US', { weekday: 'short' }));
            const dayTotal = salesList.reduce((sum, sale) => {
                if (sale.method === 'Quotation' || window.shidaSaleDateKey(sale) !== dateKey) return sum;
                const returned = returnedBySale.get(String(sale.id)) || 0;
                return sum + Math.max(0, Number(sale.total || 0) - returned);
            }, 0);
            dataVals.push(Number(dayTotal.toFixed(2)));
        }

        const clothingSalesCount = salesList.reduce((acc, s) =>
            s.method === 'Quotation' ? acc : acc + (s.items || []).length, 0
        );

        if (ctxRev) {
            if (window.revChart) window.revChart.destroy();
            window.revChart = new Chart(ctxRev, {
                type: 'line',
                data: { labels: last7Days, datasets: [{ label: 'Revenue ($)', data: dataVals, borderColor: '#D4A017', borderWidth: 3, fill: true, backgroundColor: 'rgba(212,160,23,0.1)', tension: 0.3 }] },
                options: {
                    responsive: true, maintainAspectRatio: false,
                    plugins: { legend: { display: false } },
                    scales: {
                        x: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#94a3b8', maxRotation: 0, autoSkip: true } },
                        y: { beginAtZero: true, grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#94a3b8' } }
                    }
                }
            });
        }
        if (ctxPie) {
            if (window.pieChart) window.pieChart.destroy();
            window.pieChart = new Chart(ctxPie, {
                type: 'doughnut',
                data: { labels: ['Suudhadh', 'Shaadhadh & Surwaalo', 'Kabo & Accessories'], datasets: [{ data: [Math.max(1, clothingSalesCount), 0, 0], backgroundColor: ['#D4A017', '#FBBF24', '#8E640B'], borderWidth: 0 }] },
                options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { color: '#cbd5e1', font: { size: 11 } } } } }
            });
        }
    };

const shidaFashionFallbacks = {"dirac":"data:image/jpeg;base64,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","hijab":"data:image/jpeg;base64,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","bag":"data:image/jpeg;base64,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","shoes":"data:image/jpeg;base64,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","shirt":"data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAQDAwMDAgQDAwMEBAQFBgoGBgUFBgwICQcKDgwPDg4MDQ0PERYTDxAVEQ0NExoTFRcYGRkZDxIbHRsYHRYYGRj/2wBDAQQEBAYFBgsGBgsYEA0QGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBj/wAARCAHgAeADASIAAhEBAxEB/8QAHQAAAAYDAQAAAAAAAAAAAAAAAQIDBQYHBAgJAP/EAEgQAAECBAMCBwoMBwADAQEAAAEAAgMEBREGEiEHMRMiQVFhcZEIFCMyMzRTcnOxFRYkJTY3Q1RiY6HBJic1QkRSgRcYkmSC/8QAGgEAAgMBAQAAAAAAAAAAAAAAAAECAwQFBv/EACsRAAICAQMCBgIDAQEBAAAAAAABAhEDBCExElEUIjIzQVITQgUVI2FxJP/aAAwDAQACEQMRAD8A11I5Vjx4HCtuskh3MgIdfdosx6Dgb2TbpNxGUpCYmnz7smUp1cyEfGh3KIWQmjiQ7FArMKFBMGFY717lul3NcTuQZehFhyIgWKOBoh4M8yEMdzJWKjwFkoNAgDTzIwaeZFjoG+qPewRQ08yNYgbkrHQB11RXHmRiCRuQZSN4UrExI70mRdLlp5kXKeZFkWhK1gvBHLSTuXg0jkRYqABvojBeDbHchTsKPIbr1ijBpPIix0A02N0YO1Xmwyj8GbbkrHR4G2q9muUGQr2U23IsKBJQIRfmXiCeRKx0FO9FISljzICDzFFhQgW3RcmqXINtxRcpI3J2KhO1l7Kj5TzINeZFjoCy9ZDrfchseZFg0AN6MgF7bih15kIAQjgWRLHmRmh19QkCBtZetdGsTyLwad1kWOgAEOVDldzIbO5ilYHgEIFkIaeZGDTzIsKPNRkIY7mSrW6WIRaHQllRXBx0aCVlNl2u1c8BEjzEORbmaREPMErvgOkRixIclL8I91nOG5WDsNwHUK9io1aJBcIEN2bMRoo1gzAtXx/XoTTLvhwGuuSRpZbIYixBQ9jmzY0+VfDE4YeU233sufrtU0vwYt5Mux4/2lwVd3TeN5JlNhYcloofEhjKQCtcZGF3vJtiO3vCyazVZrFWLI9WnXOex7iRdJvN7MG5u5dHR6ZabCsfz8mTJPrlZ4Czr86UGiTHIjjctKYgUDjxUKB/i2QA8YZPh3KL7RvPQpRhgeGd1qLbR9J8KpesWf2iafCn/wCd3YgNSP3d3Yrr+KmGvy144Vw3+Wub/Yw+pv8ABz7lJGo3Pm7uxFM//wDnd2K7DhXDf5aL8VcOk/ZJrXxfwLwk+5SLqgfu7uxJmouH+O7sV4nCeHPy0X4pYc5eCR/YQ7DWjl3KONUP3Z3YhFUI/wAd3YrvOEcNc0Je+KWGuaEjx8X+oeEl3KQ+FXfdndi8as62ks7sV4DCeGeUQkduEsL8ohfojxsfqHhZdyjRV3282d2I3wu7llndivP4p4Wt9l+iIcKYW5oX6I8dH6i8LLuUcau4f4zuxB8Lk/4zuxXgcK4X5oX6JN+F8LgaCF+ifjY/UPCS7lImrm3m7uxFNXd93d2K6X4ZwxfdC/RAMMYY5RCT8bH6i8JLuUqaw77s7sQfC7j/AIzuxXa3C+Fyd0L9EPxXwvf7L9EeNj9Q8JLuUkKs4/4z+xe+FHk+bu7Fdwwvhe+6F+iMMMYX5oX6I8bHsC0su5SPwm/7s7sRhVIn3Z3YrvGGcL80L9EPxZwvzQkvHR+oeGfcpIVaIP8AGd2L3wy/d3s7sV3twzhY8kL9Eb4r4V5oX6J+Oj9Q8M+5R3wu/wC7O7F74Wf92d2K8hhfCvNC/ReOGMK7rQv0S8dH6gtLLuUZ8Lu+7O7Eb4YP3Z3YrvOFsKn0SIcLYW/KR46P1Dwsu5SRrLr+bO7EBrJ+7O7Fdowphcn7L9Eb4pYXv9l+iXj4fUa0su5R/wAMm/mzuxAaw77q7sV6DCOFj6L9EqzB+FDpaF+iP7GH1Dws+5Qfw0/7q7sRRWnfdXdi2B+JmE/yf0RxgrCdt0H9Ev7GH1YeFn3NfPhl33V3YvGtOv5q7sWwnxJwmfQ/ovfEfCZG6D+iP7GH1Dws+5r38NO3d6u7EIrLuSVd2LYE4HwoOSF+iUh4JwmBqIP6J/2MF+olpZ9zXwVh/wB1d2IwrL+WVd2LYduCsI80H9Eb4k4S/J/RR/s4fUfhZdzXgVl33V3YlRV3HXvV3YtgDgrCV9BB/RB8TcKDkg/ok/5GH1GtLPuUGKs4/wCK7sXvhVw/xXdivv4oYVB+y/RAcI4VHov0S/sYfVj8JPuUOKs77s7sRhVXfdXdivM4Swtf7L9EIwphb8r9E/7GH1Dws+5Rwqzh/iu7EcVONE0bKO7FfMvg/CcR2vA/onuTwjguXAfF4Dn5FCX8nBcRDwsvlmvtPw9Wa9FEOXl4jbnmVrYK7n+fmplk1Vn2hA5iHKfHE2BMLwi6HwGZuvIoBjPukGS8tElKNEA0sMqplqNVqPLijSBxx4vU7LQxFifB+yjCz5eR4ETYZa7bXutNcbYzq+PMSxY8xGe6XzmwvpZYVexJW8X1R0xPxohhk31KQhwoctCyQt66eh0EdMuuW8mZcmV5P/BINZAgiDD5ELUJbc3O9DpyLeUngLIUAKFAHjqNEV+jEN0ETxEDHfDJ8O5RfaMbzwUmw0bR3KLbRPPgq/3DP7JKxjSu+kegONK76R6bg5vQvXHQj8eP6j659xw+OddtcxHoRjSuekem+7bciDi9Cf48f1H1z7jh8dK7fyj0BxpXbeUf2rAu3oXuL0Jfjx/UOufczfjnXfSPQfHKvekesQZbciC7eYI6IfUj1z7mUcY17kiP7UU4yxB6R/ase7eYICW7rBHRDsLrl3FzjPEHpX9qIcZ4g9K/tSBy35EU5ehHRDsJyl3F3YzxBbyj+1JuxlXz9pE7UicvQiadCfRDsHVPuLHF9eJ8o/tXvjbXreUiJDTmCEW5ghwh2Dqn3FvjdiAboj+1e+N9fB1iP7UlccwXtOhLoh2Dql3Fhi+v+kf2o4xdX/SP7VjC3MEbToR0Q7B1S7mSMXV/0j+1e+N9e9I/tWNccwXtOYI6Idg6pdzI+N9fH2j+1D8cMQW8o/tWNcW5F7MOhPoh2Dql3Mj44Yhv5V/ag+OOIPSRFjZupeuOYI6Ydg6pdzJ+OWIPSxO1D8csQW8q/tWLccwXrjmCfRD6i6pdzKGMsQD7R6H46Yg9I9YotzBe4vQl0Q+odUu5lfHXEI+1f2ozcbYi9K/tWGMvQjjKOZHRj+oXLuZZxxiO/lX9qMMdYj9K/tWHZvMF6zeYI6Mf1Hcu5njHOI/SxO1GGOsR38q/tWCA0jcENm8wQoY/qSTl3M447xF6R/avDHWI/SxO1YNm8wXuLzBH48f1Dql3M749Yj9LE7UJx3iT0sRYHF6EGYcwUfx41+oKUu44DHeI/SxEPx7xD6SIm05RuAQXHQn+PH9R9cu44ux1iH0sREOOsQ28q9N5I6EHF6E/x4/qHXLuZ/x6xD6WIiHHeIQfKxFgEjoQHLy2T6Mf1IuUu44s2g4khnixYnahi7Q8URmZRGi9qbQGcwRxlabgBH48f1F1S7iEeq16pP8AlEaJY9KGDTYRdwkw8l3SskR3DQALxcX71O62QUKtIhjLDtZBfW5RBoNEa6jQ7BNkUBeJQXKAB0XiQi3KKSbooLDEosR3EXiUWJrDTE2O+GDeYd1qNbRPPQpJhgfKCo5tD89Cr/ceb2TP3L1ygJ50FwrBWHzaWuvX6US69nCKCw6EHnKTAedQEo2G4jUJMAbjnXtF4Q3cy9kdzJBYOnOvE6L2V3MhyFAhNyKlix1tyIYbr7kAJ2CKRZKZHA7kHBuPIgBKyNYI/BO6V7I7mQMJZesj8G7mQiGbbkCCgaL1koIZ5kPBnmQAlZesErwZ5kBhu5kAJHoRbJXgn8y9wbuZAxOwXrDnRjDdfcgyO5kCCmwXrheyO5kIhvvuToADa6HkXixw5CjwYbnxLWSAAAW1RgByJSLCLDayKxnQgDwAQ5WowZqhyJAFsEKOIfQh4PXcglQmvWFkrksEUsCYCB3oTZKOZqgDNEEbEUB3pUsRSzXcgfAnde3ozmIuU8ydhYFhzop3o2U33L2Q8xRYgiM3cUJYeQIA08yAsOPGCOiNaeZKhuiBoAFDdey9CHKgYCLcoxab6BFIcN4TEeQHVAXa2QgoAA7kDgciPvQPFmIAdsMD5Q4qNbRPPgpRhdt47lGdooHfwVf7k8y/xMolBdEJQA3NlYVB9SdF4uhQxeI6xSMeZbAbZpu88iccP4PrmJ5xohQIhYTyBDaXIlbGt1QOfLBBd1IzTVIguyC+3Utj8G9zrEjMhxZ2GQSL6hW3T+5/o0KXDXw2XtzLPLURRdHGzRb51boYL+xeHwqfsX9i3wd3P1FefJs7EpD7n6iAeTZ2JLUxH+I0NtVvQv8A/lBarehf/wDK33/9fqJ6OH2Lw7nyiE34NnYjxMRfjNCPnb0L+xFcarbyL+xb+f8Ar3Q7eTh9iIe54ohPiM7EeJiH4zQQmrW8i/sQg1U/YP7Fv4O52oZ3w2diMO51oY/sh9ifiYh+M0B+dT9i/sQhtXvpAf2Lf9vc60O/k2diXZ3OtCv5OH2I8TEXSc+wyr+gf2IeDrHoH9i6Et7nag/6Q+xKN7negX8nD7EvExDoOeJh1nkgP/8AlAYda+7xOxdFWdzth474cPsS7e50w56OF2I8TFC6TnFkrY/x4n/yikVoDzeJ2LpG3ucsNn7OF2Ir+5tw2d0OH2J+JiFHNzNWfQROxB89n/Hidi6Qf+tGHN+SH2JRvc14bAtwcLsCPExCjm0W1u3m8TsRctc+7xP/AJXSpvc14b9HC7Aj/wDrVhr0cLsR4mJE5oFlc+7ROxCG1z7vE7F0x/8AWnDJHk4XYvDuacM38nC7EvFRDg5o8FXC3zeJ2FKSUKuOmbd7xOxdLG9zVhp8cM4OF2BNtY7n7DNFcIhZCH/EnqVVjUrdHO2cla7n0l4nYkoclXyL97ROxdIaTsCw3VJfheDhEdSdP/XbDDOLwULsQtQmrCWzo5nCTr43y8TsQd610f48TsXS5/c84YA8nC7AsaJ3PeGjoIcLsCPEIkkc3BArhHm8TsQ971w/YROxdG3dz3hsDSHD7Akj3P8Ah0HycPsCPEodHOrvWt28hE7F7vWtn7CJ2LokdgeHRpwcLsCKdgmHRrwcLsCPExDpOdxk636CJ2IO9a2PsInYuiJ2DYd9HD7EQ7BcPH7OH2BHiYi6Gc7zKVv0ETsRe9qz6CJ/8roc/YLh/wBHD7AkXbBKByQ4fYmtVEPxM56ulqyD5CJ2IO96x6B/Yug52CUC3k4fYiHYFQT9nD7EeKiP8TOfXe9Y9A/sQCDV7+Rf2LoE7YFQr+Th9iIdgFC9HD7E/FRF+JnP/gqv6F/Yh4Kregf2Lft2wGh+jh9iAbAqGPs4fYl4uAfhZoOINX9C/sRhBq+7gX9i32OwahtHk4fYiHYVRAfJw+xHi4h+Jmh3A1cHyL+xDwNXP2L+xb4f+DKH6OH2IBsPoYPk4fYmtXEf4maHO+E4Wr4LwOpehz2uWNdvWFvFUtg1GjQHCGxlzzBVHjDueo8Bj4slDJte1gpR1EJCeNlBAwojbwzdesRvCzK1hStYamnNjQHhg5SFiS8aHHbxjxhyK5U+CNAgaIzhxbIbEGxXn+IgEPOGPLOUV2jefhSjDB8O5RfaKflwVX7k8/sirrnRJxowgQLjx+QJbRrOEduCesDYSm8Z40gS0JhdBzi+minKXSrZVFNuh92WbL6ljetQ48eC4QM28jRbrYQ2b0PCFOhB8CG54bzLIwbhOmYHw1AlYUJgjlo1typ4zzEwc0R1xzLnZczk9jXCCiZhqEu3iS7AwDTQInDzLjdsQ2SbYcMf2pZlhyKlIdh2TE0BrFKOI80d0UooASjQFKiLYIjTQ+1KMJia3cKV5CAE6RCwWx5s/alG4eat5UoBuR+ROkOz3DzZHlihExN+lK9oEOiKQWHEzN+lKMJicv5YogtdHFiikIMJicv5Yoe+Jz05RRvRr62SGCJidv5co7Zie9OUQBKtGqVAC2Yn7+XKUEzP+ncihKDcigs8Jqf9OUYTE+T5w5CAORHaNVLpIsFsafP+QUoIs+f8goWJVu9OkRbCB8+f8go3CT7T5wUtu0bqSsuBJQ8vCTD8g6UqItjdLR6j8JtJjFRnHsOqTL2tbFcAp7K/BfwmLzDNOlRPHNZpMCfbBbMMv1pSXlFjn/oBhGHUZajBrorr86cosaeMY3mCFmYaj0qNQwe+GXI50pHp8CM8ugxb9RVijshOdyYzxIk/yTBWM+LPj7crLmIcSXeWuBtzrDe+6gy2IgZmfH27kk6Ynj9uUo43SRKCwIY86ftiimNO+mKUG9eKTGImNO+nKDhp305SyIUmgEjGnT9sUHCznpilRoinVFAmJmNOXtwxQcNNg+WKUsAgKEh7iZjTe/hivGPNn7Urx3ryKQghjzXpSgMaaP2xRyLIpRSASfEmyPLFIGLN7uFKyXbknlSaQxAvm7eVKSc6b5IxWUUQjVKh2IsizTDxopIWWyelnN4OYhh3WEjYXQmHDI8XVMGRvFuzKiYupcTg4MNsQtNtFpZtP2bVLBFciPhQXcDffbRb7w3zMrG4Rj7MHImXaDg6m41whGaYLDHyHW2t1fhyuDplco2c74Ew2ZgZr8YciM51mWO9ZmMcPTWD8YxpKIwth5+ZYMQh7c7dy6Kd7lDTWw9YYPh3dai+0Xz4KTYZ8u5RjaKflwVf7ksz/wATJnQbd6t8Z5sAtuu5pwRAksNOqkzBbw3jAkLVmlyJqWO5OXaLh0Qe9dBMD0ltDwbLQWsDc7Bu6lRqZUqJY1uOjnvmo2aLqGmwSwFtGosNmUutuJSjRYrEi+wWjVHA1XgNbowCaEGCUbvRW2ulG2O5MiDyow3oNyMECBtojDcgB5EbQBAUe3oUARwNUDPAaowXsqMAgTPIzQhA1Rgy5QALRdKiyINDZKAIBgt3o43ooGqMN6BCjQlGpMbkZpKaFQs1HJyi5RGm69Yx5qExguL62TRFoz5VsOFIvnpk5WQwTqtbdr3dGQKNUIlMpsW7mkt4pVibfseMwhgp0pKRssWIwiwK0Hhy78QV6NUak5zw9xIzLLqc/QbNFpllfVLgtBndDVxkbheGi6jTVMVV2sV6tTgmjGi2HSo/EptJ0YANNF7gJGC3KwCy5ktTKR1VpcUd6JhTdvVdpUNsExothpvU2oXdURJKYhMnHPINgblUo6RpkQXeBdN83QqZNwYnAaPaNLK2GqkuSvJpMcuEdDcE7QqVj6kNjS8ZpeRci6dplpgxyw7loRsKx1UsI45bITcd4l3PDQCdN637EaHVqBAqEA5szQdF1McuuP8A05GbF+KdfBiEcqKd6M3j3HMvFuu5MAi8j5ehey6bkxNiZCLbVKFvQgIskwQSyK4WSlkm7UaIQwhRSEYopSGFtqgKFASgAEVCSgQAV1rIm8pQ7kRACbgiFpSxF0UhACdkYBeIQ6BAHvGblduR5SJwcw6CLZSLIg3olwyNnQBrZ3S+B4bpSJV5eEM++4C1bkIpdIugv8cGy6G7WaOysYDjAsDjkXPWoy5p+Mo8mRYB50XR0suqNFGTZj/hrSYcFGdouk6FKMOj5c/mUY2j2M61WfuRz+yWDsqlmTm0WSdEF7PG9dAHwmwqNJMaLDKFoHshfbaJJ+uF0Bja0mTP4Qsmq5RPGY4GqEN1RrWXhvWWi1HhvRwNEAsCjDVSCwwsjjRERkAGvyoQSdUToRwNNECDgo413pMAo4vyIAP1JRtkRoSrWoAG1+RCGo4ajBvQnQrCtb0JQBC1oRw3VFCbCBuu5KNGm5GDehGDdUCbCgdCHKSdEpkRgyydCsTARhoj5LDclYEuYxd+HVKiVifBPy3B3pwpku2n02Znpx4aGgkFyhdW2j0TD1S70nozGljtblVrti7oSkjCzpGhTLTEeMpyFCnGKbYPDOTSS5KR7oPGz8S4xiyEKMXQ4byBYqtZUd7yTG8pCxXR41UqsSozbi5zyTqlnxM/FbyLiZsnXI9BhxLFBJClmglxRTlfuRC4jR50RRMQmGwIVVEwj3BrrIjYvAuuz+7esnwUUXuLrGiwTe43BF9xUYFTMSTq0tUIBLS0gkhb3bA8YQcT4LhST4wdEYwCxPQtHXtZMScSHE8YDRWFsG2gvwdjFklMxi2FEeAATotejzdLpmLWYeuP/TeCZgGTnHtc02J0XrX3BPcGZp1eokCfhRofGAJ1WJGgwyCYT2utzLq0cmxvLNEXKsjKLWKI5vMEUFiBGqI4WSpCI4XCVDQiborhZK5Um8FIkJ2CKbEI9jeyAtsEiViRBugslLdCKRruQAmQAiHelC0lFICACnUIvJblR7IpsCgApNkVGI5UA3oAKQgRnaDRFJQAW9knEvkuj70SJ5MpAwmIITY+D47XC/EO9c6dokFsttOmMthxyujVasMIxz+ArnNtNeDtPmB+MrZo+WU5TIw5rHc5RjaNbvxqk2HDxndai+0U/LGrV+5DN7JYmyL6xJP1wugrx8zSXqhc99kBvtEk/XC6EP8A6NJ+qPcsmp5J4+BNBbVDyowGqzlh4C6MBZeARgkAARgF4BDyJjPAC6OAitCUAQIEbkZoXmjlRwLoAM0c6VA5kmBdKtFkxMUaNEdo50DQjjemI8G67ko0BeaEYDVBE8G6pQNXmgI4FggTPNbqlctmoAQEvBZrwj/FClRGwIUEWL4nijVMra/CbWo0pBcCbW0WLiTErZcmVlHAndoo5hiCYtffMzLtTzqqUvhG3Dg26pGrHdNz9UkMRxY8vFe3M7kKoyiumqjAbHnZhzze9nFbMd1fThCgum2Q7i++y1YpNUhskAH8WyqzQuGxtw5kpUTFkZjW8GLABIxqhBgOAB1UZhzU/UZzgqe1778wVh4a2c1OohsWehvaDrqFjWl+WXvNb2I9w8abdaEHWSraVORHXAcrQdgWXpkIEN1CaJiE+XjZYcIkdSujhSWwrbK1nxUZB9y11ghkK9CiO4KKeN0qfTUhBnoJbFZYnoUCrWEY0rGdMSodprok8UJKnsRlKcHaHTK14D2EWKwZmBFh1GHOy7sr4ZvomGXq83KRDBmQQBpqniUrkpENnvBvzrM9PPG7ROOaEuScf+xeKcN0RsjCivIaMo1V+9z3tcqONIXzm8m51utJsZRpaJKF0LLvWzvcjSMObomdhGccy6aXTg6vk57UZZuk3KmOCe9hhEarHcLGxUPmK5HpWIoctMkiHe2qmEKNCnZYR4BBuORSxzU438mbPhlil/wReNUkQljbNY70k7QplaYRFLUpvRHaaJE0whARCBdKECyLZFDsTItuQOAISlhdJnegQQgWRCLJQjVFcEhiTgikcqUIuEQjkSGEOosgAAKMRbVFRYwCUmdUd2qKAgQTcUWL5MpQpOL5MpgerlvidH9Qrm/tJP8ANKYv6Qro/XPohH9Q+5c39pf1pTHtCtej5ZTm4M3DpHCFRjaH54FJMOnjlRraCbzQWr9yOb2SwNjpvtEk/XC6ExP6NJ+qPcueuxrXaJJ+uF0Kij5nk/VHuWTUcksXAQHWyONCiNCMBdZiwUHOhA1QNGqOdUAeGqMvAWCMBZSoGzwGiO0IG70oAkKwA1KNFgvNCOgLPNCVCIAjhMBQaI4OqSCOCixUKtKUBF0hmAHSjMD3nii6LHQtmCUhtfENmaoYcvYZo4yjnKbatimjUOWe8zLM45LpOVAoOTpD/Al2N1mLNHSozi3E0GQlzLSjwSRbQqkMYbdqh8Md405jnQybZmpzo1QjVqRbNzbyXOF7EqEsvY34dA1Upj9KPfMzJmYzr311ThLTggzweDlBNkwsmhD4gPQlXxrw25TqDdQ6jW4kW7p2iOqGzQzUu0vflvotH8GYRrFdrgknQYgZmsdF0cq8vBxPhX4NmAHANtqqqkcJUvCdVfEhwW5ieZWflqFGb8HVO7Ivg3ZLTcPwGTUy1rolgSCFPc0tDaIMCAGgaXAXor4k47M15a3mS0KGAACLlUK2aKUeDCj0hk6035UxzeEWhxLWX/4pnCZblWUwsvZwBUlYup/BUk3hR7HFxaQmGepghh0NzM3JuV4T8nCjwzYBQKuSLIRdolONocJt8lI17C0CZY97WhrlVVXpc3TZo8GXWur9q7Mr3WOigtXlIMw4tc0XSw5HB7lefCpq0U9UJiK+TLIjiTflW6HcYQ3Np2ckkX3LUTEtMECPlYN7lux3H9MdKYabEcOlb8slLEqOXgxShmdl/wCOqJDnnNjQdIgF9FG8NYgj0yd7wnCQ29tVN6m+9RBJu3dZRCvUVsxGMeAMrhrouffS7R1oxU4dEibF7JmHw8Ag3SBd/tvUMo2IolMeJWcNmjS5UxgzMjPQuEl4rXOPICtCmpbnMyYJY3/wHMOReB0RXQ4jT4uiDPzosigx33QHmQXBXk7Cgrhoi2uEZAeZIKCHVEO9HIQEJWMSI1RSOVKEIjhYoYCZF0BHIjkIEwESLILaJQhEIQAQokQXhpW2iSi6QygAK6LYOj+oVzd2l/WlMe0K6Q10/wAHx/UK5vbSvrSj+0K16PllObgysP6OKjOPz8rapLQdCVGMem801av3I5/ZLD2Li+0ST9cLoZHbakyXqhc9Nimu0ST9cLobMH5nk/VCyaj1EsPAiNCjjeijcjBZi1hxuRhuRBvR2hNIQcIwRRvRxqpAGA0R2goGo4SsiGARxuRRqjgWRYA2ujAIRuRrIoAiEB/9oulYcIxX2sQOdEqNSpdCk3TExMsBAvYlRbJJXsheDLZhnjDI3pWBVsS0Wgy7nummZm8l1TmNNuzGRIkjTWFx8UFqrAw8UYynTGdHishuN7ElQcuxsxaVy3kWnijbhFfEfKU9hdfS7VXscV7E8x3xFjxGMcb2JT3RsJSVLhg1BoiP5ylqhPy0ockqA0btFB2+TfGEMe0UYcphmlSMg6PP5HRWje5OVAnmRs0OWPEabCyrfGNWqLZZxhxnBp6U/wCyqPEmZNxiOuUnEsUm+Sx3gjW6VhOJba6SitIcASjQxZOtiqTHuhRjEjPhg20UZxNLxINTc55uCU70GLwdUNzvKHGstlgiNbenVoqupkYggGGCNFlwxrqsGUfeGAs1m9JbFkjKaAEqBduixm5y7RpKO2I5kbK4WCmiNCrvEN1DcSw+I8hS2YzkEsaSobiGYtCc1+hSnwOK3sq2sGznA86g0/fvoEHlUwrkUcI4g8qhk4+783Mq4oMjIfXIYmK9Bgb7uC3x7nKl/B+CIb8trtutF4EEz2PZaGNeOF0W2USIkMAwBa12D3K18UUEoju4ScudVjRIJdGN93MlYV3RS486NYvmP+qtouXBCMcU4Okc8HiP5woJRcR1agzPGL4rAedWLtKeYFFMSGdQNypmk43kWzbpSdggm9rlRcWuDRBKcKZd1D2gS9SaIczaGTzqWwXSU1CzwYzXE8xVBOlIdQHfFPjiHfWwKzadiOp4ejARoj4jR03UlJ/JkyaNcxLtMGIw3DCRzoLKN0HaHJ1RjYEYBjjpqpYyHLzELhIUUOvrYFWKRhnjlB+ZGP0ICNEd7XMPilFtdOyAQhFtYo5BKA6II2JkaopCUO5E3lFAhNwtqkyLlLHeiFMYmRqgsjnRBdACeVIxh4NZBSUYcQoASr2mD5j2ZXNvaSf5pzHtCukeIR/B0x7MrmxtJP8ANOY9oVs0fLKM3Bl0M8YqN461mQn+hu4xCj2OPOQtS9RDM/8AEsjYn9Ykn64XQuZHzRJ+qFz02J/WLJ+uF0MmRekSfqhY9RyTxCLUcb0RoKON6zlocIw3IgKME0Ao3cjtKTB5kcFKwFAjtSYKUaUCoUCUaQkQdUo0hAhYbroWMMWKGjRFabuDRypGoTjafFZrqUDSsZcc47lMH0lzXWMQt0WstbxPifHFWe2TixWwC7cDpZXVtEwtFxIwTTnF0MDco1h+gyNNliyAxoiBVyd7nQ08YxV/JGcP4JlJUCLVm8JE36qUtiSsoODkGhlhyI01CmRH8KOKkmS7C64GqSRp6jEmXTceIS51wmaelIj4zG5eVSyBAu6zkfvKFFig5RcKVULroqHHsmZakkk62TtsZu+UfryrG2sNfCkXN5LJbYkSZR/WoscXtZa0cWjC6KHcZKzbbRAUiLHckB6FFMCehuBtdyk2LZbh8LQ4zdTZRCYcREh2F9eRWC2UdU8I5bklrdyaZDJs0ypJSJlJab3CzoUUuJdYgJonZ2BSq1EgTLwyxtqlIuJKW2SMNkwzM4aaqvq7FspJcsCex5TaPNiWjuGa9tVLaSJGvUzv6FMNAtfetaMaUWdqlVM1Lzel76FepWJMRUST7yhzxDbW8ZWx4sy5J3wy+JnF1MptUdIRorCb23qG4zqUtFgujS8UEHkBVNVFlbnqi6edOHNv8ZM0eu1SHHMvMzJc0aalTkupbFcM3S92Ps/P8LEcCeVME2/5O93MgiTbIjLiILnpWFOTDYdLi5ni9lWlRY8qluZOz6QdU9o0uQLgRAujeGpXvLB8vCtbiD3LRzueKG+p4sZMmHcB4N1vmWd702BBGlgBZL5JRMWC0hhS8FmZ5PMjQ4VoaWl4Ru5FFjlsV9jgmYa6A/Vp0VQ1PBUKKTHl2WeeUK48WQiZo9ajnAvEMaKe5ZjnS2KrgwK1R32D35ByKQU+vysdghTzLu6VLIlOhTF+FYExVPDcu274LLHoUOks67AMkYjxGp8TJy6FPtGxXUaNGa2ciOewaaqGw31CRiZGk5QnI1CWiy4bMavOijTRGVS2kXjRcTyVcl2tY4B9k5RIJhm/IqawjKT8vPNmYRcIV7q5ZaYbOSbWXu8DVWRdnN1GJQ3iFI0Sbm8qWIs7KeREIUjKIkXRCEq8aaJJA7CHeikI5GqKdCgYmQUWyUduRUCE0nFPg0obpKL5NACeIfobH9mVzW2ka7VJj2hXSnEf0Mj+zK5q7Rz/ADTmPaH3rZo+WUZ+EK0Tyh60w438uE/UQ+EN+dMON/Liy1/sQy+yWRsT+sWT9cLobMf0iT9ULnhsWNtosn64XQ+Y/o8n6oWLUck8QkNyEb0UbkYb1nLUCN6MgG9DvQMM086O03KTAKUFggYoEYHSyTBujgoEKBHYedJtvZKMFwgBeAMwLv8AVR6tRXTUKI++rNykkqPAxB0KGVaOZd8WHfxrqM5VEuwR6pEYhYue+cNKiuBvpYrAiuMliNkI6B5Vf1OoPlNq8rCz2D3jT/qmeMI7oFcko7DYWCri9jo9Ci9ibVKktjUwRYbQTZRIQ3QopY4a3Vi4be2pYeBOvFUSrsiZaec4NsLqyihSd0NeodolhxHMtvKRZrvRw4mZYOS6ZNlYbX4bvgxzuhJbDXXl3t6U57YIRNBe8DcEzbCImd8SHexuoMnF7FzzzDmFwsB5ceIwG50UinKbFc1r7gBNlQxHh3D0i+JUHs4RouLqBLhBYsrCo9LdUajEbkAuAVh4K2tUmoVuJSGxG5ScoVAbRtrFRxHPvplLiO71vlGUpmwsx1CnYVSfFcIt8xRLZCUVLknfdOU2s0+F8LUXPldxiWLU9uOsVGLwZjxS5ultVvvAqdMxzhcSdQLH8W3GVSVrZFRJaqviwITLE8gVmDUwgumSMGq0mTJLqizWv49Yw0BfFt1FY8XE+KI0TOXRb9S2Lj4EoMu3LEhsvbmTHUcM0WA05GMVq1eP4iUeBypbyKOfi7FLGlmeIB1FNsWtVmLEMSM55PUrdmaHTS4kNamGdokkXkNa2ythqYdjPPQ5OeogEtW6jw4u52Ub05uqc3U5+DIQQXF5A0WVUqZAlobmMaM7hpZWzsF2UOq9VbWalC8FDObjBPLmxqPUPTYMzn0mxvc14AFHoEOdnGhj3AHjLYWZkXxCIjHBzW8y1oxltKOGHQaRQngFlmkMVi7Ltq0OLKNhV59i7/Zc7FNSds7mXBOMeqJaLGgjLayyIEI8bTkWfAfIVmWEenRGEHXRFfKxJWG4vK09G2xh/L8MrPFUM9/HrTMIGaE3RPWIIvDVIt36rGgwrQhcJVsa4ypGF3oMu5NlShiFCOmqkvBgNJsovXotrgFIalZFY9nxSXbkjI0d8/VGhrSWgr05EtLXG8lWHgejg0d07FZ/be5SJzl0oypF8GRp7ZVtg8BSOiRHQnBznb1V3wxwmOoksH8VrrKXfGCHBmYUBrxe43KEWRyYrjRPo3+45Ug5yUaeFpcOLzgFIk3Uzl1ToK86JMlC4op3oCgOVFchJsEQnnTGFuik6oSSgQIK5JRfESpF0lFHEQISxIf4NmPZlc1do31qTHtD710pxJ9DZj2ZXNXaN9akz7Q+9bNFyyrNwhei+UPWmHG/lwn2jeUKYcam8wFr/Yhl9osTYzptGkvXC6IxtaNJeqFzv2MjNtEkz+MLofFPzNJeqFi1HqJYwiEb0A1Q/wByzlwKMDzIBvRgLaoAMEYC6KEYb0AGAsjtRUcDRAB2i4SzRZqTZuSoHFQJi8p4j1W2LJvg60yCD4zlZMpxZeK48xVMYqmzExxAhA/3/uqsvBu0MbkVDj6O6R2r05+67gp/iyMY9MlJoa2aNVX22yGZPHVNmLW3KYTM137gSFGvezAq7qJvlvJFsbLp3vighpN9LJyxVIAwzEDeRQjZBPF0jwZPKrQrsMRpIjoV8HcTHlj05CqBdsUtO66HNaM0jnRp8GDOOFuVY/CWIKVlvTZHtoci6o4diMa25yqt9mLZ+g1x+ZjgzMruiSrZ2BwbxcFFlMISoaXshgE8tlF7kotLkY8abRJin0cd7njWtooHBkJvaDSIj4sVwfbcCnzHVBLITmEXAUf2bYgFMxK6QjACGTbVJRLtq2K1ncPvw3iB0tEBcQd5TqIUWal72sANFYW1jDwMYVeXZxXa3CiNDtHlGw3DVRmKJg0fE01RamyAYjg0m1lanfbqjS2zDbm4vdVhW8Pl09Diwm6g8iszDUF0PDWSKNQ1Vyiqsb24IvU4bYoc5ziCFCKi0uiFuY261L6tEInIjRuuonVLMJcE4bFckyNTbS15GY2TXMAQ4bnOunaKREc4u5E2SknNV6ssp8mxziXW4qui0UOJhUWmfDeI4LXtPBtcL3W0DMQUvB+ARKU/IIzmWOXqUDmNmlQwlhUVMwHCIW5r2VbwqvUp+diw5l78rTuKpyweV7GrTxWPdknos2azj3hJ55cHvuM3Wtlhs279wvDnqdcPDb8Va77PMOTVXxdBiMY7KHi5AW92HJZlJw1Cl4jM3EA1VmPEmLV6hwqih6DinFmEJwSscReBa62quqlY8lKtRBw72iKW6pjxXIyU7Cd4FjSeWygkrIOlJrwUQ5b7lbuuDPKMcq6mtyUTkTvirucw3bdZjWcUBYUlD0Dnb06Q2C11K7K32EJkiHLk9CgVbmc8ctuplWJgQ4BAKrifjcJNF10mWQMEgxptsEa3crml7UjZsYgGU5P2VSUWAZjEDG2uLhWjjqMZHZvwbdDk3KDew5+aSiUU2quh4pjzZdylPOF5+YreLA3MS1rlX83OFhc8mxcVZGyiTInDNvbv1uqkb5pKNmwUPiUeFDG8AJAkhGkYomYTmjXKEU+O4cytXB5+a8zCHpRSUY6opCZGwhuSgKMd6Kd6aGEKBGOm5F1QIKk43k0qQko3k0BYjiL6GzHqFc1do4/mpMe0K6WYhH8Gxz+WVzV2ki21WY9oVt0fLKMwpRhxyo/jUWmApDRfHPWmDGw8OFq/Yhl9osbYp9Ykn64XQ2MPmeS9ULnfsTdbaJJ+uF0OjO+aJI/hCxajkni4AQjeiNN9Ucb1nLgw3o4FwiDelGoAMBdGAuvBHtZMAAlGhFG5HagQo0aWSjBois3I9rAFIQdrslPjnoKoGrTRi7ToDL38J+6vyYNqNHPQVrhFjcJtagN/N/dVZTq/x8dmyM90pCMtUKfMgWsAlMNT/fuzEm4NmJy7qeWyUGUmLbmBV9s1qwj7PI0JztQLKM1US/G7kW/sjnCyMYd/7leU27hZax5lrpstmMtUy87lsLmzSo9VGOWxHPC5WV1XoWSac63KmFkUl3UpZiSF4zgoXnLI9lJk4x2JNTG8KNU+wGmGba2UfpMTUKVQmh0K6aItIhuNaYJinvihvItdqpDi0estmodwc621qckJqlvhkX0WvOOKNlnXwy3QG+5HA4dieSQg4w2ciFo+M1n7Kn2QX0jEj5OICA1xClmybEYkK4+nTTrQ3HKAU4bUMNmWnvhiWZxH63CjJ2TrpdDQ8MiQ2xLXUxokJsahvsLaKBUqZ4aQAcdQFOsJRxEgugHl0VLRJlb4hJgVKIw86hdXmCAVPdo0u6RqhfawKq6ozPDPNlKKsplIaqlNmBLgj+7RXj3OmBRO1RtXmIWdt82oWvFYmM8SBBG/Mt6O51lO9sBwo2TUsGtlbK0rKo7omGNJOSq1JdTDBaGtbbctZMU4IkaXU3CXaMzzyLYLGVXdJTcc7lT0Nsev4nZclzcyqSknaNmNbblg7F8IQpWEyaiwtd+oV4TkUNhhrdAFH8JU1tNokMAWOVOE5FIhOcSr4KkYcr65kRxFMuMQtDlHZc3i3KcK1GzzLgsCVaTEBTLlHYkEnq0LNz5GrClzaGAF6aj5IJRZU47jDiKbswgFQKNGzR96fa/OXLtVFeELo1+lJssjGiXYIlzHxQwWuLqU7XJ7vXDplt3FTXs4h/PzYlk27eag6DBcLaBqi3sQSvKjXas1W0xChtO99lsfs+lO9sGwZy1i5gN1qE2fNQxNLwQftf3W7VFlxJ7KJU2seDCrS2NeeVJIl+D4/fLY9zdOFvDxBzFMOzuJnZHKfz5xE61ZHg4+dVNibhZEJulHBEPMpIoCHegIQnQr1tExoKio5REAwp1SUYDg0qk43kkAgleF8GzA/AVzT2m6bVZgfmFdLa4P4PmPZn3LmptPFtq8x7QrZo+SjNwDRDxz1phxwflDU/0TximHHA8MFq/Yjl9ksHYmbbRJP1wuh0UXo8n6oXO/Ymf5iyfrhdEYx+Z5P1QsWo5LMXAm3cjNNkUI4CzlocJRqTB5Eo3cmIUaUcG5RGhKNCdgCN6UCINyO1DExRo0RzuARW66IbcYdaQgtQOSgTBP+pWs8GLn2vwfa/utk8QRBCw3HN/7StXqdFzbXITvzf3VOTk7P8evIyR91TK5sAwIoG6GPctcdl0+4YcmIN9L2W1PdKSnfOydsQDdC/Zae7N44hSU0w8jip5I+UqwPzmwOzGP89MH4lstLjNKN9VaubMYmavQ7f7LaSQ1kmeqqMRrzkbr8vmhONlXU2zg5oq1a1DvAdoqxqzcswVayGN7GfSYwzi6msk8OhhV1TY1nhTalzV2gEpoUh+yhzS07lV+0ChXY+YYz9FaDHAtTdXaeyeprmEA6KT3K06ZqXPw41FqsKcgXaQ+5sr3p01LY12etgOyujMZr2Ku8X0TJMxWOZo29li7MMRvo1efIzDyIbzlAKrlsaL6kNz5eLSK7GlYgIaHWClWGZvga1CYDo4rO2iUNudtTl26P1JCi9GmMtYgOJ8W11SyaHna/Ts1NE21u5t1rm2Y4SYiNPIttscSgqmzqJGY25EP9lpzU4xp0zGLtOMQrcK6jFqH07ieHpR+INoUGnMGa0S1v+rpNs7oAwzs3gh8Ox4McnQtIO5uwpErW1GHUHw8zA++oXQzE8xL03CLZVtmkQ7forsnBRCTUlFfJRe0SabMR4mTlWHs3oIiz4jvZy8oWFV4rqjWhDabglWvg2jtkqa2JlANlRjR08z6I0ScAQZdsNu4BNdVjZJY9Kcojr36FHK1H4hAKvZhxrcic4eEjk9KUk4XGBSbxmik9KcZSGA0KNF7dGU0ZWJtqUxlhOTq4WhqNVqNlY4IEt2QmtTBdGOqaJc5ooS1Vi5o5sseU8YO6VFl1FtbNYWart05FEO6TjQ5WQiE6HKrA2YwPDd8W0DVQXdWYlvUIkm13Ra6Olszxd5DX/BDzPY7gDeOFHvW/wDOQu9tlUoN3gwtDtj0r3xjGBEIv4QLfrEreC2aSzR6Me5KaouzO5RPbNH3gxepSdxtMROtRDZo+0B/UpfE0mH9aceDnaledhSinejFFJsFMzMId6DfovHUr25FAFdoiJRFQITRIwtCKVOiTjeSKYwtcH8HzHsyuam1H61pj2hXSytfRCY9mVzU2oj+a8x7QrXo+SjPwj1E8Y9aYcc+cNT/AEUalMGOB4dq1fsRy+0TrYmf5iyQ/GF0WiD5lk7/AOoXOfYmR/5HkvXC6NRf6LJeqFj1HJZh4EgNEYb14Betqs5aHajgIgRxfcgQYFKNN0m1HGiAFAUo06JIEWR2lAhdosLo7fHb1pNhvolGA8I3rQCQ1Y2jcDhqLra7VrDRn5tpsOJ+Z+62Q2kReDw3EANuKtasPcbHjX/jVM+Tu6CP+bLs22ygntib3ht7Qf2Wg+EpsSk5NwCbHhCui+OZQT+wyOLXtBPuXNCYimn4xmoI08KdP+q71RaMKfTkTNk9lEfhK7C13lbaU/WRZ6q0+2ORM1XguW4FMN5GH1LPiW5u1D2RjVWHmliqsrwDI7h0q26k28s7qVUYkbaO4q1leIZJSNkigcillMmgMpuoK2LaIn+mTV7C6gWtWWLKTHCNGqzs4ewsPKo3T5jijVPkB4eBzqxFE1RA8b0DhIESMxguehUHVpaLTK5CjQwWlrrmy23qMmycknQ3AE2VC47w+6XjxYnB7r2UJx2JYp70SmlzkHE2DGwnkOexirSYaaXWorH6WdYLN2e1wyE66TjOsHG1is3aBTgB39BGh1JCzxe9MvcXdosSjmHVdncWAeMTDPuWl+1iUdTq86Xa2xMTkW1ey2uQ5qXNPe/W1rKk9tOHuG2kQoQhXa6J+6swz6Z0U6jH1QReHcjYbhwaPDqcWEL2vchW3tUxC2G90vDfyWsFg7E6ZCoOytkQMDTwf7KAY3q7qnifgGOJ41lKcrdIjgxefqfwZmDqa+p1RsZ7bgG+quyDCErIthjSwUU2fUQStLZHcyxIupVNRAXkDkU0qFmn1SoxpiOGQ3FRGqzJfEIunupzAbDIuolNRczzqnYRiFh6vTtKt4qaZcEuCeZfisQSkg0wbQioZX43FcFLJ2JlhFQKuxrlwumKPJDps5oxulpRl4W7lSUQZ4pTjJwvB26VWy8vLZxAbDw0+Pbcw6rSPum6iY+P4sK58YrevBMNsvs/ixTp4M6rnv3QcyJnafGDTezyrofBzoNvIxy2DygiV+A4t/vC3gxeAMAwG8zAtOdgMuDWYOn9wW5WMmWwTDH4AqZbtm3LtKIzbNYg47VNo/lT1qu9nUXLMvbdWLHHGunHgxatVMTQFCgO5SMbCHeinejIp3oAAlAhIQFMYUpKN5MpUpOKPAlAj1ZF8IzHsyuau1TTarMe0K6WVYXwjMezPuXNTauP5rTFvSFa9HyynNwFoqYMceWCf6KNFH8ceWatX7EM3tEz2KOP/kmSH5gXSGJ/RZL1QubuxQfzKkfaBdI3j5kkvVHuWTU+oni4EghG9DbVetqs5aHG5GCKEZAAhG1QaIRuQALbpRpFrJIGyO08qQGQw2WRC1eD0rGhm6ypfxv+pguSD7U4+ShPbfkWvmGvpUH/AIldu12atTnMB5FSWG/66HdKzz3Z6HRxrGbQzcATexSZaRfwJ9y5g42gNk9pMw0iw4Y+9dRqaOH2PzDN/gj7lzF2wQ+9No8wQLeFPvWnGrdHHzS6ZN9mXdsaLe/4Dm9C3Bo7g6Qh+qtMthsxwwguB10W49BfeRhi/wDaqIKpM6WXeCZn1BuaWIHMqoxPDtEdorcmmXlzoqvxXALXuNlORXiK8ccsVOdOjZXjVNczpFS8lFtEGvKq2aSf06NdrdVIJaLYAgqHU2LxG6qSSsa4tdTiUSJDBeHAX5VGMZ4eZUKc9zGAmyfpeIABqs6zZiEWOFwedWNWijh2akVSQmKJiEPDS0BynTZmFXMNCE8guyqTbR8HCLAfMy8LUXOiq6hTz5CdMrGuANLFY8kaN+LJ1Iw8OT8TDeP2sc4thl1lYtcwezFlfl6pBYH2sSQq8xbKWe2pQdCDe4Vz7Eq3LVOniXmHNc9otqoruRyOiwJZzMP7Oe9XcQiHb9FTFGl3VnHWa2YZ/wB1Ye1OstkpQSkJ1ri1gmnZTRXRJrv+Kzeb3Knj3YvRjsuKnwGU+hsh2ANk3x4tszrrMno4twQOgUfqE2GQyAdVqZkir3GqrTdyQCo+95e+6yZuNneblYsNpL+hQL+DOlW3sneHoxN0ozUaLPc7JDTRBjdVI2WE7VV7WI94hF1MKzH4jtVX9SjZoxF+VDJRW5htF4ieJBlyG25U0wBmiBPlPAE6xnOQoWWPgvGnRWyOySNEOngj7lzY2sT3f21GYN7+EI/VdGa/E712Kxi02PBH3Lmdix5mtosck3PC/utEVsc/F6y9dgUG1cg2HKFuBjNl8GMsP7FqhsHly2twTblC23xhDvg4af2LO3ybc+04lebP4uWpvbflVpxhdoKqXArslbeOlW3E1hNKI8GfXqpWIoChXjqFM5zEzvRTvSlkQixQAUoEJQXCYwp1ScY+B1Sosko/k0CD1X6IzHsyuam1f615j2hXSqrfRGY9QrmntYP81pjX7QrXo+WUZ+D1F3KP448sE/0Q6KP43PhwtX7EMvtEx2KH+Zcj7QLpLF0okl6oXNrYkL7TJH1wuksbSiyPqj3LJqfUTw8CYQjeg3lGG9Zy4EaIRvQBGASAEIUAXutAAhHG5ERmoAXY4gLMlxxHFYLdwWbBOWXeehBKCtlN7XI94ZbdVVh0WqjT0qwtqsyHzL235Sq9oA+cGHpWaTPS6dVjNq8MgRtl0aHzwz7lzS7oKWMrtGjaWvEK6V4GdwmDHQOdh9y5591RI957RXG1rvK2af1o85rdlMk3c+nNChE9C3NoD/Aw29C0w7nggysL/i3Iw465YOhUtVkZ1o74YslMVt4B6lXWLIBIcbc6stzAYShWKZe8F2ib4Ksb3KVnG5Y5BRJY2ihZdWh5Zh3WsGCeMqmakyWU2LdospHLRLMBuolS36BSSC7iBWRK5IfZeZB0unSDHs0G6jDIuSxusyHO6AZlNMqcLH+JCgVGUfAjAEuBGqoPaHhOLSKm6bl2ENvfRXRDnCyI1wdoFkVqjyuJMPRLtBflKhJJjjcWaymbZUKOZaJq4C2qVwBXouGsSiHnLWkrHxBTItBxK+AQQzMm2chCHMsnG6a71n6aNN2WtXJ2NiqtwgwlzbhXRhKnQ6ThmGMoDsqq7ZdToM/Lsmn2c5WzNzcOWgcADawVuJdJXnl1VFCc3OWe5xKjU/Nl7jqjTk8XOIBTVEe57rqbIKNBHXfEWVBg3ISLGElOcrD0F00gbF5eGGhGmCGwylWt4qw55+WEdUytETrsfK1wuoFNRc0c6qUV+Pq4XUMiPLo6iy6CHKSBMQJ7kP6zCb0hNdNhl1inSRFsQwh0hQvck+GXBjJuTYnGP5R9y5pVNnDbSYzd/hT710wx3xdiEX2J9y5qhvC7UYo/NPvWr4MOn3mbMbFJTgqtBNuZbTYrh3wdf8C1y2Sy/B1CAQOZbLYkbmwbb8CzR4NOrdZIlOYRfweIXj8St8HNKtKpyhHgsTHk4yuKEbyLD0JxIa9cBV5CF47lJnLYQ70R1kodySOpQgoITqgXihsExgJOL5JKFJRfJlABqv8ARCP7MrmntXt/5VmPaH3rpXWTbCEf2ZXNLasf5qTHtD71r0fLM2fgCiHRMONtY4T1RTYFMWM3Xjha16iGV/5E52HC+0qS9cLpFMf0SS9ULm5sP02lSPrhdI4wvRZH1Qsep9Rbhewk3cjDei21RhvWay0MN6MN6INEZFjDIN6FEJsUWAYbkdvipMao7NUCFmbgstxySLz0LFhi5ASs27JT4nUhluFXJGvO0uMX1N46Soph/ScYelP+0GJmq0QdJTDh/wA5bqssj0uL0G0Ozp+emthc7Vo/3ZciIGOREAtxluxszffg2n/Vajd23LBuJmvtyrXp35onndct5oivc7xfAMaty8Nu48MdC0q7nQkxWjpW6OHjaYhjoUMm2Vm7Bvp4/wDhP2tBhBRfEcDNLu6lKYQvBB6Ey1uHmlnKUuCqDplD12DkmndaY2aRFLMSwg2Ycog42iqlm2G6H+nvALVKZU5oQULkYlogUrkIuZoCcWKaMuK7LqkBMkHesuPDzQrhNMW7XEFTIxQ6Q5y8Mi6fqDU+Dl3Me7iqDtmMlwnCVm+DkHuB5Co2ScUQDahDgzOIs8MC9+RRio0x5oIcAdNU44mnHTFbJcb2KcLtmKLwNrusoMW5I9j9WEtCEs52oViViae6aLgTayqfZ/JRJauXdcC6tCqFuhGuilHYjW5hgufqUYMuvQyODCOzxlIGKwYd3AlOcKHposSA29k5wmWCkiDPEZYaZam/wTk9xdGlRqrxcsNydEUQKuxbxHDpUbhtLowTxWouaM7rTbJszRgqpM0RH+mwrNF1mSn0mhDpCGSZaGEEpriyCPxBJcifDLf2h8TYdFP5J9y5tSAz7UYp/OPvXSTaWcuw6L7E+5c4aKzPtOi+1PvWmT2MeiVzNttlsO07BPUtiq7xsJ2/AtftmjMs5B6gtgKuScL2/CqI8F+s9xFJyR4PE/8A/SuKSOamsPQqXzZcUj1lclLOalQ+pJBrd4piv9xQFe5Sgcp2cpoKSkzvRnHSyKdyAAO5FzWRt6AjKmAU6pON5NKHckonkygD1dNsHzHsyuaO1Q32qTHtCultf+hsf2ZXNHajY7U5j2hWvR8szajgJRjvTHjDy4T3Rt560yYwHhwtf7FOT2yc7Ej/ADKkvaBdJI39EkvVC5t7EfrLkfXC6Sxf6JJeqFj1PqL8PAiNyMN6Ab0P9yzMvoEaoRvXhvQ31RYHkQhGI0REgDNSzNyQCVhm6BGTA8dJVeJwchE6ktLi7014hjZZKI2/IiXBq0sbma744i56vE6ysHD2swzrSmL35qtEvzlFw2PDtvzrMzvxflo2O2Zm01Cb+Fatd3Ay1aY5bQ7N3ZajCH4VrN3cMMmosfZasD3RwNavNL/wrnucWEuDulbk0J1puGOhajdzfLH4OEW3KtsKHE+XsHQll91mzTr/AOeJZUB14DepYNUbeWcsuWN4A6khPNzQSpvgoXJS2K4NoryoBFNohVnYwhWLyqtmnWjkLNJG/DwZ8pF4wUspMYEtUEgRrPCk1JmbObqiJKSJ3DhiLBumWpwTDcSnylRBEhgIlbk/AF4HIrCqOxCoj7XSrJgtpsQk8hWHMksikFEiOJo8QjmUSyiJw5L4UxJkGtypf8XnScwy/i2URoE4IGIs5O5ysqPUGzeS2+yje4r3MKVhMk5kRIeh6E/tmTMQRc3TK2C6JFss+FCfBAunFFcjNa6xssqFrZYMN1ys+XF1YJvYcZZmoTixuiw5cahZ40apIrZjTLsrSofXI1mOUrnngQyoDXo9swuhhHkhNUi5oxHSjUxl3hYU6/NMHrTlSRdwVLZqS2JPLgCGFjyRHxvgj8QWTDFoYWBIuvjOCPxBJckGtmXFtROXYdF9ifcudOHW5tpUU/mn3roltYOXYbE9ifcueWFmZtoMV35p961ZODJ/H+pm3mzRo7+gjoCvqrD+GrfhVD7Mmn4RhdQV9Vf6PEfhVEeC3We4ih5xwh4oHrK4qG/PSGHoVKVl+TEwP4lcOF4vCUdnUkuSeqX+aHPlKK43Rjo4hFIUjkhLWKKd6EoDoLoEAQilwIQkpMpgGO5JRfJowuixfETAJiA/wbMH8srmjtN12qTHtCul2ItMGR/Zlc0NphvtUmPaFa9HyzLqT1FF3lMuMh8oAT1RfKFMuMtY4Wxeorn7ZN9iP1mSPtAuksb+iyXqhc2diP1mSPtAuk0b+iyPqhYtR6i/DwJ20uvDevBGAWYuo8AhtbVeXiRZAAX0Sd0Y7kmSkMMCjsNikgUq08VIiZ0tzqN4mjWgxBfkUmlxaET0KEYqjWEUXRN7G7RK5FDYqiZqs7XlKyMOeWb1ptxFEvVn9acsN+Wb1rMdv4o2B2ePtVoI6FQfdsyeeC2Lbcr22fPtWoAVN92gAaSDbkWjCcTVq8lFa9znBDcLl/Ktj6DF+c23K167ngAYPcVfNEiWqbUpu5s2wjWJItuUf8nHUjzABhFYsg/NLN6lkv40MhWmX5KwxlCs16puonLMOV54wgZoDzbkVG1kFk04FUyNeFmHDi8Yap7psyREbqo019je6c5CNaI03UUi1lrUGZ0ZqpVMwBM086XNlXtAmb5dVZFMeI0tkPMporkip65BMCdcLW1TdFigUOIegqZY0pphudEa1V9ORCyjxW9CCfKIxQncPiMj8StFsIQshHMqoww4ivF1/wC5WuX5obb8ygyszae8PmgE/T8qGSQfbkUbo/GqY61KK1MNZTw2/IpRK58jPLuu6ydpbemiQGYAp5lWnNuU6GO8sNyzDYMuViwBZqUiO4qZGhsqcS0N2qrnEEfV1ipvWI2VjhdVrXY/HdqhkorcjkZ2aP8A9T9SGblGw7NH/wCqVUhvEBsqTQPp0hprprr42g+sE5PdaFZM9MdfG0H1ghcoi15WXLtdfbYdE9ifcuf+EWXxtFd+aVvztdcXbEXj8n9lodhCH/F0X2h960ZXsYv49eZm2my9odUYenIFetWb8yEfhVI7LGfL2acgV41QfNDh+FVR4J6v3Ea6YmOTEYP4lbOC4uekM15FUmMTkxDf8Ss7AEXNS2C/Iork0ahXiRLnDjlFKVeAHXRHKZxWJkC6I5KHnSTgS7RAkEPOiAJR3MiHRAHjvScXxEdJxTxE7GFxF9DI/syuZu0o22rTPtD710wxH9C45/LPuXM7aV9a0z7Qrbo+WZtTwhWiDjkpkxh5wE+UTx3JixjpMBa16inJ7ZONh4vtMkfaBdJpgWosj6oXNzYY3NtLkfXC6STItR5H1QsWp9Rfh4EW2R7hE3GyFZS4EopKFFOiBgE3CIhJRcwsiwBGpSrdyRCWZrZAmOTOLKF3Qq3xVG48XXnVjxjkppPQqrxNFzGLrzqGQ6WgW9lKV52aquPSnbDYPCs60y1kk1R/WnzDflGKhnWLywC4ivy4VT92Yy9FBtyK1cCOtiGXCrPux4ebDwNuRX4uDkapf6IrPuexbBrldtJiWqrRdUxsAZbBLzZW9TH2qzNVGXqNkfQXDS3XlW68icf7U0Uh95RpvyJ2GoVyMcuSH4rhZpV5tyFUJiKFlm3my2JxHBzSjtORUNiqAWTDzbnUJGjEQwmxssySfaIAsCJcPKyZV1nAqtMuZOqHHLXNAKs2hzVwwEqo6RFLS03VgUWbyubqpJg1aJTiWmicpjnht9FR9ehOl5aNDIta62JlA2dphYbG4VL7Q6U6UEUhlgbqbXyVqW9FV4Zv8O2P+ytOK4shMPQqyw8zLXN3KrLmhaTaehUtkmqY4UHWaL1mVebMWMIQKwsPHQkr0wxz6tpuU4FU1uO0jDywRonmVbc7k3wQGwGjlsnSUbYAqdAhyhABqLMuDYZ6keHo1Y02/iHXkTERisxuK7VVnW4uaK7XlU9r0awcLqtqtFzRSL8qjJlkUN8sM0cdamlJZaGNFDpEXjjrU6pcO0IaKtFpkzHFhJlpLv4zhH8QTzOnLCKZaPri6EfxBC5B+llx7VBwmxV/sv2WjGEodsYRBb7Q+9b07SRn2MvH5X7LSDCzAMbRBb7Qq7IzJoOWbY7LoXyxhtyBXVVR81Ot/qqh2ZQ7TEM25ArfqVzTHD8KjFbEdV7hrbjji1y/SrB2dRryLG35FAMfNtVyelS/ZvG8CwXUPk15N8RaMUaCySsl36tBSRVhw3yJuSbtEo7RInpSEEKLqUYou7cgApScXxEqUlF8RBILiL6Ex/Zn3LmZtJ+taZ9oV0zxF9CY/sz7lzM2lfWtM+0K3aLlmXU8C9D1eUxYyFpgJ+oXlXJjxpbvkLV+xTk9onmwjXaVJeuF0jm/6RI+qFzc2D/WVJeuF0jmv6RJeqFi1PJdh4EEH9yFAdyzl6BuERxCA70R25IkjxKIgJuV4KIUKN1S0PxrJBh1WRA1ipoRlVJ+SkHqVS4hi3EQ9atCuRclNI6FUdeiXhxD1qORnW0CpFT1R16m7rUgw620RpUaqJLqm7rUnw8Luas7Oii5cDOtiOXVed2JY4aHUp7gp9sTS4Vfd2E6+Gx1K/DwcrVL/RFfbAQPiM9WpTnfO7RdVVsBP8DvVo082rDVFvzGuPpLgo/mbepPEM30TJRXfI29SeYbrOVyZjmtxurMPPKuFuRUfjGWtFfor6qDQ+XPUqexnK6vNlCaLcD3KdjttGIR5bxwEpOsyR3XRJfxwqkzW0SilcimEhFLMuqh1KdewUtlh4O/Qpog2WTheea8thOI1TXtRogi0Z8w1mlrpjo1SdJ1SHd1hdWjW5WHW8AxHsAc7JydSujujLN9EkzUGitEPEhaeRysicczvNo6FB4Ug+UxzEgvFuPb9VPKpKZZJjm8yzS5NTp0ZFCLctmpzZAaZwuI1TfheXJcXP3J9mITWRyWqcCma3CE5XgDcniUF2BMzeM8BPsoLQwrRGWNGpuqETLDOqcXGzUx1OLxDuTEiGV2Po/VV7UH3jE3Uxr0bVwuoPMuzRiFXIvgjKpcO8cFT6nstAChVHZeIAp9IsAgBVIsZhVHRhCZ6MD8aYZ/EE8VM2BTTRvpJDP4gnHkjL0suPaBxtjzx+UfctJ8NMtjt4/MPvW7eOBm2QRPZfstLsNw/wCPn+1PvV+T4MugXJtrs2ZldDPQFa8+fm53Uqv2eNy8H1KzJ93ze7qUVwQ1G8zXfaFZtUcelPuzeL4gumDaH/UXHpTjs5i2itF+VV/Jte+Iu294QSbkaG4Ol29STJ0Vpwp+oTdvSZ1Sh3ohtvSEJkIiUckyboBHknG0hGyMiRfJoADEGuCpj2ZXMzaYLbVpn2h966aV8D4lx/Zn3LmbtOH81pn2hW7R8szanhClC8oUx4085CfKD45TJjTzkLV+xTk9onmwj6ypL1wukc1/R5L1Qubmwk22kSXrhdH5p3zPJeqFi1PqLsPAkgJ1Rbot1mbNCDE3KI4oCbC6TLkho8XaoAUmXa3XgdEhsyGG6yJY+GWHD3LMlNYyaD5MDEke0qW3VVV2J8nerHxPFygtVXV6J4B6hkOzpVUStZq5qTj0qWYeFi26ikfWfJ6VLqCNWKlmtMtHBrrYplgoF3X5Bw60dCnGE3ZcVS6rjuvZoCitbfkVuA52q9SZDtgYtgh6tCRN6u3rVXbBng4FdZWdTjerMSkvMXwflst+jG0i3qTqx93hNNGF5FvUnNhtEVyM0uReYbmgEdCrPGMteE825FZ51hKDYtgB0u825Ep8Dxcmv1Xh5Zlw6VgwHAPsnmvwsk09MDCWxN6zs2kppD7RGqbSVnwgq9pMXwjVP6W+8MKxMrkLTLHQ7xW8isvBNbbHwnHgR3AgNI1VfTLM0s4c4SlHnXyFEj2dbQqyLoryRUlRCcUMhtx458ADx+RO07NRXSbGFp3KMMmhO4wLnm/HU/mZeX71YXWGiqlySjsYVGnSyGG2sU/ZyWZ3Jpp8nCMXM0jenWae1kENCcCMnuDAAdFBun6AOIExSHGIKf4PiK0iw8R1oZCjVXi5YbjfkT9HflYVEq3H4jtUMaRB63Gu52qicU3iXT5V413uCYxx4iqky6I/0OHmiBT2VZaXHUobQofGap1AZaV/4oImyP1Y6lNtF+kEP1gs+rnjlYFBbfEUP1ghcil6S6cYtvsiiX9F+y0zw8y20B/tT71uZjdwhbIn+y/ZabYXPCY/eR6VXzMuhfJtrgBtmwz0BWNP+YP6lX2BBYMHQFYFQ0kXdSXwQzes152i6Trj0r2z6NaZaL8qLtFI76f1lYeA41p5g6VX8m2O+OjYOVOaUaboztxSEg/NIs6ksdytOHlVSE9+iI7ejuGqId6RXQk5FKO43SaBnknG8mjneko3k0DDV42wZH9mVzP2nH+asz7Q+9dLq8bYLj+zPuXM/ab9a0z7Qrbo+WZdVwhWg+UKZca+cJ6oHlD1pjxr50Fq/YpyL/InWws22kSXrhdHpk/M0l6oXN7YYf5kyXrhdHZl9qNJeqFi1XqRfg4E7oCeVELl69wszNAJdcWSTnIToUk5IYVzl4G6TJuUIKAMlr+Ks2U0u5NwPETjK+QJ6E48jSItieJeK4XVY1194TwrCxJFvMOCrauu8G5V5Dt4NokHfrPHrUyw+PFUO/y/+qa4fGjVQW/JYOFjbFUuFVXdfFz5FjG8ytTDWmKZdVt3UsIR+Da7mV+FmPVK2iH7BmOhYEdmVn0t16u09KgeySAJfBRDRbRTikG9Vb1qLdyLoKo0XNRfMW9ScCbRE30TzFvUs2J4yvXBla3M9jrw1GcSQM8q/qUhlnZm2TdW4WaVd1IlwRg6ZrziiWyzD1Di0iIrKxZK+FebKvo7MsUhZnszfHdGTTn5YzVP6PFzMbqq5lnZYgKmlDmNWi6lFhJE1dDzy56lhTMEw8Px3DkBTlLkPl/+JOpMy4cj30GUq5FDdFN0R5di05naBysGrxniAwQ38igFHk3RsSPMM65lOZ6XiQmMES+5Ut/JJMPQp2MYmR1yneox9BqmykOhMfoASlKkXPiixsE4uwa3JFRuOwKQgWCYMPQzwAupA7RWEGYM5EtDKg9ej2a6ymFRdlhlV7X43jobJJEMqMXNFOqwoGsUBGnHXjFDJi8UKtlqJjQGatU3azLKf8USoMK2UqZPb8jv0KMSUiHVhw4U9axsPa4khD8QSlYPhyksOm2JYXWEo8hP0MuDaQ7Jshfb0R9y08wO0xMbvd+Z+62+2mHNsgeR6P8AZalbPYd8XvP5h960TMmh+TbXBIs5g6Ap1Uz8gd1KD4N0isHQFNaofm93Uo/BHN6zXfaI898v6ymfBEbLUWdadNoZvNROtR7B8TLVGDpVbNuNeQ2VpD80gzqWadE10B2anM6k6kK1M42deYTPOiFHcdbJJ2qCgTO9EKO4JMhAI8k4vkyj6okUeCKBnq/9C4/s/wBlzP2m/WrM+0K6YV/6FzHsz7lzP2mfWtMe0K26PlmbVcIUoA8KUy4185CfaB5Qpixr50FqXrKcntEz2Hm20mS9cLo5Mn5nkvVC5xbED/MmS9cLo3Nf0eS9ULFqvUi/T+kRJ0QZkW6AnVZTQGJuk3lCTYJJxukAUlGYkzcI7N6Biv8AanKEclOc7oTaLk2CcY54OjOJ5k4lmNblf4gi5pl6ryuP4rlNKxFzR39agtcdcHVV5HudiCpEV3zV+lTmgNu1tlBWm8z/ANU+w227GlUkycYd0xVLqtu6ffaNCHQFZVB+lkuqu7qF1puEOpX4TNn5Rg7Lh/BJPQpdSLipsPSonsr+g9+hSyl/1Jh6VV+xbH0l00PzBvUsyMbFYFBN5BvUsyZNlqXBlfJkSbtUWpszSzupISkW0SyzJzjSx6k/gh8lN4ul9X2CrCchWiuVxYsg3a8gKp6iy0ZwtyrPLk3YnsNbBlfdSCkRy2INUwgcbVOcjdsQFRXJZLgsymTYcxoJTpXIWbCMd7f9SodT5swy25UvmplkfBUcZtchV8WZprcpvCczwWKYgiH+5T3Ek5DfBY2Hvsq0obXNxbE10zqwJ6WMZ7CTpZUursnFLkPhuA58UuiFONQlnGabl3LDo8GNDnMrTopHHghxF96lAHyOdEg5JRqc4gsCUSmQCyVBKVmdGlWlXyR6rRbQyL8irauRdXaqeVmJla7VVvWX53uChIsiiNR+NFKyZBl4zVjRAeFTrTIN3tKgWpE2oMK4ZopZGZlkv+JjoEDit0UjnWlskepOKFJ7lb1px75NudJUA2r8M9IR64R3yetJUEE1hh5iFD5JSXkLf2gXi7In+z/Zaq4Ablxg8fmH3ranGXH2SxB+X+y1bwO0txw8fmFaJmTR/KNq8IeWb1BTKqeYP6lEMJNs5h6ApdU/6e/qUfgjl9ZrttA86if9UUwu4tqzOtSrH/nUTrKiGHHZaq3rVbZtx+k2Vwy/NTofUn1x0UZwq4mnM15FJrcVWLg4+pXmEyNEm5KlIuOqZmEyUmb3Ryk7oGj10lGPg7JQlJRfEQANf0wXMezPuXNHaWf5qzHtCul2IPoXH9mVzQ2mfWpMe0PvW3RcszavhGRh/wAo5MeNvOgnvD2r3Jjxr50Fq/cpn7RMdhuu0qR9cLo7OaUiR9ULnDsLv/5JkvXC6OThvSZH1QsWr9SL9P6TGO9AdyE70CymgKb21SRvdKuKRcdUEgBrvR2eMkgdUqzRyVgLQgTHaFl1d3BUhw3aJCVGacaEOJXGHTi3oUol2FXIrKpuzPeb8qhVZNwVL55xIcbqIVcXBVOQ68OCMtb8pHWrGwxD8C3RV40HvoKzMLM+TN0VKJMlVDZbFsBVP3UTvl0IdSt+it/iuAbKmO6migVOEL8y04TLn5PbK/oJfoUppriKk3rUW2U64Bv+FSWmk/CbOtUv1F0PSXTQHfIG9Sypx51WFh/zFvUsmdJAK0p7GatxGVinht6d3uzy9uhRuFELY+/lT7Cfml9/IhMJIhGKYV2P0VP1hmWZdpyq6sTMvAebcipquttMP05VXIvxoY7gvsneWaMrSN6Yi8tfclOVOmrvAcdFFItsk0tcgc6yqlWHyWHIsNzjaxWHLODojMpSWLYF8PxHA24qktiuSIXhh8ScxA6K3dmU6qsxHg5Ay91BMDMiideW77qwp0NyNdGVb7koGfhybBaHRPGUllYcSZngbcVRXD8NkSbFvFVhSEpZ4dDCnjVkZtId4MIw5ZotyLCnXBrCnBz8kGzt9kxVCOLGxVr2KF3IrW4lw7VV7VDd7lN6xFuDqoLUTeIVVJl+NWNGTNF3J8pMI8I3RNLG3iKTUiDdzTZQL+CdUOCA1uieaky0mdORYlDg2htuE6VSHaSOnIrYrYzye5Ulc85dfnQUAfObD0oa9507rRaCbTzT0qqty5+ktnFTi7ZbEA18H+y1iwY0jHrvaLZqvkxdmrwNeJ+y1swpDMPaAQfSK+XwY9It2bTYWAGQ9ClVU0pzj0KL4aFocM9AUmqlzTHHoS+CGT1Gu+Pj8qia86h1ANqm3XlUvx7czcTrKh1E4tTb1qpm7HwbFYRfeRZryKW/26KFYRf8iZqpo3WHdWR4OVq15gjjokTvSrt5SR3qRkE3JMpR29Ju3IAIiRPERzuSb/EKABxBrguP7MrmjtN02qTHtCuluIDbBkx7MrmltO+tOYJ9IVt0XLMuq9KF8PeUcmTG3nQT3h7x3Jkxt50tK9ZVP2iXbDD/ADJkvXC6NzhtSZIfhC5w7DT/ADJkvXC6Mzjj8ESXqhY9X6kX6bgSzLxdokwdEN1ks00A93Kki7VHckjclIaDBKw9SkmhZEMIGZtPh3nWlYuLn2gFvQnKmN+UgpgxlGIj5VZFbF+n9RXk6dHdailV3FSuePEJCilTN2lZ8h1IkcA+VDrVn4WFpVvUqwB+WDrVn4YPyVvUqY8k2TKit/iOE5a/d1PM/P0Jl+ULYaitvWYbuZax91FMF+MYUO/KFrxcmPO9iT7Jyf8Ax/8A/wAqUU7+pM61Gtlbcmz9t/8AVSWm61Fh6VQ/UzRD0lzYeHyBvUsiomwKRw55g3qSlS3laPgzp7jNn8PoU+ykTNA/4o1Eflip6p8XNC/4kiclaG3EDS6A7qVN4ih5Y7ldlYZml3E8yqDE0EiM82SkWY+CDRgSdEWHEfCcCLrMMK8Q3HKsllNMVlw1QsnTQ40idzxmNce1OOLopbht5H+qjFosjPMJuBdZWJarwuH3MuCcqE+5HIhnwBFf39EuOVTmrZ4jmjkUAwKYgmHkA71Ppx73NDSFCT3HjRlYdEXvprId96uWkwocKnh8W2a3Kqfw5EMvOhzhpdTacrz2SwZDJ3K3HKkVZYtsd6hOgxy1h0TNOOJYSSk5R0aYHCOvqgnXEMIKk3ZCqRFKu/xtVC5513lS2sPtmCh0068QqqRpx8Ccsy8QXUuo8PVqi0mLxAphSW2LU0SkT2jN4jVn1cWkndSxKMOI1ZtXA7yd1K1cGdrcpuvm027rRaGflTT0ouIjacd1pOiRPlTR0qj5ND9Jbs/d+z97fwLXqhQsm0A+0Wwcy/8AgN3qfsqApL/5gm3pP3V0/gy6XmRsvh02gQ+oKR1R9qU7qUZw+60pDPQpBUnZqW7qR8Fc15jX3HTrzjx0lRCjf1FvWpZjg3nogvyqK0gWnmnpVTNkOC+MIkiTYpzDdeGoDhR5EoxTmXdeGFZA52qQd5skSlX670g42UjCEJN9Um53Mhe4pMkoA8ToiRDxCvXJRIp4l0AGr5vgyP7MrmntO+tKY9oV0rr5/gyP7M+5c09ppvtSmPaH3rbouWZdXwjJw745TJjYfKgnrDmsQpmxt50tK9ZVP2STbEHW2kyXrhdGZtx+CJL1QucWxO42lSPrhdGps/M8j6oWLWepF+k4Es3IhzJMIeRY7NdAuciArxK8NSgBVoWRDGiQaslg4iaEO1NbZudQ3F8QvnCFNJHiyhPQoDieIXVAjpVq4NGkW5D511mkKLVJ17qTVHQEqKz50JWfIdOIw/5oHSrQwsPkjepVeD8taelWhhfWTaehVLknInlHZaca/oWo3dMzmbaFDZ+ILb2lnLLl/KAtI+6Mm3RdpzGn/f8AdbMCuVGDVOoX/wBLk2ZfV8wj/RSGlu+Xs61FtmsYs2esH4ApFSYpM83rWW/OzdGPkRd2HX/IW9SPU4liQsPD0Q95N15EeqvIKvvYzxjuMM1EyvuE5UqauLJjnohARKbOOZHy35VGy7p2JVUePLnqVW4ng8ZxsrRz8LK68ygeKJdtnJy3DGtythDvGt0p9pzW2DSE0xAIcx/1O8geKCqzS1seq9KEWDwrW7lW9fm3wWugvPQrjlyJkcC7cdFW20eiw5U8Kxu9MzTHDZtKQphuYgalT2rU0sAdCbdV3s1mHQ4WUHcrRfP3hgP1UGCdGPh2QdMTWRzbFTN+F3kB2W4UUpNQ4GpB7dBdWjTKk2alQHAbldjRnyzaexGmyzpVmTJZNFRNmkqYVINzOIAUJrESwNlKSojCVkKrMXjOUSmH3iFSCsxTmcoy85ot1TI2YxxkBxgphS9C1RWnMGhUqp3jNQiyieUd3FCy6u75E7qWFSNGNWRWXfIndSsXBS1uUziR/wAud1rHokQGoNb0r2J3ls8etN1DjO+GoY6QqfkufpLuqsUwdnbn/g/Za7Yam+H2gnX7RX/iqKYey17x6P8AZay4GmXRdobifSLRK6MWle7NvKCbS0PqCkNRPzQ7qUcojrS0PqCfqi4/BDupRsU15jX7G77z7+tRilutOt60/Y1eTUnjpKj1MJE2zrVUma48F4YUd8kYp5KOu0KvsJuvKM6lPJR5sFZAw6lGW92tljvOqWiGxSDtdVM5wm7ddJuSjja6SLtUhAX0ScXydkJ1RIp8HZCGGr/0Lj+zK5qbTPrTmfaFdKcQaYKjn8srmrtJN9qUwfzCt+j5Zj1fCMvDflXJmxxpNBPeGvKuTLjnzkFaL/0K5+yf/9k="};
    window.getShidaFashionFallback = function(product){
      const text = ((product && (product.category || product.type || product.name || product.product_name)) || '').toLowerCase();
      if(/dirac|dress|abaya|gown|dresses/.test(text)) return shidaFashionFallbacks.dirac;
      if(/hijab|xijaab|scarf|shawl/.test(text)) return shidaFashionFallbacks.hijab;
      if(/bag|boorso|handbag|purse/.test(text)) return shidaFashionFallbacks.bag;
      if(/shoe|kabo|heel|heels|sandal/.test(text)) return shidaFashionFallbacks.shoes;
      if(/shirt|shaadh|blouse|top/.test(text)) return shidaFashionFallbacks.shirt;
      return shidaFashionFallbacks.dirac;
    };

    window.renderCatalog = function() {
        const grid = document.getElementById('pos-product-grid'); if(!grid) return;
        const q = (document.getElementById('pos-search-input')?.value || '').toLowerCase();
        
        const filtered = (window.products || []).filter(p => {
            const matchesCategory = window.posSubTab === 'All' || (p.category && p.category.toLowerCase() === window.posSubTab.toLowerCase());
            const matchesQuery = p.name.toLowerCase().includes(q) || (p.size && p.size.toLowerCase().includes(q)) || (p.color && p.color.toLowerCase().includes(q));
            return matchesCategory && matchesQuery;
        });
        
        if(filtered.length === 0) { grid.innerHTML = `<div class="col-span-full text-center py-10 text-slate-500">No items found.</div>`; return; }
        let html = '';
        filtered.forEach(p => {
            const img = p.image || window.getShidaFashionFallback(p);
            const isOut = p.stock <= 0;
            const outBadge = isOut ? `<div class="absolute inset-0 bg-black/85 backdrop-blur-[1px] flex items-center justify-center rounded-xl z-10"><span class="bg-rose-600 text-white font-extrabold px-2 py-0.5 rounded text-[9px] shadow-lg uppercase tracking-wider">OUT</span></div>` : '';
            
            const stockBadgeColor = p.stock > 5 ? 'bg-emerald-500 text-black' : (p.stock > 0 ? 'bg-amber-500 text-black' : 'bg-rose-500 text-white');
            const topStockBadge = `<span class="absolute top-1.5 right-1.5 ${stockBadgeColor} text-[9px] px-1.5 py-0.2 rounded-full font-black z-20 shadow">Stock: ${p.stock}</span>`;
            const discountBadge = p.discountIsActive ? `<span class="absolute top-1.5 left-1.5 z-20 glass-chip">${window.getProductDiscountLabel(p.discountType, p.discountValue)}</span>` : '';
            const priceMarkup = p.discountIsActive
                ? `<div class="flex flex-col items-end leading-tight"><span class="discount-old-price">${window.shidaFormatMoney(Number(p.regularPrice) * window.shidaFxFactor(), window.getShidaPosCurrency())}</span><span class="discount-new-price text-xs font-mono">${window.shidaFormatMoney(Number(p.price) * window.shidaFxFactor(), window.getShidaPosCurrency())}</span></div>`
                : `<span class="text-emerald-400 font-black text-xs font-mono">${window.shidaFormatMoney(Number(p.price) * window.shidaFxFactor(), window.getShidaPosCurrency())}</span>`;
            
            html += `
                <div class="product-card bg-dark-900 border border-white/10 rounded-2xl p-2 cursor-pointer flex flex-col justify-between relative overflow-hidden group shadow-md ${isOut ? 'opacity-60' : ''}" onclick="openProductDetailModal('${p.id}')">
                    ${outBadge}
                    ${topStockBadge}
                    ${discountBadge}
                    <div>
                        <div class="aspect-square w-full rounded-xl overflow-hidden bg-dark-950 mb-1.5 relative flex items-center justify-center border border-white/5">
                            <img src="${img}" class="w-full h-full object-cover group-hover:scale-105 transition duration-300" onerror="this.onerror=null;this.src=window.shidaNoImageData||''">
                        </div>
                        <h4 class="font-bold text-[11px] text-white line-clamp-1 group-hover:text-gold-300 transition">${p.name}</h4>
                        <p class="text-[9px] text-slate-400 mt-0.5">Size: <b class="text-slate-200">${p.size || 'N/A'}</b></p>
                    </div>
                    <div class="flex justify-between items-center mt-2 pt-1.5 border-t border-white/5">
                        ${priceMarkup}
                        <button type="button" onclick="event.stopPropagation(); addToCart('${p.id}')" class="w-6 h-6 bg-white/5 hover:bg-gold-500 hover:text-black font-extrabold rounded-lg flex items-center justify-center text-[10px] text-slate-300 transition shadow cursor-pointer" title="Add to Cart"><i class="fa-solid fa-cart-plus"></i></button>
                    </div>
                </div>
            `;
        });
        grid.innerHTML = html;
    }

    window.openProductDetailModal = function(id) {
        const p = (window.products || []).find(x => String(x.id) === String(id)); if(!p) return;
        document.getElementById('detail-prod-title').textContent = p.name;
        document.getElementById('detail-prod-img').src = p.image || window.getShidaFashionFallback(p);
        document.getElementById('detail-prod-cat').textContent = p.category || 'Suudhadh';
        document.getElementById('detail-prod-sizecolor').textContent = `${p.size || 'N/A'} • ${p.color || 'Navy'}`;
        document.getElementById('detail-prod-stock').textContent = p.stock;
        document.getElementById('detail-prod-price').textContent = window.shidaFormatMoney(Number(p.price) * window.shidaFxFactor(), window.getShidaPosCurrency());
        const minPriceRow = document.getElementById('detail-prod-min-row');
        const minPriceValue = document.getElementById('detail-prod-min-price');
        const minPriceBase = p.minPrice === null || p.minPrice === undefined || p.minPrice === '' ? null : Number(p.minPrice);
        if (minPriceRow && minPriceValue) {
            minPriceRow.classList.toggle('hidden', minPriceBase === null || !Number.isFinite(minPriceBase) || minPriceBase <= 0);
            minPriceValue.textContent = minPriceBase !== null && Number.isFinite(minPriceBase)
                ? window.shidaFormatMoney(minPriceBase * window.shidaFxFactor(), window.getShidaPosCurrency())
                : '';
        }
        const originalRow = document.getElementById('detail-prod-original-row');
        const originalPriceEl = document.getElementById('detail-prod-original-price');
        if (originalRow && originalPriceEl) {
            originalRow.classList.toggle('hidden', !p.discountIsActive);
            originalPriceEl.textContent = p.discountIsActive ? window.shidaFormatMoney(Number(p.regularPrice) * window.shidaFxFactor(), window.getShidaPosCurrency()) : '';
        }
        
        const addBtn = document.getElementById('detail-add-cart-btn');
        addBtn.setAttribute('onclick', `addToCart('${p.id}'); closeProductDetailModal();`);

        const m = document.getElementById('product-detail-modal');
        if(m) { m.classList.remove('hidden'); m.classList.add('flex'); }
    }
    window.closeProductDetailModal = function() {
        const m = document.getElementById('product-detail-modal');
        if(m) { m.classList.add('hidden'); m.classList.remove('flex'); }
    }

    window.addToCart = function(id) {
        if (!window.activeShift) {
            showToast('Please open Daily Register / Shift first!', 'error'); playBeep('error'); return;
        }
        const p = (window.products || []).find(x => String(x.id) === String(id)); if(!p) return;
        if(p.stock <= 0) { showToast('Item is out of stock!', 'error'); playBeep('error'); return; }
        if(!window.cart) window.cart = [];
        const item = window.cart.find(x => String(x.id) === String(id));
        if(item) {
            if(item.qty >= p.stock) { showToast('Max stock reached!', 'error'); playBeep('error'); return; }
            item.qty += 1;
        } else {
            window.cart.push({ id: p.id, name: p.name, type: p.type, price: p.price, regularPrice: p.regularPrice ?? p.price, discountType: p.discountType || null, discountValue: Number(p.discountValue || 0), discountIsActive: p.discountIsActive === true, minPrice: p.minPrice, costPrice: p.costPrice, stock: p.stock, qty: 1 });
        }
        window.saveShidaCartToSupabase?.();
        playBeep('success'); 
        renderCart();
    }

    window.renderCart = function() {
        const c = document.getElementById('cart-items-container'); if(!c) return;
        let sub = 0; let html = '';
        (window.cart || []).forEach((i, idx) => {
            sub += i.price * i.qty;
            const cartPriceMeta = i.discountIsActive && Number(i.regularPrice) > Number(i.price)
                ? `<span class="discount-old-price mr-1">$${Number(i.regularPrice).toFixed(2)}</span><span class="discount-new-price">$${Number(i.price).toFixed(2)}</span><span class="glass-chip ml-1">${window.getProductDiscountLabel(i.discountType, i.discountValue)}</span>`
                : `<span class="text-gold-400 font-bold">$${Number(i.price).toFixed(2)}</span>`;
            html += `
                <div class="cart-line-item flex flex-col gap-1.5 text-xs bg-dark-950 p-2.5 rounded-xl border border-white/5">
                    <div class="flex justify-between items-center">
                        <span class="font-bold">${i.name}</span>
                        <button type="button" onclick="removeFromCart(${idx})" class="text-rose-400 hover:text-rose-300 cursor-pointer"><i class="fa-solid fa-xmark"></i></button>
                    </div>
                    <div class="flex justify-between items-center text-[10px] text-slate-400">
                        <span>Qty: ${i.qty}</span>
                        <div class="flex items-center gap-1">
                            <span>Unit price:</span>
                            <input type="number" step="any" min="0" value="${i.price}" oninput="updateCartItemPrice(${idx}, this.value)" class="w-16 bg-dark-900 border border-white/10 rounded px-1.5 py-0.5 text-gold-400 font-bold text-right font-mono text-xs">
                        </div>
                    </div>
                    <div class="flex justify-between text-[10px] text-slate-400">
                        <span>Applied unit price:</span><span id="cart-applied-price-${idx}">${cartPriceMeta}</span>
                    </div>
                    <div class="flex justify-between text-[10px] pt-1 border-t border-white/5 text-slate-300">
                        <span>Line Total:</span>
                        <span id="cart-line-total-${idx}" class="text-gold-400 font-bold font-mono">$${(i.price * i.qty).toFixed(2)}</span>
                    </div>
                </div>
            `;
        });

        c.innerHTML = html;
        const disc = parseFloat(document.getElementById('cart-discount')?.value) || 0;
        const grandTotal = Math.max(0, sub - disc);
        document.getElementById('cart-subtotal').textContent = `$${sub.toFixed(2)}`;
        const cartGrandTotalEl = document.getElementById('cart-grand-total');
        cartGrandTotalEl.textContent = `$${grandTotal.toFixed(2)}`;
        cartGrandTotalEl.classList.remove('cart-total-pulse');
        void cartGrandTotalEl.offsetWidth;
        cartGrandTotalEl.classList.add('cart-total-pulse');
        document.getElementById('cart-item-count').textContent = `${(window.cart || []).reduce((s,i)=>s+i.qty,0)} items`;
    }

    window.updateCartItemPrice = function(idx, val) {
        const parsed = parseFloat(val);
        if (!isNaN(parsed) && parsed >= 0 && window.cart[idx]) {
            const item = window.cart[idx];
            item.price = parsed;
            item.discountIsActive = item.discountIsActive === true && Number(item.regularPrice || 0) > parsed;
            window.saveShidaCartToSupabase?.();

            const lineTotalEl = document.getElementById(`cart-line-total-${idx}`);
            if (lineTotalEl) {
                lineTotalEl.textContent = `$${(parsed * (item.qty || 1)).toFixed(2)}`;
                lineTotalEl.classList.remove('cart-total-pulse'); void lineTotalEl.offsetWidth; lineTotalEl.classList.add('cart-total-pulse');
            }
            const metaEl = document.getElementById(`cart-applied-price-${idx}`);
            if (metaEl) {
                metaEl.innerHTML = item.discountIsActive
                    ? `<span class="discount-old-price mr-1">$${Number(item.regularPrice).toFixed(2)}</span><span class="discount-new-price">$${parsed.toFixed(2)}</span><span class="glass-chip ml-1">SALE</span>`
                    : `<span class="text-gold-400 font-bold">$${parsed.toFixed(2)}</span>`;
            }
            let sub = 0;
            (window.cart || []).forEach(i => { sub += i.price * i.qty; });
            const disc = parseFloat(document.getElementById('cart-discount')?.value) || 0;
            const grandTotal = Math.max(0, sub - disc);
            document.getElementById('cart-subtotal').textContent = `$${sub.toFixed(2)}`;
            const grandEl = document.getElementById('cart-grand-total');
            grandEl.textContent = `$${grandTotal.toFixed(2)}`;
            grandEl.classList.remove('cart-total-pulse'); void grandEl.offsetWidth; grandEl.classList.add('cart-total-pulse');
        }
    }

    window.removeFromCart = function(idx) { 
        window.cart.splice(idx, 1); 
        window.saveShidaCartToSupabase?.();
        renderCart(); 
    }
    window.clearCart = function() { 
        window.cart = []; 
        window.saveShidaCartToSupabase?.();
        document.getElementById('customer-name').value = ''; 
        document.getElementById('customer-phone').value = ''; 
        document.getElementById('cart-discount').value = '0'; 
        renderCart(); 
    }

    window.validateCartMinimumPrices = function() {
        const cartList = Array.isArray(window.cart) ? window.cart : [];
        for (let item of cartList) {
            const originalProduct = (window.products || []).find(p => String(p.id) === String(item.id));
            if (originalProduct && originalProduct.minPrice !== null && originalProduct.minPrice !== undefined) {
                if (!(item.discountIsActive === true || originalProduct.discountIsActive === true) && Number(item.price) < Number(originalProduct.minPrice)) {
                    showToast(`Price for [${item.name}] cannot be below minimum selling price of $${Number(originalProduct.minPrice).toFixed(2)}.`, 'error');
                    playBeep('error');
                    return false;
                }
            }
        }
        return true;
    }

    window.processDebtCheckout = async function() {
        if (window.isProcessingCheckout) return;
        if(!window.activeShift) { showToast('Open daily register first!', 'error'); playBeep('error'); return; }
        const cartList = Array.isArray(window.cart) ? window.cart : [];
        if(cartList.length === 0) { showToast('Cart is empty!', 'error'); playBeep('error'); return; }
        const name = document.getElementById('customer-name').value.trim(); if(!name) { showToast('Enter customer name!', 'error'); playBeep('error'); return; }
        const debtSubtotal = cartList.reduce((sum, item) => sum + (Number(item.price) || 0) * (Number(item.qty) || 1), 0);
        const debtDiscount = parseFloat(document.getElementById('cart-discount')?.value) || 0;
        const debtGrandTotal = Math.max(0, debtSubtotal - debtDiscount);
        const debtConfirmed = await window.showDebtConfirmation(name, debtGrandTotal);
        if (!debtConfirmed) return;

        window.isProcessingCheckout = true;
        const debtBtn = document.getElementById('checkout-btn-Debt');
        if (debtBtn) { debtBtn.disabled = true; debtBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin mr-1"></i> Processing...`; }

        const disc = parseFloat(document.getElementById('cart-discount').value)||0;
        const saleId = window.crypto?.randomUUID ? window.crypto.randomUUID() : (() => { throw new Error('This browser must support secure UUID generation to record sales.'); })();

        let checkoutItems = [...cartList];

        for (let item of checkoutItems) {
            const originalProduct = (window.products || []).find(p => String(p.id) === String(item.id));
            if (originalProduct && originalProduct.minPrice !== null && originalProduct.minPrice !== undefined) {
                if (!(item.discountIsActive === true || originalProduct.discountIsActive === true) && Number(item.price) < Number(originalProduct.minPrice)) {
                    window.isProcessingCheckout = false;
                    if (debtBtn) { debtBtn.disabled = false; debtBtn.innerHTML = `<i class="fa-solid fa-hand-holding-dollar mb-0.5"></i> Debt`; }
                    showToast(`Price for [${item.name}] cannot be below the minimum selling price of $${Number(originalProduct.minPrice).toFixed(2)}.`, 'error');
                    playBeep('error');
                    return;
                }
            }
        }

        let sub = checkoutItems.reduce((s,i)=>s+i.price*i.qty,0);
        let authoritativeTotal = Math.max(0, sub - disc);

        const newSaleRecord = {
            id: saleId, customerName: name, phone: document.getElementById('customer-phone').value.trim()||'-',
            items: checkoutItems, total: authoritativeTotal, discount: disc, method: 'Debt', date: new Date().toLocaleString(),
            shiftType: window.activeShift.shiftType, shiftEmployeeId: window.currentUser.id,
            shiftEmployeeName: window.currentUser.fullName, soldByName: window.currentUser.fullName, shiftOpenedAt: window.activeShift.openedAt,
            createdAt: Date.now()
        };
        window.sales.unshift(newSaleRecord); window.sales = window.sales.slice(0, 100);

        showReceiptModal(newSaleRecord, 'Debt');
        showToast('Debt recorded successfully! (Syncing in background)', 'success'); 
        playBeep('success');
        clearCart(); 
        renderCatalog(); 
        renderInventoryTable(); 
        renderShiftReportWidget(); renderDashboard();

        window.isProcessingCheckout = false;
        if (debtBtn) { debtBtn.disabled = false; debtBtn.innerHTML = `<i class="fa-solid fa-hand-holding-dollar mb-0.5"></i> Debt`; }

        setTimeout(async () => {
            try {
                const rpcItems = checkoutItems.map(i => ({ id: i.id, qty: i.qty || 1, price: i.price, variant_id: i.variantId || i.variant_id || null, variant_name: i.variantName || i.variant_name || null }));
                const { data: checkoutResult, error: checkoutError } = await supabaseClient.rpc('process_sale_checkout', {
                    p_sale_id: saleId, 
                    p_customer_name: name, 
                    p_phone: newSaleRecord.phone,
                    p_discount: disc, 
                    p_method: 'Debt', 
                    p_date: newSaleRecord.date,
                    p_shift_type: newSaleRecord.shiftType || 'Daily', 
                    p_shift_employee_id: window.currentUser.id,
                    p_shift_employee_name: window.currentUser.fullName, 
                    p_shift_opened_at: newSaleRecord.shiftOpenedAt,
                    p_items: rpcItems
                });
                if (checkoutError) throw checkoutError;
                if (!checkoutResult?.success) throw new Error(checkoutResult?.message || 'Database did not confirm the debt sale.');
                await window.saveShidaSalesDeviceCache?.();
                await loadDashboardTodayData(true);
                renderDashboard();
                await window.applyLocalStockAfterSale(checkoutItems);
                await loadDebtsFromSupabase();
            } catch(bgErr) {
                console.error("Background debt sync error:", bgErr);
                window.sales = (window.sales || []).filter(s => String(s.id) !== String(saleId));
                window.cart = checkoutItems;
                document.getElementById('customer-name').value = name;
                document.getElementById('customer-phone').value = newSaleRecord.phone === '-' ? '' : newSaleRecord.phone;
                renderCart(); renderCatalog(); renderInventoryTable(); renderShiftReportWidget(); renderDashboard();
                showToast('Debt was NOT saved to the database: ' + (bgErr.message || 'Unknown error') + '. Cart restored.', 'error');
            }
        }, 10);
    }

    window.openCashTypeModal = function(type) {
        if (type === 'Quotation') {
            const cartList = Array.isArray(window.cart) ? window.cart : [];
            if(cartList.length === 0) { showToast('Cart is empty.', 'error'); playBeep('error'); return; }
            
            if (!window.validateCartMinimumPrices()) return;

            let sub = cartList.reduce((s,i)=>s+i.price*i.qty,0);
            const disc = parseFloat(document.getElementById('cart-discount')?.value)||0; 
            const total = Math.max(0, sub - disc);
            
            let checkoutItems = [...cartList];

            const quotationSale = {
                id: 'QUOT-' + Math.floor(1000 + Math.random() * 9000),
                customerName: document.getElementById('customer-name').value.trim()||'Walk-in',
                items: checkoutItems,
                total: total,
                discount: disc,
                method: 'Quotation',
                date: new Date().toLocaleString()
            };
            showReceiptModal(quotationSale, 'Quotation');
            playBeep('success');
            setTimeout(() => { window.print(); }, 300);
            return;
        }

        if(!window.activeShift) { showToast('Open daily register first!', 'error'); playBeep('error'); return; }
        const cartList = Array.isArray(window.cart) ? window.cart : [];
        if(cartList.length === 0) { showToast('Cart is empty.', 'error'); playBeep('error'); return; }
        
        if (!window.validateCartMinimumPrices()) return;

        window.currentCheckoutAction = type;
        
        let sub = cartList.reduce((s,i)=>s+i.price*i.qty,0);
        const disc = parseFloat(document.getElementById('cart-discount')?.value)||0; 
        const total = Math.max(0, sub - disc);

        document.getElementById('cashtype-title').textContent = `${type} Payment`;
        document.getElementById('cashtype-subtitle').textContent = `Total: $${total.toFixed(2)}`;
        
        document.getElementById('zaad-slsh').value = '';
        document.getElementById('zaad-usd').value = '';
        document.getElementById('edahab-slsh').value = '';
        document.getElementById('edahab-usd').value = '';
        document.getElementById('cashtype-entered-total').textContent = '$0.00';

        document.getElementById('cashtype-error-msg').classList.add('hidden');
        const m = document.getElementById('cashtype-modal'); m.classList.remove('hidden'); m.classList.add('flex');
    }
    window.closeCashTypeModal = function() { document.getElementById('cashtype-modal').classList.add('hidden'); document.getElementById('cashtype-modal').classList.remove('flex'); }

    // Allow mixed-currency payments: SLSH and USD inputs are independent.
    // Typing in one field must never clear another field.
    window.onGatewayInput = function(gateway, currency) {
        calculateIndependentCashEntered();
    }

    window.calculateIndependentCashEntered = function() {
        const zaadSlsh = parseFloat(document.getElementById('zaad-slsh').value) || 0;
        const zaadUsd = parseFloat(document.getElementById('zaad-usd').value) || 0;
        const edahabSlsh = parseFloat(document.getElementById('edahab-slsh').value) || 0;
        const edahabUsd = parseFloat(document.getElementById('edahab-usd').value) || 0;

        const rate = Number(window.exchangeRate) || 1;
        // Add both currencies for each gateway instead of choosing only one.
        const zaadTotalUsd = zaadUsd + (zaadSlsh / rate);
        const edahabTotalUsd = edahabUsd + (edahabSlsh / rate);

        const totalEntered = zaadTotalUsd + edahabTotalUsd;
        document.getElementById('cashtype-entered-total').textContent = `$${totalEntered.toFixed(2)}`;
        
        let sub = (window.cart || []).reduce((s,i)=>s+i.price*i.qty,0);
        const disc = parseFloat(document.getElementById('cart-discount')?.value)||0; 
        const total = Math.max(0, sub - disc);

        const errBox = document.getElementById('cashtype-error-msg');
        if (totalEntered < total - 0.001) {
            errBox.textContent = `Entered amount is less than total bill ($${total.toFixed(2)})! Current rate: $1 = ${window.exchangeRate} SLSH.`;
            errBox.classList.remove('hidden');
        } else if (totalEntered > total + 0.001) {
            errBox.textContent = `Entered amount ($${totalEntered.toFixed(2)}) cannot exceed the total bill ($${total.toFixed(2)})!`;
            errBox.classList.remove('hidden');
        } else {
            errBox.classList.add('hidden');
        }
    }

    window.confirmCheckoutAction = async function() {
        if (window.isProcessingCheckout) return;
        if(!window.activeShift) { showToast('Open daily register first!', 'error'); playBeep('error'); closeCashTypeModal(); return; }
        
        const cartList = Array.isArray(window.cart) ? window.cart : [];

        for (let item of cartList) {
            const originalProduct = (window.products || []).find(p => String(p.id) === String(item.id));
            if (originalProduct && originalProduct.minPrice !== null && originalProduct.minPrice !== undefined) {
                if (!(item.discountIsActive === true || originalProduct.discountIsActive === true) && Number(item.price) < Number(originalProduct.minPrice)) {
                    closeCashTypeModal();
                    showToast(`Price for [${item.name}] cannot be below the minimum selling price of $${Number(originalProduct.minPrice).toFixed(2)}.`, 'error');
                    playBeep('error');
                    return;
                }
            }
        }

        let sub = cartList.reduce((s,i)=>s+i.price*i.qty,0);
        const disc = parseFloat(document.getElementById('cart-discount')?.value)||0; 
        const total = Math.max(0, sub - disc);
        
        const zaadSlshVal = parseFloat(document.getElementById('zaad-slsh').value) || 0;
        const zaadUsdVal = parseFloat(document.getElementById('zaad-usd').value) || 0;
        const edahabSlshVal = parseFloat(document.getElementById('edahab-slsh').value) || 0;
        const edahabUsdVal = parseFloat(document.getElementById('edahab-usd').value) || 0;

        const rate = Number(window.exchangeRate) || 1;
        // Keep and combine all four entered amounts (USD + SLSH for Zaad and Edahab).
        const zaadTotalUsd = zaadUsdVal + (zaadSlshVal / rate);
        const edahabTotalUsd = edahabUsdVal + (edahabSlshVal / rate);
        const entered = zaadTotalUsd + edahabTotalUsd;

        if(entered < total - 0.001) {
            document.getElementById('cashtype-error-msg').textContent = `Entered amount ($${entered.toFixed(2)}) is less than total bill ($${total.toFixed(2)})!`;
            document.getElementById('cashtype-error-msg').classList.remove('hidden');
            playBeep('error');
            return;
        }

        if(entered > total + 0.001) {
            document.getElementById('cashtype-error-msg').textContent = `Entered amount ($${entered.toFixed(2)}) cannot exceed the total bill ($${total.toFixed(2)})!`;
            document.getElementById('cashtype-error-msg').classList.remove('hidden');
            playBeep('error');
            return;
        }

        const saleId = window.crypto?.randomUUID ? window.crypto.randomUUID() : (() => { throw new Error('This browser must support secure UUID generation to record sales.'); })();
        let checkoutItems = [...cartList];

        // OPTIMISTIC UI: Instantly clear UI, show receipt & success beep without waiting for network latency!
        const newSale = {
            id: saleId, customerName: document.getElementById('customer-name').value.trim()||'Walk-in',
            phone: document.getElementById('customer-phone').value.trim()||'-',
            items: checkoutItems, total: total, discount: disc, method: window.currentCheckoutAction, date: new Date().toLocaleString(),
            zaadUsd: zaadUsdVal, zaadSlsh: zaadSlshVal, edahabUsd: edahabUsdVal, edahabSlsh: edahabSlshVal,
            shiftType: window.activeShift.shiftType, shiftEmployeeId: window.currentUser.id,
            shiftEmployeeName: window.currentUser.fullName, soldByName: window.currentUser.fullName, shiftOpenedAt: window.activeShift.openedAt,
            createdAt: Date.now()
        };
        window.sales.unshift(newSale); window.sales = window.sales.slice(0, 100);

        closeCashTypeModal(); 
        showReceiptModal(newSale, window.currentCheckoutAction);
        showToast('Checkout successful! (Syncing in background)', 'success'); 
        playBeep('sale');
        clearCart(); 
        renderCatalog(); 
        renderInventoryTable(); 
        renderShiftReportWidget(); renderDashboard();

        // BACKGROUND SYNC FOR CHECKOUT
        const checkoutMethod = newSale.method;
        setTimeout(async () => {
            try {
                const rpcItems = checkoutItems.map(i => ({ id: i.id, qty: i.qty || 1, price: i.price, variant_id: i.variantId || i.variant_id || null, variant_name: i.variantName || i.variant_name || null }));
                const { data: checkoutResult, error: checkoutError } = await supabaseClient.rpc('process_sale_checkout', {
                    p_sale_id: saleId, 
                    p_customer_name: newSale.customerName, 
                    p_phone: newSale.phone,
                    p_discount: disc, 
                    p_method: checkoutMethod, 
                    p_date: newSale.date,
                    p_zaad_usd: zaadUsdVal, 
                    p_zaad_slsh: zaadSlshVal, 
                    p_edahab_usd: edahabUsdVal, 
                    p_edahab_slsh: edahabSlshVal,
                    p_shift_type: newSale.shiftType || 'Daily', 
                    p_shift_employee_id: window.currentUser.id,
                    p_shift_employee_name: window.currentUser.fullName, 
                    p_shift_opened_at: newSale.shiftOpenedAt,
                    p_items: rpcItems
                });
                if (checkoutError) throw checkoutError;
                if (!checkoutResult?.success) throw new Error(checkoutResult?.message || 'Database did not confirm the sale.');
                await window.saveShidaSalesDeviceCache?.();
                await loadDashboardTodayData(true);
                renderDashboard();
                await window.applyLocalStockAfterSale(checkoutItems);
                if(checkoutMethod === 'Invoice') {
                    await loadDebtsFromSupabase();
                }
            } catch(bgErr) {
                console.error("Background checkout sync error:", bgErr);
                window.sales = (window.sales || []).filter(s => String(s.id) !== String(saleId));
                window.cart = checkoutItems;
                document.getElementById('customer-name').value = newSale.customerName === 'Walk-in' ? '' : newSale.customerName;
                document.getElementById('customer-phone').value = newSale.phone === '-' ? '' : newSale.phone;
                renderCart(); renderCatalog(); renderInventoryTable(); renderShiftReportWidget(); renderDashboard();
                showToast('Sale was NOT saved to the database: ' + (bgErr.message || 'Unknown error') + '. Cart restored.', 'error');
            }
        }, 10);
    }

    window.showReceiptModal = function(sale, docType = 'Receipt') {
        document.getElementById('rcpt-title-type').textContent = docType === 'Quotation' ? 'SHIDA QUOTATION' : 'SHIDA STORE';
        document.getElementById('rcpt-doc-type').textContent = docType;
        document.getElementById('rcpt-date').textContent = sale.date;
        document.getElementById('rcpt-id').textContent = sale.invoiceNumber || sale.id;
        document.getElementById('rcpt-customer').textContent = sale.customerName || 'Walk-in';
        const phoneEl = document.getElementById('rcpt-phone'); if (phoneEl) phoneEl.textContent = sale.phone || '-';
        const staffEl = document.getElementById('rcpt-staff'); if (staffEl) staffEl.textContent = sale.soldByName || window.currentUser?.fullName || '-';
        const subtotal = (sale.items || []).reduce((n, i) => n + Number(i.price || 0) * Number(i.qty || 1), 0);
        const paid = sale.method === 'Debt' ? 0 : subtotal - Number(sale.discount || 0);
        document.getElementById('rcpt-total').textContent = `$${Number(sale.total || 0).toFixed(2)}`;
        const setReceipt = (id, value) => { const el = document.getElementById(id); if (el) el.textContent = value; };
        setReceipt('rcpt-subtotal', `$${subtotal.toFixed(2)}`); setReceipt('rcpt-discount', `$${Number(sale.discount || 0).toFixed(2)}`);
        setReceipt('rcpt-payment', docType || sale.method || 'Receipt'); setReceipt('rcpt-paid', `$${paid.toFixed(2)}`); setReceipt('rcpt-balance', `$${Math.max(0, Number(sale.total || 0) - paid).toFixed(2)}`);

        const list = document.getElementById('rcpt-items-list');
        list.innerHTML = '';
        (sale.items || []).forEach(i => {
            const receiptRegularPrice = Number(i.originalPrice ?? i.regularPrice ?? i.price ?? 0);
            const hasDiscount = receiptRegularPrice > Number(i.price || 0);
            const unitMeta = `${i.variantName ? `<small style="display:block;color:#666">Option: ${i.variantName}</small>` : ''}${hasDiscount ? `<small style="display:block;color:#777;text-decoration:line-through">$${receiptRegularPrice.toFixed(2)} each</small><small style="display:block;color:#8b650c">Discounted: $${Number(i.price || 0).toFixed(2)} each</small>` : ''}`;
            list.innerHTML += `<div class="flex justify-between gap-2"><span>${i.name} (x${i.qty || 1})${unitMeta}</span><span>$${((i.price || 0) * (i.qty || 1)).toFixed(2)}</span></div>`;
        });
        document.getElementById('receipt-modal').classList.remove('hidden');
        document.getElementById('receipt-modal').classList.add('flex');
    }
    window.closeReceiptModal = function() { document.getElementById('receipt-modal').classList.add('hidden'); document.getElementById('receipt-modal').classList.remove('flex'); }

    window.renderShiftReportWidget = function() {
        const c = document.getElementById('pos-shift-summary');
        const actionsContainer = document.getElementById('pos-shift-action-container');
        const badge = document.getElementById('pos-shift-badge');
        if(!c || !actionsContainer || !badge) return;

        if (!window.activeShift) {
            badge.textContent = 'No Shift';
            badge.className = 'text-[9px] uppercase font-bold px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-400';
            actionsContainer.innerHTML = `
                <button onclick="startExplicitShift('Daily')" class="gold-gradient text-black font-extrabold px-4 py-2.5 rounded-xl text-xs flex items-center gap-1.5 cursor-pointer shadow"><i class="fa-solid fa-calendar-check"></i> Open Daily Register</button>
            `;
            c.innerHTML = `<div class="col-span-full text-center text-slate-500 text-[11px] py-2">Open daily register to record sales</div>`;
            return;
        }

        badge.textContent = `${window.activeShift.shiftType} Active`;
        badge.className = 'text-[9px] uppercase font-bold px-2 py-0.5 rounded-full bg-gold-500/20 text-gold-400';

        actionsContainer.innerHTML = `
            <button onclick="openRegisterModal()" class="bg-blue-600 hover:bg-blue-700 text-white font-bold px-3 py-2 rounded-xl text-[10px] flex items-center gap-1 cursor-pointer" title="View Breakdown"><i class="fa-solid fa-file-lines"></i> Details</button>
            <button onclick="openConfirmShiftModal()" class="bg-rose-600 hover:bg-rose-700 text-white font-bold px-3 py-2 rounded-xl text-[10px] flex items-center gap-1 cursor-pointer"><i class="fa-solid fa-lock"></i> Close Register</button>
        `;

        const activeSales = (window.sales || []).filter(s => {
            return s.method !== 'Quotation' &&
                   s.shiftType === window.activeShift.shiftType &&
                   window.sameTimestamp(s.shiftOpenedAt, window.activeShift.openedAt);
        });

        const rev = activeSales.reduce((s,x)=>{ const returned=(window.saleReturns||[]).filter(r=>String(r.saleId)===String(x.id)).reduce((n,r)=>n+Number(r.total||0),0); return s+Math.max(0,Number(x.total||0)-returned); },0);
        c.innerHTML = `
            <div class="bg-dark-950 p-2.5 rounded-xl border border-white/5"><div class="text-[10px] text-slate-400">Total Sales</div><div class="text-sm font-bold text-gold-400">${activeSales.length}</div></div>
            <div class="bg-dark-950 p-2.5 rounded-xl border border-white/5"><div class="text-[10px] text-slate-400">Revenue</div><div class="text-sm font-bold text-gold-400">$${rev.toFixed(2)}</div></div>
        `;
    }

    window.openRegisterModal = function() {
        if(!window.activeShift) return;
        const activeSales = (window.sales || []).filter(s => {
            return s.method !== 'Quotation' &&
                   s.shiftType === window.activeShift.shiftType &&
                   window.sameTimestamp(s.shiftOpenedAt, window.activeShift.openedAt);
        });
        
        document.getElementById('reg-modal-title').textContent = `Daily Register - Products Sold Today`;
        document.getElementById('reg-modal-date').textContent = `${new Date().toISOString().slice(0,10)} | SHIDA STORE`;

        let totalZaadUsd = 0;
        let totalZaadSlsh = 0;
        let totalEdahabUsd = 0;
        let totalEdahabSlsh = 0;

        activeSales.forEach(s => {
            totalZaadUsd += (s.zaadUsd || 0);
            totalZaadSlsh += (s.zaadSlsh || 0);
            totalEdahabUsd += (s.edahabUsd || 0);
            totalEdahabSlsh += (s.edahabSlsh || 0);
        });

        document.getElementById('reg-zaad-usd').textContent = `$${totalZaadUsd.toFixed(2)}`;
        document.getElementById('reg-zaad-slsh').textContent = `${totalZaadSlsh.toLocaleString()} SLSH`;
        document.getElementById('reg-edahab-usd').textContent = `$${totalEdahabUsd.toFixed(2)}`;
        document.getElementById('reg-edahab-slsh').textContent = `${totalEdahabSlsh.toLocaleString()} SLSH`;

        let itemAgg = {};
        let grandTotalSum = 0;
        let totalPaidSum = 0;
        let totalDebtSum = 0;

        activeSales.forEach(s => {
            const isDebt = s.method === 'Debt';
            const sTotal = Number(s.total || 0);
            if(isDebt) {
                totalDebtSum += sTotal;
            } else {
                totalPaidSum += sTotal;
            }
            grandTotalSum += sTotal;

            (s.items || []).forEach(it => {
                const key = `${it.name}_${it.variantName || ''}_${s.method}`;
                if(!itemAgg[key]) itemAgg[key] = { name: it.name + (it.variantName ? ` · ${it.variantName}` : ''), method: s.method, qty: 0, total: 0 };
                itemAgg[key].qty += (it.qty || 1);
                itemAgg[key].total += ((it.price || 0) * (it.qty || 1));
            });
        });

        const tbody = document.getElementById('reg-products-tbody');
        const keys = Object.keys(itemAgg);
        if(keys.length === 0) {
            tbody.innerHTML = `<tr><td colspan="6" class="p-4 text-center text-slate-500">No items sold in this shift yet.</td></tr>`;
            document.getElementById('reg-grand-total-display').textContent = '$0.00';
            document.getElementById('reg-total-paid-display').textContent = '$0.00';
            document.getElementById('reg-total-debt-display').textContent = '$0.00';
        } else {
            let str = '';
            keys.forEach((k, idx) => {
                const item = itemAgg[k];
                const avgPrice = item.qty > 0 ? (item.total / item.qty) : 0;
                const isDebt = item.method === 'Debt';
                const paymentBadge = isDebt 
                    ? `<span class="bg-rose-500/20 text-rose-400 border border-rose-500/30 px-2 py-0.5 rounded font-bold text-[10px]">DEBT</span>`
                    : `<span class="bg-gold-500/20 text-gold-400 border border-gold-500/30 px-2 py-0.5 rounded font-bold text-[10px]">${item.method || 'PAID'}</span>`;
                
                str += `<tr class="border-b border-white/5"><td class="p-2.5">${idx + 1}</td><td class="p-2.5 font-bold">${item.name}</td><td class="p-2.5 text-center">${item.qty.toFixed(2)}</td><td class="p-2.5 text-right font-mono">$${avgPrice.toFixed(2)}</td><td class="p-2.5 text-right font-mono font-bold text-gold-400">$${item.total.toFixed(2)}</td><td class="p-2.5 text-center">${paymentBadge}</td></tr>`;
            });
            tbody.innerHTML = str;
            document.getElementById('reg-grand-total-display').textContent = `$${grandTotalSum.toFixed(2)}`;
            document.getElementById('reg-total-paid-display').textContent = `$${totalPaidSum.toFixed(2)}`;
            document.getElementById('reg-total-debt-display').textContent = `$${totalDebtSum.toFixed(2)}`;
        }

        const m = document.getElementById('register-modal');
        m.classList.remove('hidden');
        m.classList.add('flex');
    }

    window.closeRegisterModal = function() {
        const m = document.getElementById('register-modal');
        m.classList.add('hidden');
        m.classList.remove('flex');
    }

    window.openConfirmShiftModal = function() { document.getElementById('confirm-shift-modal').classList.remove('hidden'); document.getElementById('confirm-shift-modal').classList.add('flex'); }
    window.closeConfirmShiftModal = function() { document.getElementById('confirm-shift-modal').classList.add('hidden'); document.getElementById('confirm-shift-modal').classList.remove('flex'); }

    window.executeCloseDailyShift = async function() {
        closeConfirmShiftModal();
        if (!window.currentUser || !window.activeShift) return;
        try {
            const { data: shiftRows, error: shiftSalesError } = await supabaseClient
                .from('sales')
                .select('id,total,total_usd,currency,exchange_rate_to_usd,method,created_at')
                .eq('business_id', window.currentUser.business_id)
                .eq('branch_id', window.currentUser.branch_id)
                .eq('shift_type', window.activeShift.shiftType)
                .eq('shift_opened_at', window.activeShift.openedAt)
                .neq('method', 'Quotation')
                .order('created_at', { ascending: true })
                .limit(5000);
            if (shiftSalesError) throw shiftSalesError;
            const rows = shiftRows || [];
            if (rows.length >= 5000) throw new Error('This shift contains 5,000 or more sales. Contact support before closing so we can reconcile the full register safely.');

            const saleIds = rows.map(s => s.id);
            const itemRows = [];
            for (let i = 0; i < saleIds.length; i += 100) {
                const batch = saleIds.slice(i, i + 100);
                const { data, error } = await supabaseClient.from('sale_items')
                    .select('sale_id,name,product_name,qty,quantity,price,unit_price,variant_name')
                    .in('sale_id', batch);
                if (error) throw error;
                itemRows.push(...(data || []));
            }
            const itemMap = {};
            itemRows.forEach(item => {
                if (!itemMap[item.sale_id]) itemMap[item.sale_id] = [];
                itemMap[item.sale_id].push({
                    name: item.name || item.product_name || 'Product',
                    qty: Number(item.qty ?? item.quantity ?? 1),
                    price: Number(item.price ?? item.unit_price ?? 0),
                    variantName: item.variant_name || null
                });
            });
            const activeSales = rows.map(s => ({
                id: s.id,
                total: Number(s.total_usd ?? (Number(s.total || 0) * Number(s.exchange_rate_to_usd || 1))),
                exchangeRateToUsd: Number(s.exchange_rate_to_usd || 1),
                method: s.method,
                items: (itemMap[s.id] || []).map(item => ({ ...item, price: Number(item.price || 0) * Number(s.exchange_rate_to_usd || 1) }))
            }));

            const visibleReturnsBeforeClose = window.saleReturns || [];
            const returns = saleIds.length ? await window.fetchSaleReturnsForSaleIds(saleIds, true) : [];
            const rev = activeSales.reduce((sum, sale) => {
                const returnedNative = (returns || []).filter(r => String(r.saleId) === String(sale.id))
                    .reduce((n, r) => n + Number(r.total || 0), 0);
                return sum + Math.max(0, Number(sale.total || 0) - returnedNative * Number(sale.exchangeRateToUsd || 1));
            }, 0);
            window.saleReturns = visibleReturnsBeforeClose;
            const summary = {};
            activeSales.forEach(sale => {
                (sale.items || []).forEach(item => {
                    const label = item.name + (item.variantName ? ` · ${item.variantName}` : '');
                    if (!summary[label]) summary[label] = { qty: 0, total: 0 };
                    summary[label].qty += Number(item.qty || 1);
                    summary[label].total += Number(item.price || 0) * Number(item.qty || 1);
                });
            });

            const primaryCurrency=window.shidaGetBranchCurrency?.().base_currency||'USD';
            const primaryRate=Math.max(0.00000001,window.shidaRateToUSD?.(primaryCurrency)||1);
            Object.values(summary).forEach(item=>{item.totalUsd=Number(item.total||0);item.total=Number((Number(item.total||0)/primaryRate).toFixed(2));});
            const { error: closeError } = await supabaseClient.from('closed_shifts').insert([{
                business_id: window.currentUser.business_id,
                branch_id: window.currentUser.branch_id,
                employee_id: window.currentUser.id,
                employee_name: window.currentUser.fullName || window.currentUser.email,
                opened_by_id: window.activeShift.employeeId,
                opened_by_name: window.activeShift.employeeName,
                closed_by_id: window.currentUser.id,
                closed_by_name: window.currentUser.fullName || window.currentUser.email,
                shift_type: window.activeShift.shiftType,
                sales_count: activeSales.length,
                total_revenue: rev,
                total_revenue_native: Number((rev/primaryRate).toFixed(2)),
                currency: primaryCurrency,
                exchange_rate_to_usd: primaryRate,
                items_summary: summary,
                date: new Date().toLocaleString()
            }]);
            if (closeError) throw closeError;

            const { error: activeDeleteError } = await supabaseClient.from('active_shifts')
                .delete()
                .eq('business_id', window.currentUser.business_id)
                .eq('branch_id', window.currentUser.branch_id);
            if (activeDeleteError) throw activeDeleteError;

            window.activeShift = null;
            await loadClosedShiftsFromSupabase({ force: true });
            if (typeof window.invalidateShidaDateHistoryCaches === 'function') await window.invalidateShidaDateHistoryCaches('closed');
            renderDashboardClosedShiftsTable();
            renderShiftReportWidget();
            showToast('Daily register closed and the complete shift was saved.', 'success');
            playBeep('success');
        } catch (error) {
            console.error('Closed shift reconciliation failed:', error);
            showToast('Register was not closed: ' + (error.message || 'Unknown error'), 'error');
            playBeep('error');
        }
    };

    window.renderInventoryTable = function() {
        const tb = document.getElementById('inventory-table-body'); if(!tb) return;
        const isCashier = window.currentUser && window.currentUser.role === 'Cashier';
        
        const productsList = Array.isArray(window.products) ? window.products : [];
        const displayCurrency=window.getShidaPosCurrency?.()||'USD';
        const displayFactor=window.shidaFxFactor?.(displayCurrency)||1;
        if (productsList.length === 0) {
            tb.innerHTML = `<tr><td colspan="6" class="p-4 text-center text-slate-500">No products found in inventory. Click "Add New" to add items.</td></tr>`;
            return;
        }

        tb.innerHTML = productsList.map(p => {
            const imgEl = `<span data-shida-lazy-image="${String(p.id)}" data-shida-image-size="inventory">${p.image ? `<img src="${p.image}" class="w-8 h-8 rounded-lg object-cover">` : window.shidaInventoryNoImage(String(p.id))}</span>`;
            const editBtn = isCashier ? `<button onclick="editProductImageOnly('${p.id}')" class="px-2 py-1 bg-amber-500/20 text-amber-400 rounded cursor-pointer" title="Edit Image Only">Edit Image</button>` : `<button onclick="editProduct('${p.id}')" class="px-2 py-1 bg-gold-500/20 text-gold-400 rounded cursor-pointer">Edit</button><button onclick="promptDeleteProduct('${p.id}', '${p.name.replace(/'/g, "\\'")}')" class="px-2 py-1 bg-rose-500/20 text-rose-500 rounded cursor-pointer">Delete / Archive</button>`;
            return `<tr class="border-b border-white/5"><td class="p-3 font-bold flex items-center gap-2">${imgEl} <div>${p.name}</div></td><td class="p-3">${p.category || 'Suudhadh'}</td><td class="p-3 text-right">${window.shidaFormatMoney(Number(p.costPrice||0)*displayFactor,displayCurrency)}</td><td class="p-3 text-right font-bold text-gold-400">${p.discountIsActive ? `<div class="flex flex-col items-end leading-tight"><span class="discount-old-price">${window.shidaFormatMoney(Number(p.regularPrice)*displayFactor,displayCurrency)}</span><span>${window.shidaFormatMoney(Number(p.price)*displayFactor,displayCurrency)}</span><span class="glass-chip mt-1">${window.getProductDiscountLabel(p.discountType, p.discountValue)}</span></div>` : `${window.shidaFormatMoney(Number(p.price||0)*displayFactor,displayCurrency)}`}</td><td class="p-3 text-center">${p.stock}</td><td class="p-3 text-right space-x-1">${editBtn}</td></tr>`;
        }).join('');
    }

    window.editProductImageOnly = function(id) {
        const p = (window.products || []).find(x => String(x.id) === String(id)); if(!p) return;
        document.getElementById('prod-edit-id').value = p.id;
        document.getElementById('prod-name').value = p.name;
        document.getElementById('prod-category').value = p.category || 'Suudhadh';
        document.getElementById('prod-size').value = p.size || '';
        document.getElementById('prod-color').value = p.color || '';
        document.getElementById('prod-stock').value = p.stock;
        document.getElementById('prod-cost').value = p.costPrice;
        document.getElementById('prod-price').value = p.regularPrice ?? p.price;
        const minPriceInp = document.getElementById('prod-min-price');
        if(minPriceInp) minPriceInp.value = p.minPrice !== null ? p.minPrice : '';
        document.getElementById('prod-image').value = p.imagePath || p.image || '';

        document.getElementById('prod-name').disabled = true;
        document.getElementById('prod-category').disabled = true;
        document.getElementById('prod-size').disabled = true;
        document.getElementById('prod-color').disabled = true;
        document.getElementById('prod-stock').disabled = true;
        document.getElementById('prod-cost').disabled = true;
        document.getElementById('prod-price').disabled = true;
        if(minPriceInp) minPriceInp.disabled = true;
        ['prod-discount-active','prod-discount-type','prod-discount-value'].forEach(id => { const el = document.getElementById(id); if (el) el.disabled = true; });
        document.getElementById('prod-discount-active').checked = p.discountIsActive === true;
        document.getElementById('prod-discount-type').value = p.discountType || 'percentage';
        document.getElementById('prod-discount-value').value = Number(p.discountValue || 0);
        window.updateProductDiscountPreview();

        document.getElementById('product-modal-title').textContent = 'Edit Product Image Only';
        const m = document.getElementById('add-product-modal'); m.classList.remove('hidden'); m.classList.add('flex');
    }

    window.editProduct = function(id) {
        const p = (window.products || []).find(x => String(x.id) === String(id)); if(!p) return;
        document.getElementById('prod-edit-id').value = p.id;
        document.getElementById('prod-name').value = p.name;
        document.getElementById('prod-category').value = p.category || 'Suudhadh';
        document.getElementById('prod-size').value = p.size || '';
        document.getElementById('prod-color').value = p.color || '';
        document.getElementById('prod-stock').value = p.stock;
        document.getElementById('prod-cost').value = p.costPrice;
        document.getElementById('prod-price').value = p.regularPrice ?? p.price;
        const minPriceInp = document.getElementById('prod-min-price');
        if(minPriceInp) minPriceInp.value = p.minPrice !== null ? p.minPrice : '';
        document.getElementById('prod-image').value = p.imagePath || p.image || '';

        document.getElementById('prod-name').disabled = false;
        document.getElementById('prod-category').disabled = false;
        document.getElementById('prod-size').disabled = false;
        document.getElementById('prod-color').disabled = false;
        document.getElementById('prod-stock').disabled = false;
        document.getElementById('prod-cost').disabled = false;
        document.getElementById('prod-price').disabled = false;
        if(minPriceInp) minPriceInp.disabled = false;
        ['prod-discount-active','prod-discount-type','prod-discount-value'].forEach(id => { const el = document.getElementById(id); if (el) el.disabled = false; });
        document.getElementById('prod-discount-active').checked = p.discountIsActive === true;
        document.getElementById('prod-discount-type').value = p.discountType || 'percentage';
        document.getElementById('prod-discount-value').value = Number(p.discountValue || 0);
        window.updateProductDiscountPreview();

        document.getElementById('product-modal-title').textContent = 'Edit Item';
        const m = document.getElementById('add-product-modal'); m.classList.remove('hidden'); m.classList.add('flex');
    }

    window.promptDeleteProduct = function(id, productName) {
        if(window.currentUser && !['Admin','ADMIN','SuperAdmin'].includes(window.currentUser.role)) { showPermissionModal(); return; }
        window.pendingDeleteProductId = id;
        document.getElementById('del-prod-name-display').textContent = productName;
        const modal = document.getElementById('product-delete-confirm-modal');
        modal.classList.remove('hidden');
        modal.classList.add('flex');
    }

    window.closeProductDeleteConfirmModal = function() {
        window.pendingDeleteProductId = null;
        const modal = document.getElementById('product-delete-confirm-modal');
        modal.classList.add('hidden');
        modal.classList.remove('flex');
    }

    window.executeProductDelete = async function() {
        const id = window.pendingDeleteProductId;
        closeProductDeleteConfirmModal();
        if (!id) return;

        try {
            const { data, error } = await supabaseClient.rpc('safe_delete_product', { p_product_id: id });
            if (error) throw error;

            await loadProductsFromSupabase({ force: true }); 
            renderInventoryTable(); 
            renderCatalog(); 
            showToast(data.message || 'Product deleted or archived successfully.', 'success');
            playBeep('success');
        } catch(e) { 
            console.error('Delete product error:', e);
            showToast('Delete failed: ' + e.message, 'error'); 
            playBeep('error');
        }
    }

    window.renderSalesTable = function() {
        const tb = document.getElementById('sales-table-body'); if(!tb) return;
        const fromDateVal = document.getElementById('sales-filter-from')?.value;
        const toDateVal = document.getElementById('sales-filter-to')?.value;

        let filtered = window.sales || [];
        if (fromDateVal) {
            const fDate = new Date(fromDateVal).setHours(0,0,0,0);
            filtered = filtered.filter(s => {
                const sDate = s.createdAt ? new Date(s.createdAt) : new Date(s.date);
                return sDate.setHours(0,0,0,0) >= fDate;
            });
        }
        if (toDateVal) {
            const tDate = new Date(toDateVal).setHours(23,59,59,999);
            filtered = filtered.filter(s => {
                const sDate = s.createdAt ? new Date(s.createdAt) : new Date(s.date);
                return sDate.setHours(0,0,0,0) <= tDate;
            });
        }

        let sumFilteredSalesRev = 0;
        tb.innerHTML = filtered.map(s => {
            const saleReturnTotal = (window.saleReturns || []).filter(r => String(r.saleId) === String(s.id)).reduce((n, r) => n + Number(r.total || 0), 0);
            const saleNetTotal = Math.max(0, Number(s.total || 0) - saleReturnTotal);
            sumFilteredSalesRev += saleNetTotal;
            
            let totalSoldQty = 0;
            let totalReturnedQty = 0;
            (s.items || []).forEach(item => {
                totalSoldQty += (item.qty || 1);
            });

            (window.saleReturns || []).forEach(ret => {
                if (String(ret.saleId) === String(s.id)) {
                    (ret.items || []).forEach(ri => {
                        totalReturnedQty += (ri.qty || 1);
                    });
                }
            });

            let statusBadge = `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-gold-500/20 text-gold-400 border border-gold-500/30">Completed</span>`;
            const returnAgeMs = Date.now() - new Date(s.createdAt || s.created_at || 0).getTime();
            const returnLocked = !Number.isFinite(returnAgeMs) || returnAgeMs > 48*60*60*1000;
            let returnBtnHtml = s.method === 'Quotation' ? `<span class="text-[10px] text-slate-500 italic">N/A</span>` : returnLocked ? `<span class="px-2.5 py-1 bg-slate-700/50 text-slate-400 rounded text-[10px]" title="Returns are locked after 48 hours"><i class="fa-solid fa-lock mr-1"></i>Locked</span>` : `<button onclick="openReturnModal('${s.id}')" class="px-2.5 py-1 bg-rose-500/20 text-rose-300 rounded hover:bg-rose-500/30 cursor-pointer">Return</button>`;

            if (totalReturnedQty > 0) {
                if (totalReturnedQty >= totalSoldQty) {
                    statusBadge = `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/20 text-rose-400 border border-gold-500/30">Fully Returned</span>`;
                    returnBtnHtml = `<span class="text-[10px] text-slate-500 italic">Returned</span>`;
                } else {
                    statusBadge = `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-400 border border-gold-500/30">Partially Returned</span>`;
                }
            }

            return `<tr class="border-b border-white/5"><td class="p-3 font-mono">${s.invoiceNumber||s.id}</td><td class="p-3">${s.date}</td><td class="p-3">Cust: ${s.customerName}</td><td class="p-3">${(s.items||[]).map(i=>i.name).join(', ')}</td><td class="p-3">${s.method}</td><td class="p-3 text-right font-bold text-gold-400">$${saleNetTotal.toFixed(2)}${saleReturnTotal > 0 ? `<small class="block text-rose-400">RETURN -$${saleReturnTotal.toFixed(2)}</small>` : ''}</td><td class="p-3 text-center">${statusBadge}</td><td class="p-3 text-center space-x-1.5"><button onclick="viewSaleReceipt('${s.id}')" class="px-2.5 py-1 bg-blue-500/20 text-blue-400 rounded-lg text-xs font-bold cursor-pointer">View</button>${returnBtnHtml}</td></tr>`;
        }).join('') || `<tr><td colspan="8" class="p-4 text-center text-slate-500">No sales found for selected date range.</td></tr>`;

        const totalRevEl = document.getElementById('sales-table-total-rev');
        if (totalRevEl) totalRevEl.textContent = `$${sumFilteredSalesRev.toFixed(2)}`;
    }

    window.resetSalesFilter = function() {
        document.getElementById('sales-filter-from').value = '';
        document.getElementById('sales-filter-to').value = '';
        renderSalesTable();
    }

    window.printFilteredSales = function() {
        window.printShidaSection('sales-table-card-container');
    }

    window.viewSaleReceipt = function(id) {
        const s = (window.sales || []).find(x => String(x.id) === String(id)); if(!s) return;
        showReceiptModal(s, s.method || 'Receipt');
    }

    // Receipt ID lookup: cashiers are hard-scoped to their assigned branch; Admin/SuperAdmin can search both branches.
    window.searchSaleByReceiptId = async function() {
        const input = document.getElementById('sales-receipt-search');
        const term = String(input?.value || '').trim();
        if (!term) { showToast('Enter a Receipt ID to search.', 'warning'); input?.focus(); return; }
        const user = window.currentUser;
        if (!user?.business_id || !user?.branch_id) { showToast('Your account has no active business/branch.', 'error'); return; }
        const note = document.getElementById('sales-cache-note');
        const tbody = document.getElementById('sales-table-body');
        if (tbody) tbody.innerHTML = '<tr><td colspan="8" class="p-4 text-center text-slate-400">Searching receipt...</td></tr>';
        try {
            let query = supabaseClient.from('sales')
                .select('id,business_id,branch_id,invoice_number,customer_name,customer_phone,phone,total,discount,method,date,currency,exchange_rate_to_usd,total_usd,zaad_usd,zaad_slsh,edahab_usd,edahab_slsh,shift_type,shift_employee_id,shift_employee_name,shift_opened_at,created_at')
                .eq('business_id', user.business_id);
            if (String(user.role || '').toLowerCase() === 'cashier') query = query.eq('branch_id', user.branch_id);
            const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(term);
            query = isUuid ? query.eq('id', term) : query.ilike('invoice_number', term.replace(/[\\%_]/g, '\\$&') + '%');
            const { data: rows, error } = await query.order('created_at', { ascending: false }).limit(100);
            if (error) throw error;
            const found = rows || [];
            const ids = found.map(row => row.id);
            const [items] = await Promise.all([fetchItemsForSales(ids), fetchReturnsForSales(ids, true)]);
            const foundSales = mapSaleRows(found, items);
            window.sales = foundSales;
            activeSalesMode = 'receipt-search';
            window.salesDateSearchState = null;
            document.getElementById('sales-older-results-controls')?.classList.add('hidden');
            window.renderSalesTable();
            if (note) note.textContent = String(user.role || '').toLowerCase() === 'cashier'
                ? `Receipt search is limited to your assigned branch. ${foundSales.length} result(s).`
                : `Receipt search covers both branches. ${foundSales.length} result(s).`;
            if (!foundSales.length) showToast('No receipt found. Check the ID or your branch access.', 'warning');
        } catch (error) {
            console.error('Receipt ID search failed:', error);
            if (note) note.textContent = 'Receipt search failed. Please try again.';
            showToast('Receipt search failed: ' + (error.message || 'Unknown error'), 'error');
        }
    };

    window.openReturnModal = function(saleId) {
        const sale = (window.sales || []).find(s => String(s.id) === String(saleId));
        if (!sale) { showToast('Sale not found.', 'error'); playBeep('error'); return; }
        const saleTime = new Date(sale.createdAt || sale.created_at || 0).getTime();
        if (!saleTime || Date.now() - saleTime > 48 * 60 * 60 * 1000) {
            showToast('Return locked: this sale is older than 48 hours.', 'error');
            playBeep('error');
            return;
        }

        document.getElementById('return-sale-id').value = sale.id;
        document.getElementById('return-sale-subtitle').textContent = `Receipt: ${sale.invoiceNumber||sale.id} | Total: $${sale.total.toFixed(2)}`;
        document.getElementById('return-reason').value = '';

        const summaryBox = document.getElementById('return-items-summary');
        let itemsHtml = `<div class="font-bold text-slate-300 mb-2">Choose only the items / quantities being returned:</div>`;
        (sale.items || []).forEach((item, idx) => {
            const already = (window.saleReturns || []).filter(r => String(r.saleId) === String(sale.id)).flatMap(r => r.items || []).filter(ri => String(ri.id) === String(item.id) && String(ri.variantId || '') === String(item.variantId || '')).reduce((n, ri) => n + Number(ri.qty || 0), 0);
            const remaining = Math.max(0, Number(item.qty || 1) - already);
            itemsHtml += `<div class="grid grid-cols-[1fr_76px_auto] gap-2 items-center py-1 border-b border-white/5"><span class="text-slate-300">${item.name}${item.variantName ? ` · ${item.variantName}` : ''}<small class="block text-slate-500">Sold ${item.qty || 1} · Returned ${already} · Available ${remaining}</small></span><input type="number" class="return-qty-input w-full bg-dark-900 border border-white/10 rounded-lg p-2 text-center" data-index="${idx}" min="0" max="${remaining}" step="1" value="0" ${remaining <= 0 ? 'disabled' : ''}><span class="font-mono text-gold-400">$${Number(item.price || 0).toFixed(2)}/ea</span></div>`;
        });
        summaryBox.innerHTML = itemsHtml;

        const modal = document.getElementById('return-modal');
        modal.classList.remove('hidden');
        modal.classList.add('flex');
    }

    window.closeReturnModal = function() {
        const modal = document.getElementById('return-modal');
        modal.classList.add('hidden');
        modal.classList.remove('flex');
    }

    window.executeReturnSale = async function(e) {
        e.preventDefault();
        const saleId = document.getElementById('return-sale-id').value;
        const reason = document.getElementById('return-reason').value.trim();
        if(!reason) { showToast('Please enter return reason.', 'error'); playBeep('error'); return; }

        const sale = (window.sales || []).find(s => String(s.id) === String(saleId));
        if (!sale) return;
        const saleTime = new Date(sale.createdAt || sale.created_at || 0).getTime();
        if (!saleTime || Date.now() - saleTime > 48 * 60 * 60 * 1000) {
            closeReturnModal();
            showToast('Return locked: this sale is older than 48 hours.', 'error');
            playBeep('error');
            return;
        }
        const selected = [...document.querySelectorAll('.return-qty-input')].map(el => ({ index: Number(el.dataset.index), qty: Number(el.value || 0) })).filter(x => x.qty > 0);
        if (!selected.length) { showToast('Choose at least one item quantity to return.', 'error'); return; }
        let returnItems = selected.map(x => { const i = sale.items[x.index]; return { id: i.id, qty: x.qty, price: i.price, name: i.name, variant_id: i.variantId || i.variant_id || null, variant_name: i.variantName || i.variant_name || null }; });
        let returnTotal = returnItems.reduce((sum, i) => sum + Number(i.qty) * Number(i.price), 0);
        const alreadyReturned = (window.saleReturns || []).filter(r => String(r.saleId) === String(saleId)).reduce((sum, r) => sum + Number(r.total || 0), 0);
        const saleNetBefore = Math.max(0, Number(sale.total || 0) - alreadyReturned);
        returnTotal = Math.min(returnTotal, saleNetBefore);

        try {
            const { data, error } = await supabaseClient.rpc('process_sale_return', {
                p_sale_id: saleId,
                p_reason: reason,
                p_total: returnTotal,
                p_items: returnItems
            });

            if (error) throw new Error(error.message);

            closeReturnModal();
            await loadProductsFromSupabase({ force: true });
            await window.loadSalesFromSupabase({ force: true });
            const currentSaleIds = (window.sales || []).map(s => s.id);
            await window.fetchSaleReturnsForSaleIds(currentSaleIds, true);
            if (typeof window.invalidateShidaDateHistoryCaches === 'function') await window.invalidateShidaDateHistoryCaches('sales');
            if (typeof window.refreshShidaDashboardToday === 'function') await window.refreshShidaDashboardToday();
            renderSalesTable(); renderDashboard(); renderShiftReportWidget();
            showToast('Sale return processed successfully & stock updated!', 'success');
            playBeep('success');
        } catch(e) {
            showToast('Return Failed: ' + e.message, 'error');
            playBeep('error');
        }
    }

    window.renderCustomersTable = async function() {
        const tb = document.getElementById('customers-table-body'); if(!tb) return;
        if (!window.currentUser?.business_id && window.currentUser?.role !== 'SuperAdmin') return;
        try {
            let query = supabaseClient.from('sales').select('customer_name, phone, total, total_usd, currency, exchange_rate_to_usd, method, created_at');
            if (window.currentUser?.role !== 'SuperAdmin' && window.currentUser?.business_id) {
                query = query.eq('business_id', window.currentUser.business_id)
                    .eq('branch_id', window.currentUser.branch_id);
            }
            const { data: salesData } = await query;
            if (!salesData || salesData.length === 0) {
                tb.innerHTML = `<tr><td colspan="5" class="p-4 text-center text-slate-500">No customer profiles recorded yet.</td></tr>`;
                return;
            }
            let map = {};
            salesData.forEach(s => {
                if (s.method === 'Quotation') return;
                const name = s.customer_name || 'Walk-in Customer';
                const phone = s.phone || '-';
                if(!map[name]) map[name] = { name, phone, visits: 0, totalSpentUsd: 0 };
                map[name].visits += 1;
                map[name].totalSpentUsd += Number(s.total_usd ?? (Number(s.total||0) * Number(s.exchange_rate_to_usd||1)));
            });

            const searchVal = (document.getElementById('customer-search-input')?.value || '').toLowerCase();
            let keys = Object.keys(map);
            if(searchVal) {
                keys = keys.filter(k => k.toLowerCase().includes(searchVal) || map[k].phone.toLowerCase().includes(searchVal));
            }

            if(keys.length === 0) {
                tb.innerHTML = `<tr><td colspan="5" class="p-4 text-center text-slate-500">No matching customers found.</td></tr>`;
                return;
            }

            const primaryCurrency=window.shidaGetBranchCurrency?.().base_currency||'USD';
            const customerSpentHeader=tb.closest('table')?.querySelector('thead th:nth-child(4)');if(customerSpentHeader)customerSpentHeader.textContent=`Total Spent (${primaryCurrency})`;
            const primaryRate=Math.max(0.00000001,window.shidaRateToUSD?.(primaryCurrency)||1);
            let html = '';
            keys.forEach(k => {
                const c = map[k];
                html += `<tr class="border-b border-white/5"><td class="p-3 font-bold">${c.name}</td><td class="p-3 text-slate-400">${c.phone}</td><td class="p-3 text-center">${c.visits}</td><td class="p-3 text-right font-bold text-gold-400 font-mono">${window.shidaFormatMoney(c.totalSpentUsd/primaryRate,primaryCurrency)}<small class="block text-slate-500">${window.shidaFormatMoney(c.totalSpentUsd,'USD')} USD eq.</small></td><td class="p-3 italic">Recent purchases</td></tr>`;
            });
            tb.innerHTML = html;
        } catch(e) {
            tb.innerHTML = `<tr><td colspan="5" class="p-4 text-center text-slate-500">Error loading customer profiles.</td></tr>`;
        }
    }

    window.renderDebtsTable = function() {
        const tb = document.getElementById('debts-table-body'); if(!tb) return;
        tb.innerHTML = (window.debts || []).map(d => {
            const s = (window.sales || []).find(x => String(x.id) === String(d.id));
            const itemsStr = (s && s.items && s.items.length > 0) ? s.items.map(i => `${i.name}${i.variantName ? ` · ${i.variantName}` : ''} (x${i.qty || 1})`).join(', ') : 'Purchased items';
            return `<tr class="border-b border-white/5"><td class="p-3 font-mono">${d.id}</td><td class="p-3">${d.customerName}</td><td class="p-3">${d.phone||'-'}</td><td class="p-3 text-slate-300">${itemsStr}</td><td class="p-3 text-right font-bold text-rose-400 font-mono">$${(d.total||0).toFixed(2)}<small class="block text-slate-500">${Number(d.total||0)<=0?'PAID':(Number(d.total||0)<Number(d.originalTotal||d.total)?'PARTIAL':'UNPAID')}</small></td><td class="p-3 text-center">${d.date}</td><td class="p-3 text-center space-x-1.5"><button onclick="payDebt('${d.id}')" class="px-2.5 py-1 bg-gold-500 text-black font-extrabold rounded-lg cursor-pointer">Pay</button><button onclick="openDebtHistoryModal('${d.id}')" class="px-2.5 py-1 bg-blue-500/20 text-blue-400 font-bold rounded-lg cursor-pointer">History</button></td></tr>`;
        }).join('');
    }

    window.payDebt = function(id) {
        const d = (window.debts || []).find(x => String(x.id) === String(id)); if(!d) return;
        document.getElementById('pay-debt-id').value = d.id;
        document.getElementById('pay-cust-name').textContent = d.customerName;
        document.getElementById('pay-debt-receipt').textContent = d.id;
        document.getElementById('pay-current-balance').textContent = `$${(d.total||0).toFixed(2)}`;
        document.getElementById('pay-amount-input').value = d.total;
        document.getElementById('pay-debt-error').classList.add('hidden');
        const m = document.getElementById('pay-debt-modal'); m.classList.remove('hidden'); m.classList.add('flex');
    }
    window.closePayDebtModal = function() { document.getElementById('pay-debt-modal').classList.add('hidden'); document.getElementById('pay-debt-modal').classList.remove('flex'); }

    window.executeDebtPayment = async function(e) {
        e.preventDefault();
        const id = document.getElementById('pay-debt-id').value;
        const amt = parseFloat(document.getElementById('pay-amount-input').value) || 0;
        const errDiv = document.getElementById('pay-debt-error');
        const d = (window.debts || []).find(x => String(x.id) === String(id));
        if(!d || amt <= 0 || amt > d.total + 0.001) { errDiv.textContent = 'Invalid amount!'; errDiv.classList.remove('hidden'); playBeep('error'); return; }

        try {
            const { data, error } = await supabaseClient.rpc('process_debt_payment', { p_debt_id: id, p_amount: amt, p_method: 'Cash', p_note: 'Debt payment' });
            if (error || !data?.success) throw new Error(error?.message || data?.message || 'Payment failed.');
            closePayDebtModal(); await loadDebtsFromSupabase(); await loadSalesFromSupabase(); renderDashboard(); renderShiftReportWidget(); showToast('Payment successful!', 'success'); playBeep('success');
        } catch(err) { errDiv.textContent = err.message; errDiv.classList.add('hidden'); playBeep('error'); }
    }

    window.openDebtHistoryModal = async function(id) {
        let d = (window.debts || []).find(x => String(x.id) === String(id));
        if(!d) { const {data} = await supabaseClient.from('debts').select('*').eq('id', id).single(); if(data) d = { id: data.id, customerName: data.customer_name, phone: data.phone, total: data.total, date: data.date }; }
        if(!d) return;
        document.getElementById('hist-cust-name').textContent = d.customerName;
        document.getElementById('hist-debt-receipt').textContent = d.id;
        const m = document.getElementById('debt-history-modal'); m.classList.remove('hidden'); m.classList.add('flex');
        const tb = document.getElementById('debt-history-tbody'); tb.innerHTML = `<tr><td colspan="4" class="p-3 text-center text-slate-500">Loading...</td></tr>`;

        try {
            const { data: pmts } = await supabaseClient.from('debt_payments').select('*').eq('debt_id', String(d.id)).order('paid_at', { ascending: false });
            if(!pmts || pmts.length === 0) { tb.innerHTML = `<tr><td colspan="4" class="p-3 text-center text-slate-500">No payments recorded.</td></tr>`; document.getElementById('hist-orig-debt').textContent = `$${d.total.toFixed(2)}`; document.getElementById('hist-total-paid').textContent = `$0.00`; document.getElementById('hist-remaining').textContent = `$${d.total.toFixed(2)}`; return; }
            let paid = 0; let str = '';
            pmts.forEach(p => { paid += p.amount; str += `<tr class="border-b border-white/5"><td class="p-2 text-slate-400 font-mono">${new Date(p.paid_at).toLocaleString()}</td><td class="p-2 text-right font-mono font-bold text-gold-400">$${p.amount.toFixed(2)}</td><td class="p-2">${p.method}</td><td class="p-2 italic">${p.note||'-'}</td></tr>`; });
            tb.innerHTML = str;
            document.getElementById('hist-orig-debt').textContent = `$${Number(d.originalTotal ?? (d.total + paid)).toFixed(2)}`;
            document.getElementById('hist-total-paid').textContent = `$${paid.toFixed(2)}`;
            document.getElementById('hist-remaining').textContent = `$${d.total.toFixed(2)}`;
        } catch(e) { tb.innerHTML = `<tr><td colspan="4" class="p-3 text-center text-rose-400">Error loading history.</td></tr>`; }
    }
    window.closeDebtHistoryModal = function() { document.getElementById('debt-history-modal').classList.add('hidden'); document.getElementById('debt-history-modal').classList.remove('flex'); }

    window.renderExpensesTable = function() {
        const tb = document.getElementById('expenses-table-body'); if(!tb) return;
        tb.innerHTML = (window.expenses || []).map(e => `
            <tr class="border-b border-white/5">
                <td class="p-3">${e.desc}</td>
                <td class="p-3"><span class="px-2 py-0.5 rounded text-[10px] font-bold ${e.source === 'Merchant (Zaad/Edahab)' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'}">${e.source}</span></td>
                <td class="p-3 text-right text-rose-400 font-bold">$${e.amount.toFixed(2)}</td>
                <td class="p-3">${e.date}</td>
            </tr>
        `).join('');
    }

    window.renderReports = function() {
        const c = document.getElementById('reports-summary'); if(!c) return;
        const salesList = Array.isArray(window.sales) ? window.sales : [];
        const expList = Array.isArray(window.expenses) ? window.expenses : [];
        
        const selectedMonth = document.getElementById('reports-month-select')?.value;
        const selectedYear = document.getElementById('reports-year-select')?.value;

        const filteredSales = salesList.filter(s => {
            if (s.method === 'Quotation') return false;
            if (!s.date) return true;
            const sDate = s.createdAt ? new Date(s.createdAt) : new Date(s.date);
            if (isNaN(sDate.getTime())) return true;

            const sMonth = sDate.getMonth().toString();
            const sYear = sDate.getFullYear().toString();

            if (selectedMonth && selectedMonth !== 'all' && sMonth !== selectedMonth) return false;
            if (selectedYear && selectedYear !== 'all' && sYear !== selectedYear) return false;
            return true;
        });

        // Legacy Stock Purchase rows remain in the database for audit/history,
        // but inventory acquisition is not an operating expense in P&L.
        const filteredExpenses = expList.filter(e => {
            if (/^\s*Stock Purchase:/i.test(String(e.desc || ''))) return false;
            if (!e.date) return true;
            const eDate = new Date(e.date);
            if (isNaN(eDate.getTime())) return true;

            const eMonth = eDate.getMonth().toString();
            const eYear = eDate.getFullYear().toString();

            if (selectedMonth && selectedMonth !== 'all' && eMonth !== selectedMonth) return false;
            if (selectedYear && selectedYear !== 'all' && eYear !== selectedYear) return false;
            return true;
        });

        let grossRev = filteredSales.reduce((s, x) => s + (x.total || 0), 0);
        let grossCogs = 0;
        filteredSales.forEach(s => {
            (s.items || []).forEach(item => {
                grossCogs += ((item.qty || 1) * (item.cost_price || 0));
            });
        });
        
        const grossProfit = grossRev - grossCogs;
        const totalExp = filteredExpenses.reduce((sum, ex) => sum + (ex.amount || 0), 0);
        const netProfit = grossProfit - totalExp;

        c.innerHTML = `
            <div class="bg-dark-950 p-4 rounded-2xl border border-white/5"><div class="text-slate-400">Net Revenue</div><div class="text-xl font-bold text-gold-400 mt-1">$${grossRev.toFixed(2)}</div></div>
            <div class="bg-dark-950 p-4 rounded-2xl border border-white/5"><div class="text-slate-400">Net COGS</div><div class="text-xl font-bold text-amber-400 mt-1">$${grossCogs.toFixed(2)}</div></div>
            <div class="bg-dark-950 p-4 rounded-2xl border border-white/5"><div class="text-slate-400">Gross Profit</div><div class="text-xl font-bold text-gold-300 mt-1">$${grossProfit.toFixed(2)}</div></div>
            <div class="bg-dark-950 p-4 rounded-2xl border border-white/5"><div class="text-slate-400">Operating Expenses</div><div class="text-xl font-bold text-rose-500 mt-1">$${totalExp.toFixed(2)}</div></div>
            <div class="bg-dark-950 p-4 rounded-2xl border border-white/5"><div class="text-slate-400">Net Profit</div><div class="text-xl font-bold text-amber-500 mt-1">$${netProfit.toFixed(2)}</div></div>
        `;

        const ctxRep = document.getElementById('reportsBarChart');
        if(ctxRep) {
            if(window.reportsBarChartInstance) window.reportsBarChartInstance.destroy();
            window.reportsBarChartInstance = new Chart(ctxRep, {
                type: 'bar',
                data: {
                    labels: ['Net Revenue', 'Net COGS', 'Gross Profit', 'Operating Expenses', 'Net Profit'],
                    datasets: [{
                        label: 'Amount ($)',
                        data: [grossRev, grossCogs, grossProfit, totalExp, netProfit],
                        backgroundColor: ['#D4A017', '#F59E0B', '#FFE896', '#F43F5E', '#B6840F'],
                        borderRadius: 8
                    }]
                },
                options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#94a3b8' } }, y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#94a3b8' } } } }
            });
        }
    }

    window.openAddProductModal = function() {
        if(window.currentUser && window.currentUser.role === 'Cashier') { showPermissionModal(); return; }
        document.getElementById('prod-edit-id').value = '';
        document.getElementById('product-form').reset();
        ['prod-discount-active','prod-discount-type','prod-discount-value'].forEach(id => { const el = document.getElementById(id); if (el) el.disabled = false; });
        document.getElementById('prod-discount-active').checked = false;
        document.getElementById('prod-discount-type').value = 'percentage';
        document.getElementById('prod-discount-value').value = '0';
        window.updateProductDiscountPreview();
        window.pendingProductImageFile = null;
        document.getElementById('product-modal-title').textContent = 'Add Item';
        document.getElementById('prod-name').disabled = false;
        document.getElementById('prod-category').disabled = false;
        document.getElementById('prod-size').disabled = false;
        document.getElementById('prod-color').disabled = false;
        document.getElementById('prod-stock').disabled = false;
        document.getElementById('prod-cost').disabled = false;
        document.getElementById('prod-price').disabled = false;
        const minPriceInp = document.getElementById('prod-min-price');
        if(minPriceInp) minPriceInp.disabled = false;
        document.getElementById('add-product-modal').classList.remove('hidden'); document.getElementById('add-product-modal').classList.add('flex');
    }
    window.closeAddProductModal = function() { document.getElementById('add-product-modal').classList.add('hidden'); document.getElementById('add-product-modal').classList.remove('flex'); window.pendingProductImageFile = null; const f = document.getElementById('prod-file-input'); if (f) f.value = ''; }
    window.openExpenseModal = function() { document.getElementById('expense-modal').classList.remove('hidden'); document.getElementById('expense-modal').classList.add('flex'); }
    window.closeExpenseModal = function() { document.getElementById('expense-modal').classList.add('hidden'); document.getElementById('expense-modal').classList.remove('flex'); }
    
    window.saveExpense = async function(e) {
        e.preventDefault();
        const desc = document.getElementById('exp-desc').value; 
        const amt = parseFloat(document.getElementById('exp-amount').value)||0;
        const source = document.getElementById('exp-source').value;

        try {
            const { error } = await supabaseClient.from('expenses').insert([{ 
                business_id: window.currentUser.business_id, 
                branch_id: window.currentUser.branch_id, 
                description: desc, 
                amount: amt, 
                source: source,
                date: new Date().toLocaleDateString() 
            }]);
            if(error) throw error;
            closeExpenseModal(); 
            await loadExpensesFromSupabase(); 
            renderExpensesTable(); 
            showToast('Expense saved with source [' + source + ']!', 'success'); 
            playBeep('success');
        } catch(err) {
            showToast('Failed to save expense: ' + err.message, 'error');
            playBeep('error');
        }
    }

    window.saveProduct = async function(e) {
        e.preventDefault();
        if (window.isSavingProduct) return;

        const editId = document.getElementById('prod-edit-id').value;
        const name = document.getElementById('prod-name').value.trim();
        const category = document.getElementById('prod-category').value;
        const size = document.getElementById('prod-size').value.trim() || '48/50';
        const color = document.getElementById('prod-color').value.trim() || 'Navy';
        const price = parseFloat(document.getElementById('prod-price').value) || 0;
        const discountType = document.getElementById('prod-discount-type')?.value || 'percentage';
        const discountValue = parseFloat(document.getElementById('prod-discount-value')?.value) || 0;
        const discountIsActive = document.getElementById('prod-discount-active')?.checked === true;
        const discountSalePrice = window.calculateProductSalePrice(price, discountType, discountValue, discountIsActive);
        const stock = parseInt(document.getElementById('prod-stock').value) || 20;
        const costPrice = parseFloat(document.getElementById('prod-cost').value) || 0;
        const minPriceVal = document.getElementById('prod-min-price').value;
        const minPrice = minPriceVal !== '' ? parseFloat(minPriceVal) : null;
        const existingImagePath = document.getElementById('prod-image').value || '';
        const selectedImageFile = window.pendingProductImageFile || null;
        const source = document.getElementById('prod-source')?.value || 'Cash Account';

        if (minPrice !== null && !isNaN(minPrice) && price < minPrice) {
            showToast(`Selling price ($${price}) cannot be below minimum selling price ($${minPrice})!`, 'error');
            playBeep('error');
            return;
        }

        if (!['percentage', 'fixed'].includes(discountType) || discountValue < 0 || (discountType === 'percentage' && discountValue > 100)) {
            showToast('Enter a valid discount value. Percentage must be between 0 and 100.', 'error');
            playBeep('error');
            return;
        }
        if (discountIsActive && discountValue <= 0) {
            showToast('Enter a discount greater than zero before turning it on.', 'error');
            playBeep('error');
            return;
        }
        if (discountIsActive && discountSalePrice <= 0) {
            showToast('Discount must leave a positive selling price.', 'error');
            playBeep('error');
            return;
        }

        const isCashier = window.currentUser && window.currentUser.role === 'Cashier';
        if (isCashier) { showPermissionModal(); return; }

        window.isSavingProduct = true;
        const saveBtn = document.getElementById('product-save-btn');
        if (saveBtn) {
            saveBtn.disabled = true;
            saveBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin mr-1.5"></i> Uploading & Saving...`;
        }

        let uploadedImagePath = null;
        let previousImagePath = '';
        let productId = editId || (window.crypto && typeof window.crypto.randomUUID === 'function'
            ? window.crypto.randomUUID()
            : `prod-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`);

        try {
            const existingProduct = editId
                ? (window.products || []).find(p => String(p.id) === String(editId))
                : null;
            previousImagePath = existingProduct?.imagePath || existingImagePath || '';

            // Upload image bytes to Storage first. Only the returned object path is written to products.image_path.
            let imagePathToSave = existingImagePath || null;
            if (selectedImageFile) {
                uploadedImagePath = await window.uploadProductImageToStorage(
                    selectedImageFile,
                    productId,
                    window.currentUser?.business_id,
                    window.currentUser?.branch_id
                );
                imagePathToSave = uploadedImagePath;
            }

            if (editId) {
                const { error } = await supabaseClient.from('products').update({
                    name,
                    category,
                    size,
                    color,
                    selling_price: price,
                    discount_type: discountType,
                    discount_value: discountValue,
                    discount_is_active: discountIsActive,
                    cost_price: costPrice,
                    min_selling_price: minPrice,
                    stock,
                    image_path: imagePathToSave,
                    source: source
                }).eq('id', editId);
                if (error) throw error;
            } else {
                const { error } = await supabaseClient.from('products').insert([{
                    id: productId,
                    business_id: window.currentUser.business_id,
                    branch_id: window.currentUser.branch_id,
                    name,
                    category,
                    size,
                    color,
                    type: 'fashion',
                    selling_price: price,
                    discount_type: discountType,
                    discount_value: discountValue,
                    discount_is_active: discountIsActive,
                    cost_price: costPrice,
                    min_selling_price: minPrice,
                    stock,
                    image_path: imagePathToSave,
                    source: source
                }]);
                if (error) throw error;
            // Inventory purchases are recorded as stock assets, not operating expenses.
            }

            // Remove the old Storage object only after the database points to the new image.
            if (uploadedImagePath && previousImagePath && previousImagePath !== uploadedImagePath) {
                try {
                    await window.removeStoredProductImage(previousImagePath);
                } catch (cleanupError) {
                    console.warn('Old product image cleanup failed:', cleanupError);
                }
            }

            window.pendingProductImageFile = null;
            await loadProductsFromSupabase({ force: true });
            closeAddProductModal();
            renderCatalog();
            renderInventoryTable();
            renderExpensesTable();
            showToast('Product saved. Image stored in Supabase Storage.', 'success');
            playBeep('success');
        } catch (err) {
            console.error('Save product error:', err);
            if (uploadedImagePath) {
                try { await window.removeStoredProductImage(uploadedImagePath); }
                catch (cleanupError) { console.warn('Failed to remove unused uploaded image:', cleanupError); }
            }
            showToast('Failed to save product: ' + (err.message || 'Database or Storage error'), 'error');
            playBeep('error');
        } finally {
            window.isSavingProduct = false;
            if (saveBtn) {
                saveBtn.disabled = false;
                saveBtn.innerHTML = `Save`;
            }
        }
    }

    window.handleProductFile = function(e) {
        const input = e.target;
        const file = input?.files?.[0];
        if (!file) return;
        const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
        if (!allowedTypes.includes(file.type)) {
            window.pendingProductImageFile = null;
            input.value = '';
            showToast('Choose a JPG, PNG, WEBP, or GIF image.', 'error');
            return;
        }
        if (file.size > 5 * 1024 * 1024) {
            window.pendingProductImageFile = null;
            input.value = '';
            showToast('Product image must be 5 MB or smaller.', 'error');
            return;
        }
        window.pendingProductImageFile = file;
        showToast('Image selected. It will upload to Supabase Storage when you save.', 'success');
    }

    window.showToast = function(msg, type = 'success') {
        const container = document.getElementById('toast-container');
        const t = document.createElement('div');
        t.className = `p-3 rounded-2xl text-xs font-bold text-white shadow-xl ${type === 'error' ? 'bg-rose-600' : 'bg-gold-600 text-black'}`;
        t.textContent = msg; container.appendChild(t); setTimeout(() => t.remove(), 3000);
    }


    // Print only the requested report/table without printing the whole application.
    window.printShidaSection = function(elementId) {
        const target = document.getElementById(elementId);
        if (!target) { showToast('Print section not found.', 'error'); return; }
        document.querySelectorAll('.shida-print-active').forEach(el => el.classList.remove('shida-print-active'));
        target.classList.add('shida-print-active');
        const cleanup = () => { target.classList.remove('shida-print-active'); window.removeEventListener('afterprint', cleanup); };
        window.addEventListener('afterprint', cleanup);
        window.print();
        setTimeout(cleanup, 1500);
    };

    // ---------------------------------------------------------------
    // SHIDA Liquid Glass navigation + product discount helpers
    // ---------------------------------------------------------------
    window.calculateProductSalePrice = function(regularPrice, discountType, discountValue, isActive) {
        const base = Math.max(0, Number(regularPrice) || 0);
        const amount = Math.max(0, Number(discountValue) || 0);
        if (!isActive) return Number(base.toFixed(2));
        const discounted = discountType === 'percentage' ? base * (1 - Math.min(amount, 100) / 100) : base - amount;
        return Number(Math.max(0, discounted).toFixed(2));
    };

    window.getProductDiscountLabel = function(discountType, discountValue) {
        const value = Math.max(0, Number(discountValue) || 0);
        return discountType === 'percentage' ? `${value}% OFF` : `$${value.toFixed(2)} OFF`;
    };

    window.updateProductDiscountPreview = function() {
        const priceEl = document.getElementById('prod-price');
        const minEl = document.getElementById('prod-min-price');
        const activeEl = document.getElementById('prod-discount-active');
        const typeEl = document.getElementById('prod-discount-type');
        const valueEl = document.getElementById('prod-discount-value');
        if (!priceEl || !activeEl || !typeEl || !valueEl) return;
        const regular = Math.max(0, Number(priceEl.value) || 0);
        const value = Math.max(0, Number(valueEl.value) || 0);
        const active = activeEl.checked;
        const sale = window.calculateProductSalePrice(regular, typeEl.value, value, active);
        const regularOut = document.getElementById('prod-discount-regular');
        const saleOut = document.getElementById('prod-discount-preview');
        const status = document.getElementById('prod-discount-status-label');
        const warning = document.getElementById('prod-discount-warning');
        if (regularOut) regularOut.textContent = `$${regular.toFixed(2)}`;
        if (saleOut) saleOut.textContent = `$${sale.toFixed(2)}`;
        if (status) { status.textContent = active ? 'ON' : 'OFF'; status.className = active ? 'text-[10px] font-bold text-emerald-400' : 'text-[10px] font-bold text-slate-400'; }
        const min = minEl && minEl.value !== '' ? Number(minEl.value) : null;
        const invalid = active && (value <= 0 || sale <= 0);
        const minPriceBlocked = !active && min !== null && regular < min - 0.000001;
        if (warning) {
            warning.classList.toggle('hidden', !(invalid || minPriceBlocked));
            warning.textContent = invalid ? (value <= 0 ? 'Enter a discount greater than zero.' : (sale <= 0 ? 'Discount must leave a positive selling price.' : `Discounted price must be at least $${min.toFixed(2)} (minimum selling price).`)) : '';
        }
        if (saleOut) saleOut.classList.toggle('text-rose-400', invalid);
    };

    window.toggleSidebarMobile = function() {
        document.body.classList.add('sidebar-mobile-open');
    };
    window.closeSidebarMobile = function() {
        document.body.classList.remove('sidebar-mobile-open');
    };
    window.toggleSidebarCollapse = function() {
        document.body.classList.toggle('sidebar-collapsed');
        window.shidaUserPrefs = window.shidaUserPrefs || {}; window.shidaUserPrefs.sidebar_collapsed = document.body.classList.contains('sidebar-collapsed');
        if (window.shidaAccountStateReady) window.saveShidaUserPrefs().catch(err => console.error('Sidebar preference sync failed:', err));
        const icon = document.getElementById('sidebar-collapse-icon');
        if (icon) icon.className = document.body.classList.contains('sidebar-collapsed') ? 'fa-solid fa-angles-right' : 'fa-solid fa-angles-left';
    };

    // Keep the existing tab-switch routine intact and only close the mobile drawer after navigation.
    if (typeof window.switchTab === 'function' && !window.switchTab.__shidaGlassWrapped) {
        const originalSwitchTab = window.switchTab;
        const wrappedSwitchTab = async function(tabId) {
            const result = await originalSwitchTab.call(this, tabId);
            window.closeSidebarMobile();
            return result;
        };
        wrappedSwitchTab.__shidaGlassWrapped = true;
        window.switchTab = wrappedSwitchTab;
    }

    // Dashboard KPI values render immediately; no count-up animation or delayed repaint.
    window.animateShidaKpi = function(el, fromText, toText) {
        if (el) el.textContent = toText;
    };


    // Sidebar preferences are restored from Supabase after authentication.
    window.addEventListener('keydown', event => { if (event.key === 'Escape') window.closeSidebarMobile(); });
    window.addEventListener('resize', () => { if (window.innerWidth >= 1024) window.closeSidebarMobile(); });
    document.getElementById('prod-price')?.addEventListener('input', window.updateProductDiscountPreview);
    document.getElementById('prod-min-price')?.addEventListener('input', window.updateProductDiscountPreview);


    if (typeof window.handleLogin === 'function' && !window.handleLogin.__shidaSidebarWrapped) {
        const originalLogin = window.handleLogin;
        const wrappedLogin = async function(event) {
            const result = await originalLogin.call(this, event);
            if (window.currentUser) {
                const name = document.getElementById('sidebar-user-name');
                const role = document.getElementById('sidebar-user-role');
                if (name) name.textContent = window.currentUser.fullName || window.currentUser.email || 'Signed-in User';
                if (role) role.textContent = window.currentUser.role || 'User';
            }
            return result;
        };
        wrappedLogin.__shidaSidebarWrapped = true;
        window.handleLogin = wrappedLogin;
    }
    if (typeof window.logoutSystem === 'function' && !window.logoutSystem.__shidaSidebarWrapped) {
        const originalLogout = window.logoutSystem;
        const wrappedLogout = async function() {
            const result = await originalLogout.apply(this, arguments);
            const name = document.getElementById('sidebar-user-name');
            const role = document.getElementById('sidebar-user-role');
            if (name) name.textContent = 'Signed-in User';
            if (role) role.textContent = 'Secure workspace';
            return result;
        };
        wrappedLogout.__shidaSidebarWrapped = true;
        window.logoutSystem = wrappedLogout;
    }



    // -------------------------------------------------------------------------
    // SHIDA product options: shared image/price, independent stock per option.
    // This layer overrides only the product/catalog/cart routines needed for it.
    // -------------------------------------------------------------------------
    window.productVariantDraft = [];
    window.currentVariantPickerProductId = null;

    window.escapeShidaHTML = function(value) {
        return String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
    };

    window.setProductVariantMode = function(enabled, rows = null) {
        const toggle = document.getElementById('prod-has-variants');
        const editor = document.getElementById('prod-variants-editor');
        const colorField = document.getElementById('prod-color-field');
        const stockInput = document.getElementById('prod-stock');
        if (toggle) toggle.checked = !!enabled;
        if (editor) editor.classList.toggle('hidden', !enabled);
        if (colorField) colorField.classList.toggle('hidden', !!enabled);
        if (stockInput) stockInput.readOnly = !!enabled;

        const rowData = Array.isArray(rows) ? rows : [];
        const currentRows = document.querySelectorAll('#prod-variants-rows .product-variant-row');
        if (rows !== null || (enabled && currentRows.length === 0)) {
            const container = document.getElementById('prod-variants-rows');
            if (container) container.innerHTML = '';
            const initial = rowData.length ? rowData : (enabled ? [{ variant_name: document.getElementById('prod-color')?.value.trim() || 'Black', stock: Number(document.getElementById('prod-stock')?.value || 0) }] : []);
            initial.forEach(v => window.addProductVariantRow(v.variant_name || v.name || '', Number(v.stock || 0), v.id || null));
        }
        window.updateProductVariantTotal();
    };

    window.toggleProductVariantMode = function(enabled) {
        if (enabled) {
            const rows = window.productVariantDraft?.length ? window.productVariantDraft : null;
            window.setProductVariantMode(true, rows);
        } else {
            window.productVariantDraft = window.collectProductVariantRows();
            window.setProductVariantMode(false, null);
        }
    };

    window.addProductVariantRow = function(name = '', stock = 0, id = null) {
        const container = document.getElementById('prod-variants-rows');
        if (!container) return;
        const row = document.createElement('div');
        row.className = 'product-variant-row grid grid-cols-[minmax(0,1fr)_92px_32px] gap-2 items-center animate-fade';
        if (id) { row.dataset.variantId = String(id); row.dataset.initialStock = String(Number(stock || 0)); }
        const nameInput = document.createElement('input');
        nameInput.type = 'text'; nameInput.value = String(name || ''); nameInput.placeholder = 'e.g. Black, Navy Blue';
        nameInput.className = 'variant-name-input min-w-0 bg-dark-950 border border-white/10 rounded-xl px-3 py-2 text-white text-xs';
        nameInput.setAttribute('aria-label', 'Option name');
        const stockInput = document.createElement('input');
        stockInput.type = 'number'; stockInput.min = '0'; stockInput.step = 'any'; stockInput.value = String(Number(stock || 0));
        stockInput.className = 'variant-stock-input w-full bg-dark-950 border border-white/10 rounded-xl px-2 py-2 text-white text-xs text-center font-mono';
        stockInput.setAttribute('aria-label', 'Option stock');
        stockInput.addEventListener('input', window.updateProductVariantTotal);
        const removeBtn = document.createElement('button');
        removeBtn.type = 'button'; removeBtn.className = 'w-8 h-8 rounded-lg bg-rose-500/10 text-rose-400 hover:bg-rose-500/20';
        removeBtn.innerHTML = '<i class="fa-solid fa-xmark"></i>';
        removeBtn.title = 'Remove option';
        removeBtn.addEventListener('click', () => window.removeProductVariantRow(removeBtn));
        row.append(nameInput, stockInput, removeBtn);
        container.appendChild(row);
        nameInput.addEventListener('input', window.updateProductVariantTotal);
        window.updateProductVariantTotal();
    };

    window.removeProductVariantRow = function(button) {
        const row = button?.closest('.product-variant-row');
        if (!row) return;
        const existingId = row.dataset.variantId;
        const currentStock = Number(row.querySelector('.variant-stock-input')?.value || 0);
        if (existingId && Number(row.dataset.initialStock || 0) > 0) {
            showToast('Save this option with zero stock first, then reopen the product to remove it safely.', 'error');
            return;
        }
        row.remove();
        window.updateProductVariantTotal();
    };

    window.collectProductVariantRows = function() {
        const collected = Array.from(document.querySelectorAll('#prod-variants-rows .product-variant-row')).map(row => ({
            id: row.dataset.variantId || null,
            variant_name: row.querySelector('.variant-name-input')?.value.trim() || '',
            stock: Number(row.querySelector('.variant-stock-input')?.value || 0)
        }));
        window.productVariantDraft = collected;
        return collected;
    };

    window.updateProductVariantTotal = function() {
        const rows = window.collectProductVariantRows();
        const total = rows.reduce((sum, row) => sum + (Number(row.stock) || 0), 0);
        const totalEl = document.getElementById('prod-variants-total');
        const stockInput = document.getElementById('prod-stock');
        if (totalEl) totalEl.textContent = Number(total.toFixed(3)).toString();
        if (stockInput && document.getElementById('prod-has-variants')?.checked) stockInput.value = Number(total.toFixed(3)).toString();
        return total;
    };

    window.loadProductsFromSupabase = async function() {
        try {
            const user = window.currentUser;
            if (!user?.business_id || !user?.branch_id) {
                window.products = [];
                renderCatalog();
                renderInventoryTable();
                return;
            }

            // A product belongs to one branch, so never request another branch's catalog.
            const [productResult, inventoryResult] = await Promise.all([
                supabaseClient.from('products').select('id,business_id,branch_id,name,type,category,size,color,cost_price,selling_price,min_selling_price,discount_type,discount_value,discount_is_active,source,image_path,is_active,created_at')
                    .eq('business_id', user.business_id)
                    .eq('branch_id', user.branch_id)
                    .eq('is_active', true),
                supabaseClient.from('inventory_levels').select('product_id,variant_id,quantity')
                    .eq('business_id', user.business_id)
                    .eq('branch_id', user.branch_id)
            ]);
            if (productResult.error) throw productResult.error;
            if (inventoryResult.error) throw inventoryResult.error;

            const productRows = productResult.data || [];
            const productIds = productRows.map(p => p.id);
            let variantRows = [];
            if (productIds.length) {
                const { data, error } = await supabaseClient.from('product_variants').select('id,business_id,product_id,variant_name,is_active,created_at')
                    .eq('business_id', user.business_id)
                    .in('product_id', productIds)
                    .eq('is_active', true)
                    .order('created_at', { ascending: true });
                if (error) throw error;
                variantRows = data || [];
            }

            const inventory = new Map();
            (inventoryResult.data || []).forEach(row => {
                inventory.set(`${row.product_id}:${row.variant_id || 'simple'}`, Number(row.quantity || 0));
            });

            const variantsByProduct = {};
            variantRows.forEach(v => {
                const key = String(v.product_id);
                if (!variantsByProduct[key]) variantsByProduct[key] = [];
                variantsByProduct[key].push({
                    id: v.id,
                    variant_name: v.variant_name,
                    stock: inventory.get(`${v.product_id}:${v.id}`) || 0,
                    is_active: v.is_active === true
                });
            });

            // The product-images bucket is private. Sign only images belonging to this branch.
            const storagePaths = [...new Set(productRows
                .map(p => String(p.image_path || '').trim())
                .filter(path => path && !/^(https?:\/\/|data:image\/)/i.test(path)))];
            const signedUrlByPath = new Map();
            if (storagePaths.length) {
                const { data: signedRows, error: signError } = await supabaseClient.storage
                    .from(window.PRODUCT_IMAGE_BUCKET)
                    .createSignedUrls(storagePaths, 86400);
                if (signError) throw signError;
                (signedRows || []).forEach(item => {
                    if (item.path && item.signedUrl && !item.error) signedUrlByPath.set(item.path, item.signedUrl);
                });
            }

            window.products = productRows.map(p => {
                const variants = variantsByProduct[String(p.id)] || [];
                const branchStock = variants.length
                    ? variants.reduce((sum, v) => sum + Number(v.stock || 0), 0)
                    : (inventory.get(`${p.id}:simple`) || 0);
                const regularPrice = Number(p.selling_price || 0);
                const discountType = p.discount_type || 'percentage';
                const discountValue = Number(p.discount_value || 0);
                const discountIsActive = p.discount_is_active === true;
                const rawImagePath = p.image_path || '';
                const directImage = window.getProductImagePublicUrl(rawImagePath);

                return {
                    id: String(p.id),
                    name: p.name,
                    type: p.type || 'fashion',
                    category: p.category || 'Accessories',
                    size: p.size || '',
                    color: variants.length ? variants.map(v => v.variant_name).join(', ') : (p.color || ''),
                    variants,
                    hasVariants: variants.length > 0,
                    costPrice: Number(p.cost_price || 0),
                    regularPrice,
                    discountType,
                    discountValue,
                    discountIsActive,
                    price: window.calculateProductSalePrice(regularPrice, discountType, discountValue, discountIsActive),
                    minPrice: p.min_selling_price !== null && p.min_selling_price !== undefined
                        ? Number(p.min_selling_price) : null,
                    stock: branchStock,
                    imagePath: rawImagePath,
                    image: directImage || signedUrlByPath.get(rawImagePath) || '',
                    source: p.source || 'Stock',
                    business_id: p.business_id,
                    branch_id: p.branch_id
                };
            });

            renderCatalog();
            renderInventoryTable();
            window.renderProductCategoryControls?.();
        } catch (e) {
            console.error('Error loading branch-specific SHIDA products/inventory:', e);
            showToast('Products could not be loaded from this branch: ' + (e.message || 'Unknown error'), 'error');
        }
    };

    window.renderCatalog = function() {
        const grid = document.getElementById('pos-product-grid'); if (!grid) return;
        const q = (document.getElementById('pos-search-input')?.value || '').toLowerCase();
        const filtered = (window.products || []).filter(p => {
            const matchesCategory = window.posSubTab === 'All' || (p.category && p.category.toLowerCase() === window.posSubTab.toLowerCase());
            const matchesQuery = (p.name || '').toLowerCase().includes(q) || (p.size || '').toLowerCase().includes(q) || (p.color || '').toLowerCase().includes(q);
            return matchesCategory && matchesQuery;
        });
        if (!filtered.length) { grid.innerHTML = '<div class="col-span-full text-center py-10 text-slate-500">No items found.</div>'; return; }
        grid.innerHTML = filtered.map(p => {
            const img = p.image || window.getShidaFashionFallback(p);
            const isOut = Number(p.stock || 0) <= 0;
            const stockColor = p.stock > 5 ? 'bg-emerald-500 text-black' : (p.stock > 0 ? 'bg-amber-500 text-black' : 'bg-rose-500 text-white');
            const price = p.discountIsActive
                ? `<div class="flex flex-col items-end leading-tight"><span class="discount-old-price">${window.shidaFormatMoney(Number(p.regularPrice) * window.shidaFxFactor(), window.getShidaPosCurrency())}</span><span class="discount-new-price text-xs font-mono">${window.shidaFormatMoney(Number(p.price) * window.shidaFxFactor(), window.getShidaPosCurrency())}</span></div>`
                : `<span class="text-emerald-400 font-black text-xs font-mono">${window.shidaFormatMoney(Number(p.price) * window.shidaFxFactor(), window.getShidaPosCurrency())}</span>`;
            const escapedId = String(p.id).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
            return `<div class="product-card bg-dark-900 border border-white/10 rounded-2xl p-2 cursor-pointer flex flex-col justify-between relative overflow-hidden group shadow-md ${isOut ? 'opacity-60' : ''}" onclick="openProductDetailModal('${escapedId}')">
                ${isOut ? '<div class="absolute inset-0 bg-black/75 flex items-center justify-center rounded-xl z-10"><span class="bg-rose-600 text-white font-extrabold px-2 py-1 rounded text-[9px]">OUT</span></div>' : ''}
                <span class="absolute top-1.5 right-1.5 ${stockColor} text-[9px] px-1.5 py-0.5 rounded-full font-black z-20 shadow">Stock: ${Number(p.stock || 0)}</span>
                ${p.discountIsActive ? `<span class="absolute top-1.5 left-1.5 z-20 glass-chip">${window.getProductDiscountLabel(p.discountType, p.discountValue)}</span>` : ''}
                <div><div data-shida-lazy-image="${escapedId}" data-shida-image-size="card" class="aspect-square w-full rounded-xl overflow-hidden bg-dark-950 mb-1.5 relative border border-white/5">${p.image ? `<img src="${p.image}" class="w-full h-full object-cover group-hover:scale-105 transition duration-300" loading="lazy" onerror="this.parentElement.innerHTML=window.shidaNoImageHTML('${escapedId}')">` : window.shidaNoImageHTML(escapedId)}</div>
                <h4 class="font-bold text-[11px] text-white line-clamp-1">${window.escapeShidaHTML(p.name)}</h4>
                <p class="text-[9px] text-slate-400 mt-0.5">Size: <b class="text-slate-200">${window.escapeShidaHTML(p.size || 'N/A')}</b>${p.variants?.length ? ` · <b class="text-gold-300">${p.variants.length} options</b>` : ''}</p></div>
                <div class="flex justify-between items-center mt-2 pt-1.5 border-t border-white/5">${price}<button type="button" onclick="event.stopPropagation(); addToCart('${escapedId}')" class="w-7 h-7 bg-white/5 hover:bg-gold-500 hover:text-black rounded-lg flex items-center justify-center text-[10px] text-slate-300 transition shadow cursor-pointer" title="Add to Cart"><i class="fa-solid fa-cart-plus"></i></button></div>
            </div>`;
        }).join('');
    };

    window.openProductDetailModal = function(id) {
        const p = (window.products || []).find(x => String(x.id) === String(id)); if (!p) return;
        document.getElementById('detail-prod-title').textContent = p.name;
        document.getElementById('detail-prod-img').src = p.image || window.shidaNoImageData || ''; 
        document.getElementById('detail-prod-cat').textContent = p.category || 'Suudhadh';
        document.getElementById('detail-prod-sizecolor').textContent = p.variants?.length ? `${p.size || 'N/A'} · ${p.variants.length} options` : `${p.size || 'N/A'} · ${p.color || 'Navy'}`;
        document.getElementById('detail-prod-stock').textContent = Number(p.stock || 0);
        document.getElementById('detail-prod-price').textContent = window.shidaFormatMoney(Number(p.price) * window.shidaFxFactor(), window.getShidaPosCurrency());
        const originalRow = document.getElementById('detail-prod-original-row');
        const originalPriceEl = document.getElementById('detail-prod-original-price');
        if (originalRow && originalPriceEl) { originalRow.classList.toggle('hidden', !p.discountIsActive); originalPriceEl.textContent = p.discountIsActive ? window.shidaFormatMoney(Number(p.regularPrice) * window.shidaFxFactor(), window.getShidaPosCurrency()) : ''; }
        const addBtn = document.getElementById('detail-add-cart-btn');
        addBtn.onclick = () => window.addToCart(p.id);
        const modal = document.getElementById('product-detail-modal');
        if (modal) { modal.classList.remove('hidden'); modal.classList.add('flex'); }
    };

    window.openProductVariantPicker = function(productId) {
        const p = (window.products || []).find(x => String(x.id) === String(productId));
        if (!p || !Array.isArray(p.variants) || !p.variants.length) return;
        window.currentVariantPickerProductId = String(productId);
        document.getElementById('variant-picker-product-name').textContent = p.name;
        const list = document.getElementById('variant-picker-options');
        list.innerHTML = '';
        p.variants.forEach(v => {
            const available = Number(v.stock || 0);
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.disabled = available <= 0;
            btn.className = `w-full flex items-center justify-between gap-3 text-left p-3 rounded-2xl border transition ${available > 0 ? 'border-white/10 bg-white/[.045] hover:border-gold-400/60 hover:bg-gold-500/10' : 'border-rose-500/10 bg-rose-500/5 opacity-50 cursor-not-allowed'}`;
            const left = document.createElement('span'); left.className = 'min-w-0';
            const name = document.createElement('strong'); name.className = 'block text-sm text-white'; name.textContent = v.variant_name;
            const sub = document.createElement('small'); sub.className = 'block text-[10px] text-slate-400 mt-0.5'; sub.textContent = available > 0 ? 'Available for sale' : 'Out of stock';
            left.append(name, sub);
            const right = document.createElement('span'); right.className = `shrink-0 font-mono font-black ${available > 0 ? 'text-emerald-400' : 'text-rose-400'}`; right.textContent = `Stock: ${available}`;
            btn.append(left, right);
            if (available > 0) btn.addEventListener('click', () => window.addVariantToCart(p.id, v.id));
            list.appendChild(btn);
        });
        const modal = document.getElementById('product-variant-picker-modal');
        modal.classList.remove('hidden'); modal.classList.add('flex');
    };

    window.closeProductVariantPicker = function() {
        const modal = document.getElementById('product-variant-picker-modal');
        if (modal) { modal.classList.add('hidden'); modal.classList.remove('flex'); }
        window.currentVariantPickerProductId = null;
    };

    window.addToCart = function(id) {
        if (!window.activeShift) { showToast('Please open Daily Register / Shift first!', 'error'); playBeep('error'); return; }
        const p = (window.products || []).find(x => String(x.id) === String(id)); if (!p) return;
        if (Number(p.stock || 0) <= 0) { showToast('Item is out of stock!', 'error'); playBeep('error'); return; }
        if (Array.isArray(p.variants) && p.variants.length > 1) {
            window.closeProductDetailModal();
            window.openProductVariantPicker(p.id);
            return;
        }
        if (Array.isArray(p.variants) && p.variants.length === 1) {
            window.addVariantToCart(p.id, p.variants[0].id);
            window.closeProductDetailModal();
            return;
        }
        if (!Array.isArray(window.cart)) window.cart = [];
        const item = window.cart.find(x => String(x.id) === String(p.id) && !x.variantId && !x.variant_id);
        if (item) {
            if (Number(item.qty) >= Number(p.stock)) { showToast('Max stock reached!', 'error'); playBeep('error'); return; }
            item.qty += 1;
        } else {
            window.cart.push({ id: p.id, name: p.name, type: p.type, price: p.price, regularPrice: p.regularPrice ?? p.price, discountType: p.discountType || null, discountValue: Number(p.discountValue || 0), discountIsActive: p.discountIsActive === true, minPrice: p.minPrice, costPrice: p.costPrice, stock: p.stock, qty: 1, variantId: null, variantName: null });
        }
        window.saveShidaCartToSupabase?.();
        window.closeProductDetailModal();
        playBeep('success'); renderCart();
    };

    window.addVariantToCart = function(productId, variantId) {
        const p = (window.products || []).find(x => String(x.id) === String(productId));
        const v = p?.variants?.find(x => String(x.id) === String(variantId));
        if (!p || !v) { showToast('The selected option is no longer available. Refresh inventory.', 'error'); return; }
        if (!window.activeShift) { showToast('Please open Daily Register / Shift first!', 'error'); return; }
        if (Number(v.stock || 0) <= 0) { showToast(`${v.variant_name} is out of stock.`, 'error'); return; }
        if (!Array.isArray(window.cart)) window.cart = [];
        const item = window.cart.find(x => String(x.id) === String(p.id) && String(x.variantId || x.variant_id || '') === String(v.id));
        if (item) {
            if (Number(item.qty || 0) >= Number(v.stock)) { showToast(`Max stock reached for ${v.variant_name}.`, 'error'); playBeep('error'); return; }
            item.qty += 1;
        } else {
            window.cart.push({ id: p.id, name: p.name, type: p.type, price: p.price, regularPrice: p.regularPrice ?? p.price, discountType: p.discountType || null, discountValue: Number(p.discountValue || 0), discountIsActive: p.discountIsActive === true, minPrice: p.minPrice, costPrice: p.costPrice, stock: Number(v.stock || 0), qty: 1, variantId: v.id, variantName: v.variant_name });
        }
        window.saveShidaCartToSupabase?.();
        window.closeProductVariantPicker(); window.closeProductDetailModal();
        playBeep('success'); renderCart();
        showToast(`${p.name} · ${v.variant_name} added to cart.`, 'success');
    };

    window.renderCart = function() {
        const container = document.getElementById('cart-items-container'); if (!container) return;
        let subtotal = 0;
        container.innerHTML = (window.cart || []).map((item, idx) => {
            subtotal += Number(item.price || 0) * Number(item.qty || 0);
            const optionLine = item.variantName || item.variant_name ? `<div class="text-[10px] text-gold-300">Option: ${window.escapeShidaHTML(item.variantName || item.variant_name)}</div>` : '';
            const priceMeta = item.discountIsActive && Number(item.regularPrice) > Number(item.price)
                ? `<span class="discount-old-price mr-1">$${Number(item.regularPrice).toFixed(2)}</span><span class="discount-new-price">$${Number(item.price).toFixed(2)}</span><span class="glass-chip ml-1">${window.getProductDiscountLabel(item.discountType, item.discountValue)}</span>`
                : `<span class="text-gold-400 font-bold">$${Number(item.price).toFixed(2)}</span>`;
            return `<div class="cart-line-item flex flex-col gap-1.5 text-xs bg-dark-950 p-2.5 rounded-xl border border-white/5 animate-fade">
                <div class="flex justify-between items-center"><span class="font-bold">${window.escapeShidaHTML(item.name)}</span><button type="button" onclick="removeFromCart(${idx})" class="text-rose-400 hover:text-rose-300 cursor-pointer"><i class="fa-solid fa-xmark"></i></button></div>
                ${optionLine}
                <div class="flex justify-between items-center text-[10px] text-slate-400"><span>Qty: ${Number(item.qty || 1)}</span><div class="flex items-center gap-1"><span>Unit price:</span><input type="number" step="any" min="0" value="${Number(item.price || 0)}" oninput="updateCartItemPrice(${idx}, this.value)" class="w-16 bg-dark-900 border border-white/10 rounded px-1.5 py-0.5 text-gold-400 font-bold text-right font-mono text-xs"></div></div>
                <div class="flex justify-between text-[10px] text-slate-400"><span>Applied unit price:</span><span id="cart-applied-price-${idx}">${priceMeta}</span></div>
                <div class="flex justify-between text-[10px] pt-1 border-t border-white/5 text-slate-300"><span>Line Total:</span><span id="cart-line-total-${idx}" class="text-gold-400 font-bold font-mono">$${(Number(item.price || 0) * Number(item.qty || 1)).toFixed(2)}</span></div>
            </div>`;
        }).join('');
        const cartDiscount = Number(document.getElementById('cart-discount')?.value || 0);
        const grandTotal = Math.max(0, subtotal - cartDiscount);
        const subtotalEl = document.getElementById('cart-subtotal'); if (subtotalEl) subtotalEl.textContent = `$${subtotal.toFixed(2)}`;
        const grandEl = document.getElementById('cart-grand-total');
        if (grandEl) { grandEl.textContent = `$${grandTotal.toFixed(2)}`; grandEl.classList.remove('cart-total-pulse'); void grandEl.offsetWidth; grandEl.classList.add('cart-total-pulse'); }
        const countEl = document.getElementById('cart-item-count'); if (countEl) countEl.textContent = `${(window.cart || []).reduce((sum, item) => sum + Number(item.qty || 0), 0)} items`;
    };

    window.clearInventoryOutOfStockFilter = function() {
        window.inventoryOutOfStockOnly = false;
        const banner = document.getElementById('inventory-out-of-stock-banner');
        if (banner) banner.classList.add('hidden');
        window.renderInventoryTable();
    };

    window.renderInventoryTable = function() {
        const body = document.getElementById('inventory-table-body'); if (!body) return;
        const isCashier = window.currentUser?.role === 'Cashier';
        const allProducts = Array.isArray(window.products) ? window.products : [];
        const products = window.inventoryOutOfStockOnly
            ? allProducts.filter(p => Number(p.stock || 0) <= 0)
            : allProducts;
        const countEl = document.getElementById('inventory-out-of-stock-count');
        if (countEl) countEl.textContent = String(products.length);
        if (!products.length) {
            const message = window.inventoryOutOfStockOnly
                ? 'No products are completely out of stock.'
                : 'No products found in inventory. Click "Add New" to add items.';
            body.innerHTML = `<tr><td colspan="6" class="p-4 text-center text-slate-500">${message}</td></tr>`;
            return;
        }
        body.innerHTML = products.map(p => {
            const img = p.image || window.getShidaFashionFallback(p);
            const optionSummary = p.variants?.length
                ? `<div class="text-[9px] text-slate-400 mt-1">${p.variants.map(v => `${window.escapeShidaHTML(v.variant_name)}: <b class="text-slate-300">${Number(v.stock || 0)}</b>`).join(' · ')}</div>`
                : `<div class="text-[9px] text-slate-500 mt-1">${window.escapeShidaHTML(p.color || '')}</div>`;
            const editButtons = isCashier
                ? `<button onclick="editProductImageOnly('${p.id}')" class="px-2 py-1 bg-amber-500/20 text-amber-400 rounded cursor-pointer">Edit Image</button>`
                : `<button onclick="editProduct('${p.id}')" class="px-2 py-1 bg-gold-500/20 text-gold-400 rounded cursor-pointer">Edit</button><button onclick="promptDeleteProduct('${p.id}', '${String(p.name).replace(/'/g, "\\'")}')" class="px-2 py-1 bg-rose-500/20 text-rose-500 rounded cursor-pointer">Delete / Archive</button>`;
            const price = p.discountIsActive
                ? `<div class="flex flex-col items-end leading-tight"><span class="discount-old-price">$${Number(p.regularPrice).toFixed(2)}</span><span>$${Number(p.price).toFixed(2)}</span><span class="glass-chip mt-1">${window.getProductDiscountLabel(p.discountType, p.discountValue)}</span></div>`
                : `$${Number(p.price || 0).toFixed(2)}`;
            return `<tr class="border-b border-white/5"><td class="p-3"><div class="flex items-center gap-2">${p.image ? `<img src="${p.image}" loading="lazy" class="w-8 h-8 rounded-lg object-cover" onerror="this.outerHTML=window.shidaInventoryNoImage('${String(p.id).replace(/'/g, "\'")}')">` : window.shidaInventoryNoImage(String(p.id).replace(/'/g, "\'"))}<div class="min-w-0"><div class="font-bold">${window.escapeShidaHTML(p.name)}</div>${optionSummary}</div></div></td><td class="p-3">${window.escapeShidaHTML(p.category || 'Suudhadh')}</td><td class="p-3 text-right">$${Number(p.costPrice || 0).toFixed(2)}</td><td class="p-3 text-right font-bold text-gold-400">${price}</td><td class="p-3 text-center font-mono">${Number(p.stock || 0)}</td><td class="p-3 text-right space-x-1">${editButtons}</td></tr>`;
        }).join('');
    };

    // Add/edit modal wrappers preserve all original product fields and add only the options editor.
    const originalOpenAddProductModal = window.openAddProductModal;
    window.openAddProductModal = function() {
        originalOpenAddProductModal.apply(this, arguments);
        window.setProductVariantMode(false, []);
        const panel = document.getElementById('prod-variant-panel');
        if (panel) panel.classList.toggle('hidden', window.currentUser?.role === 'Cashier');
    };

    const originalEditProduct = window.editProduct;
    window.editProduct = function(id) {
        originalEditProduct.call(this, id);
        const p = (window.products || []).find(x => String(x.id) === String(id));
        if (p?.variants?.length) window.setProductVariantMode(true, p.variants);
        else window.setProductVariantMode(false, []);
        const panel = document.getElementById('prod-variant-panel'); if (panel) panel.classList.remove('hidden');
    };

    const originalEditProductImageOnly = window.editProductImageOnly;
    window.editProductImageOnly = function(id) {
        originalEditProductImageOnly.call(this, id);
        const panel = document.getElementById('prod-variant-panel'); if (panel) panel.classList.add('hidden');
    };

    window.saveProduct = async function(event) {
        event.preventDefault();
        if (window.isSavingProduct) return;
        const editId = document.getElementById('prod-edit-id').value;
        const existingProduct = editId ? (window.products || []).find(p => String(p.id) === String(editId)) : null;
        const name = document.getElementById('prod-name').value.trim();
        const category = document.getElementById('prod-category').value;
        const size = document.getElementById('prod-size').value.trim() || '48/50';
        const variantMode = document.getElementById('prod-has-variants')?.checked === true;
        const variants = variantMode ? window.collectProductVariantRows() : [];
        const simpleColor = document.getElementById('prod-color').value.trim() || 'Navy';
        const color = variantMode ? variants.map(v => v.variant_name).filter(Boolean).join(', ') : simpleColor;
        const simpleStockInput = Number(document.getElementById('prod-stock').value || 0);
        const variantTotalStock = variants.reduce((sum, v) => sum + Number(v.stock || 0), 0);
        const stock = variantMode ? variantTotalStock : simpleStockInput;
        const price = parseFloat(document.getElementById('prod-price').value) || 0;
        const discountType = document.getElementById('prod-discount-type')?.value || 'percentage';
        const discountValue = parseFloat(document.getElementById('prod-discount-value')?.value) || 0;
        const discountIsActive = document.getElementById('prod-discount-active')?.checked === true;
        const discountedPrice = window.calculateProductSalePrice(price, discountType, discountValue, discountIsActive);
        const costPrice = parseFloat(document.getElementById('prod-cost').value) || 0;
        const minInput = document.getElementById('prod-min-price').value;
        const minPrice = minInput !== '' ? parseFloat(minInput) : null;
        const existingImagePath = document.getElementById('prod-image').value || '';
        const selectedImageFile = window.pendingProductImageFile || null;
        const source = document.getElementById('prod-source')?.value || 'Cash Account';

        if (!name) { showToast('Enter a product name.', 'error'); return; }
        if (!Number.isFinite(price) || price <= 0) { showToast('Selling price must be greater than zero.', 'error'); return; }
        if (minPrice !== null && (!Number.isFinite(minPrice) || price < minPrice)) { showToast(`Selling price ($${price}) cannot be below minimum selling price ($${minPrice}).`, 'error'); return; }
        if (!['percentage', 'fixed'].includes(discountType) || discountValue < 0 || (discountType === 'percentage' && discountValue > 100)) { showToast('Enter a valid discount value. Percentage must be between 0 and 100.', 'error'); return; }
        if (discountIsActive && (discountValue <= 0 || discountedPrice <= 0)) { showToast('The active discount must leave a positive selling price.', 'error'); return; }
        if (discountIsActive && minPrice !== null && discountedPrice < minPrice - 0.000001) { showToast(`Discounted price cannot be below minimum selling price ($${minPrice.toFixed(2)}).`, 'error'); return; }
        if (variantMode) {
            if (!variants.length) { showToast('Add at least one color / option.', 'error'); return; }
            const names = variants.map(v => v.variant_name.trim().toLowerCase());
            if (names.some(n => !n) || new Set(names).size !== names.length) { showToast('Every option needs a unique name.', 'error'); return; }
            if (variants.some(v => !Number.isFinite(v.stock) || v.stock < 0)) { showToast('Option stock cannot be negative or invalid.', 'error'); return; }
        }
        if (existingProduct?.variants?.length && !variantMode && existingProduct.variants.some(v => Number(v.stock || 0) > 0)) {
            showToast('This product still has option stock. Set every option stock to zero before switching back to a single-stock product.', 'error');
            return;
        }
        if (!editId && !['Admin','ADMIN','SuperAdmin','Manager','Inventory Staff'].includes(window.currentUser?.role)) { showPermissionModal(); return; }
        if (editId && window.currentUser?.role === 'Cashier') { showPermissionModal(); return; }

        window.isSavingProduct = true;
        const saveButton = document.getElementById('product-save-btn');
        if (saveButton) { saveButton.disabled = true; saveButton.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-1.5"></i> Saving Product...'; }
        let uploadedImagePath = null;
        let productWasSaved = false;
        const productId = editId || (window.crypto?.randomUUID ? window.crypto.randomUUID() : (() => { throw new Error('This browser must support secure UUID generation to create products.'); })());
        const previousImagePath = existingProduct?.imagePath || existingImagePath || '';
        if (!window.currentUser?.business_id || !window.currentUser?.branch_id) {
            showToast('Your account is not assigned to a branch. Product changes were not saved.', 'error');
            window.isSavingProduct = false;
            if (saveButton) { saveButton.disabled = false; saveButton.innerHTML = 'Save'; }
            return;
        }
        if (editId && (!existingProduct || String(existingProduct.branch_id) !== String(window.currentUser.branch_id))) {
            showToast('This product does not belong to your active branch.', 'error');
            window.isSavingProduct = false;
            if (saveButton) { saveButton.disabled = false; saveButton.innerHTML = 'Save'; }
            return;
        }

        try {
            let imagePathToSave = existingImagePath || null;
            if (selectedImageFile) {
                uploadedImagePath = await window.uploadProductImageToStorage(selectedImageFile, productId, window.currentUser?.business_id, window.currentUser?.branch_id);
                imagePathToSave = uploadedImagePath;
            }
            const payload = {
                name, category, size, color: color || 'Navy', selling_price: price,
                discount_type: discountType, discount_value: discountValue, discount_is_active: discountIsActive,
                cost_price: costPrice, min_selling_price: minPrice,
                // New products receive their entered opening quantity immediately in this branch.
                stock: variantMode ? (editId ? Number(existingProduct?.stock || 0) : variantTotalStock) : simpleStockInput,
                image_path: imagePathToSave, source
            };
            if (editId) {
                const { error } = await supabaseClient.from('products').update(payload)
                    .eq('id', editId).eq('business_id', window.currentUser.business_id)
                    .eq('branch_id', window.currentUser.branch_id);
                if (error) throw error;
            } else {
                const { error } = await supabaseClient.from('products').insert([{
                    id: productId, business_id: window.currentUser.business_id, branch_id: window.currentUser.branch_id,
                    ...payload, type: 'fashion'
                }]);
                if (error) throw error;
            }
            if (!variantMode && !existingProduct?.variants?.length) {
                const { error: inventorySaveError } = await supabaseClient.from('inventory_levels').upsert({
                    business_id: window.currentUser.business_id,
                    branch_id: window.currentUser.branch_id,
                    product_id: productId,
                    variant_id: null,
                    quantity: Number(simpleStockInput || 0),
                    updated_at: new Date().toISOString()
                }, { onConflict: 'branch_id,product_id,variant_id' });
                if (inventorySaveError) throw inventorySaveError;
            }
            productWasSaved = true;

            if (variantMode || existingProduct?.variants?.length) {
                const optionPayload = variants.map(v => ({ id: v.id || null, variant_name: v.variant_name, stock: Number(v.stock || 0) }));
                const { data: variantSaveResult, error: variantSaveError } = await supabaseClient.rpc('save_product_variants_for_branch', {
                    p_product_id: productId,
                    p_branch_id: window.currentUser.branch_id,
                    p_variants: optionPayload
                });
                if (variantSaveError) throw variantSaveError;
                if (!variantSaveResult?.success) throw new Error(variantSaveResult?.message || 'Product options were not confirmed by the database.');
                if (!variantMode && editId) {
                    const { error: singleStockError } = await supabaseClient.from('products').update({ stock: simpleStockInput, color: simpleColor })
                        .eq('id', productId).eq('business_id', window.currentUser.business_id)
                        .eq('branch_id', window.currentUser.branch_id);
                    if (singleStockError) throw singleStockError;
                }
            }
            // New product quantities are written directly to branch inventory; no Pending Purchase workflow is used.

            // Inventory purchases are recorded as stock assets, not operating expenses.

            if (uploadedImagePath && previousImagePath && previousImagePath !== uploadedImagePath) {
                try { await window.removeStoredProductImage(previousImagePath); }
                catch (cleanupError) { console.warn('Old product image cleanup failed:', cleanupError); }
            }
            window.pendingProductImageFile = null;
            await loadProductsFromSupabase({ force: true });
            closeAddProductModal(); renderCatalog(); renderInventoryTable(); renderExpensesTable();
            showToast('Product saved. Branch stock and options synchronized.', 'success'); playBeep('success');
        } catch (err) {
            console.error('Save product/options error:', err);
            // If a new product row was created but its options failed, try to remove the unused product row.
            if (!editId && productWasSaved) {
                try {
                    const { error: rollbackError } = await supabaseClient.rpc('safe_delete_product', { p_product_id: productId });
                    if (!rollbackError) productWasSaved = false;
                    else console.warn('New product cleanup was not completed:', rollbackError);
                } catch (cleanupError) { console.warn('New product cleanup failed:', cleanupError); }
            }
            if (uploadedImagePath && !productWasSaved) {
                try { await window.removeStoredProductImage(uploadedImagePath); } catch (cleanupError) { console.warn('Uploaded image cleanup failed:', cleanupError); }
            }
            showToast('Failed to save product: ' + (err.message || 'Database or Storage error'), 'error'); playBeep('error');
        } finally {
            window.isSavingProduct = false;
            if (saveButton) { saveButton.disabled = false; saveButton.innerHTML = 'Save'; }
        }
    };

    // Keep variant option stock visible in receipts, debt summaries and register reports.
    window.openAddProductModal && (document.getElementById('prod-has-variants').checked = false);
    document.getElementById('prod-price')?.addEventListener('input', window.updateProductDiscountPreview);
    document.getElementById('prod-min-price')?.addEventListener('input', window.updateProductDiscountPreview);
