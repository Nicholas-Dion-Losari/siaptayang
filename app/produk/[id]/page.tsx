"use client";
// Simpan sebagai app/produk/[id]/page.tsx
// Versi awal: semua bagian sudah tampil. Ganti satu per satu dengan komponen di folder components.
import { useParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { ambilProduk, keteranganKurang, kirimKeputusan, type Produk } from "@/lib/data";

function IsiProduk() {
  const { id } = useParams<{ id: string }>();
  const [produk, setProduk] = useState<Produk | null>(null);
  const [galat, setGalat] = useState("");

  useEffect(() => {
    ambilProduk(id).then(setProduk).catch((e: Error) => setGalat(e.message));
  }, [id]);

  if (galat) return <p role="alert">{galat}</p>;
  if (!produk) return <p>Memuat...</p>;

  const { draf } = produk;
  const kurang = keteranganKurang(produk.kemasan);
  const bisaSetuju = produk.status === "siap_ditinjau" && draf !== null && kurang.length === 0;

  return (
    <main className="mx-auto max-w-3xl space-y-6 p-6">
      <h1 className="text-2xl font-bold">{produk.iklan.judul}</h1>
      <p>Status: {produk.status}</p>

      <section>
        <h2 className="font-semibold">Pertanyaan agen</h2>
        <ul>{produk.pertanyaan.map((q) => <li key={q.id}>{q.teks} ({q.jawaban ?? "belum dijawab"})</li>)}</ul>
      </section>

      <section>
        <h2 className="font-semibold">Temuan</h2>
        <ul>{produk.temuan.map((t) => <li key={t.id}>Aturan {t.aturan_no}, {t.status}: {t.kutipan ?? t.pembanding}. {t.alasan}</li>)}</ul>
      </section>

      <section>
        <h2 className="font-semibold">Versi baru</h2>
        <p>{draf ? `${draf.judul}: ${draf.deskripsi}` : "Belum ada draf."}</p>
        {kurang.length > 0 && <p role="alert">Belum bisa tayang. Label kurang: {kurang.join(", ")}.</p>}
        <button
          className="mt-2 rounded border px-4 py-2 disabled:opacity-40"
          disabled={!bisaSetuju}
          onClick={() => draf && kirimKeputusan(id, "setuju", draf.versi).then(setProduk).catch((e: Error) => setGalat(e.message))}
        >
          Setujui dan tayangkan
        </button>
      </section>

      <section>
        <h2 className="font-semibold">Riwayat agen</h2>
        <ol>{produk.langkah.map((l) => <li key={l.urutan}>{l.urutan}. {l.tool}: {l.ringkasan} ({l.status})</li>)}</ol>
      </section>
    </main>
  );
}

// Suspense wajib di sini. Tanpa ini, npm run build gagal di Next.js 16.
export default function HalamanProduk() {
  return (
    <Suspense fallback={<p>Memuat...</p>}>
      <IsiProduk />
    </Suspense>
  );
}
