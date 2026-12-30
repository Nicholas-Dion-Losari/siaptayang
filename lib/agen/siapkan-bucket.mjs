// Membuat bucket foto privat di Supabase. Cukup sekali; aman diulang.
// Jalankan: npm run siapkan
import { createClient } from "@supabase/supabase-js";
import { BATAS_TOTAL_FOTO, BUCKET_FOTO, JENIS_FOTO } from "./penyimpanan.mjs";

const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.log("GAGAL  SUPABASE_URL atau SUPABASE_SERVICE_ROLE_KEY belum diisi di .env.local");
  process.exit(1);
}
const { storage } = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const atur = { public: false, fileSizeLimit: BATAS_TOTAL_FOTO, allowedMimeTypes: JENIS_FOTO };
const ada = !(await storage.getBucket(BUCKET_FOTO)).error;
const { error } = ada
  ? await storage.updateBucket(BUCKET_FOTO, atur)
  : await storage.createBucket(BUCKET_FOTO, atur);
const { data } = await storage.getBucket(BUCKET_FOTO);

if (error || !data || data.public) {
  console.log(`GAGAL  bucket ${BUCKET_FOTO}: ${error?.message ?? "tidak ada atau masih publik"}`);
  process.exit(1);
}
console.log(`OK     bucket ${BUCKET_FOTO} ${ada ? "sudah ada" : "dibuat"}, privat, maks ${data.file_size_limit} byte`);
