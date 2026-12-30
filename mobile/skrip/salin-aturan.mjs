// Menyalin nomor, judul, dan pasal dari lib/aturan/aturan.json ke aplikasi. Jalankan: npm run aturan
import { readFileSync, writeFileSync } from "node:fs";

const { versi, sumber, aturan } = JSON.parse(readFileSync(new URL("../../lib/aturan/aturan.json", import.meta.url), "utf8"));
const ringkas = aturan.map(({ no, judul, dasar }) => ({
  no, judul, dasar: dasar.map((d) => ({ teks: `${sumber[d.sumber].nama}, ${d.pasal}`, tautan: sumber[d.sumber].tautan })),
}));
writeFileSync(new URL("../lib/aturan-ringkas.json", import.meta.url), JSON.stringify({ versi, aturan: ringkas }, null, 2) + "\n");
console.log(`${ringkas.length} aturan disalin.`);
