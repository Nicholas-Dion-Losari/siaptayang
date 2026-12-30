// Semua istilah teknis diterjemahkan ke kata sehari-hari di sini.
import ringkas from "./aturan-ringkas.json";
import type { Produk, StatusProduk, Temuan } from "./tipe";

export const cariAturan = (no: number) => ringkas.aturan.find((a) => a.no === no);

export const STATUS: Record<StatusProduk, { teks: string; jenis: "aman" | "perhatian" | "biasa" }> = {
  baru: { teks: "Belum selesai diperiksa", jenis: "biasa" },
  diperiksa: { teks: "Belum selesai diperiksa", jenis: "biasa" },
  perlu_jawaban: { teks: "Butuh jawaban Anda", jenis: "perhatian" },
  siap_ditinjau: { teks: "Siap dicek", jenis: "aman" },
  tayang: { teks: "Sudah tayang", jenis: "aman" },
  dibatalkan: { teks: "Dibatalkan", jenis: "biasa" },
  gagal: { teks: "Perlu dicoba lagi", jenis: "perhatian" },
};

/** Satu kalimat sederhana per aturan. Pasal lengkapnya ada di "Lihat aturannya". */
const PENJELASAN: Record<number, string> = {
  1: "Makanan tidak boleh disebut bisa mencegah atau menyembuhkan penyakit.",
  2: "Iklan tidak boleh menakut-nakuti pembeli.",
  3: "“Tanpa tambahan gula” hanya boleh ditulis kalau syaratnya terpenuhi, dan tidak untuk produk berizin P-IRT.",
  4: "Iklan makanan tidak boleh menjanjikan badan jadi sehat atau bertenaga.",
  5: "Kata “aman” atau “tanpa efek samping” harus disertai penjelasan lengkap.",
  6: "Kata seperti “paling” atau “terenak” butuh bukti, misalnya sertifikat.",
  7: "Kata seperti “satu-satunya” atau “hanya” butuh data yang bisa dibuktikan.",
  8: "Cerita pembeli soal khasiat tidak boleh dipakai kalau khasiatnya belum disetujui.",
  9: "Iklan tidak boleh memakai ucapan yang seolah dari dokter, tokoh agama, atau pejabat.",
  10: "Iklan tidak boleh menjelekkan makanan lain.",
};

/** Aturan 11 dan 12 bergantung pada produknya, jadi memakai alasan dari pemeriksaan. */
export const penjelasan = (t: Temuan) => PENJELASAN[t.aturan_no] ?? t.alasan;

const TINDAKAN: Record<Temuan["tindakan"], string> = {
  hapus: "Perlu dihapus",
  minta_bukti: "Butuh bukti",
  lengkapi: "Perlu dilengkapi di label",
  cocokkan: "Perlu disamakan dengan kemasan",
};

/** Temuan yang tidak ada di sisa_temuan sudah dibereskan di versi baru. */
export const sudahRapi = (p: Produk, t: Temuan) => p.draf !== null && !p.draf.sisa_temuan.includes(t.id);
export const keadaanTemuan = (p: Produk, t: Temuan) => (sudahRapi(p, t) ? "Sudah dirapikan" : TINDAKAN[t.tindakan]);

const ALAT: Record<string, string> = {
  baca_kemasan: "Membaca foto kemasan",
  cek_label: "Mengecek kelengkapan label",
  cek_iklan: "Mencocokkan iklan dengan aturan",
  cari_aturan: "Mencari aturan BPOM",
  tanya_penjual: "Menyiapkan pertanyaan untuk Anda",
  simpan_draf: "Menulis versi baru",
  ajukan_tayang: "Meminta persetujuan Anda",
};
export const namaAlat = (tool: string) => ALAT[tool] ?? tool.replaceAll("_", " ");

export const IZIN: Record<string, { nama: string; arti: string; awalan?: string }> = {
  "P-IRT": { nama: "P-IRT", arti: "Makanan buatan rumahan", awalan: "P-IRT No." },
  MD: { nama: "BPOM MD", arti: "Buatan Indonesia", awalan: "BPOM RI MD" },
  ML: { nama: "BPOM ML", arti: "Barang impor", awalan: "BPOM RI ML" },
  "Belum ada": { nama: "Belum ada izin", arti: "Tidak ada nomor izin di kemasan" },
};
