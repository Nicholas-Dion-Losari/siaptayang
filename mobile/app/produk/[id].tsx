// Versi awal: semua bagian sudah tampil. Ganti satu per satu dengan komponen di folder components.
import { Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { ambilProduk, jalankanSampaiBerhenti, keteranganKurang, kirimKeputusan, type Produk } from "../../lib/data";

export default function LayarProduk() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [produk, setProduk] = useState<Produk | null>(null);
  const [galat, setGalat] = useState("");
  const [sudahDiperiksa, setSudahDiperiksa] = useState(false);
  const catat = (e: Error) => setGalat(e.message);

  useEffect(() => {
    ambilProduk(id)
      .then((p) => {
        setProduk(p);
        // Lanjutkan pemeriksaan yang terputus, misalnya karena aplikasi ditutup.
        if (p.status === "diperiksa") return jalankanSampaiBerhenti(id, setProduk);
      })
      .catch((e: Error) => setGalat(e.message));
  }, [id]);

  if (galat) return <Text accessibilityRole="alert" style={g.layar}>{galat}</Text>;
  if (!produk) return <Text style={g.layar}>Memuat...</Text>;

  const { draf } = produk;
  const kurang = keteranganKurang(produk.kemasan);
  const kataBaru = draf?.kata_baru ?? [];
  const bisaSetuju =
    produk.status === "siap_ditinjau" && draf !== null && kurang.length === 0 && (kataBaru.length === 0 || sudahDiperiksa);

  return (
    <ScrollView contentContainerStyle={g.layar}>
      <Stack.Screen options={{ title: "Hasil pemeriksaan" }} />
      <Text style={g.judul}>{produk.iklan.judul}</Text>
      <Text>Status: {produk.status}</Text>
      {produk.status === "gagal" && (
        <View accessibilityRole="alert">
          <Text>Pemeriksaan gagal. Datamu masih tersimpan.</Text>
          <Pressable style={g.tombol} onPress={() => jalankanSampaiBerhenti(id, setProduk).catch(catat)}><Text>Coba lagi</Text></Pressable>
        </View>
      )}

      <Text style={g.sub}>Pertanyaan agen</Text>
      {produk.pertanyaan.map((q) => <Text key={q.id}>{q.teks} ({q.jawaban ?? "belum dijawab"})</Text>)}

      <Text style={g.sub}>Temuan</Text>
      {produk.temuan.map((t) => (
        <Text key={t.id} testID="temuan">Aturan {t.aturan_no}, {t.status}: {t.kutipan ?? t.pembanding}. {t.alasan} Tindakan: {t.tindakan}.</Text>
      ))}

      <Text style={g.sub}>Versi baru</Text>
      <Text>{draf ? `${draf.judul}: ${draf.deskripsi}` : "Belum ada draf."}</Text>
      {kataBaru.length > 0 && (
        <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: sudahDiperiksa }} style={g.tombol} onPress={() => setSudahDiperiksa(!sudahDiperiksa)}>
          <Text>{sudahDiperiksa ? "☑" : "☐"} Kata baru dari AI: {kataBaru.join(", ")}. Saya sudah memeriksa bahwa ini benar.</Text>
        </Pressable>
      )}
      {kurang.length > 0 && <Text accessibilityRole="alert">Belum bisa tayang. Label kurang: {kurang.join(", ")}.</Text>}
      <Pressable
        accessibilityRole="button" testID="setuju" style={[g.utama, !bisaSetuju && g.mati]} disabled={!bisaSetuju}
        onPress={() => draf && kirimKeputusan(id, "setuju", draf.versi, sudahDiperiksa).then(setProduk).catch(catat)}
      >
        <Text style={g.teksUtama}>Setujui dan tayangkan</Text>
      </Pressable>

      <Text style={g.sub}>Riwayat agen</Text>
      {produk.langkah.map((l) => <Text key={l.urutan} testID="langkah">{l.urutan}. {l.tool}: {l.ringkasan} ({l.status})</Text>)}
    </ScrollView>
  );
}

const g = StyleSheet.create({
  layar: { padding: 16, gap: 10 },
  judul: { fontSize: 22, fontWeight: "700" },
  sub: { fontSize: 16, fontWeight: "600", marginTop: 12 },
  tombol: { borderWidth: 1, borderColor: "#999", borderRadius: 8, padding: 12, minHeight: 48, justifyContent: "center" },
  utama: { backgroundColor: "#111", borderRadius: 8, padding: 14, minHeight: 48, alignItems: "center" },
  teksUtama: { color: "#fff", fontWeight: "600" },
  mati: { opacity: 0.4 },
});
