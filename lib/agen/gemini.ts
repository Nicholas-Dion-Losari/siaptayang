// Satu-satunya pintu ke Gemini. Satu panggilan = satu permintaan, tanpa pengulangan otomatis.
import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import type { FotoAlat } from "./tipe-alat";

type Permintaan<T> = {
  model: string;
  sistem: string;
  perintah: string;
  foto?: FotoAlat[];
  bentuk: z.ZodType<T>; // dipakai dua kali: diminta ke Gemini, lalu diperiksa lagi di server
  batasWaktu: number;
};

/** Sebab singkat untuk log, tanpa isi jawaban, foto, atau kunci. */
function sebab(e: unknown, kunci: string): string {
  if (e instanceof z.ZodError) return "jawaban tidak sesuai bentuk";
  if (e instanceof SyntaxError) return "jawaban bukan JSON";
  const g = e as { status?: number; body?: string; message?: string };
  let pesan = g.message ?? "tidak dikenal";
  try {
    const isi = JSON.parse(g.body ?? "");
    pesan = (Array.isArray(isi) ? isi[0] : isi).error.message;
  } catch {
    // Waktu habis atau jaringan putus tidak punya body.
  }
  return `${g.status ? `HTTP ${g.status} ` : ""}${pesan}`.replaceAll(kunci, "[kunci]").slice(0, 200);
}

export async function tanyaGemini<T>({ model, sistem, perintah, foto = [], bentuk, batasWaktu }: Permintaan<T>): Promise<T> {
  const kunci = process.env.GEMINI_API_KEY;
  if (!kunci) throw new Error("GEMINI_API_KEY belum diisi.");
  const skema: Record<string, unknown> = z.toJSONSchema(bentuk);
  delete skema.$schema;

  const mulai = Date.now();
  const catat = (hasil: string) =>
    console.log(`[gemini] ${model} ${hasil} (${((Date.now() - mulai) / 1000).toFixed(1)} detik)`);
  try {
    const balasan = await new GoogleGenAI({ apiKey: kunci }).interactions.create(
      {
        model,
        system_instruction: sistem,
        input: [{ type: "text", text: perintah }, ...foto.map((f) => ({ type: "image" as const, ...f }))],
        response_format: { type: "text", mime_type: "application/json", schema: skema },
        store: false, // percakapan tidak disimpan di server Google
      },
      { timeout: batasWaktu, maxRetries: 0 },
    );
    const data = bentuk.parse(JSON.parse(balasan.output_text ?? ""));
    catat("berhasil");
    return data;
  } catch (e) {
    catat(`gagal: ${sebab(e, kunci)}`);
    throw e;
  }
}
