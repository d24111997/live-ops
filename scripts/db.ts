import { createClient } from '@supabase/supabase-js';

/**
 * Admin client cho script (service role).
 * Fail fast nếu thiếu env — seed không thể chạy placeholder.
 */
export function createScriptClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceRoleKey || url.includes('placeholder')) {
    throw new Error(
      'Thiếu env Supabase thật. Seed cần service role key.\n' +
        '1) Tạo Supabase project, lấy URL + anon + service role key (Settings → API).\n' +
        '2) Điền vào .env.local theo .env.example rồi chạy lại: pnpm seed',
    );
  }

  return createClient(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
