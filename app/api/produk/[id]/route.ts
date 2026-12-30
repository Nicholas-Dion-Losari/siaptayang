// GET /api/produk/:id: mengirim satu Produk lengkap milik pengunjung ini.
import { ambilSesi, Galat, jawab, opsi, tangani } from "../../_lib/http";
import { bacaProduk, ID_CONTOH, salinContoh } from "../../_lib/produk";

export const OPTIONS = opsi;

export function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return tangani(async () => {
    const sesi = ambilSesi(request);
    const { id } = await params;
    let produk = await bacaProduk(sesi, id);
    // Tombol "Coba contoh" di aplikasi membuka demo-1.
    if (!produk && id === ID_CONTOH) {
      await salinContoh(sesi);
      produk = await bacaProduk(sesi, id);
    }
    if (!produk) throw new Galat(404, "Produk tidak ditemukan.");
    return jawab(produk);
  });
}
