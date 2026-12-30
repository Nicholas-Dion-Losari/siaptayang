// POST /api/produk: menyimpan foto, judul, dan deskripsi. Membalas { id }.
import { z } from "zod";
import { periksaFoto } from "../_lib/foto";
import { ambilSesi, Galat, jawab, opsi, tangani } from "../_lib/http";
import { buatProduk } from "../_lib/produk";

export const OPTIONS = opsi;

const Iklan = z.object({
  judul: z.string().trim().min(1, "Judul wajib diisi.").max(200, "Judul paling panjang 200 huruf."),
  deskripsi: z.string().trim().min(1, "Deskripsi wajib diisi.").max(5000, "Deskripsi paling panjang 5000 huruf."),
});

export function POST(request: Request) {
  return tangani(async () => {
    const sesi = ambilSesi(request);
    // Tolak kiriman raksasa sebelum dibaca ke memori (4 MB foto ditambah teks dan pembungkusnya).
    if (Number(request.headers.get("content-length")) > 4_500_000) {
      throw new Galat(413, "Total ukuran foto paling besar 4 MB.");
    }
    const isi = await request.formData().catch(() => {
      throw new Galat(400, "Kiriman harus berupa FormData.");
    });
    const iklan = Iklan.safeParse({ judul: isi.get("judul") ?? "", deskripsi: isi.get("deskripsi") ?? "" });
    if (!iklan.success) throw new Galat(400, iklan.error.issues[0].message);
    const foto = await periksaFoto(isi.getAll("foto"));
    return jawab({ id: await buatProduk(sesi, iklan.data.judul, iklan.data.deskripsi, foto) }, 201);
  });
}
