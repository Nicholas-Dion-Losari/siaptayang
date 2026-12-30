// POST /api/produk/:id/periksa: menjalankan satu langkah agen, lalu mengirim Produk terbaru.
import { ambilSesi, Galat, jawab, opsi, tangani } from "../../../_lib/http";
import { periksa } from "../../../_lib/periksa";

export const maxDuration = 60; // Gemini paling lama 49 detik, sisanya untuk database
export const OPTIONS = opsi;

export function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return tangani(async () => {
    const sesi = ambilSesi(request);
    const { id } = await params;
    const produk = await periksa(sesi, id);
    if (!produk) throw new Galat(404, "Produk tidak ditemukan.");
    return jawab(produk);
  });
}
