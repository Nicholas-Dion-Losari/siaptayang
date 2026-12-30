// Balasan API: CORS, bentuk galat, dan pemeriksaan ID pengunjung.

// Aman dibuka untuk semua alamat: tidak ada cookie. Data hanya terbuka bagi yang tahu ID pengunjungnya.
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PATCH, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, X-ID-Pengguna",
  "Access-Control-Max-Age": "86400",
};

export const jawab = (isi: unknown, status = 200) =>
  Response.json(isi, { status, headers: { ...CORS, "Cache-Control": "no-store" } });

/** Browser bertanya lewat OPTIONS dulu sebelum mengirim header X-ID-Pengguna. */
export const opsi = () => new Response(null, { status: 204, headers: CORS });

/** Galat yang pesannya boleh dilihat pengguna. */
export class Galat extends Error {
  constructor(public status: number, pesan: string) {
    super(pesan);
  }
}

export function ambilSesi(request: Request): string {
  const id = request.headers.get("X-ID-Pengguna") ?? "";
  if (!/^[0-9a-f]{32}$/.test(id)) throw new Galat(400, "Header X-ID-Pengguna tidak sah.");
  return id;
}

/** Semua galat lewat sini, supaya balasannya tetap membawa header CORS. */
export async function tangani(kerja: () => Promise<Response>): Promise<Response> {
  try {
    return await kerja();
  } catch (e) {
    if (e instanceof Galat) return jawab({ galat: e.message }, e.status);
    // Hanya pesan galat yang dicatat: tanpa isi kiriman, foto, atau kunci.
    console.error("Galat server:", e instanceof Error ? e.message : "tidak dikenal");
    return jawab({ galat: "Terjadi kesalahan di server. Coba lagi." }, 500);
  }
}
