// Cek apakah kunci Gemini dan Supabase di .env.local benar-benar bisa dipakai.
// Jalankan: npm run cek
// Skrip ini tidak pernah mencetak isi kunci.
import { GoogleGenAI } from "@google/genai";
import { createClient } from "@supabase/supabase-js";
import { BATAS_WAKTU_MODEL, MODEL_GEMINI } from "./model.mjs";

const BATAS_WAKTU = 30_000;

/** Buang isi variabel rahasia dari pesan error sebelum dicetak. */
function samarkan(pesan) {
  let hasil = String(pesan);
  for (const nama of ["GEMINI_API_KEY", "SUPABASE_SERVICE_ROLE_KEY", "SUPABASE_URL"]) {
    const isi = process.env[nama];
    if (isi) hasil = hasil.replaceAll(isi, `[${nama}]`);
  }
  return hasil.slice(0, 300);
}

/** SDK Gemini menaruh penjelasan asli di e.body (teks JSON), bukan di e.message. */
function pesanError(e) {
  try {
    const isi = JSON.parse(e.body);
    return (Array.isArray(isi) ? isi[0] : isi).error.message;
  } catch {
    if (e?.message === "fetch failed") return "server tidak bisa dihubungi. Periksa SUPABASE_URL dan internet.";
    return e?.message ?? e;
  }
}

async function cek(judul, variabel, coba) {
  const kosong = variabel.filter((nama) => !process.env[nama]);
  if (kosong.length > 0) {
    console.log(`GAGAL  ${judul}: ${kosong.join(", ")} belum diisi di .env.local`);
    return false;
  }
  const mulai = Date.now();
  const lama = () => `(${((Date.now() - mulai) / 1000).toFixed(1)} detik)`;
  try {
    const hasil = await coba();
    console.log(`OK     ${judul}: ${hasil} ${lama()}`);
    return true;
  } catch (e) {
    console.log(`GAGAL  ${judul}: ${samarkan(pesanError(e))} ${lama()}`);
    return false;
  }
}

// Setiap model diuji sendiri, supaya kelihatan mana yang sedang bermasalah.
const gemini = [];
for (const model of MODEL_GEMINI) {
  gemini.push(await cek(`Gemini ${model}`, ["GEMINI_API_KEY"], async () => {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    // store: false = percakapan tidak disimpan di server Google.
    // maxRetries: 0 = satu percobaan saja. Bawaan SDK mengulang sampai 4 kali.
    const balasan = await ai.interactions.create(
      { model, input: "Balas dengan satu kata saja: siap", store: false },
      { timeout: BATAS_WAKTU_MODEL, maxRetries: 0 },
    );
    return `menjawab "${balasan.output_text?.trim()}"`;
  }));
}

const supabase = await cek("Supabase", ["SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY"], async () => {
  const klien = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (alamat, opsi) => fetch(alamat, { ...opsi, signal: AbortSignal.timeout(BATAS_WAKTU) }) },
  });
  // Daftar pengguna hanya boleh dibaca kunci service_role. Kunci anon akan ditolak di sini.
  const { error } = await klien.auth.admin.listUsers({ page: 1, perPage: 1 });
  if (error) throw error;
  return "tersambung dengan kunci service_role";
});

process.exitCode = gemini.every(Boolean) && supabase ? 0 : 1;
