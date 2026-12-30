// Menguji cek_iklan dengan Gemini asli terhadap kunci-jawaban.json.
// Hanya berjalan lewat: npm run uji:iklan. "npm test" melewatinya supaya tidak memakai kuota.
import { it } from "vitest";
import type { Kemasan } from "../../../mobile/lib/tipe";
import { cekIklan, type HasilCek } from "../alat/cek-iklan";
import { banding } from "../banding";
import kunci from "./kunci-jawaban.json";

type Harus = { aturan_no: number; kutipan: string; tindakan: string; pembanding?: string };
type Soal = { id: string; judul: string; deskripsi: string; kemasan?: Partial<Kemasan>; harus: Harus[]; boleh: number[] };

const BERSAMAAN = 3;
const tulis = (s: string) => process.stdout.write(`${s}\n`);

it.skipIf(process.env.npm_lifecycle_event !== "uji:iklan")("17 iklan dengan Gemini asli", async () => {
  const soal = kunci.iklan as Soal[];
  const hasil: (HasilCek | string)[] = [];
  const antre = soal.map((s, i) => [s, i] as const);
  await Promise.all(Array.from({ length: BERSAMAAN }, async () => {
    for (let x = antre.shift(); x; x = antre.shift()) {
      const [s, i] = x;
      const kemasan = { ...kunci.kemasan_dasar, ...s.kemasan } as Kemasan;
      hasil[i] = await cekIklan({ judul: s.judul, deskripsi: s.deskripsi, kemasan })
        .catch((e: Error) => `Gemini gagal: ${e.message.slice(0, 80)}`);
    }
  }));

  const jumlah = { benar: 0, terlewat: 0, salah: 0, boleh: 0, bersih: 0, gagal: 0 };
  soal.forEach((s, i) => {
    const h = hasil[i];
    if (typeof h === "string") {
      jumlah.gagal++;
      return tulis(`\n${s.id}: TIDAK TERUJI, ${h}`);
    }
    tulis(`\n${s.id} (${h.model})`);
    const cocok = (t: HasilCek["temuan"][number], k: Harus) => {
      const [a, b] = [banding(t.kutipan!), banding(k.kutipan)];
      return t.aturan_no === k.aturan_no && (a.includes(b) || b.includes(a));
    };
    for (const k of s.harus) {
      const t = h.temuan.find((x) => cocok(x, k));
      const lengkap = t && t.tindakan === k.tindakan && (!k.pembanding || t.pembanding === k.pembanding);
      jumlah[t ? "benar" : "terlewat"]++;
      tulis(`   ${t ? "BENAR   " : "TERLEWAT"} aturan ${k.aturan_no}${t && !lengkap ? " (tindakan atau pembanding beda dari kunci)" : ""}`);
    }
    if (s.harus.length === 0 && h.temuan.length === 0) {
      jumlah.bersih++;
      tulis("   BENAR    tidak ada temuan");
    }
    for (const t of h.temuan) {
      const wajib = s.harus.some((k) => cocok(t, k));
      const boleh = !wajib && s.boleh.includes(t.aturan_no);
      if (boleh) jumlah.boleh++;
      else if (!wajib) jumlah.salah++;
      tulis(`   ${wajib ? "-" : boleh ? "- (boleh)" : "- SALAH TANDAI"} ${t.aturan_no} ${t.lokasi} "${t.kutipan}" | ${t.status}, ${t.tindakan}, pembanding ${t.pembanding} | ${t.alasan}`);
    }
    for (const d of h.ditolak) tulis(`   x ditolak kode: ${d.sebab} | ${JSON.stringify(d.usulan)}`);
  });
  tulis(`\nPelanggaran: ${jumlah.benar} benar, ${jumlah.terlewat} terlewat. Iklan aman tanpa temuan: ${jumlah.bersih} dari 4. ` +
    `Salah tandai: ${jumlah.salah}. Temuan tambahan yang boleh: ${jumlah.boleh}. Tidak teruji: ${jumlah.gagal}.`);
}, 400_000);
