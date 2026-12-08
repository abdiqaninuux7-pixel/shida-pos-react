// Product image upload/remove (private bucket), ported from legacy 12-image-upload-optimization.js.
import { supabase, PRODUCT_IMAGE_BUCKET } from './supabase';

async function compress(file) {
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 1000 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    canvas.getContext('2d', { alpha: false }).drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const toBlob = (type, q) => new Promise((r) => canvas.toBlob(r, type, q));
    let blob = await toBlob('image/webp', 0.72);
    if (!blob || !blob.type.includes('webp')) blob = await toBlob('image/jpeg', 0.78);
    if (blob && blob.size > 180 * 1024) blob = await toBlob(blob.type, 0.62);
    if (!blob || blob.size > 250 * 1024) throw new Error('Image could not be reduced below 250 KB. Choose a smaller picture or crop it.');
    return blob;
  } finally { bitmap.close?.(); }
}

export async function uploadProductImage(file, productId, businessId, branchId) {
  if (!file || !String(file.type || '').startsWith('image/')) throw new Error('Choose a valid product image.');
  if (file.size > 5 * 1024 * 1024) throw new Error('Choose an image smaller than 5 MB before compression.');
  if (!businessId || !branchId) throw new Error('Business or branch context is missing.');
  let blob = file; let type = file.type;
  if (typeof createImageBitmap === 'function') { blob = await compress(file); type = blob.type || 'image/webp'; }
  if (blob.size > 250 * 1024) throw new Error('The optimized product image must be 250 KB or smaller.');
  const ext = type.includes('webp') ? 'webp' : type.includes('png') ? 'png' : 'jpg';
  const path = `${businessId}/${branchId}/${productId}/${Date.now()}-${Math.random().toString(36).slice(2, 9)}.${ext}`;
  const { error } = await supabase.storage.from(PRODUCT_IMAGE_BUCKET).upload(path, blob, { cacheControl: '86400', contentType: type, upsert: false });
  if (error) throw error;
  return path;
}

export async function removeProductImage(path) {
  const v = String(path || '').trim();
  if (!v || /^(https?:\/\/|data:image\/)/i.test(v)) return;
  const { error } = await supabase.storage.from(PRODUCT_IMAGE_BUCKET).remove([v]);
  if (error) throw error;
}
