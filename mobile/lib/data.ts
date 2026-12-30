// Satu-satunya tempat layar mengambil dan mengirim data.
// EXPO_PUBLIC_DATA_CONTOH=1 -> pakai contoh-hasil.json. Kalau 0, data diambil dari EXPO_PUBLIC_API.
// Untuk APK, keduanya diatur di eas.json: profil "preview" (contoh) dan "final" (server).
import AsyncStorage from "@react-native-async-storage/async-storage";
import contoh from "./contoh-hasil.json";
import { kecilkan, tambahFoto, type FotoLokal } from "./foto";
import type { Kemasan, Produk } from "./tipe";

export type * from "./tipe";

export const JENIS_IZIN = ["MD", "ML", "P-IRT"];

export const PAKAI_CONTOH = process.env.EXPO_PUBLIC_DATA_CONTOH === "1";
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
  const id = await idPengguna();
  const balasan = await fetch(API + alamat, {
    method: metode,
    headers: {
      "X-ID-Pengguna": id,
      ...(isi && !berkas ? { "Content-Type": "application/json" } : {}),
    },
    body: berkas ? isi : isi ? JSON.stringify(isi) : undefined,
  }).catch(() => { throw new Error("Tidak ada koneksi internet. Cek WiFi atau paket data Anda, lalu coba lagi."); });
  if (!balasan.ok) {
    // Server menjelaskan masalahnya di { galat }.
    const { galat } = await balasan.json().catch(() => ({}));
    throw new Error(galat ?? "Ada gangguan di sistem kami. Coba lagi sebentar lagi.");
  }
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
  const kecil = await kecilkan(foto);
  if (PAKAI_CONTOH) return { id: "demo-1" };
  const isi = new FormData();
  isi.append("judul", judul);
  isi.append("deskripsi", deskripsi);
  for (const f of kecil) await tambahFoto(isi, f);
  return minta("/api/produk", "POST", isi);
}

/** Menyimpan berarti penjual menyatakan isi kemasan ini benar. */
export async function koreksiKemasan(id: string, kemasan: Kemasan): Promise<Produk> {
  const benar = { ...kemasan, dikonfirmasi_penjual: true };
  if (!PAKAI_CONTOH) return minta(`/api/produk/${id}/kemasan`, "PATCH", benar);
  const produk = cari(id);
  produk.kemasan = benar;
  produk.temuan = produk.temuan.filter((t) => t.aturan_no !== 11 || !t.pembanding || !benar[t.pembanding as keyof Kemasan]);
  return periksaLagiContoh(id);
}

/** Satu panggilan menjalankan satu langkah agen. */
async function jalankanAgen(id: string): Promise<Produk> {
  if (!PAKAI_CONTOH) return minta(`/api/produk/${id}/periksa`, "POST");
  // Tiruan sederhana: baru/gagal -> diperiksa -> perlu_jawaban atau siap_ditinjau.
  const produk = cari(id);
  const catat = (tool: string, ringkasan: string, status: "berhasil" | "menunggu" = "berhasil") =>
    produk.langkah.push({ urutan: produk.langkah.length + 1, tool, ringkasan, status });
  if (produk.status === "gagal" || produk.status === "baru") {
    produk.status = "diperiksa";
    catat("cek_iklan", "Mencoba lagi, tidak ada temuan");
  } else if (produk.status === "diperiksa") {
    const kurang = keteranganKurang(produk.kemasan);
    if (kurang.length > 0) {
      produk.status = "perlu_jawaban";
      catat("cek_label", `Belum ada: ${kurang.join(", ")}`, "menunggu");
    } else {
      produk.status = "siap_ditinjau";
      produk.draf ??= { versi: 1, ...(DRAF_CONTOH[id] ?? produk.iklan), sisa_temuan: [], kata_baru: [] };
      catat("simpan_draf", `Menyimpan draf versi ${produk.draf.versi}`);
    }
  }
  return ambilProduk(id);
}

const DRAF_CONTOH: Record<string, { judul: string; deskripsi: string }> = {
  "demo-2": { judul: "Sambal Bawang Pak Joko", deskripsi: "Sambal bawang pedas gurih. Isi 200 g." },
};

function periksaLagiContoh(id: string): Promise<Produk> {
  const produk = cari(id);
  if (produk.pertanyaan.every((q) => q.jawaban !== null)) produk.status = "diperiksa";
  return ambilProduk(id);
}

/** Produk baru dan produk yang sedang diperiksa sama-sama butuh panggilan /periksa berikutnya. */
export const perluDiperiksa = (p: Produk) => p.status === "baru" || p.status === "diperiksa";

const sedangJalan = new Map<string, Promise<Produk>>();

/** Menunggu panggilan /periksa yang masih berjalan, supaya tidak ada dua panggilan sekaligus. */
export async function tungguPanggilan(id: string): Promise<boolean> {
  const panggilan = sedangJalan.get(id);
  if (!panggilan) return false;
  await panggilan.catch(() => {});
  return true;
}

const JEDA_MENUNGGU = 3_000;
/** Server mengunci satu langkah paling lama 2 menit, jadi batas ini harus lebih panjang. */
const BATAS_TANPA_KEMAJUAN = 150_000;

/**
 * Mengulang /periksa sampai agen berhenti. saatBerubah dipanggil setelah setiap langkah.
 * Server membatasi 20 langkah. Kalau langkah lain masih berjalan, server langsung membalas "diperiksa"
 * tanpa langkah baru. Saat itu aplikasi menunggu sebentar, bukan memanggil terus-menerus.
 */
export async function jalankanSampaiBerhenti(
  id: string, saatBerubah: (produk: Produk) => void, sinyal: AbortSignal,
): Promise<void> {
  // Layar yang dibuka ulang bisa mendapati panggilan dari layar sebelumnya belum selesai.
  if (await tungguPanggilan(id)) {
    const terbaru = await ambilProduk(id);
    if (sinyal.aborted) return;
    saatBerubah(terbaru);
    if (!perluDiperiksa(terbaru)) return;
  }
  let jumlahLangkah = -1;
  let kemajuanTerakhir = Date.now();
  while (!sinyal.aborted) {
    const panggilan = jalankanAgen(id);
    sedangJalan.set(id, panggilan);
    let produk: Produk;
    try {
      produk = await panggilan;
    } finally {
      sedangJalan.delete(id);
    }
    if (sinyal.aborted) return;
    saatBerubah(produk);
    if (produk.status !== "diperiksa") return;
    if (produk.langkah.length !== jumlahLangkah) {
      jumlahLangkah = produk.langkah.length;
      kemajuanTerakhir = Date.now();
    } else if (Date.now() - kemajuanTerakhir > BATAS_TANPA_KEMAJUAN) {
      throw new Error("Pemeriksaannya lebih lama dari biasanya. Coba lagi, ya.");
    } else {
      await new Promise((lanjut) => setTimeout(lanjut, JEDA_MENUNGGU));
    }
  }
}

/** Jawaban bisa berupa pilihan (teks) atau foto. */
export async function kirimJawaban(id: string, pertanyaanId: string, jawaban: string | FotoLokal): Promise<Produk> {
  const teks = typeof jawaban === "string";
  const [foto] = teks ? [] : await kecilkan([jawaban]);
  if (!PAKAI_CONTOH) {
    if (!foto) return minta(`/api/produk/${id}/jawaban`, "POST", { pertanyaan_id: pertanyaanId, jawaban });
    const isi = new FormData();
    isi.append("pertanyaan_id", pertanyaanId);
    await tambahFoto(isi, foto);
    return minta(`/api/produk/${id}/jawaban`, "POST", isi);
  }
  const p = cari(id).pertanyaan.find((q) => q.id === pertanyaanId);
  if (p) p.jawaban = teks ? jawaban : foto.uri;
  return periksaLagiContoh(id);
}

export async function ubahDraf(id: string, judul: string, deskripsi: string): Promise<Produk> {
  if (!PAKAI_CONTOH) return minta(`/api/produk/${id}/draf`, "PATCH", { judul, deskripsi });
  const produk = cari(id);
  if (produk.draf) {
    const kata_baru = produk.draf.kata_baru.filter((k) => `${judul} ${deskripsi}`.toLowerCase().includes(k.toLowerCase()));
    produk.draf = { ...produk.draf, versi: produk.draf.versi + 1, judul, deskripsi, kata_baru };
  }
  return periksaLagiContoh(id);
}

/** Penjual bisa membatalkan sebelum ada draf. Saat itu versiDraf diisi 0. */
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
    ["produsen", "Nama dan alamat produsen atau pengimpor"], ["produksi", "Tanggal dan kode produksi"],
    ["kedaluwarsa", "Kedaluwarsa"], ["izin_edar", "Nomor izin edar"],
  ];
  const kosong = (kunci: keyof Kemasan) => {
    const v = k[kunci];
    return !v || (Array.isArray(v) && v.length === 0) || (kunci === "izin_edar" && !k.izin_edar?.nomor.trim());
  };
  return wajib.filter(([kunci]) => kosong(kunci)).map(([, nama]) => nama);
}
