// Tiruan Supabase di memori, hanya sebatas yang dipakai kode server. Untuk tes saja.
type Baris = Record<string, unknown>;

export function supabasePalsu() {
  const tabel: Record<string, Baris[]> = {};
  const foto = new Map<string, Uint8Array>();
  let nomor = 0;

  function from(nama: string) {
    const semua = (tabel[nama] ??= []);
    const saring: [string, unknown][] = [];
    let aksi: "baca" | "tambah" | "ubah" | "hapus" = "baca";
    let isi: Baris[] = [];
    let satu = false;
    let urut: [string, boolean] | undefined;

    const kembar = (b: Baris, kecuali?: Baris) =>
      nama === "produk" && semua.some((x) => x !== kecuali && x.sesi_id === b.sesi_id && x.id === b.id);
    const galatKembar = { data: null, error: { code: "23505", message: "duplicate key" } };

    function jalankan() {
      const cocok = () => semua.filter((b) => saring.every(([k, v]) => b[k] === v));
      let data: Baris[];
      if (aksi === "tambah") {
        if (isi.some((b) => kembar(b))) return galatKembar;
        data = isi.map((b) => (nama === "produk" ? { kunci: `k${++nomor}`, status: "baru", putaran: 0, ...b } : { ...b }));
        semua.push(...data);
      } else if (aksi === "ubah") {
        data = cocok();
        if (data.some((b) => kembar({ ...b, ...isi[0] }, b))) return galatKembar;
        data.forEach((b) => Object.assign(b, isi[0]));
      } else if (aksi === "hapus") {
        data = cocok();
        tabel[nama] = semua.filter((b) => !data.includes(b));
        // Sama seperti "on delete cascade".
        for (const t of Object.keys(tabel)) tabel[t] = tabel[t].filter((b) => !data.some((d) => d.kunci && d.kunci === b.produk_kunci));
      } else {
        data = cocok();
        if (urut) {
          const [kolom, naik] = urut;
          data = [...data].sort((a, b) => ((a[kolom] as number) - (b[kolom] as number)) * (naik ? 1 : -1));
        }
      }
      return { data: structuredClone(satu ? (data[0] ?? null) : data), error: null };
    }

    const kueri = {
      select: () => kueri,
      insert: (b: Baris | Baris[]) => ((aksi = "tambah"), (isi = [b].flat()), kueri),
      update: (b: Baris) => ((aksi = "ubah"), (isi = [b]), kueri),
      delete: () => ((aksi = "hapus"), kueri),
      eq: (k: string, v: unknown) => (saring.push([k, v]), kueri),
      order: (k: string, o: { ascending: boolean }) => ((urut = [k, o.ascending]), kueri),
      limit: () => kueri,
      single: () => ((satu = true), kueri),
      maybeSingle: () => ((satu = true), kueri),
      then: <T>(selesai: (h: ReturnType<typeof jalankan>) => T) => Promise.resolve(jalankan()).then(selesai),
    };
    return kueri;
  }

  const storage = {
    from: () => ({
      upload: async (jalur: string, isi: Uint8Array) => (foto.set(jalur, isi), { error: null }),
      remove: async (jalur: string[]) => (jalur.forEach((j) => foto.delete(j)), { error: null }),
      createSignedUrls: async (jalur: string[]) => ({
        data: jalur.map((path) => ({ path, signedUrl: `https://contoh.invalid/${path}?token=uji` })),
        error: null,
      }),
    }),
  };

  return { from, storage, tabel, foto };
}
