// Menjalankan SATU langkah agen: ambil giliran, jalankan tool, simpan, catat, lepas giliran.
import { pilihAlat } from "../../../lib/agen/daftar-alat";
import { rapikanKemasan } from "../../../lib/agen/kemasan";
import { BUCKET_FOTO } from "../../../lib/agen/penyimpanan.mjs";
import type { Alat, FotoAlat, HasilAlat } from "../../../lib/agen/tipe-alat";
import type { Produk } from "../../../mobile/lib/tipe";
import { db, hasil } from "./db";
import { bacaProduk, cariBaris } from "./produk";

type Baris = { kunci: string; id: string; foto: string[] };

const JENIS: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };

const unduhFoto = (jalur: string[]): Promise<FotoAlat[]> =>
  Promise.all(jalur.map(async (j) => {
    const berkas = await hasil(db().storage.from(BUCKET_FOTO).download(j));
    return {
      data: Buffer.from(await berkas!.arrayBuffer()).toString("base64"),
      mime_type: JENIS[j.split(".").pop()!],
    };
  }));

const catatLangkah = (kunci: string, urutan: number, tool: string, ringkasan: string, status: HasilAlat["langkah"]) =>
  hasil(db().from("langkah").insert({ produk_kunci: kunci, urutan, tool, ringkasan, status }));

const pesan = (e: unknown) => (e instanceof Error ? e.message : "tidak dikenal");

async function satuLangkah(sesi: string, baris: Baris): Promise<void> {
  let statusAkhir: HasilAlat["status"] = "gagal"; // berlaku kalau ada yang error di tengah jalan
  let alat: Alat | undefined;
  let urutan = 1;
  try {
    const produk = (await bacaProduk(sesi, baris.id))!;
    urutan = (produk.langkah.at(-1)?.urutan ?? 0) + 1;
    alat = pilihAlat(produk);
    if (!alat) {
      statusAkhir = "perlu_jawaban"; // belum ada tool lain: berhenti supaya aplikasi tidak memanggil terus
      return;
    }
    const h = await alat.jalankan({ produk, ambilFoto: () => unduhFoto(baris.foto) });
    if (h.kemasan) {
      await hasil(db().from("produk").update({ kemasan: rapikanKemasan(h.kemasan) }).eq("kunci", baris.kunci));
    }
    await catatLangkah(baris.kunci, urutan, alat.nama, h.ringkasan, h.langkah);
    statusAkhir = h.status;
  } catch (e) {
    console.error("Langkah agen gagal:", pesan(e));
    if (alat) {
      await catatLangkah(baris.kunci, urutan, alat.nama, "Langkah ini gagal di server. Coba lagi.", "gagal")
        .catch((x) => console.error("Gagal mencatat langkah:", pesan(x)));
    }
  } finally {
    // Selalu dijalankan. Tanpa ini produk terkunci sampai 2 menit.
    await hasil(db().rpc("selesai_giliran", { p_kunci: baris.kunci, p_status: statusAkhir }));
  }
}

/** null = produk tidak ada atau milik pengunjung lain. */
export async function periksa(sesi: string, id: string): Promise<Produk | null> {
  const baris = await cariBaris(sesi, id);
  if (!baris) return null;
  // false: langkah lain sedang berjalan, status tidak cocok, atau sudah 20 langkah.
  const boleh = await hasil(db().rpc("ambil_giliran", { p_kunci: baris.kunci }));
  if (boleh) await satuLangkah(sesi, baris);
  return bacaProduk(sesi, id);
}
