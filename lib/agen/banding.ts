// Membandingkan tulisan hasil bacaan, dan memecah komposisi menjadi daftar bahan.

/**
 * Mengabaikan spasi, huruf besar-kecil, dan tanda baca. Koma desimal dan tanda persen tetap dihitung,
 * supaya "1,5%" tidak dianggap sama dengan "15%".
 */
export const banding = (s: string): string =>
  s.normalize("NFKC").toLowerCase()
    .replace(/(?<![\d.,])(\d+)[.,](\d+)(?![.,]?\d)/g, "$1\u0001$2")
    .replace(/[^\p{L}\p{N}%\u0001]/gu, "");

/** Memecah di koma dan titik koma, kecuali di dalam kurung atau di angka desimal. */
export function pecahKomposisi(teks: string): string[] {
  const isi = teks.trim().replace(/^(komposisi|ingredients|bahan(-bahan)?)\s*:\s*/i, "").replace(/[.\s]+$/, "");
  const daftar = [""];
  let kurung = 0;
  for (let i = 0; i < isi.length; i++) {
    const h = isi[i];
    if ("([".includes(h)) kurung++;
    if (")]".includes(h)) kurung = Math.max(0, kurung - 1);
    const desimal = h === "," && /\d/.test(isi[i - 1] ?? "") && /\d/.test(isi[i + 1] ?? "");
    if (kurung === 0 && !desimal && (h === "," || h === ";" || h === "\n")) daftar.push("");
    else daftar[daftar.length - 1] += h;
  }
  return daftar.map((b) => b.trim()).filter(Boolean);
}
