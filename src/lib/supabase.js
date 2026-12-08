// Single Supabase client for the whole app.
import { createClient } from '@supabase/supabase-js';
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from '../config/supabase';

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
});

// Throw the Supabase error (if any) and return data. Keeps call sites short.
export function must({ data, error }) {
  if (error) throw error;
  return data;
}

// RPCs in this project return { success, message, ... }.
export async function rpc(name, params) {
  const data = must(await supabase.rpc(name, params));
  if (data && typeof data === 'object' && data.success === false) {
    throw new Error(data.message || `${name} was not confirmed by the database.`);
  }
  return data;
}

export const PRODUCT_IMAGE_BUCKET = 'product-images';
