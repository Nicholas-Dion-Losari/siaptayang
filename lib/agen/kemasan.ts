// Bentuk kemasan kosong dan aturan merapikannya sebelum disimpan.
import type { Kemasan } from "../../mobile/lib/tipe";

const DAFTAR_IZIN = ["MD", "ML", "P-IRT"];

export const KEMASAN_KOSONG: Kemasan = {
  nama_produk: null, daftar_bahan: null, berat_bersih: null, produsen: null, halal: null,
  produksi: null, kedaluwarsa: null, izin_edar: null, asal_bahan: null, dikonfirmasi_penjual: false,
};

/** Panggil sebelum menyimpan kemasan: izin tanpa nomor, atau "Belum ada", disimpan sebagai null. */
export function rapikanKemasan(kemasan: Kemasan): Kemasan {
  const jenis = kemasan.izin_edar?.jenis?.trim() ?? "";
  const nomor = kemasan.izin_edar?.nomor?.trim() ?? "";
  return { ...kemasan, izin_edar: DAFTAR_IZIN.includes(jenis) && nomor ? { jenis, nomor } : null };
}
