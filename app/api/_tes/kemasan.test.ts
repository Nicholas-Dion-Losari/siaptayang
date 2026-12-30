import { beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "../_lib/db";
import { OPTIONS, PATCH } from "../produk/[id]/kemasan/route";
import { supabasePalsu } from "./supabase-palsu";

vi.mock("../_lib/db", async (asli) => ({ ...(await asli<typeof import("../_lib/db")>()), db: vi.fn() }));

const SESI = "e".repeat(32);
const KEMASAN = {
  nama_produk: "Keripik Contoh", daftar_bahan: ["singkong", "garam"], berat_bersih: "100 g",
  produsen: "Dapur Contoh (fiktif)", halal: null, produksi: "UJI01", kedaluwarsa: "01-06-2027",
  izin_edar: { jenis: "P-IRT", nomor: "0000000000000-00" }, asal_bahan: null, dikonfirmasi_penjual: true,
};

let palsu: ReturnType<typeof supabasePalsu>;
beforeEach(() => {
  palsu = supabasePalsu();
  vi.mocked(db).mockReturnValue(palsu as unknown as ReturnType<typeof db>);
});

const siapkan = (status: string) =>
  palsu.from("produk").insert({ sesi_id: SESI, id: "p-1", status, foto: [], iklan_judul: "J", iklan_deskripsi: "D", kemasan: {} });
async function ubah(isi: unknown, sesi = SESI) {
  const body = typeof isi === "string" ? isi : JSON.stringify(isi);
  const r = await PATCH(new Request("http://uji", { method: "PATCH", headers: { "X-ID-Pengguna": sesi }, body }), {
    params: Promise.resolve({ id: "p-1" }),
  });
  return { kode: r.status, isi: await r.json() };
}

describe("PATCH /api/produk/:id/kemasan", () => {
  it.each(["baru", "perlu_jawaban", "siap_ditinjau", "gagal"])("status %s: tersimpan dan jadi perlu_jawaban", async (status) => {
    await siapkan(status);
    const { kode, isi } = await ubah(KEMASAN);
    expect(kode).toBe(200);
    expect(isi).toMatchObject({ id: "p-1", status: "perlu_jawaban", kemasan: KEMASAN });
  });

  it.each(["tayang", "dibatalkan", "diperiksa"])("status %s: ditolak 409 dan tidak ada yang berubah", async (status) => {
    await siapkan(status);
    const { kode, isi } = await ubah(KEMASAN);
    expect(kode).toBe(409);
    expect(isi.galat).toContain(status);
    expect(palsu.tabel.produk[0]).toMatchObject({ status, kemasan: {} });
  });

  it("pemeriksaan yang mulai tepat sebelum penyimpanan tidak tertimpa", async () => {
    await siapkan("gagal");
    const asli = palsu.from;
    vi.spyOn(palsu, "from").mockImplementationOnce(asli).mockImplementationOnce((t) => {
      palsu.tabel.produk[0].status = "diperiksa";
      return asli(t);
    });
    expect((await ubah(KEMASAN)).kode).toBe(409);
    expect(palsu.tabel.produk[0].kemasan).toEqual({});
  });

  it("menyimpan berarti mengonfirmasi, apa pun yang dikirim aplikasi", async () => {
    await siapkan("perlu_jawaban");
    expect((await ubah({ ...KEMASAN, dikonfirmasi_penjual: false })).isi.kemasan.dikonfirmasi_penjual).toBe(true);
  });

  it.each([{ jenis: "MD", nomor: "  " }, { jenis: "Belum ada", nomor: "" }, null])("izin %j disimpan null", async (izin_edar) => {
    await siapkan("perlu_jawaban");
    expect((await ubah({ ...KEMASAN, izin_edar })).isi.kemasan.izin_edar).toBeNull();
  });

  it("isian kosong menjadi null, spasi di ujung dibuang", async () => {
    await siapkan("perlu_jawaban");
    const { isi } = await ubah({ ...KEMASAN, nama_produk: " Keripik ", produsen: "  ", daftar_bahan: [" garam ", " "] });
    expect(isi.kemasan).toMatchObject({ nama_produk: "Keripik", produsen: null, daftar_bahan: ["garam"] });
    expect((await ubah({ ...KEMASAN, daftar_bahan: [" "] })).isi.kemasan.daftar_bahan).toBeNull();
  });

  it("isian asing dibuang", async () => {
    await siapkan("perlu_jawaban");
    const { isi } = await ubah({ ...KEMASAN, status: "tayang" });
    expect(isi.status).toBe("perlu_jawaban");
    expect(isi.kemasan).not.toHaveProperty("status");
  });

  it.each([
    ["bukan JSON", "halo"],
    ["isian kurang", { nama_produk: "Keripik" }],
    ["daftar bahan berupa teks", { ...KEMASAN, daftar_bahan: "garam" }],
    ["jenis izin asing", { ...KEMASAN, izin_edar: { jenis: "SP", nomor: "1" } }],
    ["teks terlalu panjang", { ...KEMASAN, produsen: "a".repeat(2001) }],
  ])("menolak %s dengan 400", async (_nama, isi) => {
    await siapkan("perlu_jawaban");
    expect((await ubah(isi)).kode).toBe(400);
    expect(palsu.tabel.produk[0].kemasan).toEqual({});
  });

  it("produk pengunjung lain 404, dan OPTIONS mengizinkan PATCH", async () => {
    await siapkan("perlu_jawaban");
    expect((await ubah(KEMASAN, "f".repeat(32))).kode).toBe(404);
    expect(OPTIONS().headers.get("Access-Control-Allow-Methods")).toContain("PATCH");
  });
});
