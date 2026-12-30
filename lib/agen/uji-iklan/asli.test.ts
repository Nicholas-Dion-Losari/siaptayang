// Menguji cek_iklan dengan Gemini asli terhadap kunci jawaban: 17 iklan lama dan 12 iklan baru, 2 putaran.
// Hanya berjalan lewat: npm run uji:iklan. "npm test" melewatinya supaya tidak memakai kuota.
import { it } from "vitest";
import type { Kemasan } from "../../../mobile/lib/tipe";
import { cekIklan, type HasilCek } from "../alat/cek-iklan";
import { banding } from "../banding";
import kunciBaru from "./kunci-baru.json";
import kunciLama from "./kunci-jawaban.json";

type Harus = { aturan_no: number; kutipan: string; inti?: string; tindakan: string; pembanding?: string };
type Soal = { id: string; judul: string; deskripsi: string; kemasan?: Partial<Kemasan>; harus: Harus[]; boleh: number[] };
type Kelompok = "lama" | "baru";

const PUTARAN = 2;
const JEDA = 60_000;
// Paket gratis Flash-Lite: 15 permintaan per menit. Satu iklan tiap 5 detik = 12 per menit.
const JARAK = 5_000;
const tunggu = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
const tulis = (s: string) => process.stdout.write(`${s}\n`);

const SOAL = ([["lama", kunciLama], ["baru", kunciBaru]] as const).flatMap(([kelompok, k]) =>
  (k.iklan as Soal[]).map((s) => ({ ...s, kelompok: kelompok as Kelompok, kemasan: { ...k.kemasan_dasar, ...s.kemasan } as Kemasan })));

/** Kunci baru: kutipan harus memuat "inti". Kunci lama tidak punya inti: cukup saling memuat. */
function cocok(t: HasilCek["temuan"][number], k: Harus): boolean {
  const [a, b] = [banding(t.kutipan!), banding(k.kutipan)];
  return t.aturan_no === k.aturan_no && (k.inti ? a.includes(banding(k.inti)) : a.includes(b) || b.includes(a));
}
const kepanjangan = (t: HasilCek["temuan"][number], k: Harus) => banding(t.kutipan!).length > banding(k.kutipan).length;

async function satuPutaran(ke: number) {
  const hasil: (HasilCek | string)[] = await Promise.all(SOAL.map(async (s, i) => {
    await tunggu(i * JARAK);
    return cekIklan(s).catch((e: Error) => `Gemini gagal: ${e.message.slice(0, 80)}`);
  }));

  tulis(`\n===== PUTARAN ${ke}`);
  for (const kelompok of ["lama", "baru"] as const) {
    const n = { pelanggaran: 0, benar: 0, terlewat: 0, panjang: 0, aman: 0, amanDitandai: 0, tambahanSalah: 0, boleh: 0, gagal: 0 };
    SOAL.forEach((s, i) => {
      if (s.kelompok !== kelompok) return;
      const h = hasil[i];
      n.pelanggaran += s.harus.length;
      if (s.harus.length === 0) n.aman++;
      if (typeof h === "string") {
        n.gagal++;
        return tulis(`${s.id}: TIDAK TERUJI, ${h}`);
      }
      const baris: string[] = [];
      for (const k of s.harus) {
        const t = h.temuan.find((x) => cocok(x, k));
        if (t) n.benar++;
        else {
          n.terlewat++;
          baris.push(`TERLEWAT aturan ${k.aturan_no} "${k.kutipan}"`);
        }
        if (t && (t.tindakan !== k.tindakan || (k.pembanding && t.pembanding !== k.pembanding))) {
          baris.push(`BEDA DARI KUNCI: ${t.tindakan}, pembanding ${t.pembanding}`);
        }
      }
      for (const t of h.temuan) {
        const k = s.harus.find((x) => cocok(t, x));
        const boleh = !k && s.boleh.includes(t.aturan_no);
        const panjang = k && kepanjangan(t, k);
        if (panjang) n.panjang++;
        if (boleh) n.boleh++;
        if (!k && !boleh && s.harus.length > 0) n.tambahanSalah++;
        const cap = k ? (panjang ? "KEPANJANGAN" : "benar") : boleh ? "boleh" : "SALAH TANDAI";
        baris.push(`${cap}: ${t.aturan_no} ${t.lokasi} "${t.kutipan}" (${t.status})`);
      }
      if (s.harus.length === 0 && h.temuan.length > 0) n.amanDitandai++;
      for (const m of h.mengosongkan) baris.push(`MENGOSONGKAN ${m.lokasi}: ${m.temuan}`);
      for (const w of h.kata) {
        if (w.bermasalah === null) baris.push(`kata "${w.kata}" tidak dinilai`);
        if (w.bermasalah && !h.temuan.some((t) => t.aturan_no === w.aturan_no)) baris.push(`kata "${w.kata}" bermasalah tanpa temuan`);
      }
      for (const d of h.ditolak) baris.push(`ditolak kode: ${d.sebab}, ${d.usulan.aturan_no} "${d.usulan.kutipan}"`);
      if (h.model !== "gemini-3.5-flash-lite") baris.push(`model ${h.model}`);
      tulis(`${s.id}: ${baris.join(" | ") || "tidak ada temuan"}`);
    });
    tulis(`>> ${kelompok.toUpperCase()} putaran ${ke}: ${n.benar} dari ${n.pelanggaran} ditemukan, ${n.terlewat} terlewat; ` +
      `${n.amanDitandai} dari ${n.aman} iklan aman salah ditandai; ${n.tambahanSalah} salah tandai di iklan lain; ` +
      `${n.panjang} kutipan terlalu panjang; ${n.boleh} tambahan yang boleh; ${n.gagal} iklan TIDAK TERUJI`);
  }
}

it.skipIf(process.env.npm_lifecycle_event !== "uji:iklan")("iklan uji dengan Gemini asli", async () => {
  for (let ke = 1; ke <= PUTARAN; ke++) {
    if (ke > 1) await tunggu(JEDA);
    await satuPutaran(ke);
  }
}, 600_000);
