// Satu-satunya tempat nama model Gemini ditulis.
// Urutan di sini = urutan dicoba: model pertama dulu, lalu cadangan.
// Urutan ini sementara. Urutan akhir ditentukan setelah uji foto.
export const MODEL_GEMINI = ["gemini-3.5-flash-lite", "gemini-3.8-flash"];

// Batas waktu satu percobaan. Dua model = paling lama 50 detik.
export const BATAS_WAKTU_MODEL = 25_000;

// Hanya untuk dibandingkan di uji-foto.mjs, tidak dipakai agen.
export const MODEL_UJI_FOTO = ["gemini-3.8-flash", "gemini-3.6-flash", "gemini-3.5-flash-lite"];
