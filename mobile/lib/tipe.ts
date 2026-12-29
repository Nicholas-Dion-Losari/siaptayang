// Kesepakatan data aplikasi dan server. Ubah hanya jika bertiga setuju.
// Di server: import type { Produk } from "@/mobile/lib/tipe";

export type StatusProduk =
  | "baru" | "diperiksa" | "perlu_jawaban" | "siap_ditinjau" | "tayang" | "dibatalkan" | "gagal";

export type Temuan = {
  id: string;
  aturan_no: number;
  lokasi: "judul" | "deskripsi" | "kemasan";
  kutipan: string | null;
  pembanding: string | null;
  alasan: string;
  status: "berisiko" | "perlu_dicek";
  tindakan: "hapus" | "minta_bukti" | "lengkapi" | "cocokkan";
  saran: string;
  diperiksa_oleh: string;
};

export type Pertanyaan = {
  id: string;
  teks: string;
  jenis: "foto" | "pilihan";
  pilihan?: string[];
  jawaban: string | null;
};

export type Kemasan = {
  nama_produk: string | null;
  daftar_bahan: string[] | null;
  berat_bersih: string | null;
  produsen: string | null;
  halal: string | null;
  produksi: string | null;
  kedaluwarsa: string | null;
  izin_edar: { jenis: string; nomor: string } | null;
  asal_bahan: string | null;
  dikonfirmasi_penjual: boolean;
};

export type Produk = {
  id: string;
  status: StatusProduk;
  putaran: number;
  foto: string[];
  iklan: { judul: string; deskripsi: string };
  kemasan: Kemasan;
  pertanyaan: Pertanyaan[];
  temuan: Temuan[];
  /** kata_baru: kata di draf yang tidak ada di iklan lama, kemasan, atau jawaban penjual */
  draf: { versi: number; judul: string; deskripsi: string; sisa_temuan: string[]; kata_baru: string[] } | null;
  keputusan: { pilihan: "setuju" | "batal"; versi_draf: number; waktu: string } | null;
  langkah: { urutan: number; tool: string; ringkasan: string; status: "berhasil" | "gagal" | "menunggu" }[];
};
