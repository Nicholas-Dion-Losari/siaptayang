import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET, OPTIONS as opsiSatu } from "../produk/[id]/route";
import { OPTIONS, POST } from "../produk/route";
import { db } from "../_lib/db";
import { KEMASAN_KOSONG, rapikanKemasan } from "../../../lib/agen/kemasan";
import { supabasePalsu } from "./supabase-palsu";

vi.mock("../_lib/db", async (asli) => ({ ...(await asli<typeof import("../_lib/db")>()), db: vi.fn() }));

let palsu: ReturnType<typeof supabasePalsu>;
beforeEach(() => {
  palsu = supabasePalsu();
  vi.mocked(db).mockReturnValue(palsu as unknown as ReturnType<typeof db>);
});

const ALI = "a".repeat(32);
const BUDI = "b".repeat(32);
const jpeg = (ukuran = 10) => {
  const isi = new Uint8Array(ukuran);
  isi.set([0xff, 0xd8, 0xff, 0xe0]);
  return new Blob([isi], { type: "image/jpeg" });
};

function kirim({ sesi = ALI, judul = "Keripik Contoh", deskripsi = "Data fiktif.", foto = [jpeg()] as (Blob | string)[] } = {}) {
  const isi = new FormData();
  isi.append("judul", judul);
  isi.append("deskripsi", deskripsi);
  for (const f of foto) isi.append("foto", f);
  return POST(new Request("http://uji/api/produk", { method: "POST", headers: { "X-ID-Pengguna": sesi }, body: isi }));
}

const ambil = (id: string, sesi = ALI) =>
  GET(new Request(`http://uji/api/produk/${id}`, { headers: { "X-ID-Pengguna": sesi } }), { params: Promise.resolve({ id }) });

describe("POST /api/produk", () => {
  it("menyimpan foto dan produk, lalu GET mengembalikan Produk berstatus baru", async () => {
    const balasan = await kirim({ foto: [jpeg(), jpeg()] });
    expect(balasan.status).toBe(201);
    const { id } = await balasan.json();
    expect([...palsu.foto.keys()]).toEqual([`${ALI}/${id}/1.jpg`, `${ALI}/${id}/2.jpg`]);

    const produk = await (await ambil(id)).json();
    expect(produk).toEqual({
      id, status: "baru", putaran: 0,
      foto: [1, 2].map((n) => `https://contoh.invalid/${ALI}/${id}/${n}.jpg?token=uji`),
      iklan: { judul: "Keripik Contoh", deskripsi: "Data fiktif." },
      kemasan: KEMASAN_KOSONG,
      pertanyaan: [], temuan: [], draf: null, keputusan: null, langkah: [],
    });
  });

  it.each([
    ["judul kosong", { judul: "  " }, 400],
    ["deskripsi kosong", { deskripsi: "" }, 400],
    ["tanpa foto", { foto: [] }, 400],
    ["6 foto", { foto: Array.from({ length: 6 }, () => jpeg()) }, 400],
    ["foto berupa teks", { foto: ["bukan berkas"] }, 400],
    ["total lebih dari 4 MB", { foto: [jpeg(2_100_000), jpeg(2_100_000)] }, 413],
    ["bukan gambar walau mengaku JPEG", { foto: [new Blob(["<html>"], { type: "image/jpeg" })] }, 415],
    ["ID pengunjung bertanda hubung", { sesi: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa" }, 400],
    ["ID pengunjung huruf besar", { sesi: "A".repeat(32) }, 400],
  ])("menolak %s", async (_nama, isi, status) => {
    const balasan = await kirim(isi);
    expect(balasan.status).toBe(status);
    expect((await balasan.json()).galat).toBeTruthy();
    expect(balasan.headers.get("Access-Control-Allow-Origin")).toBe("*");
    expect(palsu.foto.size).toBe(0);
    expect(palsu.tabel.produk ?? []).toHaveLength(0);
  });

  it("menerima PNG dan WebP, dan tepat 5 foto", async () => {
    const png = new Blob([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0])]);
    const webp = new Blob([new Uint8Array([..."RIFF0000WEBPxx"].map((h) => h.charCodeAt(0)))]);
    expect((await kirim({ foto: [png, webp, jpeg(), jpeg(), jpeg()] })).status).toBe(201);
    expect([...palsu.foto.keys()].map((k) => k.split(".").pop())).toEqual(["png", "webp", "jpg", "jpg", "jpg"]);
  });
});

describe("GET /api/produk/:id", () => {
  it("menjawab 404 untuk produk pengunjung lain dan yang tidak ada", async () => {
    const { id } = await (await kirim()).json();
    expect((await ambil(id, BUDI)).status).toBe(404);
    expect((await ambil("p-tidakada")).status).toBe(404);
    expect((await ambil("demo-2")).status).toBe(404);
  });

  it("menolak permintaan tanpa header X-ID-Pengguna", async () => {
    const balasan = await GET(new Request("http://uji/api/produk/demo-1"), { params: Promise.resolve({ id: "demo-1" }) });
    expect(balasan.status).toBe(400);
  });

  it("membuat salinan demo-1 dari data contoh, sekali saja per pengunjung", async () => {
    const pertama = await (await ambil("demo-1")).json();
    expect(pertama).toMatchObject({ id: "demo-1", status: "siap_ditinjau", putaran: 2, keputusan: null });
    expect(pertama.draf).toMatchObject({ versi: 2, kata_baru: ["gurih"], sisa_temuan: ["t6"] });
    expect(pertama.temuan.map((t: { id: string }) => t.id)).toEqual(["t1", "t2", "t3", "t4", "t5", "t6"]);
    expect(pertama.pertanyaan).toHaveLength(2);
    expect(pertama.pertanyaan[0]).not.toHaveProperty("pilihan");
    expect(pertama.langkah).toHaveLength(11);
    expect(pertama.foto).toEqual(["/contoh/keripik-tempe-depan.jpg", "/contoh/keripik-tempe-belakang.jpg"]);

    await ambil("demo-1");
    await ambil("demo-1", BUDI);
    expect(palsu.tabel.produk.map((p) => p.id)).toEqual(["demo-1", "demo-1"]);
  });

  it("dua permintaan demo-1 bersamaan menghasilkan satu salinan", async () => {
    const balasan = await Promise.all([ambil("demo-1"), ambil("demo-1")]);
    expect(balasan.map((b) => b.status)).toEqual([200, 200]);
    expect(palsu.tabel.produk.map((p) => p.id)).toEqual(["demo-1"]);
    expect(palsu.tabel.langkah).toHaveLength(11);
  });
});

it("OPTIONS mengizinkan header X-ID-Pengguna untuk versi web", () => {
  for (const balasan of [OPTIONS(), opsiSatu()]) {
    expect(balasan.status).toBe(204);
    expect(balasan.headers.get("Access-Control-Allow-Headers")).toContain("X-ID-Pengguna");
    expect(balasan.headers.get("Access-Control-Allow-Methods")).toContain("POST");
  }
});

it("izin edar tanpa nomor, jenis asing, atau 'Belum ada' disimpan sebagai null", () => {
  const rapi = (izin_edar: { jenis: string; nomor: string } | null) =>
    rapikanKemasan({ ...KEMASAN_KOSONG, izin_edar }).izin_edar;
  for (const izin of [
    null, { jenis: "Belum ada", nomor: "" }, { jenis: "Belum ada", nomor: "123" },
    { jenis: "MD", nomor: "" }, { jenis: "MD", nomor: " \t " }, { jenis: "SP", nomor: "123" },
  ]) expect(rapi(izin)).toBeNull();
  expect(rapi({ jenis: " P-IRT ", nomor: " 123 " })).toEqual({ jenis: "P-IRT", nomor: "123" });
});
