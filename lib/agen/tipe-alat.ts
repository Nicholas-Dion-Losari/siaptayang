// Bentuk sebuah tool agen. Tool hanya membaca bahan dan mengembalikan hasil;
// yang menulis ke database adalah app/api/_lib/periksa.ts.
import type { Kemasan, Produk } from "../../mobile/lib/tipe";

// Sama dengan daftar di "check" tabel langkah (schema.sql).
export type NamaAlat =
  | "baca_kemasan" | "cek_label" | "cari_aturan" | "cek_iklan" | "tanya_penjual" | "simpan_draf" | "ajukan_tayang";

export type FotoAlat = { data: string; mime_type: string }; // data dalam base64

export type BahanAlat = { produk: Produk; ambilFoto: () => Promise<FotoAlat[]> };

export type HasilAlat = {
  ringkasan: string; // dicatat di langkah, dibaca penjual
  langkah: "berhasil" | "gagal" | "menunggu";
  status: "diperiksa" | "perlu_jawaban" | "siap_ditinjau" | "gagal"; // status produk sesudahnya
  kemasan?: Kemasan; // tool berikutnya menambah isian di sini: temuan, pertanyaan, draf
  ragu?: (keyof Kemasan)[]; // internal agen, tidak dikirim ke aplikasi
};

export type Alat = {
  nama: NamaAlat;
  perlu: (produk: Produk) => boolean;
  jalankan: (bahan: BahanAlat) => Promise<HasilAlat>;
};
