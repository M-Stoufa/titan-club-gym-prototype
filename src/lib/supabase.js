import { createClient } from '@supabase/supabase-js';

const url = import.meta.env?.VITE_SUPABASE_URL?.trim();
const publishableKey = import.meta.env?.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();

export const supabaseConfigured = Boolean(
  url &&
  publishableKey &&
  /^https:\/\//.test(url) &&
  publishableKey !== 'sb_publishable_YOUR_PUBLIC_KEY',
);

export const supabase = supabaseConfigured
  ? createClient(url, publishableKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      realtime: { params: { eventsPerSecond: 2 } },
    })
  : null;
