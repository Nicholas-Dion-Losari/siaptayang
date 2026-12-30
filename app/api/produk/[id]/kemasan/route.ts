// PATCH /api/produk/:id/kemasan: penjual mengoreksi isi kemasan dan menyatakannya benar.
import { z } from "zod";
import { ambilSesi, Galat, jawab, opsi, tangani } from "../../../_lib/http";
import { bacaProduk, simpanKemasan } from "../../../_lib/produk";

export const OPTIONS = opsi;

const teks = z.string().trim().max(2000);
const isian = teks.nullable().transform((t) => t || null); // kosong = tidak ada

// Semua isian wajib dikirim, supaya isian yang lupa dikirim tidak diam-diam terhapus.
// dikonfirmasi_penjual tidak dibaca dari kiriman: menyimpan berarti mengonfirmasi.
const Kiriman = z.object({
  nama_produk: isian,
  daftar_bahan: z.array(teks).max(200).nullable().transform((d) => {
    const bahan = d?.filter(Boolean) ?? [];
    return bahan.length ? bahan : null;
  }),
  berat_bersih: isian,
  produsen: isian,
  halal: isian,
  produksi: isian,
  kedaluwarsa: isian,
  izin_edar: z.object({ jenis: z.enum(["MD", "ML", "P-IRT", "Belum ada"]), nomor: teks }).nullable(),
  asal_bahan: isian,
});

export function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return tangani(async () => {
    const sesi = ambilSesi(request);
    const { id } = await params;
    const kiriman = Kiriman.safeParse(await request.json().catch(() => null));
    if (!kiriman.success) {
      const isianSalah = kiriman.error.issues[0].path.join(".");
      throw new Galat(400, `Isi kemasan tidak sesuai${isianSalah ? `: ${isianSalah}` : ""}.`);
    }
    await simpanKemasan(sesi, id, { ...kiriman.data, dikonfirmasi_penjual: true });
    return jawab(await bacaProduk(sesi, id));
  });
}
