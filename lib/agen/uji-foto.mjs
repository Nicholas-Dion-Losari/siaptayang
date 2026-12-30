// Membandingkan model membaca komposisi dari foto kemasan.
// Jalankan: npm run uji:foto
// Pilihan: --model=nama  --ulang=5  --jeda=10 (detik antar permintaan)
// Foto ada di luar repo: folder uji-foto di sebelah folder proyek.
import { existsSync, readFileSync } from "node:fs";
import { setTimeout as tunggu } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { GoogleGenAI } from "@google/genai";
import { MODEL_UJI_FOTO } from "./model.mjs";

const FOLDER = fileURLToPath(new URL("../../../uji-foto/", import.meta.url));
const FOTO = ["buram", "jelas"];
const BATAS_WAKTU = 45_000;
const PROMPT =
  "Salin komposisi dari kemasan ini persis seperti yang tertulis. " +
  "Tandai bagian yang tidak terbaca dengan [tidak terbaca]. Jangan menebak.";

const kunci = process.env.GEMINI_API_KEY;
if (!kunci) {
  console.log("GAGAL  GEMINI_API_KEY belum diisi di .env.local");
  process.exit(1);
}

/** SDK Gemini menaruh penjelasan asli di e.body (teks JSON), bukan di e.message. */
function sebab(e) {
  let pesan = e?.message ?? String(e);
  try {
    const isi = JSON.parse(e.body);
    pesan = (Array.isArray(isi) ? isi[0] : isi).error.message;
  } catch {
    // Timeout atau jaringan putus tidak punya e.body.
  }
  return `${e?.status ? `HTTP ${e.status}: ` : ""}${pesan}`.replaceAll(kunci, "[GEMINI_API_KEY]");
}

const { values: pilihan } = parseArgs({
  options: {
    model: { type: "string" },
    ulang: { type: "string", default: "1" },
    jeda: { type: "string", default: "0" },
  },
});
const daftarModel = pilihan.model ? [pilihan.model] : MODEL_UJI_FOTO;
const ulang = Number(pilihan.ulang);
const jeda = Number(pilihan.jeda) * 1000;

const ai = new GoogleGenAI({ apiKey: kunci });
let gagal = 0;
let terkirim = 0;

for (const nama of FOTO) {
  const berkas = [".jpg", ".jpeg"].map((akhiran) => FOLDER + nama + akhiran).find(existsSync);
  if (!berkas) {
    console.log(`GAGAL  ${nama}.jpg tidak ada di ${FOLDER}`);
    gagal++;
    continue;
  }
  const data = readFileSync(berkas).toString("base64");

  for (const model of daftarModel) {
    for (let ke = 1; ke <= ulang; ke++) {
      if (terkirim++ > 0) await tunggu(jeda);
      console.log(`\n=== ${berkas} | ${model} | percobaan ${ke}/${ulang}`);
      const mulai = Date.now();
      const lama = () => `${((Date.now() - mulai) / 1000).toFixed(1)} detik`;
      try {
        // Setiap permintaan berdiri sendiri, supaya jawaban tidak saling memengaruhi.
        const balasan = await ai.interactions.create(
          {
            model,
            input: [
              { type: "text", text: PROMPT },
              { type: "image", data, mime_type: "image/jpeg" },
            ],
            store: false,
          },
          { timeout: BATAS_WAKTU, maxRetries: 0 },
        );
        console.log(`OK (${lama()})`);
        console.log(balasan.output_text?.trim() || "(jawaban kosong)");
      } catch (e) {
        console.log(`GAGAL (${lama()}): ${sebab(e)}`);
        gagal++;
      }
    }
  }
}

process.exitCode = gagal === 0 ? 0 : 1;
