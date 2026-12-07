/* SHIDA legacy runtime: shida-device-cache-and-history-limits (original line 6856). */
(function () {
    'use strict';

    // IndexedDB is local to this browser/device. Every cache key is scoped to one user,
    // business and branch so that branch catalogs and histories never cross over.
    const DB_NAME = 'shida-pos-device-cache-v1';
    const STORE_NAME = 'records';
    const SALES_LIMIT = 100;
    const CLOSED_SHIFT_LIMIT = 30;
    const PRODUCT_CACHE_TTL = 5 * 60 * 1000;
    const HISTORY_CACHE_TTL = 10 * 60 * 1000;
    const IMAGE_CACHE_LIMIT = 75 * 1024 * 1024;

    let dbPromise = null;
    const memoryFallback = new Map();
    let activeSalesMode = 'latest';
    let currentSalesRangeKey = '';
    let currentClosedRangeKey = '';
    let imageObjectUrls = [];

    function openDb() {
        if (dbPromise) return dbPromise;
        dbPromise = new Promise((resolve, reject) => {
            if (!('indexedDB' in window)) {
                reject(new Error('IndexedDB is not supported in this browser.'));
                return;
            }
            const request = indexedDB.open(DB_NAME, 1);
            request.onupgradeneeded = () => {
                const db = request.result;
                if (!db.objectStoreNames.contains(STORE_NAME)) {
                    db.createObjectStore(STORE_NAME, { keyPath: 'key' });
                }
            };
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error || new Error('Could not open local cache.'));
        });
        return dbPromise;
    }

    async function cacheGet(key) {
        try {
            const db = await openDb();
            return await new Promise((resolve, reject) => {
                const tx = db.transaction(STORE_NAME, 'readonly');
                const request = tx.objectStore(STORE_NAME).get(key);
                request.onsuccess = () => resolve(request.result || null);
                request.onerror = () => reject(request.error);
            });
        } catch (error) {
            return memoryFallback.get(key) || null;
        }
    }

    async function cachePut(key, value) {
        const record = { key, value, savedAt: Date.now(), touchedAt: Date.now() };
        try {
            const db = await openDb();
            await new Promise((resolve, reject) => {
                const tx = db.transaction(STORE_NAME, 'readwrite');
                tx.objectStore(STORE_NAME).put(record);
                tx.oncomplete = resolve;
                tx.onerror = () => reject(tx.error);
                tx.onabort = () => reject(tx.error || new Error('Cache write was aborted.'));
            });
        } catch (error) {
            memoryFallback.set(key, record);
            console.warn('SHIDA local cache fallback:', error);
        }
        return record;
    }

    async function cacheDelete(key) {
        try {
            const db = await openDb();
            await new Promise((resolve, reject) => {
                const tx = db.transaction(STORE_NAME, 'readwrite');
                tx.objectStore(STORE_NAME).delete(key);
                tx.oncomplete = resolve;
                tx.onerror = () => reject(tx.error);
            });
        } catch (_) {
            memoryFallback.delete(key);
        }
    }

    async function cacheKeys(prefix) {
        try {
            const db = await openDb();
            return await new Promise((resolve, reject) => {
                const tx = db.transaction(STORE_NAME, 'readonly');
                const request = tx.objectStore(STORE_NAME).getAllKeys();
                request.onsuccess = () => resolve((request.result || []).filter(k => String(k).startsWith(prefix)));
                request.onerror = () => reject(request.error);
            });
        } catch (_) {
            return [...memoryFallback.keys()].filter(k => String(k).startsWith(prefix));
        }
    }

    function currentScope() {
        const u = window.currentUser || {};
        if (!u.id || !u.business_id || !u.branch_id) return null;
        return `${u.id}:${u.business_id}:${u.branch_id}`;
    }

    function scopedKey(kind) {
        const scope = currentScope();
        return scope ? `shida:${scope}:${kind}` : null;
    }

    function safeDateIso(dateString, endOfDay) {
        if (!dateString) return null;
        const date = new Date(`${dateString}T${endOfDay ? '23:59:59.999' : '00:00:00'}`);
        if (!Number.isFinite(date.getTime())) return null;
        return date.toISOString();
    }

    async function loadDashboardTodayData(force = false) {
        const cacheKey = scopedKey('dashboard-today');
        const cached = cacheKey ? await cacheGet(cacheKey) : null;
        if (!force && cached?.value && (Date.now() - cached.savedAt) < 5 * 60 * 1000) {
            window.dashboardTodaySales = cached.value.sales || [];
            window.dashboardTodayReturns = cached.value.returns || [];
            return;
        }
        const user = window.currentUser;
        if (!user?.business_id || !user?.branch_id) return;
        const start = new Date();
        start.setHours(0, 0, 0, 0);
        const end = new Date(start);
        end.setDate(end.getDate() + 1);
        const { data: salesRows, error } = await supabaseClient.from('sales')
            .select('id,total,total_usd,currency,exchange_rate_to_usd,method,created_at')
            .eq('business_id', user.business_id)
            .eq('branch_id', user.branch_id)
            .gte('created_at', start.toISOString())
            .lt('created_at', end.toISOString())
            .order('created_at', { ascending: false })
            .limit(2000);
        if (error) throw error;
        const safeRows = salesRows || [];
        const ids = safeRows.map(row => row.id);
        const returnRows = [];
        for (let i = 0; i < ids.length; i += 100) {
            const { data, error: returnError } = await supabaseClient.from('sale_returns')
                .select('sale_id,total,total_amount')
                .in('sale_id', ids.slice(i, i + 100));
            if (returnError) throw returnError;
            returnRows.push(...(data || []));
        }
        window.dashboardTodaySales = safeRows.map(row => ({
            id: row.id,
            total: Number(row.total_usd ?? (Number(row.total || 0) * Number(row.exchange_rate_to_usd || 1))),
            currency: row.currency || 'USD',
            totalUsd: Number(row.total_usd ?? (Number(row.total || 0) * Number(row.exchange_rate_to_usd || 1))),
            exchangeRateToUsd: Number(row.exchange_rate_to_usd || 1),
            method: row.method,
            createdAt: row.created_at ? new Date(row.created_at).getTime() : 0
        }));
        const saleRateById = new Map(safeRows.map(row => [String(row.id), Number(row.exchange_rate_to_usd || 1)]));
        window.dashboardTodayReturns = returnRows.map(row => ({
            saleId: row.sale_id,
            total: Number(row.total ?? row.total_amount ?? 0) * (saleRateById.get(String(row.sale_id)) || 1)
        }));
        if (cacheKey) await cachePut(cacheKey, {
            sales: window.dashboardTodaySales,
            returns: window.dashboardTodayReturns
        });
    }

    function mapSaleRows(salesRows, itemRows) {
        const itemsMap = {};
        (itemRows || []).forEach(item => {
            if (!itemsMap[item.sale_id]) itemsMap[item.sale_id] = [];
            itemsMap[item.sale_id].push({
                id: String(item.product_id),
                name: item.name || item.product_name || 'Product',
                qty: Number(item.qty ?? item.quantity ?? 1),
                price: Number(item.price ?? item.unit_price ?? 0),
                cost_price: Number(item.cost_price ?? item.unit_cost ?? 0),
                originalPrice: item.original_price,
                discountType: item.discount_type || null,
                discountValue: Number(item.discount_value || 0),
                discountAmount: Number(item.discount_amount || 0),
                variantId: item.variant_id || null,
                variantName: item.variant_name || null
            });
        });

        return (salesRows || []).map(s => ({
            id: s.id,
            invoiceNumber: s.invoice_number || s.id,
            customerName: s.customer_name || 'Walk-in',
            phone: s.phone || s.customer_phone || '-',
            total: Number(s.total || 0),
            currency: s.currency || 'USD',
            exchangeRateToUsd: Number(s.exchange_rate_to_usd || 1),
            totalUsd: Number(s.total_usd ?? (Number(s.total || 0) * Number(s.exchange_rate_to_usd || 1))),
            discount: Number(s.discount || 0),
            method: s.method || 'Cash',
            date: s.date || (s.created_at ? new Date(s.created_at).toLocaleString() : '-'),
            zaadUsd: Number(s.zaad_usd || 0),
            zaadSlsh: Number(s.zaad_slsh || 0),
            edahabUsd: Number(s.edahab_usd || 0),
            edahabSlsh: Number(s.edahab_slsh || 0),
            items: itemsMap[s.id] || [],
            shiftType: s.shift_type || 'Daily',
            shiftEmployeeId: s.shift_employee_id || null,
            shiftEmployeeName: s.shift_employee_name || 'Staff',
            shiftOpenedAt: s.shift_opened_at || null,
            business_id: s.business_id,
            branch_id: s.branch_id,
            createdAt: s.created_at ? new Date(s.created_at).getTime() : 0
        }));
    }

    async function fetchItemsForSales(saleIds) {
        const result = [];
        for (let i = 0; i < saleIds.length; i += 100) {
            const batch = saleIds.slice(i, i + 100);
            const { data, error } = await supabaseClient
                .from('sale_items')
                .select('sale_id,product_id,name,product_name,qty,quantity,price,unit_price,cost_price,unit_cost,original_price,discount_type,discount_value,discount_amount,variant_id,variant_name')
                .in('sale_id', batch);
            if (error) throw error;
            result.push(...(data || []));
        }
        return result;
    }

    async function fetchReturnsForSales(saleIds, force = false) {
        if (!saleIds.length) {
            window.saleReturns = [];
            return [];
        }
        const returnCacheKey = scopedKey(`returns-${saleIds.length}-${saleIds[0]}-${saleIds[saleIds.length - 1]}`);
        const cachedReturns = returnCacheKey ? await cacheGet(returnCacheKey) : null;
        if (!force && Array.isArray(cachedReturns?.value) && (Date.now() - cachedReturns.savedAt) < 5 * 60 * 1000) {
            window.saleReturns = cachedReturns.value;
            return window.saleReturns;
        }
        const returnRows = [];
        for (let i = 0; i < saleIds.length; i += 100) {
            const batch = saleIds.slice(i, i + 100);
            const { data, error } = await supabaseClient
                .from('sale_returns')
                .select('id,sale_id,reason,total,total_amount,returned_at')
                .in('sale_id', batch)
                .order('returned_at', { ascending: false });
            if (error) throw error;
            returnRows.push(...(data || []));
        }

        const returnIds = returnRows.map(r => r.id);
        const itemRows = [];
        for (let i = 0; i < returnIds.length; i += 100) {
            const batch = returnIds.slice(i, i + 100);
            const { data, error } = await supabaseClient
                .from('sale_return_items')
                .select('return_id,product_id,product_name,qty,quantity,price,unit_price,variant_id,variant_name')
                .in('return_id', batch);
            if (error) throw error;
            itemRows.push(...(data || []));
        }

        const itemsMap = {};
        itemRows.forEach(item => {
            if (!itemsMap[item.return_id]) itemsMap[item.return_id] = [];
            itemsMap[item.return_id].push({
                id: String(item.product_id),
                name: item.name || item.product_name || 'Product',
                qty: Number(item.qty ?? item.quantity ?? 1),
                price: Number(item.price ?? item.unit_price ?? 0),
                variantId: item.variant_id || null,
                variantName: item.variant_name || null
            });
        });

        window.saleReturns = returnRows.map(r => ({
            id: r.id,
            saleId: r.sale_id,
            reason: r.reason,
            total: Number(r.total ?? r.total_amount ?? 0),
            returnedAt: r.returned_at,
            items: itemsMap[r.id] || []
        }));
        if (returnCacheKey) await cachePut(returnCacheKey, window.saleReturns);
        return window.saleReturns;
    }

    function mapClosedShiftRows(rows) {
        return (rows || []).map(cs => ({
            id: cs.id,
            businessId: cs.business_id,
            branchId: cs.branch_id,
            employeeId: cs.employee_id,
            employeeName: cs.employee_name || 'Staff',
            openedByName: cs.opened_by_name || cs.employee_name || 'Staff',
            closedByName: cs.closed_by_name || cs.employee_name || 'Staff',
            shiftType: cs.shift_type || 'Daily',
            salesCount: Number(cs.sales_count || 0),
            totalRevenue: Number(cs.total_revenue || 0),
            itemsSummary: cs.items_summary || {},
            date: cs.date || (cs.closed_at ? new Date(cs.closed_at).toLocaleString() : '-'),
            createdAt: cs.closed_at ? new Date(cs.closed_at).getTime() : 0
        }));
    }

    function renderCachedProductState(items) {
        imageObjectUrls.forEach(url => URL.revokeObjectURL(url));
        imageObjectUrls = [];
        window.products = (items || []).map(p => ({ ...p, image: '' }));
        renderCatalog();
        renderInventoryTable();
        if (window.renderProductCategoryControls) window.renderProductCategoryControls();
    }

    const imageLoadsInFlight = new Map();
    let productImageObserver = null;

    async function loadProductImageFor(product) {
        if (!product || product.image) return product?.image || '';
        const path = String(product.imagePath || '').trim();
        const user = window.currentUser;
        if (!path || !user?.business_id || !user?.branch_id) return '';
        if (/^(https?:\/\/|data:image\/)/i.test(path)) {
            product.image = path;
            return path;
        }

        const key = `shida:image:${user.business_id}:${user.branch_id}:${path}`;
        if (imageLoadsInFlight.has(key)) return imageLoadsInFlight.get(key);
        const task = (async () => {
            let blob = null;
            const cached = await cacheGet(key);
            if (cached?.value instanceof Blob) {
                blob = cached.value;
                cached.touchedAt = Date.now();
            } else {
                const { data, error } = await supabaseClient.storage
                    .from(window.PRODUCT_IMAGE_BUCKET)
                    .download(path);
                if (error) throw error;
                if (!(data instanceof Blob)) throw new Error('Storage returned an invalid image.');
                blob = data;
                await cachePut(key, blob);
                pruneImageCache().catch(() => {});
            }
            const objectUrl = URL.createObjectURL(blob);
            imageObjectUrls.push(objectUrl);
            product.image = objectUrl;
            document.querySelectorAll('[data-shida-lazy-image]').forEach(node => {
                if (String(node.getAttribute('data-shida-lazy-image')) !== String(product.id)) return;
                const size = node.getAttribute('data-shida-image-size') || 'card';
                const cls = size === 'inventory'
                    ? 'w-8 h-8 rounded-lg object-cover'
                    : 'w-full h-full object-cover group-hover:scale-105 transition duration-300';
                node.innerHTML = `<img src="${objectUrl}" class="${cls}" loading="lazy" alt="${window.escapeShidaHTML(product.name || 'Product')}">`;
            });
            const detail = document.getElementById('detail-prod-img');
            if (detail && String(detail.getAttribute('data-shida-product-id') || '') === String(product.id)) {
                detail.src = objectUrl;
            }
            return objectUrl;
        })().finally(() => imageLoadsInFlight.delete(key));
        imageLoadsInFlight.set(key, task);
        try { return await task; }
        catch (error) {
            console.warn('Could not load a branch product image:', path, error);
            return '';
        }
    }

    function observeLazyProductImages() {
        const targets = [...document.querySelectorAll('[data-shida-lazy-image]')];
        if (!targets.length) return;
        if (!('IntersectionObserver' in window)) {
            targets.slice(0, 12).forEach(node => {
                const product = (window.products || []).find(p => String(p.id) === String(node.getAttribute('data-shida-lazy-image')));
                if (product) loadProductImageFor(product);
            });
            return;
        }
        if (!productImageObserver) {
            productImageObserver = new IntersectionObserver(entries => {
                entries.forEach(entry => {
                    if (!entry.isIntersecting) return;
                    productImageObserver.unobserve(entry.target);
                    const product = (window.products || []).find(p => String(p.id) === String(entry.target.getAttribute('data-shida-lazy-image')));
                    if (product) loadProductImageFor(product);
                });
            }, { rootMargin: '180px 0px', threshold: 0.01 });
        }
        targets.forEach(node => {
            if (node.getAttribute('data-shida-image-observed') === '1') return;
            node.setAttribute('data-shida-image-observed', '1');
            productImageObserver.observe(node);
        });
    }

    async function hydrateProductImages() {
        // Do not download the entire catalog at once. Only cards/rows entering the
        // viewport fetch their image; downloaded bytes are kept in this device's IndexedDB.
        observeLazyProductImages();
    }

    async function pruneImageCache() {
        try {
            const keys = await cacheKeys('shida:image:');
            const records = [];
            let totalBytes = 0;
            for (const key of keys) {
                const row = await cacheGet(key);
                const blob = row?.value;
                if (blob instanceof Blob) {
                    totalBytes += blob.size;
                    records.push({ key, size: blob.size, touchedAt: row.touchedAt || row.savedAt || 0 });
                }
            }
            if (totalBytes <= IMAGE_CACHE_LIMIT) return;
            records.sort((a, b) => a.touchedAt - b.touchedAt);
            for (const record of records) {
                await cacheDelete(record.key);
                totalBytes -= record.size;
                if (totalBytes <= IMAGE_CACHE_LIMIT) break;
            }
        } catch (error) {
            console.warn('Could not prune SHIDA image cache:', error);
        }
    }

    // Compress every uploaded product photo to WebP before it enters Storage.
    async function compressProductImage(file) {
        let bitmap = null;
        try {
            bitmap = await createImageBitmap(file);
            const scale = Math.min(1, 1000 / Math.max(bitmap.width, bitmap.height));
            const width = Math.max(1, Math.round(bitmap.width * scale));
            const height = Math.max(1, Math.round(bitmap.height * scale));
            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const context = canvas.getContext('2d', { alpha: false });
            context.drawImage(bitmap, 0, 0, width, height);
            const toBlob = (type, quality) => new Promise(resolve => canvas.toBlob(resolve, type, quality));
            let blob = await toBlob('image/webp', 0.78);
            if (!blob || !blob.type.includes('webp')) {
                blob = await toBlob('image/jpeg', 0.82);
            }
            if (blob.size > 300 * 1024) blob = await toBlob(blob.type, 0.68);
            if (!blob || blob.size > 500 * 1024) {
                throw new Error('The optimized image is still larger than 500 KB. Choose a smaller photo.');
            }
            return blob;
        } catch (error) {
            throw new Error(error.message || 'Could not optimize this image on the device.');
        } finally {
            if (bitmap) bitmap.close?.();
        }
    }

    const originalCatalogRenderForLazyImages = window.renderCatalog;
    if (typeof originalCatalogRenderForLazyImages === 'function' && !originalCatalogRenderForLazyImages.__shidaLazyImages) {
        const wrappedCatalogRender = function() {
            const result = originalCatalogRenderForLazyImages.apply(this, arguments);
            requestAnimationFrame(observeLazyProductImages);
            return result;
        };
        wrappedCatalogRender.__shidaLazyImages = true;
        window.renderCatalog = wrappedCatalogRender;
    }
    const originalInventoryRenderForLazyImages = window.renderInventoryTable;
    if (typeof originalInventoryRenderForLazyImages === 'function' && !originalInventoryRenderForLazyImages.__shidaLazyImages) {
        const wrappedInventoryRender = function() {
            const result = originalInventoryRenderForLazyImages.apply(this, arguments);
            requestAnimationFrame(observeLazyProductImages);
            return result;
        };
        wrappedInventoryRender.__shidaLazyImages = true;
        window.renderInventoryTable = wrappedInventoryRender;
    }

    // The device keeps only its own branch catalog locally. A product created or changed
    // in the other branch is never included in this cache or in the current query.
    window.loadProductsFromSupabase = async function(options = {}) {
        const user = window.currentUser;
        if (!user?.business_id || !user?.branch_id) {
            window.products = [];
            renderCatalog();
            renderInventoryTable();
            return;
        }

        const key = scopedKey('products');
        const cached = await cacheGet(key);
        const cachedItems = cached?.value?.items;
        const fresh = cached && (Date.now() - cached.savedAt) < PRODUCT_CACHE_TTL;

        if (Array.isArray(cachedItems) && !options.force) {
            renderCachedProductState(cachedItems);
            await hydrateProductImages();
            if (fresh) return;
        }

        try {
            const [productResult, inventoryResult] = await Promise.all([
                supabaseClient.from('products').select('*')
                    .eq('business_id', user.business_id)
                    .eq('branch_id', user.branch_id)
                    .eq('is_active', true)
                    .order('created_at', { ascending: false })
                    .limit(1000),
                supabaseClient.from('inventory_levels').select('product_id,variant_id,quantity')
                    .eq('business_id', user.business_id)
                    .eq('branch_id', user.branch_id)
                    .limit(3000)
            ]);
            if (productResult.error) throw productResult.error;
            if (inventoryResult.error) throw inventoryResult.error;

            const productRows = productResult.data || [];
            const productIds = productRows.map(p => p.id);
            const variantRows = [];
            for (let i = 0; i < productIds.length; i += 100) {
                const batch = productIds.slice(i, i + 100);
                const { data, error } = await supabaseClient.from('product_variants').select('*')
                    .eq('business_id', user.business_id)
                    .in('product_id', batch)
                    .eq('is_active', true)
                    .order('created_at', { ascending: true });
                if (error) throw error;
                variantRows.push(...(data || []));
            }

            const inventory = new Map();
            (inventoryResult.data || []).forEach(row => {
                inventory.set(`${row.product_id}:${row.variant_id || 'simple'}`, Number(row.quantity || 0));
            });
            const variantsByProduct = {};
            variantRows.forEach(v => {
                const productKey = String(v.product_id);
                if (!variantsByProduct[productKey]) variantsByProduct[productKey] = [];
                variantsByProduct[productKey].push({
                    id: v.id,
                    variant_name: v.variant_name,
                    stock: inventory.get(`${v.product_id}:${v.id}`) || 0,
                    is_active: v.is_active === true
                });
            });

            const baseItems = productRows.map(p => {
                const variants = variantsByProduct[String(p.id)] || [];
                const regularPrice = Number(p.selling_price || 0);
                const discountType = p.discount_type || 'percentage';
                const discountValue = Number(p.discount_value || 0);
                const discountIsActive = p.discount_is_active === true;
                const branchStock = variants.length
                    ? variants.reduce((sum, v) => sum + Number(v.stock || 0), 0)
                    : (inventory.get(`${p.id}:simple`) || 0);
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
                    image: '',
                    source: p.source || 'Stock',
                    business_id: p.business_id,
                    branch_id: p.branch_id
                };
            });

            await cachePut(key, { items: baseItems });
            renderCachedProductState(baseItems);
            await hydrateProductImages();
            await pruneImageCache();
        } catch (error) {
            console.error('SHIDA branch product sync failed:', error);
            if (!Array.isArray(cachedItems)) {
                showToast('Products could not be loaded: ' + (error.message || 'Unknown error'), 'error');
            } else {
                showToast('Showing this device’s saved product cache. Refresh when the connection is available.', 'warning');
            }
        }
    };


    // The sale RPC already changes the real branch stock. Mirror that decrement on this device
    // and update IndexedDB; do not reload the full catalog after every sale.
    const originalOpenProductDetailForLazyImages = window.openProductDetailModal;
    if (typeof originalOpenProductDetailForLazyImages === 'function') {
        window.openProductDetailModal = function(id) {
            const result = originalOpenProductDetailForLazyImages.apply(this, arguments);
            const product = (window.products || []).find(p => String(p.id) === String(id));
            const detailImage = document.getElementById('detail-prod-img');
            if (detailImage) detailImage.setAttribute('data-shida-product-id', String(id));
            if (product && !product.image) loadProductImageFor(product);
            return result;
        };
    }

    window.applyLocalStockAfterSale = async function(soldItems) {
        const updates = Array.isArray(soldItems) ? soldItems : [];
        for (const item of updates) {
            const product = (window.products || []).find(p => String(p.id) === String(item.id));
            if (!product) continue;
            const qty = Math.max(0, Number(item.qty || 1));
            const variantId = item.variantId || item.variant_id || null;
            if (variantId && Array.isArray(product.variants)) {
                const variant = product.variants.find(v => String(v.id) === String(variantId));
                if (variant) variant.stock = Math.max(0, Number(variant.stock || 0) - qty);
                product.stock = product.variants.reduce((sum, v) => sum + Number(v.stock || 0), 0);
            } else {
                product.stock = Math.max(0, Number(product.stock || 0) - qty);
            }
        }

        const key = scopedKey('products');
        const cached = key ? await cacheGet(key) : null;
        if (Array.isArray(cached?.value?.items)) {
            const cachedById = new Map(cached.value.items.map(p => [String(p.id), p]));
            for (const item of updates) {
                const product = cachedById.get(String(item.id));
                if (!product) continue;
                const qty = Math.max(0, Number(item.qty || 1));
                const variantId = item.variantId || item.variant_id || null;
                if (variantId && Array.isArray(product.variants)) {
                    const variant = product.variants.find(v => String(v.id) === String(variantId));
                    if (variant) variant.stock = Math.max(0, Number(variant.stock || 0) - qty);
                    product.stock = product.variants.reduce((sum, v) => sum + Number(v.stock || 0), 0);
                } else {
                    product.stock = Math.max(0, Number(product.stock || 0) - qty);
                }
            }
            await cachePut(key, cached.value);
        }

        renderCatalog();
        renderInventoryTable();
    };

    window.loadSalesFromSupabase = async function(options = {}) {
        const user = window.currentUser;
        if (!user?.business_id || !user?.branch_id) return;
        const key = scopedKey('sales-latest-100-v2');
        window.salesDateSearchState = null;
        document.getElementById('sales-older-results-controls')?.classList.add('hidden');
        const cached = await cacheGet(key);
        const fresh = cached && (Date.now() - cached.savedAt) < HISTORY_CACHE_TTL;

        if (Array.isArray(cached?.value) && !options.force) {
            window.sales = cached.value;
            activeSalesMode = 'latest';
            currentSalesRangeKey = '';
            if (fresh) {
                await Promise.all([
                    fetchReturnsForSales(window.sales.map(s => s.id)),
                    loadDashboardTodayData()
                ]);
                window.renderSalesTable();
                renderShiftReportWidget();
                return;
            }
        }

        try {
            const { data: salesRows, error } = await supabaseClient
                .from('sales')
                .select('id,business_id,branch_id,invoice_number,customer_name,customer_phone,phone,total,discount,method,date,currency,exchange_rate_to_usd,total_usd,zaad_usd,zaad_slsh,edahab_usd,edahab_slsh,shift_type,shift_employee_id,shift_employee_name,shift_opened_at,created_at')
                .eq('business_id', user.business_id)
                .eq('branch_id', user.branch_id)
                .order('created_at', { ascending: false })
                .limit(SALES_LIMIT);
            if (error) throw error;

            const ids = (salesRows || []).map(s => s.id);
            const [items, ] = await Promise.all([
                fetchItemsForSales(ids),
                fetchReturnsForSales(ids)
            ]);
            window.sales = mapSaleRows(salesRows || [], items);
            await cachePut(key, window.sales);
            await loadDashboardTodayData();
            activeSalesMode = 'latest';
            currentSalesRangeKey = '';
            window.renderSalesTable();
            renderShiftReportWidget();
        } catch (error) {
            console.error('Latest sales history could not sync:', error);
            if (!Array.isArray(cached?.value)) {
                showToast('Sales history could not be loaded: ' + (error.message || 'Unknown error'), 'error');
            }
        }
    };

    window.fetchSaleReturnsForSaleIds = async function(ids, force = false) {
        return await fetchReturnsForSales(ids || [], force);
    };

    window.loadSaleReturnsFromSupabase = async function() {
        const ids = (window.sales || []).map(s => s.id);
        try {
            return await fetchReturnsForSales(ids);
        } catch (error) {
            console.error('Sale return records could not be loaded:', error);
            return [];
        }
    };

    window.salesDateSearchState = null;
    window.searchSalesByDateRange = async function() {
        const fromVal = document.getElementById('sales-filter-from')?.value || '';
        const toVal = document.getElementById('sales-filter-to')?.value || '';
        const note = document.getElementById('sales-cache-note');
        const controls = document.getElementById('sales-older-results-controls');
        if (!fromVal && !toVal) {
            showToast('Choose a From date or To date to search older sales.', 'warning');
            return;
        }
        if (fromVal && toVal && fromVal > toVal) {
            showToast('From date cannot be after To date.', 'error');
            return;
        }
        const tbody = document.getElementById('sales-table-body');
        if (tbody) tbody.innerHTML = '<tr><td colspan="8" class="p-4 text-center text-slate-400">Searching saved sales in the database...</td></tr>';
        if (controls) controls.classList.add('hidden');
        if (note) note.textContent = 'Searching the selected dates in Supabase. The first 100 matching sales will load; use Load More for the next page.';

        try {
            const pageSize = 100;
            const pageCacheKey = scopedKey(`sales-date-v2-${fromVal || 'any'}-${toVal || 'any'}-0`);
            const pageCache = pageCacheKey ? await cacheGet(pageCacheKey) : null;
            if (Array.isArray(pageCache?.value?.sales) && (Date.now() - pageCache.savedAt) < 5 * 60 * 1000) {
                window.sales = pageCache.value.sales;
                window.saleReturns = pageCache.value.returns || [];
                activeSalesMode = 'date';
                currentSalesRangeKey = `${currentScope()}:sales:${fromVal}:${toVal}`;
                window.salesDateSearchState = { from: fromVal, to: toVal, offset: window.sales.length, hasMore: window.sales.length === pageSize };
                window.renderSalesTable();
                if (controls) controls.classList.toggle('hidden', !window.salesDateSearchState.hasMore);
                if (note) note.textContent = `${window.sales.length.toLocaleString()} sales loaded from this device's date-search cache.`;
                return;
            }
            let query = supabaseClient.from('sales').select('id,business_id,branch_id,invoice_number,customer_name,customer_phone,phone,total,discount,method,date,currency,exchange_rate_to_usd,total_usd,zaad_usd,zaad_slsh,edahab_usd,edahab_slsh,shift_type,shift_employee_id,shift_employee_name,shift_opened_at,created_at')
                .eq('business_id', window.currentUser.business_id)
                .eq('branch_id', window.currentUser.branch_id)
                .order('created_at', { ascending: false })
                .range(0, pageSize - 1);
            const fromIso = safeDateIso(fromVal, false);
            const toDate = toVal ? new Date(`${toVal}T00:00:00`) : null;
            if (fromIso) query = query.gte('created_at', fromIso);
            if (toDate && Number.isFinite(toDate.getTime())) {
                toDate.setDate(toDate.getDate() + 1);
                query = query.lt('created_at', toDate.toISOString());
            }
            const { data: rows, error } = await query;
            if (error) throw error;
            const safeRows = rows || [];
            const ids = safeRows.map(s => s.id);
            const [items] = await Promise.all([
                fetchItemsForSales(ids),
                fetchReturnsForSales(ids, true)
            ]);
            window.sales = mapSaleRows(safeRows, items);
            const salesDateReturns = window.saleReturns || [];
            if (pageCacheKey) await cachePut(pageCacheKey, { sales: window.sales, returns: salesDateReturns });
            activeSalesMode = 'date';
            currentSalesRangeKey = `${currentScope()}:sales:${fromVal}:${toVal}`;
            window.salesDateSearchState = {
                from: fromVal, to: toVal, offset: safeRows.length,
                hasMore: safeRows.length === pageSize
            };
            window.renderSalesTable();
            if (controls) controls.classList.toggle('hidden', !window.salesDateSearchState.hasMore);
            if (note) note.textContent = `${safeRows.length.toLocaleString()} sales loaded for the selected dates. Older records remain saved in Supabase and load in groups of 100.`;
        } catch (error) {
            console.error('Sales date search failed:', error);
            if (note) note.textContent = 'Could not search sales. Check your connection and try again.';
            showToast('Sales date search failed: ' + (error.message || 'Unknown error'), 'error');
        }
    };

    window.loadMoreSalesDateResults = async function() {
        const state = window.salesDateSearchState;
        if (!state?.hasMore) return;
        const controls = document.getElementById('sales-older-results-controls');
        if (controls) controls.classList.add('hidden');
        try {
            const pageSize = 100;
            const pageCacheKey = scopedKey(`sales-date-v2-${state.from || 'any'}-${state.to || 'any'}-${state.offset}`);
            const pageCache = pageCacheKey ? await cacheGet(pageCacheKey) : null;
            if (Array.isArray(pageCache?.value?.sales) && (Date.now() - pageCache.savedAt) < 5 * 60 * 1000) {
                window.sales = [...(window.sales || []), ...pageCache.value.sales];
                window.saleReturns = [...(window.saleReturns || []), ...(pageCache.value.returns || [])];
                state.offset += pageCache.value.sales.length;
                state.hasMore = pageCache.value.sales.length === pageSize;
                window.renderSalesTable();
                if (controls) controls.classList.toggle('hidden', !state.hasMore);
                return;
            }
            const previousReturns = window.saleReturns || [];
            let query = supabaseClient.from('sales').select('*')
                .eq('business_id', window.currentUser.business_id)
                .eq('branch_id', window.currentUser.branch_id)
                .order('created_at', { ascending: false })
                .range(state.offset, state.offset + pageSize - 1);
            const fromIso = safeDateIso(state.from, false);
            const toDate = state.to ? new Date(`${state.to}T00:00:00`) : null;
            if (fromIso) query = query.gte('created_at', fromIso);
            if (toDate && Number.isFinite(toDate.getTime())) {
                toDate.setDate(toDate.getDate() + 1);
                query = query.lt('created_at', toDate.toISOString());
            }
            const { data: rows, error } = await query;
            if (error) throw error;
            const safeRows = rows || [];
            const ids = safeRows.map(s => s.id);
            const [items] = await Promise.all([
                fetchItemsForSales(ids),
                fetchReturnsForSales(ids, true)
            ]);
            const pageReturns = window.saleReturns || [];
            window.saleReturns = [...previousReturns, ...pageReturns];
            const nextPage = mapSaleRows(safeRows, items);
            if (pageCacheKey) await cachePut(pageCacheKey, { sales: nextPage, returns: pageReturns });
            window.sales = [...(window.sales || []), ...nextPage];
            state.offset += safeRows.length;
            state.hasMore = safeRows.length === pageSize;
            window.renderSalesTable();
            if (controls) controls.classList.toggle('hidden', !state.hasMore);
            const note = document.getElementById('sales-cache-note');
            if (note) note.textContent = `${window.sales.length.toLocaleString()} matching sales loaded. Load more to continue through older results.`;
        } catch (error) {
            console.error('Load more sales failed:', error);
            if (controls) controls.classList.remove('hidden');
            showToast('Could not load more sales: ' + (error.message || 'Unknown error'), 'error');
        }
    };

    window.renderSalesTable = function() {
        const tbody = document.getElementById('sales-table-body');
        if (!tbody) return;
        const sales = Array.isArray(window.sales) ? window.sales : [];
        let totalRevenue = 0;
        tbody.innerHTML = sales.map(s => {
            const returns = (window.saleReturns || []).filter(r => String(r.saleId) === String(s.id));
            const returnTotal = returns.reduce((sum, r) => sum + Number(r.total || 0), 0);
            const net = Math.max(0, Number(s.total || 0) - returnTotal);
            totalRevenue += net;
            const soldQty = (s.items || []).reduce((sum, item) => sum + Number(item.qty || 1), 0);
            const returnedQty = returns.reduce((sum, ret) => sum + (ret.items || []).reduce((n, item) => n + Number(item.qty || 1), 0), 0);
            let status = '<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-gold-500/20 text-gold-400">Completed</span>';
            const returnAgeMs = Date.now() - new Date(s.createdAt || s.created_at || 0).getTime();
            const returnLocked = !Number.isFinite(returnAgeMs) || returnAgeMs > 48*60*60*1000;
            let returnAction = s.method === 'Quotation'
                ? '<span class="text-[10px] text-slate-500 italic">N/A</span>'
                : returnLocked
                  ? '<span class="px-2.5 py-1 bg-slate-700/50 text-slate-400 rounded text-[10px]" title="Returns are locked after 48 hours"><i class="fa-solid fa-lock mr-1"></i>Locked</span>'
                  : `<button onclick="openReturnModal('${String(s.id)}')" class="px-2.5 py-1 bg-rose-500/20 text-rose-300 rounded cursor-pointer">Return</button>`;
            if (returnedQty > 0) {
                if (returnedQty >= soldQty) {
                    status = '<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/20 text-rose-400">Fully Returned</span>';
                    returnAction = '<span class="text-[10px] text-slate-500 italic">Returned</span>';
                } else {
                    status = '<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-400">Partially Returned</span>';
                }
            }
            const safeId = String(s.id).replace(/'/g, "\\'");
            const itemNames = (s.items || []).map(i => i.name).join(', ');
            return `<tr class="border-b border-white/5"><td class="p-3 font-mono">${window.escapeShidaHTML(s.invoiceNumber||safeId)}</td><td class="p-3">${s.date || '-'}</td><td class="p-3">${s.customerName || 'Walk-in'}</td><td class="p-3">${itemNames}</td><td class="p-3">${s.method || '-'}</td><td class="p-3 text-right font-bold text-gold-400">$${net.toFixed(2)}${returnTotal > 0 ? `<small class="block text-rose-400">RETURN -$${returnTotal.toFixed(2)}</small>` : ''}</td><td class="p-3 text-center">${status}</td><td class="p-3 text-center space-x-1.5"><button onclick="viewSaleReceipt('${safeId}')" class="px-2.5 py-1 bg-blue-500/20 text-blue-400 rounded-lg text-xs font-bold cursor-pointer">View</button>${returnAction}</td></tr>`;
        }).join('') || '<tr><td colspan="8" class="p-4 text-center text-slate-500">No sales found for selected dates.</td></tr>';

        const totalEl = document.getElementById('sales-table-total-rev');
        if (totalEl) totalEl.textContent = `$${totalRevenue.toFixed(2)}`;
    };

    window.resetSalesFilter = async function() {
        const from = document.getElementById('sales-filter-from');
        const to = document.getElementById('sales-filter-to');
        if (from) from.value = '';
        if (to) to.value = '';
        activeSalesMode = 'latest';
        currentSalesRangeKey = '';
        window.salesDateSearchState = null;
        document.getElementById('sales-older-results-controls')?.classList.add('hidden');
        const note = document.getElementById('sales-cache-note');
        if (note) note.textContent = 'Showing the latest 100 sales saved on this device. Use dates to search older sales in the database.';
        await window.loadSalesFromSupabase();
    };

    window.loadClosedShiftsFromSupabase = async function(options = {}) {
        const user = window.currentUser;
        if (!user?.business_id || !user?.branch_id) {
            window.closedShifts = [];
            return;
        }
        const key = scopedKey('closed-shifts-latest-30');
        window.closedShiftDateSearchState = null;
        currentClosedRangeKey = '';
        document.getElementById('closed-shifts-older-results-controls')?.classList.add('hidden');
        const cached = await cacheGet(key);
        const fresh = cached && (Date.now() - cached.savedAt) < HISTORY_CACHE_TTL;
        if (Array.isArray(cached?.value) && !options.force) {
            window.closedShifts = cached.value;
            if (fresh) {
                window.renderDashboardClosedShiftsTable();
                return;
            }
        }
        try {
            const { data, error } = await supabaseClient.from('closed_shifts')
                .select('id,business_id,branch_id,employee_id,employee_name,opened_by_name,closed_by_name,shift_type,sales_count,total_revenue,total_revenue_native,currency,exchange_rate_to_usd,items_summary,date,closed_at')
                .eq('business_id', user.business_id)
                .eq('branch_id', user.branch_id)
                .order('closed_at', { ascending: false })
                .limit(CLOSED_SHIFT_LIMIT);
            if (error) throw error;
            window.closedShifts = mapClosedShiftRows(data || []);
            await cachePut(key, window.closedShifts);
            currentClosedRangeKey = '';
            window.closedShiftDateSearchState = null;
            document.getElementById('closed-shifts-older-results-controls')?.classList.add('hidden');
            window.renderDashboardClosedShiftsTable();
        } catch (error) {
            console.error('Closed shift history sync failed:', error);
            if (!Array.isArray(cached?.value)) {
                showToast('Closed shift history could not load: ' + (error.message || 'Unknown error'), 'error');
            }
        }
    };

    window.closedShiftDateSearchState = null;
    window.searchClosedShiftsByDateRange = async function() {
        const fromVal = document.getElementById('dash-shift-from')?.value || '';
        const toVal = document.getElementById('dash-shift-to')?.value || '';
        const note = document.getElementById('closed-shift-cache-note');
        const controls = document.getElementById('closed-shifts-older-results-controls');
        if (!fromVal && !toVal) {
            showToast('Choose a From date or To date to search older closed shifts.', 'warning');
            return;
        }
        if (fromVal && toVal && fromVal > toVal) {
            showToast('From date cannot be after To date.', 'error');
            return;
        }
        if (note) note.textContent = 'Searching closed-shift history. The first 30 matching reports will load; use Load More for the next page.';
        if (controls) controls.classList.add('hidden');
        const tbody = document.getElementById('dashboard-closed-shifts-tbody');
        if (tbody) tbody.innerHTML = '<tr><td colspan="6" class="p-4 text-center text-slate-400">Searching older closed shifts...</td></tr>';

        try {
            const pageSize = 30;
            const pageCacheKey = scopedKey(`closed-date-${fromVal || 'any'}-${toVal || 'any'}-0`);
            const pageCache = pageCacheKey ? await cacheGet(pageCacheKey) : null;
            if (Array.isArray(pageCache?.value) && (Date.now() - pageCache.savedAt) < 5 * 60 * 1000) {
                window.closedShifts = pageCache.value;
                window.closedShiftDateSearchState = { from: fromVal, to: toVal, offset: window.closedShifts.length, hasMore: window.closedShifts.length === pageSize };
                currentClosedRangeKey = `${currentScope()}:closed:${fromVal}:${toVal}`;
                window.renderDashboardClosedShiftsTable();
                if (controls) controls.classList.toggle('hidden', !window.closedShiftDateSearchState.hasMore);
                if (note) note.textContent = `${window.closedShifts.length.toLocaleString()} closed shifts loaded from this device's cache.`;
                return;
            }
            let query = supabaseClient.from('closed_shifts').select('id,business_id,branch_id,employee_id,employee_name,opened_by_name,closed_by_name,shift_type,sales_count,total_revenue,total_revenue_native,currency,exchange_rate_to_usd,items_summary,date,closed_at')
                .eq('business_id', window.currentUser.business_id)
                .eq('branch_id', window.currentUser.branch_id)
                .order('closed_at', { ascending: false })
                .range(0, pageSize - 1);
            const fromIso = safeDateIso(fromVal, false);
            const toDate = toVal ? new Date(`${toVal}T00:00:00`) : null;
            if (fromIso) query = query.gte('closed_at', fromIso);
            if (toDate && Number.isFinite(toDate.getTime())) {
                toDate.setDate(toDate.getDate() + 1);
                query = query.lt('closed_at', toDate.toISOString());
            }
            const { data: rows, error } = await query;
            if (error) throw error;
            const safeRows = rows || [];
            window.closedShifts = mapClosedShiftRows(safeRows);
            if (pageCacheKey) await cachePut(pageCacheKey, window.closedShifts);
            window.closedShiftDateSearchState = {
                from: fromVal, to: toVal, offset: safeRows.length,
                hasMore: safeRows.length === pageSize
            };
            currentClosedRangeKey = `${currentScope()}:closed:${fromVal}:${toVal}`;
            window.renderDashboardClosedShiftsTable();
            if (controls) controls.classList.toggle('hidden', !window.closedShiftDateSearchState.hasMore);
            if (note) note.textContent = `${safeRows.length.toLocaleString()} closed shifts loaded. Older reports remain in Supabase and load in groups of 30.`;
        } catch (error) {
            console.error('Closed shift date search failed:', error);
            if (note) note.textContent = 'Could not search closed shifts. Check your connection and try again.';
            showToast('Closed shift search failed: ' + (error.message || 'Unknown error'), 'error');
        }
    };

    window.loadMoreClosedShiftResults = async function() {
        const state = window.closedShiftDateSearchState;
        if (!state?.hasMore) return;
        const controls = document.getElementById('closed-shifts-older-results-controls');
        if (controls) controls.classList.add('hidden');
        try {
            const pageSize = 30;
            const pageCacheKey = scopedKey(`closed-date-${state.from || 'any'}-${state.to || 'any'}-${state.offset}`);
            const pageCache = pageCacheKey ? await cacheGet(pageCacheKey) : null;
            if (Array.isArray(pageCache?.value) && (Date.now() - pageCache.savedAt) < 5 * 60 * 1000) {
                window.closedShifts = [...(window.closedShifts || []), ...pageCache.value];
                state.offset += pageCache.value.length;
                state.hasMore = pageCache.value.length === pageSize;
                window.renderDashboardClosedShiftsTable();
                if (controls) controls.classList.toggle('hidden', !state.hasMore);
                return;
            }
            let query = supabaseClient.from('closed_shifts').select('*')
                .eq('business_id', window.currentUser.business_id)
                .eq('branch_id', window.currentUser.branch_id)
                .order('closed_at', { ascending: false })
                .range(state.offset, state.offset + pageSize - 1);
            const fromIso = safeDateIso(state.from, false);
            const toDate = state.to ? new Date(`${state.to}T00:00:00`) : null;
            if (fromIso) query = query.gte('closed_at', fromIso);
            if (toDate && Number.isFinite(toDate.getTime())) {
                toDate.setDate(toDate.getDate() + 1);
                query = query.lt('closed_at', toDate.toISOString());
            }
            const { data: rows, error } = await query;
            if (error) throw error;
            const safeRows = rows || [];
            const mappedPage = mapClosedShiftRows(safeRows);
            if (pageCacheKey) await cachePut(pageCacheKey, mappedPage);
            window.closedShifts = [...(window.closedShifts || []), ...mappedPage];
            state.offset += safeRows.length;
            state.hasMore = safeRows.length === pageSize;
            window.renderDashboardClosedShiftsTable();
            if (controls) controls.classList.toggle('hidden', !state.hasMore);
            const note = document.getElementById('closed-shift-cache-note');
            if (note) note.textContent = `${window.closedShifts.length.toLocaleString()} matching closed shifts loaded. Load more to continue.`;
        } catch (error) {
            console.error('Load more closed shifts failed:', error);
            if (controls) controls.classList.remove('hidden');
            showToast('Could not load more closed shifts: ' + (error.message || 'Unknown error'), 'error');
        }
    };

    window.renderDashboardClosedShiftsTable = async function() {
        const tbody = document.getElementById('dashboard-closed-shifts-tbody');
        if (!tbody) return;
        const rows = Array.isArray(window.closedShifts) ? window.closedShifts : [];
        if (!rows.length) {
            tbody.innerHTML = '<tr><td colspan="6" class="p-4 text-center text-slate-500">No closed shifts found. Search a date range to find older reports.</td></tr>';
            return;
        }
        const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({
            '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
        }[char]));
        tbody.innerHTML = rows.map((cs, index) => {
            const employee = escape(cs.employeeName || 'Staff');
            const openedBy = escape(cs.openedByName || employee);
            const closedBy = escape(cs.closedByName || employee);
            const date = escape(cs.date || '-');
            const type = escape(cs.shiftType || 'Daily');
            const count = Number(cs.salesCount || 0);
            const revenue = Number(cs.totalRevenue || 0);
            return `<tr class="border-b border-white/5"><td class="p-3">${date}</td><td class="p-3 font-bold text-gold-400">${type}</td><td class="p-3 text-slate-300"><b>Opened:</b> ${openedBy}<small class="block text-slate-500"><b>Closed:</b> ${closedBy}</small></td><td class="p-3 text-center">${count}</td><td class="p-3 text-right font-bold text-gold-400 font-mono">$${revenue.toFixed(2)}</td><td class="p-3 text-center"><button onclick="printDashboardClosedShift(${index})" class="px-2.5 py-1 bg-gold-500/20 text-gold-400 rounded-lg text-xs cursor-pointer"><i class="fa-solid fa-print"></i> Print</button></td></tr>`;
        }).join('');
    };

    window.resetDashShiftFilter = async function() {
        const from = document.getElementById('dash-shift-from');
        const to = document.getElementById('dash-shift-to');
        if (from) from.value = '';
        if (to) to.value = '';
        currentClosedRangeKey = '';
        window.closedShiftDateSearchState = null;
        document.getElementById('closed-shifts-older-results-controls')?.classList.add('hidden');
        const note = document.getElementById('closed-shift-cache-note');
        if (note) note.textContent = 'Showing the latest 30 closed shifts saved on this device. Older reports remain in the database; search dates to retrieve them.';
        await window.loadClosedShiftsFromSupabase();
    };

    window.invalidateShidaDateHistoryCaches = async function(kind) {
        const prefix = scopedKey(kind === 'closed' ? 'closed-date-' : 'sales-date-');
        if (!prefix) return;
        const keys = await cacheKeys(prefix);
        for (const key of keys) await cacheDelete(key);
    };

    window.refreshShidaDashboardToday = async function() {
        await loadDashboardTodayData(true);
        window.renderDashboard?.();
    };

    // Update local history caches after optimistic sales are added by the POS checkout flow.
    window.saveShidaSalesDeviceCache = async function() {
        const key = scopedKey('sales-latest-100-v2');
        if (!key) return;
        if (activeSalesMode === 'date') {
            await cacheDelete(key);
            return;
        }
        const current = (window.sales || []).slice(0, SALES_LIMIT);
        await cachePut(key, current);
        await cacheDelete(scopedKey('dashboard-today'));
        await window.invalidateShidaDateHistoryCaches('sales');
    };

    // Refresh only the data used by the currently visible tab (AMG loading strategy).
    // SHIDA retains its branch-scoped IndexedDB caches, private image storage and paged history.
    window.manualRefreshData = async function() {
        if (!window.currentUser?.id || !window.currentUser?.business_id || !window.currentUser?.branch_id) {
            showToast('Please sign in with an assigned SHIDA branch first.', 'error');
            return;
        }
        const visibleTab = document.querySelector('.tab-content:not(.hidden)');
        const tabId = visibleTab?.id?.replace('tab-', '') || 'dashboard';
        showToast(`Refreshing ${tabId}...`, 'success');
        try {
            if (tabId === 'dashboard') {
                await Promise.all([
                    window.loadProductsFromSupabase({ force: true }),
                    loadDashboardTodayData(true),
                    window.loadSalesFromSupabase({ force: true })
                ]);
                await window.fetchSaleReturnsForSaleIds((window.sales || []).map(s => s.id), true);
                const from = document.getElementById('dash-shift-from')?.value || '';
                const to = document.getElementById('dash-shift-to')?.value || '';
                if (from || to) {
                    await window.invalidateShidaDateHistoryCaches('closed');
                    await window.searchClosedShiftsByDateRange();
                } else {
                    await window.loadClosedShiftsFromSupabase({ force: true });
                }
                renderDashboard();
                renderShiftReportWidget();
            } else if (tabId === 'pos' || tabId === 'inventory') {
                await Promise.all([
                    window.loadProductsFromSupabase({ force: true }),
                    window.loadProductCategories()
                ]);
                window.renderProductCategoryControls?.();
                renderCatalog();
                renderInventoryTable();
            } else if (tabId === 'sales') {
                const from = document.getElementById('sales-filter-from')?.value || '';
                const to = document.getElementById('sales-filter-to')?.value || '';
                if (from || to) {
                    await window.invalidateShidaDateHistoryCaches('sales');
                    await window.searchSalesByDateRange();
                } else {
                    await window.loadSalesFromSupabase({ force: true });
                    await window.fetchSaleReturnsForSaleIds((window.sales || []).map(s => s.id), true);
                    renderSalesTable();
                }
            } else if (tabId === 'customers') {
                await window.renderCustomersTable();
            } else if (tabId === 'debts') {
                await window.loadDebtsFromSupabase();
            } else if (tabId === 'expenses') {
                await window.loadExpensesFromSupabase();
            } else if (tabId === 'reports') {
                await Promise.all([
                    window.loadSalesFromSupabase({ force: true }),
                    window.loadExpensesFromSupabase()
                ]);
                await window.fetchSaleReturnsForSaleIds((window.sales || []).map(s => s.id), true);
                renderReports();
            } else if (tabId === 'purchases') {
                await window.loadPurchasesModule?.();
            } else if (tabId === 'superadmin') {
                await window.renderSuperAdminHub?.();
            }
            showToast(`${tabId} data refreshed.`, 'success');
            playBeep('success');
        } catch (error) {
            console.error('Current-tab refresh failed:', error);
            showToast('Refresh failed: ' + (error.message || 'Unknown error'), 'error');
            playBeep('error');
        }
    };

    // Lazy-load heavier histories only when the related tab is opened.
    // The per-user/business/branch scope prevents one branch's loaded state from masking another.
    const shidaLoadedPanels = new Set();
    const baseSwitchTabForLazyData = window.switchTab;
    if (typeof baseSwitchTabForLazyData === 'function' && !baseSwitchTabForLazyData.__shidaAmgLazyData) {
        const lazySwitchTab = async function(tabId) {
            const result = await baseSwitchTabForLazyData.apply(this, arguments);
            const user = window.currentUser;
            if (!user?.id || !user?.business_id || !user?.branch_id) return result;
            const scope = `${user.id}:${user.business_id}:${user.branch_id}`;
            const panelKey = `${scope}:${tabId}`;
            if (shidaLoadedPanels.has(panelKey)) return result;

            try {
                if (tabId === 'debts') {
                    const body = document.getElementById('debts-table-body');
                    if (body) body.innerHTML = '<tr><td colspan="7" class="p-4 text-center text-slate-400">Loading branch debts...</td></tr>';
                    await window.loadDebtsFromSupabase();
                } else if (tabId === 'expenses') {
                    const body = document.getElementById('expenses-table-body');
                    if (body) body.innerHTML = '<tr><td colspan="4" class="p-4 text-center text-slate-400">Loading branch expenses...</td></tr>';
                    await window.loadExpensesFromSupabase();
                } else if (tabId === 'reports') {
                    await Promise.all([
                        window.loadSalesFromSupabase(),
                        window.loadExpensesFromSupabase()
                    ]);
                    await window.fetchSaleReturnsForSaleIds((window.sales || []).map(s => s.id));
                    renderReports();
                } else {
                    return result;
                }
                shidaLoadedPanels.add(panelKey);
            } catch (error) {
                console.error(`Lazy ${tabId} load failed:`, error);
                showToast(`Could not load ${tabId}: ` + (error.message || 'Unknown error'), 'error');
            }
            return result;
        };
        lazySwitchTab.__shidaAmgLazyData = true;
        window.switchTab = lazySwitchTab;
    }

    // Clear tab-load state and local arrays on logout so another account never sees stale panel data.
    const baseLogoutForLazyData = window.logoutSystem;
    if (typeof baseLogoutForLazyData === 'function' && !baseLogoutForLazyData.__shidaAmgLazyData) {
        const lazyLogout = async function() {
            shidaLoadedPanels.clear();
            window.debts = [];
            window.expenses = [];
            window.closedShifts = [];
            return await baseLogoutForLazyData.apply(this, arguments);
        };
        lazyLogout.__shidaAmgLazyData = true;
        window.logoutSystem = lazyLogout;
    }

    // Save the most recent 100 sales locally after existing sale flows add a successful record.
    const originalRenderSalesTable = window.renderSalesTable;
    window.renderSalesTable = function() {
        const result = originalRenderSalesTable?.apply(this, arguments);
        if (activeSalesMode === 'latest') {
            window.saveShidaSalesDeviceCache().catch(error => console.warn('Sales cache save failed:', error));
        }
        return result;
    };

    // Expose cache status for support/debugging without sending records to any third-party service.
    window.getShidaDeviceCacheInfo = async function() {
        const scope = currentScope();
        if (!scope) return { available: false };
        const [sales, shifts, products] = await Promise.all([
            cacheGet(scopedKey('sales-latest-100-v2')),
            cacheGet(scopedKey('closed-shifts-latest-30')),
            cacheGet(scopedKey('products'))
        ]);
        return {
            available: true,
            sales_cached: Array.isArray(sales?.value) ? sales.value.length : 0,
            closed_shifts_cached: Array.isArray(shifts?.value) ? shifts.value.length : 0,
            products_cached: Array.isArray(products?.value?.items) ? products.value.items.length : 0,
            device_only: true
        };
    };

    // Prefer persistent browser storage where the browser supports it.
    if (navigator.storage?.persist) {
        navigator.storage.persist().catch(() => {});
    }
})();
