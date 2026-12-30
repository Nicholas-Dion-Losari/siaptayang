// Aturan penyimpanan foto, dipakai server dan skrip pembuat bucket.
export const BUCKET_FOTO = "foto-produk"; // privat: hanya bisa dibuka lewat tautan sementara
export const MAKS_FOTO = 5; // sama dengan mobile/lib/foto.ts
export const BATAS_TOTAL_FOTO = 4_000_000; // byte untuk satu kiriman, sama dengan mobile/lib/foto.ts
export const UMUR_TAUTAN_DETIK = 3600; // tautan foto berlaku 1 jam
export const JENIS_FOTO = ["image/jpeg", "image/png", "image/webp"];
