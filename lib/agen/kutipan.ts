// Memastikan kutipan dari Gemini benar-benar ada di iklan.

const HURUF = /[\p{L}\p{N}]/u;

/**
 * Mencari kutipan tanpa membedakan spasi dan huruf besar-kecil, lalu mengembalikan potongan ASLI dari teks.
 * Harus berupa kata utuh: "aman" tidak ditemukan di dalam "nyaman". null = tidak ada.
 */
export function cariKutipan(teks: string, kutipan: string): string | null {
  const huruf = [...kutipan.replace(/\s+/g, "")];
  if (!huruf.some((h) => HURUF.test(h))) return null;
  const pola = huruf.map((h) => h.replace(/[\\^$.*+?()[\]{}|/]/g, "\\$&")).join("\\s*");
  const awal = HURUF.test(huruf[0]) ? "(?<![\\p{L}\\p{N}])" : "";
  const akhir = HURUF.test(huruf.at(-1)!) ? "(?![\\p{L}\\p{N}])" : "";
  return teks.match(new RegExp(awal + pola + akhir, "iu"))?.[0] ?? null;
}
