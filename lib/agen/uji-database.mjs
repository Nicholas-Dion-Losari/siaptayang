// Menguji tabel, pengaman, dan fungsi schema.sql di database Supabase asli.
// Semua data fiktif, dan dihapus lagi di akhir.
// Jalankan: npm run uji:db
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.log("GAGAL  SUPABASE_URL atau SUPABASE_SERVICE_ROLE_KEY belum diisi di .env.local");
  process.exit(1);
}
const db = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const TABEL = ["produk", "draf", "temuan", "pertanyaan", "keputusan", "langkah"];
// Bentuknya sama dengan header X-ID-Pengguna: 32 heksadesimal tanpa tanda hubung.
const SESI = randomUUID().replaceAll("-", "");

// Kode error PostgreSQL, supaya "ditolak" berarti ditolak karena alasan yang benar.
const CEK = "23514";
const KEMBAR = "23505";
const BUKAN_UUID = "22P02";
const DITOLAK_FUNGSI = "P0001";

let lulus = 0;
let gagal = 0;

async function hasil(kueri) {
  const { data, error } = await kueri;
  if (error) throw new Error(`${error.code}: ${error.message}`);
  return data;
}

async function harusDitolak(kueri, kode, pesan) {
  const { error } = await kueri;
  assert.ok(error, "seharusnya ditolak, tetapi diterima");
  assert.equal(error.code, kode, `ditolak karena sebab lain: ${error.message}`);
  if (pesan) assert.match(error.message, pesan);
}

async function uji(nama, jalankan) {
  try {
    await jalankan();
    lulus++;
    console.log(`OK     ${nama}`);
  } catch (e) {
    gagal++;
    console.log(`GAGAL  ${nama}: ${e.message.slice(0, 250)}`);
  }
}

const KEMASAN = {
  nama_produk: "Keripik Contoh Uji",
  daftar_bahan: ["singkong", "minyak", "garam"],
  berat_bersih: "100 g",
  produsen: "Dapur Contoh (fiktif), Surabaya",
  halal: null,
  produksi: "01-12-2026 / UJI01",
  kedaluwarsa: "01-06-2027",
  izin_edar: { jenis: "P-IRT", nomor: "P-IRT 0000000000000-00 (fiktif)" },
  asal_bahan: null,
  dikonfirmasi_penjual: true,
};
const TEKS = { judul: "Keripik Contoh", deskripsi: "Data fiktif untuk uji database." };

let urut = 0;
const isiProduk = (tambahan = {}) => ({
  sesi_id: SESI,
  id: `uji-${++urut}`,
  iklan_judul: TEKS.judul,
  iklan_deskripsi: TEKS.deskripsi,
  ...tambahan,
});
const buatProduk = (tambahan) => hasil(db.from("produk").insert(isiProduk(tambahan)).select().single());
const baca = (kunci) => hasil(db.from("produk").select().eq("kunci", kunci).single());
const ubah = (kunci, isi) => db.from("produk").update(isi).eq("kunci", kunci);
const ambil = (kunci) => hasil(db.rpc("ambil_giliran", { p_kunci: kunci }));
const selesai = (kunci, status) => db.rpc("selesai_giliran", { p_kunci: kunci, p_status: status });
const putuskan = (kunci, pilihan, versi = 1, kataOk = false) =>
  db.rpc("putuskan", { p_kunci: kunci, p_pilihan: pilihan, p_versi: versi, p_kata_ok: kataOk });
const isiTabel = (tabel, kunci) => hasil(db.from(tabel).select().eq("produk_kunci", kunci));
const hitung = async (tabel) => {
  const { count, error } = await db.from(tabel).select("*", { count: "exact", head: true });
  if (error) throw new Error(`${tabel}: ${error.code} ${error.message}`);
  return count;
};

/** Produk yang sudah memenuhi semua syarat tayang, kecuali persetujuan. */
async function buatSiap({ kemasan = KEMASAN, kataBaru = [], diperiksa = true } = {}) {
  const { kunci } = await buatProduk({ status: "siap_ditinjau", kemasan });
  await hasil(db.from("draf").insert({
    produk_kunci: kunci, versi: 1, ...TEKS, kata_baru: kataBaru, sudah_diperiksa: diperiksa,
  }));
  return kunci;
}

/** Persetujuan ditolak, status tidak berubah, dan baris keputusan ikut dibatalkan. */
async function harusGagalTayang(kunci, pesan, versi = 1) {
  await harusDitolak(putuskan(kunci, "setuju", versi), DITOLAK_FUNGSI, pesan);
  assert.equal((await baca(kunci)).status, "siap_ditinjau");
  assert.equal((await isiTabel("keputusan", kunci)).length, 0, "keputusan tersimpan padahal ditolak");
}

const sebelum = {};
for (const t of TABEL) sebelum[t] = await hitung(t);
console.log(`Isi tabel sebelum uji: ${TABEL.map((t) => `${t}=${sebelum[t]}`).join(", ")}\n`);

try {
  console.log("--- Tabel dan pengamannya");
  let p;
  await uji("produk: tersimpan, ID 32 heksadesimal diterima, nilai awal benar", async () => {
    p = await buatProduk();
    assert.equal(p.status, "baru");
    assert.equal(p.putaran, 0);
    assert.equal(p.jumlah_langkah, 0);
    assert.equal(p.dikunci_sampai, null);
    const cari = await hasil(db.from("produk").select("kunci").eq("sesi_id", SESI).eq("id", p.id));
    assert.equal(cari.length, 1);
  });
  await uji("produk: menolak id kembar, status asing, putaran negatif, sesi_id bukan uuid", async () => {
    await harusDitolak(db.from("produk").insert(isiProduk({ id: p.id })), KEMBAR);
    await harusDitolak(db.from("produk").insert(isiProduk({ status: "selesai" })), CEK);
    await harusDitolak(db.from("produk").insert(isiProduk({ putaran: -1 })), CEK);
    await harusDitolak(db.from("produk").insert(isiProduk({ sesi_id: "bukan-uuid" })), BUKAN_UUID);
  });
  await uji("langkah: tersimpan; menolak tool asing, status asing, urutan kembar", async () => {
    const baris = { produk_kunci: p.kunci, urutan: 1, tool: "baca_kemasan", ringkasan: "uji", status: "berhasil" };
    await hasil(db.from("langkah").insert(baris));
    await harusDitolak(db.from("langkah").insert(baris), KEMBAR);
    await harusDitolak(db.from("langkah").insert({ ...baris, urutan: 2, tool: "kirim_email" }), CEK);
    await harusDitolak(db.from("langkah").insert({ ...baris, urutan: 2, status: "selesai" }), CEK);
  });
  await uji("pertanyaan: tersimpan dengan pilihan; menolak jenis asing", async () => {
    const baris = { produk_kunci: p.kunci, id: "q1", teks: "Uji?", jenis: "pilihan", pilihan: ["Ya", "Tidak"] };
    await hasil(db.from("pertanyaan").insert(baris));
    assert.deepEqual((await isiTabel("pertanyaan", p.kunci))[0].pilihan, ["Ya", "Tidak"]);
    await harusDitolak(db.from("pertanyaan").insert({ ...baris, id: "q2", jenis: "teks" }), CEK);
  });
  await uji("temuan: kutipan wajib kecuali aturan 11; menolak aturan 13, lokasi dan tindakan asing", async () => {
    const baris = {
      produk_kunci: p.kunci, id: "t1", aturan_no: 1, lokasi: "deskripsi", kutipan: "uji",
      alasan: "uji", status: "berisiko", tindakan: "hapus", saran: "uji", diperiksa_oleh: "cek_iklan",
    };
    await hasil(db.from("temuan").insert(baris));
    await hasil(db.from("temuan").insert({ ...baris, id: "t2", aturan_no: 11, lokasi: "kemasan", kutipan: null, tindakan: "lengkapi" }));
    await harusDitolak(db.from("temuan").insert({ ...baris, id: "t3", kutipan: null }), CEK);
    await harusDitolak(db.from("temuan").insert({ ...baris, id: "t3", kutipan: "" }), CEK);
    await harusDitolak(db.from("temuan").insert({ ...baris, id: "t3", aturan_no: 13 }), CEK);
    await harusDitolak(db.from("temuan").insert({ ...baris, id: "t3", lokasi: "foto" }), CEK);
    await harusDitolak(db.from("temuan").insert({ ...baris, id: "t3", tindakan: "abaikan" }), CEK);
  });
  await uji("draf: teks tidak bisa diubah, terkunci setelah diperiksa, menolak versi 0", async () => {
    await hasil(db.from("draf").insert({ produk_kunci: p.kunci, versi: 1, ...TEKS }));
    const draf = () => db.from("draf");
    await harusDitolak(draf().update({ judul: "Diganti" }).eq("produk_kunci", p.kunci), DITOLAK_FUNGSI, /tidak boleh diubah/);
    await hasil(draf().update({ kata_baru: ["renyah"], sisa_temuan: [], sudah_diperiksa: true }).eq("produk_kunci", p.kunci));
    await harusDitolak(draf().update({ kata_baru: [] }).eq("produk_kunci", p.kunci), DITOLAK_FUNGSI, /sudah diperiksa/);
    await harusDitolak(draf().insert({ produk_kunci: p.kunci, versi: 0, ...TEKS }), CEK);
  });

  console.log("\n--- ambil_giliran dan selesai_giliran");
  let g;
  await uji("ambil_giliran: produk baru boleh, status jadi diperiksa, dikunci sekitar 2 menit", async () => {
    g = (await buatProduk()).kunci;
    assert.equal(await ambil(g), true);
    const x = await baca(g);
    assert.equal(x.status, "diperiksa");
    assert.equal(x.jumlah_langkah, 1);
    const detik = (Date.parse(x.dikunci_sampai) - Date.now()) / 1000;
    assert.ok(detik > 30 && detik < 210, `sisa kunci ${detik} detik`);
  });
  await uji("ambil_giliran: ditolak selama masih terkunci", async () => {
    assert.equal(await ambil(g), false);
  });
  await uji("ambil_giliran: 5 panggilan bersamaan, hanya 1 yang lolos", async () => {
    const { kunci } = await buatProduk();
    const jawaban = await Promise.all(Array.from({ length: 5 }, () => ambil(kunci)));
    assert.equal(jawaban.filter(Boolean).length, 1, JSON.stringify(jawaban));
  });
  await uji("selesai_giliran: menyimpan status dan membuka kunci", async () => {
    await hasil(selesai(g, "diperiksa"));
    assert.equal((await baca(g)).dikunci_sampai, null);
    assert.equal(await ambil(g), true);
    assert.equal((await baca(g)).jumlah_langkah, 2);
  });
  await uji("selesai_giliran: menolak status asing, kunci tetap terpasang", async () => {
    await harusDitolak(selesai(g, "selesai"), CEK);
    assert.notEqual((await baca(g)).dikunci_sampai, null);
  });
  await uji("ambil_giliran: kunci kedaluwarsa boleh diambil lagi", async () => {
    await hasil(ubah(g, { dikunci_sampai: new Date(Date.now() - 600_000).toISOString() }));
    assert.equal(await ambil(g), true);
  });
  await uji("ambil_giliran: ditolak saat siap_ditinjau; dari gagal hitungan mulai dari 1", async () => {
    await hasil(selesai(g, "siap_ditinjau"));
    assert.equal(await ambil(g), false);
    await hasil(ubah(g, { status: "gagal" }));
    assert.equal(await ambil(g), true);
    assert.equal((await baca(g)).jumlah_langkah, 1);
  });
  await uji("ambil_giliran: langkah ke-20 boleh, ke-21 ditolak dan status jadi gagal", async () => {
    await hasil(ubah(g, { jumlah_langkah: 19, dikunci_sampai: null }));
    assert.equal(await ambil(g), true);
    await hasil(selesai(g, "diperiksa"));
    assert.equal(await ambil(g), false);
    assert.equal((await baca(g)).status, "gagal");
  });
  await uji("ambil_giliran: ID yang tidak ada ditolak", async () => {
    assert.equal(await ambil(randomUUID()), false);
  });

  console.log("\n--- putuskan dan gerbang tayang");
  await uji("status tayang tidak bisa dipaksa lewat insert atau update", async () => {
    await harusDitolak(db.from("produk").insert(isiProduk({ status: "tayang", kemasan: KEMASAN })), DITOLAK_FUNGSI, /belum siap/);
    const k = await buatSiap();
    await harusDitolak(ubah(k, { status: "tayang" }), DITOLAK_FUNGSI, /belum disetujui/);
  });
  await uji("ditolak: produk belum siap ditinjau", async () => {
    const { kunci } = await buatProduk({ kemasan: KEMASAN });
    await harusDitolak(putuskan(kunci, "setuju"), DITOLAK_FUNGSI, /belum siap/);
    assert.equal((await isiTabel("keputusan", kunci)).length, 0);
  });
  await uji("ditolak: draf belum diperiksa", async () => {
    await harusGagalTayang(await buatSiap({ diperiksa: false }), /belum diperiksa/);
  });
  await uji("ditolak: versi draf yang disetujui bukan yang terbaru", async () => {
    const k = await buatSiap();
    await hasil(db.from("draf").insert({ produk_kunci: k, versi: 2, ...TEKS, sudah_diperiksa: true }));
    await harusGagalTayang(k, /belum disetujui/, 1);
  });
  await uji("ditolak: ada kata baru yang belum dicentang penjual", async () => {
    await harusGagalTayang(await buatSiap({ kataBaru: ["renyah"] }), /Kata baru/);
  });
  await uji("ditolak: isi kemasan belum dikonfirmasi", async () => {
    await harusGagalTayang(await buatSiap({ kemasan: { ...KEMASAN, dikonfirmasi_penjual: false } }), /belum dikonfirmasi/);
  });
  await uji("ditolak: 7 keterangan wajib yang kosong, termasuk izin_edar null", async () => {
    for (const kolom of ["nama_produk", "daftar_bahan", "berat_bersih", "produsen", "produksi", "kedaluwarsa", "izin_edar"]) {
      await harusGagalTayang(await buatSiap({ kemasan: { ...KEMASAN, [kolom]: null } }), new RegExp(`belum lengkap: ${kolom}`));
    }
    await harusGagalTayang(await buatSiap({ kemasan: { ...KEMASAN, daftar_bahan: [] } }), /daftar_bahan/);
  });
  await uji("ditolak: pilihan selain setuju atau batal", async () => {
    await harusDitolak(putuskan(await buatSiap(), "mungkin"), CEK);
  });
  await uji("berhasil: setuju membuat produk tayang, keputusan tersimpan, tidak bisa diputuskan lagi", async () => {
    const k = await buatSiap({ kataBaru: ["renyah"] });
    await hasil(putuskan(k, "setuju", 1, true));
    assert.equal((await baca(k)).status, "tayang");
    const [kep] = await isiTabel("keputusan", k);
    assert.equal(kep.pilihan, "setuju");
    assert.equal(kep.kata_baru_diperiksa, true);
    await harusDitolak(putuskan(k, "batal"), DITOLAK_FUNGSI, /sudah diputuskan/);
    assert.equal(await ambil(k), false);
    await hasil(selesai(k, "gagal"));
    assert.equal((await baca(k)).status, "tayang");
  });
  await uji("berhasil: batal membuat produk dibatalkan", async () => {
    const k = await buatSiap();
    await hasil(putuskan(k, "batal"));
    assert.equal((await baca(k)).status, "dibatalkan");
  });
  await uji("ditolak: memutuskan produk yang tidak ada", async () => {
    await harusDitolak(putuskan(randomUUID(), "setuju"), DITOLAK_FUNGSI, /tidak ditemukan/);
  });

  console.log("\n--- pengaman-tambahan.sql");
  /** Perubahan harus ditolak DAN isi baris tidak berubah. */
  const harusTetap = async (kunci, isi) => {
    const lama = await baca(kunci);
    const { error } = await ubah(kunci, isi);
    assert.ok(error, `perubahan ${Object.keys(isi)} diterima, seharusnya ditolak`);
    console.log(`       ${Object.keys(isi)} ditolak: ${error.code} ${error.message}`);
    assert.deepEqual(await baca(kunci), lama);
  };
  const buatTayang = async () => {
    const k = await buatSiap();
    await hasil(putuskan(k, "setuju"));
    return k;
  };
  await uji("produk tayang: kemasan tidak bisa dikosongkan atau diganti", async () => {
    const k = await buatTayang();
    await harusTetap(k, { kemasan: {} });
    await harusTetap(k, { kemasan: { ...KEMASAN, nama_produk: "Diganti" } });
  });
  await uji("produk tayang: judul dan deskripsi iklan tidak bisa diganti", async () => {
    const k = await buatTayang();
    await harusTetap(k, { iklan_judul: "Diganti" });
    await harusTetap(k, { iklan_deskripsi: "Diganti" });
  });
  await uji("izin_edar tanpa nomor atau jenis asing ditolak sejak disimpan; null tetap boleh", async () => {
    const PESAN = /izin_edar_lengkap/;
    const { kunci } = await buatProduk({ kemasan: { ...KEMASAN, izin_edar: null } });
    for (const izin_edar of [
      { jenis: "Belum ada", nomor: "" }, { jenis: "MD", nomor: "" }, { jenis: "MD", nomor: "   " }, { jenis: "MD" },
      { jenis: "Belum ada", nomor: "123" }, { jenis: "SP", nomor: "123" }, { nomor: "123" },
    ]) {
      const kemasan = { ...KEMASAN, izin_edar };
      await harusDitolak(db.from("produk").insert(isiProduk({ kemasan })), CEK, PESAN);
      await harusDitolak(ubah(kunci, { kemasan }), CEK, PESAN);
    }
    assert.equal((await baca(kunci)).kemasan.izin_edar, null);
  });
  await uji("pengaman tidak menghalangi perubahan sebelum tayang", async () => {
    const k = await buatSiap();
    await hasil(ubah(k, { kemasan: { ...KEMASAN, nama_produk: "Diperbaiki" }, iklan_judul: "Diperbaiki" }));
    assert.equal((await baca(k)).iklan_judul, "Diperbaiki");
  });

  await uji("produk dibatalkan: kemasan dan teks iklan tidak bisa diganti", async () => {
    const k = await buatSiap();
    await hasil(putuskan(k, "batal"));
    await harusTetap(k, { kemasan: {} });
    await harusTetap(k, { iklan_deskripsi: "Diganti" });
  });
} finally {
  console.log("\n--- Bersih-bersih");
  await uji("data uji terhapus dari keenam tabel, isi tabel kembali seperti semula", async () => {
    const milik = await hasil(db.from("produk").delete().eq("sesi_id", SESI).select("kunci"));
    console.log(`       ${milik.length} produk uji dihapus (tabel lain ikut terhapus otomatis)`);
    for (const t of TABEL.slice(1)) {
      const sisa = await hasil(db.from(t).select("produk_kunci").in("produk_kunci", milik.map((m) => m.kunci)));
      assert.equal(sisa.length, 0, `${t} masih menyisakan ${sisa.length} baris`);
    }
    for (const t of TABEL) assert.equal(await hitung(t), sebelum[t], `jumlah baris ${t} berubah`);
  });
  console.log(`\nLulus ${lulus}, gagal ${gagal}. ID pengunjung uji: ${SESI}`);
  process.exitCode = gagal === 0 ? 0 : 1;
}
