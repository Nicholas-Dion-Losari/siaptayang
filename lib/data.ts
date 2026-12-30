// Satu-satunya tempat layar mengambil dan mengirim data.
// NEXT_PUBLIC_DATA_CONTOH=1 di .env.local -> pakai contoh-hasil.json.
// Hapus baris itu setelah backend siap -> semua fungsi memanggil /api.
import contoh from "./contoh-hasil.json";

export type StatusProduk =
  | "baru" | "diperiksa" | "perlu_jawaban" | "siap_ditinjau" | "tayang" | "dibatalkan";

export type Temuan = {
  id: string;
  aturan_no: number;
  lokasi: "judul" | "deskripsi" | "kemasan";
  kutipan: string | null;
  pembanding: string | null;
  alasan: string;
  status: "berisiko" | "perlu_dicek";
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
  draf: { versi: number; judul: string; deskripsi: string; sisa_temuan: string[] } | null;
  keputusan: { pilihan: "setuju" | "batal"; versi_draf: number; waktu: string } | null;
  langkah: { urutan: number; tool: string; ringkasan: string; status: "berhasil" | "gagal" | "menunggu" }[];
};

const PAKAI_CONTOH = process.env.NEXT_PUBLIC_DATA_CONTOH === "1";
const simpanan = structuredClone(contoh.produk) as unknown as Produk[];

async function minta<T>(alamat: string, metode = "GET", isi?: unknown): Promise<T> {
  const berkas = isi instanceof FormData;
  const balasan = await fetch(alamat, {
    method: metode,
    headers: isi && !berkas ? { "Content-Type": "application/json" } : undefined,
    body: berkas ? isi : isi ? JSON.stringify(isi) : undefined,
  });
  if (!balasan.ok) throw new Error(`Permintaan gagal (${balasan.status})`);
  return balasan.json();
}

function cari(id: string): Produk {
  const produk = simpanan.find((p) => p.id === id);
  if (!produk) throw new Error("Produk tidak ditemukan");
  return produk;
}

export async function ambilProduk(id: string): Promise<Produk> {
  return PAKAI_CONTOH ? structuredClone(cari(id)) : minta(`/api/produk/${id}`);
}

/** isi: foto (boleh lebih dari satu), judul, deskripsi */
export async function unggahProduk(isi: FormData): Promise<{ id: string }> {
  return PAKAI_CONTOH ? { id: "demo-1" } : minta("/api/produk", "POST", isi);
}

export async function koreksiKemasan(id: string, kemasan: Kemasan): Promise<Produk> {
  if (!PAKAI_CONTOH) return minta(`/api/produk/${id}/kemasan`, "PATCH", kemasan);
  cari(id).kemasan = { ...kemasan, dikonfirmasi_penjual: true };
  return ambilProduk(id);
}

export async function jalankanAgen(id: string): Promise<Produk> {
  return PAKAI_CONTOH ? ambilProduk(id) : minta(`/api/produk/${id}/periksa`, "POST");
}

export async function kirimJawaban(id: string, pertanyaanId: string, jawaban: string): Promise<Produk> {
  if (!PAKAI_CONTOH) return minta(`/api/produk/${id}/jawaban`, "POST", { pertanyaan_id: pertanyaanId, jawaban });
  const p = cari(id).pertanyaan.find((q) => q.id === pertanyaanId);
  if (p) p.jawaban = jawaban;
  return ambilProduk(id);
}

export async function ubahDraf(id: string, judul: string, deskripsi: string): Promise<Produk> {
  if (!PAKAI_CONTOH) return minta(`/api/produk/${id}/draf`, "PATCH", { judul, deskripsi });
  const produk = cari(id);
  if (produk.draf) produk.draf = { ...produk.draf, versi: produk.draf.versi + 1, judul, deskripsi };
  return ambilProduk(id);
}

export async function kirimKeputusan(id: string, pilihan: "setuju" | "batal", versiDraf: number): Promise<Produk> {
  if (!PAKAI_CONTOH) return minta(`/api/produk/${id}/keputusan`, "POST", { pilihan, versi_draf: versiDraf });
  const produk = cari(id);
  if (pilihan === "setuju" && keteranganKurang(produk.kemasan).length > 0) throw new Error("Keterangan wajib di label belum lengkap");
  produk.status = pilihan === "setuju" ? "tayang" : "dibatalkan";
  produk.keputusan = { pilihan, versi_draf: versiDraf, waktu: new Date().toISOString() };
  return ambilProduk(id);
}

export async function ambilToko(): Promise<Produk[]> {
  return PAKAI_CONTOH ? structuredClone(simpanan.filter((p) => p.status === "tayang")) : minta("/api/toko");
}

/** Keterangan yang selalu wajib tetapi belum ada. Tombol Setujui mati selama daftar ini berisi. */
export function keteranganKurang(k: Kemasan): string[] {
  const wajib: [keyof Kemasan, string][] = [
    ["nama_produk", "Nama produk"], ["daftar_bahan", "Daftar bahan"], ["berat_bersih", "Berat bersih"],
    ["produsen", "Nama dan alamat produsen atau pengimpor"], ["produksi", "Tanggal dan kode produksi"],
    ["kedaluwarsa", "Kedaluwarsa"], ["izin_edar", "Nomor izin edar"],
  ];
  return wajib.filter(([kunci]) => { const v = k[kunci]; return !v || (Array.isArray(v) && v.length === 0); }).map(([, nama]) => nama);
}
