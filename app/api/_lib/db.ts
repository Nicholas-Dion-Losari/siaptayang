// Klien Supabase dengan kunci service_role. Hanya boleh diimpor kode server.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let klien: SupabaseClient | undefined;

export function db(): SupabaseClient {
  if (klien) return klien;
  const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) throw new Error("Variabel Supabase belum diisi.");
  klien = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return klien;
}

/** Menjalankan kueri dan melempar galat database, supaya tidak ada yang gagal diam-diam. */
export async function hasil<T>(
  kueri: PromiseLike<{ data: T; error: { message: string; code?: string } | null }>,
): Promise<T> {
  const { data, error } = await kueri;
  if (error) throw Object.assign(new Error(`Database: ${error.code} ${error.message}`), { code: error.code });
  return data;
}
