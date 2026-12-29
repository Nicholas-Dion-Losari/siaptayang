import { Stack, useRouter } from "expo-router";
import { useState } from "react";
import { Image, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { PAKAI_CONTOH, unggahProduk } from "../lib/data";
import { MAKS_FOTO, pilihFoto, type FotoLokal } from "../lib/foto";
import { g } from "../lib/gaya";

const CONTOH = PAKAI_CONTOH
  ? [["demo-1", "Contoh 1: ada temuan"], ["demo-2", "Contoh 2: perlu jawaban"], ["demo-3", "Contoh 3: sudah tayang"], ["demo-4", "Contoh 4: pemeriksaan gagal"]]
  : [["demo-1", "Coba contoh"]];

export default function LayarUnggah() {
  const router = useRouter();
  const [foto, setFoto] = useState<FotoLokal[]>([]);
  const [judul, setJudul] = useState("");
  const [deskripsi, setDeskripsi] = useState("");
  const [galat, setGalat] = useState("");
  const [mengirim, setMengirim] = useState(false);
  const sisa = MAKS_FOTO - foto.length;

  async function ambilFoto(dari: "kamera" | "galeri") {
    setGalat("");
    try {
      const baru = await pilihFoto(dari, sisa);
      setFoto((lama) => [...lama, ...baru].slice(0, MAKS_FOTO));
    } catch (e) {
      setGalat((e as Error).message);
    }
  }

  async function kirim() {
    setGalat("");
    setMengirim(true);
    try {
      const { id } = await unggahProduk(foto, judul.trim(), deskripsi.trim());
      router.push(`/produk/${id}`);
    } catch (e) {
      setGalat((e as Error).message);
    } finally {
      setMengirim(false);
    }
  }

  const bisaKirim = !mengirim && foto.length > 0 && judul.trim() !== "" && deskripsi.trim() !== "";

  return (
    <ScrollView contentContainerStyle={g.layar} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: "Rapiklan" }} />
      <Text style={g.judul}>Rapikan iklanmu sebelum tayang</Text>
      <View style={g.baris}>
        <Pressable accessibilityRole="button" style={[g.tombol, sisa === 0 && g.mati]} disabled={sisa === 0} onPress={() => ambilFoto("kamera")}><Text>Potret kemasan</Text></Pressable>
        <Pressable accessibilityRole="button" style={[g.tombol, sisa === 0 && g.mati]} disabled={sisa === 0} onPress={() => ambilFoto("galeri")}><Text>Pilih dari galeri</Text></Pressable>
      </View>
      <Text>{foto.length} dari {MAKS_FOTO} foto. Foto semua sisi kemasan. Ketuk foto untuk menghapusnya.</Text>
      <View style={g.baris}>
        {foto.map((f, i) => (
          <Pressable key={`${f.uri}-${i}`} accessibilityRole="button" accessibilityLabel={`Hapus foto ${i + 1}`} onPress={() => setFoto(foto.filter((_, n) => n !== i))}>
            <Image source={{ uri: f.uri }} style={g.foto} />
          </Pressable>
        ))}
      </View>
      <TextInput style={g.isian} placeholder="Judul iklan" value={judul} onChangeText={setJudul} />
      <TextInput style={[g.isian, g.tinggi]} placeholder="Deskripsi iklan" value={deskripsi} onChangeText={setDeskripsi} multiline />
      {galat !== "" && <Text accessibilityRole="alert">{galat}</Text>}
      <Pressable accessibilityRole="button" style={[g.utama, !bisaKirim && g.mati]} disabled={!bisaKirim} onPress={kirim}>
        <Text style={g.teksUtama}>{mengirim ? "Mengirim foto..." : "Siapkan produk ini untuk tayang"}</Text>
      </Pressable>
      {CONTOH.map(([id, nama]) => (
        <Pressable key={id} accessibilityRole="button" style={g.tombol} onPress={() => router.push(`/produk/${id}`)}><Text>{nama}</Text></Pressable>
      ))}
      <Pressable accessibilityRole="button" style={g.tombol} onPress={() => router.push("/toko")}><Text>Lihat toko simulasi</Text></Pressable>
    </ScrollView>
  );
}
