/* SHIDA legacy runtime: shida-image-upload-optimization (original line 8143). */
(function () {
    const previousUploader = window.uploadProductImageToStorage;
    window.uploadProductImageToStorage = async function(file, productId, businessId, branchId) {
        if (!file || !String(file.type || '').startsWith('image/')) {
            throw new Error('Choose a valid product image.');
        }
        if (file.size > 5 * 1024 * 1024) throw new Error('Choose an image smaller than 5 MB before compression.');
        if (!businessId || !branchId) throw new Error('Business or branch context is missing.');
        let uploadBlob = file;
        let extension = String(file.type).includes('webp') ? 'webp' : (String(file.type).includes('png') ? 'png' : 'jpg');
        let contentType = file.type;

        if (typeof createImageBitmap === 'function') {
            uploadBlob = await compressProductImageForUpload(file);
            contentType = uploadBlob.type || 'image/webp';
            extension = contentType.includes('webp') ? 'webp' : 'jpg';
        }
        if (uploadBlob.size > 250 * 1024) {
            throw new Error('The optimized product image must be 250 KB or smaller.');
        }

        const objectPath = `${businessId}/${branchId}/${productId}/${Date.now()}-${Math.random().toString(36).slice(2, 9)}.${extension}`;
        const { error } = await supabaseClient.storage.from(window.PRODUCT_IMAGE_BUCKET).upload(objectPath, uploadBlob, {
            cacheControl: '86400',
            contentType,
            upsert: false
        });
        if (error) throw error;
        return objectPath;
    };

    async function compressProductImageForUpload(file) {
        const bitmap = await createImageBitmap(file);
        try {
            const scale = Math.min(1, 1000 / Math.max(bitmap.width, bitmap.height));
            const canvas = document.createElement('canvas');
            canvas.width = Math.max(1, Math.round(bitmap.width * scale));
            canvas.height = Math.max(1, Math.round(bitmap.height * scale));
            const context = canvas.getContext('2d', { alpha: false });
            context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
            const toBlob = (type, quality) => new Promise(resolve => canvas.toBlob(resolve, type, quality));
            let blob = await toBlob('image/webp', 0.72);
            if (!blob || !blob.type.includes('webp')) blob = await toBlob('image/jpeg', 0.78);
            if (blob && blob.size > 180 * 1024) blob = await toBlob(blob.type, 0.62);
            if (!blob || blob.size > 250 * 1024) throw new Error('Image could not be reduced below 250 KB. Choose a smaller picture or crop it.');
            return blob;
        } finally {
            bitmap.close?.();
        }
    }
})();
