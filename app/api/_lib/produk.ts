// Menyimpan dan membaca produk. Setiap pencarian selalu memakai ID pengunjung DAN ID produk.
import { randomUUID } from "node:crypto";
import { KEMASAN_KOSONG, rapikanKemasan } from "../../../lib/agen/kemasan";
import { BUCKET_FOTO, UMUR_TAUTAN_DETIK } from "../../../lib/agen/penyimpanan.mjs";
import contoh from "../../../mobile/lib/contoh-hasil.json";
import type { Kemasan, Pertanyaan, Produk, Temuan } from "../../../mobile/lib/tipe";
import { db, hasil } from "./db";
import type { Foto } from "./foto";
import { Galat } from "./http";

export const ID_CONTOH = "demo-1";

const idBaru = (awalan: string) => `${awalan}-${randomUUID().replaceAll("-", "").slice(0, 12)}`;

export async function buatProduk(sesi: string, judul: string, deskripsi: string, foto: Foto[]): Promise<string> {
  const id = idBaru("p");
  const gudang = db().storage.from(BUCKET_FOTO);
  const jalur = foto.map((f, i) => `${sesi}/${id}/${i + 1}.${f.akhiran}`);
  try {
    for (const [i, f] of foto.entries()) {
      const { error } = await gudang.upload(jalur[i], f.isi, { contentType: f.jenis });
      if (error) throw new Error(`Unggah foto: ${error.message}`);
    }
    await hasil(db().from("produk").insert({
      sesi_id: sesi, id, foto: jalur, iklan_judul: judul, iklan_deskripsi: deskripsi, kemasan: KEMASAN_KOSONG,
    }));
  } catch (e) {
    await gudang.remove(jalur); // jangan tinggalkan foto tanpa produk
    throw e;
  }
  return id;
}

export const cariBaris = (sesi: string, id: string) =>
  hasil(db().from("produk").select("*").eq("sesi_id", sesi).eq("id", id).maybeSingle());

/** Foto contoh ("/contoh/...") hanya penanda, jadi dikirim apa adanya. */
async function tautanFoto(jalur: string[]): Promise<string[]> {
  const tersimpan = jalur.filter((j) => !j.startsWith("/"));
  if (tersimpan.length === 0) return jalur;
  const tautan = await hasil(db().storage.from(BUCKET_FOTO).createSignedUrls(tersimpan, UMUR_TAUTAN_DETIK));
  const peta = new Map((tautan ?? []).map((t) => [t.path, t.signedUrl]));
  return jalur.map((j) => peta.get(j) || j);
}

const urutId = <T extends { id: string }>(baris: T[]) =>
  baris.sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }));

/** null berarti tidak ada, atau milik pengunjung lain. Keduanya dijawab 404. */
export async function bacaProduk(sesi: string, id: string): Promise<Produk | null> {
  const p = await cariBaris(sesi, id);
  if (!p) return null;
  const anak = (tabel: string, kolom: string) => db().from(tabel).select(kolom).eq("produk_kunci", p.kunci);
  const [foto, temuan, pertanyaan, draf, keputusan, langkah] = await Promise.all([
    tautanFoto(p.foto),
    hasil(anak("temuan", "id, aturan_no, lokasi, kutipan, pembanding, alasan, status, tindakan, saran, diperiksa_oleh")),
    hasil(anak("pertanyaan", "id, teks, jenis, pilihan, jawaban")),
    hasil(anak("draf", "versi, judul, deskripsi, sisa_temuan, kata_baru").order("versi", { ascending: false }).limit(1)),
    hasil(anak("keputusan", "pilihan, versi_draf, waktu")),
    hasil(anak("langkah", "urutan, tool, ringkasan, status").order("urutan", { ascending: true })),
  ]);
  // Bentuk baris sudah dijamin kolom dan "check" di schema.sql.
  const daftar = <T>(data: unknown) => (data ?? []) as T[];
  return {
    id: p.id,
    status: p.status,
    putaran: p.putaran,
    foto,
    iklan: { judul: p.iklan_judul, deskripsi: p.iklan_deskripsi },
    kemasan: { ...KEMASAN_KOSONG, ...p.kemasan },
    pertanyaan: urutId(daftar<Pertanyaan & { pilihan: string[] | null }>(pertanyaan))
      .map(({ pilihan, ...q }) => (pilihan ? { ...q, pilihan } : q)),
    temuan: urutId(daftar<Temuan>(temuan)),
    draf: daftar<NonNullable<Produk["draf"]>>(draf)[0] ?? null,
    keputusan: daftar<NonNullable<Produk["keputusan"]>>(keputusan)[0] ?? null,
    langkah: daftar<Produk["langkah"][number]>(langkah),
  };
}

const TIDAK_BISA_DIUBAH: Record<string, string> = {
  diperiksa: "Produk sedang diperiksa. Tunggu sampai selesai.",
  tayang: "Produk yang sudah tayang tidak bisa diubah.",
  dibatalkan: "Produk yang sudah dibatalkan tidak bisa diubah.",
};

/** Menyimpan koreksi penjual. Galat 404 kalau bukan miliknya, 409 kalau statusnya tidak mengizinkan. */
export async function simpanKemasan(sesi: string, id: string, kemasan: Kemasan): Promise<void> {
  const p = await cariBaris(sesi, id);
  if (!p) throw new Galat(404, "Produk tidak ditemukan.");
  // Status diperiksa di kueri yang sama dengan penyimpanan, jadi /periksa yang mulai bersamaan tidak bisa menyela.
  // TODO: jadi "diperiksa" setelah tool berikutnya ada, supaya aplikasi melanjutkan pemeriksaan.
  const tersimpan = await hasil(db().from("produk")
    .update({ kemasan: rapikanKemasan(kemasan), status: "perlu_jawaban" })
    .eq("kunci", p.kunci).in("status", ["baru", "perlu_jawaban", "siap_ditinjau", "gagal"]).select("kunci"));
  if (!tersimpan?.length) {
    const { status } = (await cariBaris(sesi, id)) ?? {};
    throw new Galat(409, TIDAK_BISA_DIUBAH[status] ?? "Status produk baru saja berubah. Coba lagi.");
  }
}

/** Menyalin demo-1 dari data contoh untuk pengunjung ini. Tidak memanggil Gemini. */
export async function salinContoh(sesi: string): Promise<void> {
  if (await cariBaris(sesi, ID_CONTOH)) return;
  const c = (contoh.produk as unknown as Produk[]).find((p) => p.id === ID_CONTOH)!;

  // Disimpan dulu dengan ID sementara, baru diganti "demo-1" setelah lengkap,
  // supaya permintaan lain tidak pernah membaca salinan yang setengah jadi.
  const baru = await hasil(db().from("produk").insert({
    sesi_id: sesi, id: idBaru("salin"), status: c.status, putaran: c.putaran, foto: c.foto,
    iklan_judul: c.iklan.judul, iklan_deskripsi: c.iklan.deskripsi, kemasan: rapikanKemasan(c.kemasan),
  }).select("kunci").single());
  const kunci: string = baru!.kunci; // tanpa galat, baris baru pasti ada
  const buang = () => hasil(db().from("produk").delete().eq("kunci", kunci));

  try {
    const isi = <T extends object>(baris: T[]) => baris.map((b) => ({ produk_kunci: kunci, ...b }));
    if (c.draf) await hasil(db().from("draf").insert(isi([{ ...c.draf, sudah_diperiksa: true }])));
    await hasil(db().from("temuan").insert(isi(c.temuan)));
    await hasil(db().from("pertanyaan").insert(isi(c.pertanyaan)));
    await hasil(db().from("langkah").insert(isi(c.langkah)));
    await hasil(db().from("produk").update({ id: ID_CONTOH }).eq("kunci", kunci));
  } catch (e) {
    await buang();
    // 23505: permintaan lain dari pengunjung yang sama lebih dulu selesai menyalin.
    if ((e as { code?: string }).code !== "23505") throw e;
  }
}
