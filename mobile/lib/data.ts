// Satu-satunya tempat layar mengambil dan mengirim data.
// EXPO_PUBLIC_DATA_CONTOH=1 di mobile/.env -> pakai contoh-hasil.json.
// Hapus baris itu setelah backend siap, lalu isi EXPO_PUBLIC_API dengan alamat server.
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";
import contoh from "./contoh-hasil.json";
import type { Kemasan, Produk } from "./tipe";

export type * from "./tipe";

export type FotoLokal = { uri: string; nama: string; tipe: string };

const PAKAI_CONTOH = process.env.EXPO_PUBLIC_DATA_CONTOH === "1";
const API = process.env.EXPO_PUBLIC_API ?? "";
const salin = <T,>(isi: T): T => JSON.parse(JSON.stringify(isi));
const simpanan = salin(contoh.produk) as unknown as Produk[];

/** ID acak yang dibuat sekali per HP. Pengganti cookie, dikirim di setiap permintaan. */
async function idPengguna(): Promise<string> {
  const lama = await AsyncStorage.getItem("id_pengguna");
  if (lama) return lama;
  const baru = Array.from({ length: 32 }, () => Math.floor(Math.random() * 16).toString(16)).join("");
  await AsyncStorage.setItem("id_pengguna", baru);
  return baru;
}

async function minta<T>(alamat: string, metode = "GET", isi?: unknown): Promise<T> {
  const berkas = isi instanceof FormData;
  const balasan = await fetch(API + alamat, {
    method: metode,
    headers: {
      "X-ID-Pengguna": await idPengguna(),
      ...(isi && !berkas ? { "Content-Type": "application/json" } : {}),
    },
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
  return PAKAI_CONTOH ? salin(cari(id)) : minta(`/api/produk/${id}`);
}

export async function unggahProduk(foto: FotoLokal[], judul: string, deskripsi: string): Promise<{ id: string }> {
  if (PAKAI_CONTOH) return { id: "demo-1" };
  const isi = new FormData();
  isi.append("judul", judul);
  isi.append("deskripsi", deskripsi);
  for (const f of foto) {
    if (Platform.OS === "web") isi.append("foto", await (await fetch(f.uri)).blob(), f.nama);
    else isi.append("foto", { uri: f.uri, name: f.nama, type: f.tipe } as unknown as Blob);
  }
  return minta("/api/produk", "POST", isi);
}

export async function koreksiKemasan(id: string, kemasan: Kemasan): Promise<Produk> {
  if (!PAKAI_CONTOH) return minta(`/api/produk/${id}/kemasan`, "PATCH", kemasan);
  cari(id).kemasan = { ...kemasan, dikonfirmasi_penjual: true };
  return ambilProduk(id);
}

/** Satu panggilan menjalankan satu langkah agen. */
export async function jalankanAgen(id: string): Promise<Produk> {
  if (!PAKAI_CONTOH) return minta(`/api/produk/${id}/periksa`, "POST");
  // Tiruan sederhana untuk demo-4: gagal -> diperiksa -> siap_ditinjau.
  const produk = cari(id);
  const tambah = (tool: string, ringkasan: string) =>
    produk.langkah.push({ urutan: produk.langkah.length + 1, tool, ringkasan, status: "berhasil" });
  if (produk.status === "gagal" || produk.status === "baru") {
    produk.status = "diperiksa";
    tambah("cek_iklan", "Mencoba lagi, tidak ada temuan");
  } else if (produk.status === "diperiksa") {
    produk.status = "siap_ditinjau";
    produk.draf ??= { versi: 1, ...produk.iklan, sisa_temuan: [], kata_baru: [] };
    tambah("simpan_draf", "Menyimpan draf versi 1");
  }
  return ambilProduk(id);
}

/** Mengulang jalankanAgen selama status masih "diperiksa". saatBerubah dipanggil setelah setiap langkah. */
export async function jalankanSampaiBerhenti(
  id: string, saatBerubah: (produk: Produk) => void, batasLangkah = 20,
): Promise<void> {
  for (let langkah = 0; langkah < batasLangkah; langkah++) {
    const produk = await jalankanAgen(id);
    saatBerubah(produk);
    if (produk.status !== "diperiksa") return;
  }
  throw new Error("Pemeriksaan terlalu lama. Coba lagi.");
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

export async function kirimKeputusan(
  id: string, pilihan: "setuju" | "batal", versiDraf: number, kataBaruDiperiksa = false,
): Promise<Produk> {
  if (!PAKAI_CONTOH) return minta(`/api/produk/${id}/keputusan`, "POST", { pilihan, versi_draf: versiDraf, kata_baru_diperiksa: kataBaruDiperiksa });
  const produk = cari(id);
  if (pilihan === "setuju" && produk.draf?.kata_baru.length && !kataBaruDiperiksa) throw new Error("Periksa kata baru dulu");
  if (pilihan === "setuju" && keteranganKurang(produk.kemasan).length > 0) throw new Error("Keterangan wajib di label belum lengkap");
  produk.status = pilihan === "setuju" ? "tayang" : "dibatalkan";
  produk.keputusan = { pilihan, versi_draf: versiDraf, waktu: new Date().toISOString() };
  return ambilProduk(id);
}

export async function ambilToko(): Promise<Produk[]> {
  return PAKAI_CONTOH ? salin(simpanan.filter((p) => p.status === "tayang")) : minta("/api/toko");
}

/** Keterangan yang selalu wajib tetapi belum ada. Tombol Setujui mati selama daftar ini berisi. */
export function keteranganKurang(k: Kemasan): string[] {
  const wajib: [keyof Kemasan, string][] = [
    ["nama_produk", "Nama produk"], ["daftar_bahan", "Daftar bahan"], ["berat_bersih", "Berat bersih"],
    ["produsen", "Nama dan alamat produsen"], ["produksi", "Tanggal dan kode produksi"],
    ["kedaluwarsa", "Kedaluwarsa"], ["izin_edar", "Nomor izin edar"],
  ];
  return wajib.filter(([kunci]) => { const v = k[kunci]; return !v || (Array.isArray(v) && v.length === 0); }).map(([, nama]) => nama);
}
