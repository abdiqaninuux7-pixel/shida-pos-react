// Supabase project used by SHIDA POS.
// Values in .env (VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY) take priority;
// these defaults are the same public values the original HTML file used.
// The publishable key is safe in the browser only while Row Level Security is enabled.
export const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL || 'https://wunbmdmqfjcjdgtqdony.supabase.co';
export const SUPABASE_PUBLISHABLE_KEY =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_GVhxlkQDpilTOQEzExMNrQ_en8zIJ0K';
