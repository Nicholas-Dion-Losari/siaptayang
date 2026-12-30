import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { BarMemeriksa } from "../../components/BarMemeriksa";
import { KartuDraf } from "../../components/KartuDraf";
import { KartuKemasan } from "../../components/KartuKemasan";
import { KartuPertanyaan } from "../../components/KartuPertanyaan";
import { Layar } from "../../components/Layar";
import {
  ambilProduk, jalankanSampaiBerhenti, keteranganKurang, kirimJawaban, kirimKeputusan, koreksiKemasan, perluDiperiksa,
  tungguPanggilan, ubahDraf, type Produk,
} from "../../lib/data";
import { g } from "../../lib/gaya";

export default function LayarProduk() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [produk, setProduk] = useState<Produk | null>(null);
  const [galat, setGalat] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [memeriksa, setMemeriksa] = useState(false);
  const [versiDiperiksa, setVersiDiperiksa] = useState<number | null>(null);
  const [tanyaBatal, setTanyaBatal] = useState(false);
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
      setProduk(p);
      if (paksaPeriksa || perluDiperiksa(p)) {
        setMemeriksa(true);
        await jalankanSampaiBerhenti(id, setProduk, sinyal);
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

  useEffect(() => {
    const ini = new AbortController();
    kendali.current = ini;
    void jalankan(() => ambilProduk(id));
    return () => ini.abort();
  }, [id, jalankan]);

  function batalkan() {
    kendali.current.abort();
    kendali.current = new AbortController();
    setTanyaBatal(false);
    setMemeriksa(false);
    void jalankan(async () => {
      await tungguPanggilan(id);
      const terbaru = await ambilProduk(id);
      return kirimKeputusan(id, "batal", terbaru.draf?.versi ?? 0);
    });
  }

  const judulLayar = <Stack.Screen options={{ title: "Hasil pemeriksaan" }} />;
  if (!produk) {
    return (
      <View style={g.layar}>
        {judulLayar}
        <Text accessibilityRole={galat ? "alert" : undefined}>{galat || "Memuat..."}</Text>
        {galat !== "" && <Pressable style={g.tombol} onPress={() => jalankan(() => ambilProduk(id))}><Text>Coba lagi</Text></Pressable>}
      </View>
    );
  }

  const { draf, status } = produk;
  const selesai = status === "tayang" || status === "dibatalkan";
  const bisaUbah = !sibuk && (status === "perlu_jawaban" || status === "siap_ditinjau");
  const kurang = keteranganKurang(produk.kemasan);
  const kataBaru = draf?.kata_baru ?? [];
  const sudahDiperiksa = draf !== null && versiDiperiksa === draf.versi;
  const bisaSetuju =
    !sibuk && status === "siap_ditinjau" && draf !== null && kurang.length === 0 && (kataBaru.length === 0 || sudahDiperiksa);

  return (
    <View style={{ flex: 1 }}>
      {judulLayar}
      {memeriksa && <BarMemeriksa />}
      <Layar>
        <Text style={g.judul}>{produk.iklan.judul}</Text>
        <Text testID="status">Status: {status}</Text>
        {sibuk && !memeriksa && <Text>Sebentar, sedang diproses...</Text>}
        {galat !== "" && <Text accessibilityRole="alert">{galat}</Text>}
        {status === "gagal" && !sibuk && <Text accessibilityRole="alert">Pemeriksaan gagal. Datamu masih tersimpan.</Text>}
        {!sibuk && (status === "gagal" || perluDiperiksa(produk)) && (
          <Pressable accessibilityRole="button" style={g.tombol} onPress={() => jalankan(() => ambilProduk(id), status === "gagal")}><Text>Coba lagi</Text></Pressable>
        )}

        {produk.pertanyaan.length > 0 && <Text style={g.sub}>Pertanyaan agen</Text>}
        {produk.pertanyaan.map((q) => (
          <KartuPertanyaan key={q.id} pertanyaan={q} bisaJawab={bisaUbah} saatJawab={(j) => void jalankan(() => kirimJawaban(id, q.id, j))} />
        ))}

        <Text style={g.sub}>Isi kemasan</Text>
        <KartuKemasan kemasan={produk.kemasan} bisaUbah={bisaUbah} saatSimpan={(k) => jalankan(() => koreksiKemasan(id, k))} />

        <Text style={g.sub}>Temuan</Text>
        {produk.temuan.length === 0 && <Text>{perluDiperiksa(produk) ? "Belum ada hasil." : "Tidak ada temuan."}</Text>}
        {produk.temuan.map((t) => (
          <Text key={t.id} testID="temuan">Aturan {t.aturan_no}, {t.status}: {t.kutipan ?? t.pembanding}. {t.alasan} Tindakan: {t.tindakan}.</Text>
        ))}

        <Text style={g.sub}>Versi baru</Text>
        {draf
          ? <KartuDraf draf={draf} bisaUbah={bisaUbah && status === "siap_ditinjau"} saatSimpan={(j, d) => jalankan(() => ubahDraf(id, j, d))} />
          : <Text>Belum ada draf.</Text>}
        {!selesai && draf && kataBaru.length > 0 && (
          <Pressable
            accessibilityRole="checkbox" accessibilityState={{ checked: sudahDiperiksa }} style={g.tombol}
            onPress={() => setVersiDiperiksa(sudahDiperiksa ? null : draf.versi)}
          >
            <Text>{sudahDiperiksa ? "☑" : "☐"} Kata baru dari AI: {kataBaru.join(", ")}. Saya sudah memeriksa bahwa ini benar.</Text>
          </Pressable>
        )}

        {!selesai && (
          <>
            {kurang.length > 0 && !perluDiperiksa(produk) && <Text accessibilityRole="alert">Belum bisa tayang. Label kurang: {kurang.join(", ")}.</Text>}
            <Pressable
              accessibilityRole="button" testID="setuju" style={[g.utama, !bisaSetuju && g.mati]} disabled={!bisaSetuju}
              onPress={() => draf && jalankan(() => kirimKeputusan(id, "setuju", draf.versi, sudahDiperiksa))}
            >
              <Text style={g.teksUtama}>Setujui dan tayangkan</Text>
            </Pressable>
            {tanyaBatal ? (
              <View style={g.kotak}>
                <Text>Batalkan produk ini? Produk tidak akan tayang.</Text>
                <View style={g.baris}>
                  <Pressable accessibilityRole="button" style={g.tombol} onPress={batalkan}><Text>Ya, batalkan</Text></Pressable>
                  <Pressable accessibilityRole="button" style={g.tombol} onPress={() => setTanyaBatal(false)}><Text>Tidak jadi</Text></Pressable>
                </View>
              </View>
            ) : (
              <Pressable accessibilityRole="button" style={g.tombol} onPress={() => setTanyaBatal(true)}><Text>Batalkan produk</Text></Pressable>
            )}
          </>
        )}
        {status === "tayang" && <Pressable accessibilityRole="button" style={g.utama} onPress={() => router.push("/toko")}><Text style={g.teksUtama}>Lihat di toko</Text></Pressable>}

        <Text style={g.sub}>Riwayat agen</Text>
        {produk.langkah.map((l) => <Text key={l.urutan} testID="langkah">{l.urutan}. {l.tool}: {l.ringkasan} ({l.status})</Text>)}
      </Layar>
    </View>
  );
}
