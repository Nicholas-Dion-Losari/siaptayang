// Keadaan satu produk di layar: memuat, menyimpan, dan menjalankan pemeriksaan.
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ambilProduk, jalankanSampaiBerhenti, kirimKeputusan, perluDiperiksa, tungguPanggilan, type Produk,
} from "./data";
import { catatProduk } from "./produk-saya";

export function usePemeriksaan(id: string) {
  const [produk, setProduk] = useState<Produk | null>(null);
  const [galat, setGalat] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [memeriksa, setMemeriksa] = useState(false);
  const kendali = useRef(new AbortController());

  /** Semua aksi lewat sini. Kalau hasilnya "baru" atau "diperiksa", pemeriksaan langsung dilanjutkan. */
  const jalankan = useCallback(async (kerja: () => Promise<Produk>, paksaPeriksa = false): Promise<boolean> => {
    const sinyal = kendali.current.signal;
    let tersimpan = false;
    setSibuk(true);
    setGalat("");
    try {
      const p = await kerja();
      tersimpan = true;
      if (sinyal.aborted) return true;
      if (paksaPeriksa || perluDiperiksa(p)) {
        setMemeriksa(true);
        setProduk(p);
        await jalankanSampaiBerhenti(id, setProduk, sinyal);
      } else {
        setProduk(p);
      }
    } catch (e) {
      if (!sinyal.aborted) setGalat((e as Error).message);
    } finally {
      if (!sinyal.aborted) {
        setSibuk(false);
        setMemeriksa(false);
      }
    }
    return tersimpan;
  }, [id]);

  const muat = useCallback(() => jalankan(async () => {
    const p = await ambilProduk(id);
    await catatProduk(p).catch(() => {});
    return p;
  }), [id, jalankan]);

  useEffect(() => {
    const ini = new AbortController();
    kendali.current = ini;
    void muat();
    return () => ini.abort();
  }, [muat]);

  /** Boleh kapan saja, juga saat agen sedang bekerja. */
  const batalkan = useCallback(() => {
    kendali.current.abort();
    kendali.current = new AbortController();
    setMemeriksa(false);
    return jalankan(async () => {
      await tungguPanggilan(id);
      const terbaru = await ambilProduk(id);
      return kirimKeputusan(id, "batal", terbaru.draf?.versi ?? 0);
    });
  }, [id, jalankan]);

  return { produk, galat, sibuk, memeriksa, jalankan, muat, batalkan };
}
