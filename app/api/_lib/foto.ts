// Memeriksa foto kiriman. Jenis dilihat dari isi berkas, karena nama dan tipe dari pengirim bisa bohong.
import { BATAS_TOTAL_FOTO, MAKS_FOTO } from "../../../lib/agen/penyimpanan.mjs";
import { Galat } from "./http";

export type Foto = { isi: Uint8Array; jenis: string; akhiran: string };

const cocok = (isi: Uint8Array, awal: number, tanda: number[]) => tanda.every((b, i) => isi[awal + i] === b);

export function kenaliFoto(isi: Uint8Array): Omit<Foto, "isi"> | null {
  if (cocok(isi, 0, [0xff, 0xd8, 0xff])) return { jenis: "image/jpeg", akhiran: "jpg" };
  if (cocok(isi, 0, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return { jenis: "image/png", akhiran: "png" };
  // WebP: "RIFF" .... "WEBP"
  if (cocok(isi, 0, [0x52, 0x49, 0x46, 0x46]) && cocok(isi, 8, [0x57, 0x45, 0x42, 0x50])) {
    return { jenis: "image/webp", akhiran: "webp" };
  }
  return null;
}

export async function periksaFoto(kiriman: (string | Blob)[]): Promise<Foto[]> {
  if (kiriman.length === 0) throw new Galat(400, "Foto kemasan wajib ada.");
  if (kiriman.length > MAKS_FOTO) throw new Galat(400, `Paling banyak ${MAKS_FOTO} foto.`);
  const berkas = kiriman.filter((f): f is Blob => typeof f !== "string");
  if (berkas.length !== kiriman.length) throw new Galat(400, "Isian foto harus berupa berkas.");
  const total = berkas.reduce((jumlah, f) => jumlah + f.size, 0);
  if (total > BATAS_TOTAL_FOTO) throw new Galat(413, "Total ukuran foto paling besar 4 MB.");

  return Promise.all(berkas.map(async (f) => {
    const isi = new Uint8Array(await f.arrayBuffer());
    const jenis = kenaliFoto(isi);
    if (!jenis) throw new Galat(415, "Foto harus JPEG, PNG, atau WebP.");
    return { isi, ...jenis };
  }));
}
