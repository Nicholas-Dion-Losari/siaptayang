import * as ImagePicker from "expo-image-picker";
import { Stack, useRouter } from "expo-router";
import { useState } from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { unggahProduk, type FotoLokal } from "../lib/data";

export default function LayarUnggah() {
  const router = useRouter();
  const [foto, setFoto] = useState<FotoLokal[]>([]);
  const [judul, setJudul] = useState("");
  const [deskripsi, setDeskripsi] = useState("");
  const [galat, setGalat] = useState("");

  async function ambilFoto(dari: "kamera" | "galeri") {
    setGalat("");
    if (dari === "kamera") {
      const izin = await ImagePicker.requestCameraPermissionsAsync();
      if (!izin.granted) return setGalat("Izinkan kamera, atau pilih foto dari galeri.");
    }
    const hasil = dari === "kamera"
      ? await ImagePicker.launchCameraAsync({ quality: 0.7 })
      : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.7, allowsMultipleSelection: true });
    if (hasil.canceled) return;
    setFoto((lama) => [...lama, ...hasil.assets.map((a, i) => ({
      uri: a.uri, nama: a.fileName ?? `kemasan-${lama.length + i + 1}.jpg`, tipe: a.mimeType ?? "image/jpeg",
    }))]);
  }

  async function kirim() {
    try {
      const { id } = await unggahProduk(foto, judul, deskripsi);
      router.push(`/produk/${id}`);
    } catch (e) {
      setGalat((e as Error).message);
    }
  }

  const lengkap = foto.length > 0 && judul.trim() !== "" && deskripsi.trim() !== "";

  return (
    <ScrollView contentContainerStyle={g.layar} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: "Rapiklan" }} />
      <Text style={g.judul}>Rapikan iklanmu sebelum tayang</Text>
      <View style={g.baris}>
        <Pressable style={g.tombol} onPress={() => ambilFoto("kamera")}><Text>Potret kemasan</Text></Pressable>
        <Pressable style={g.tombol} onPress={() => ambilFoto("galeri")}><Text>Pilih dari galeri</Text></Pressable>
      </View>
      <View style={g.baris}>{foto.map((f) => <Image key={f.uri} source={{ uri: f.uri }} style={g.foto} />)}</View>
      <TextInput style={g.isian} placeholder="Judul iklan" value={judul} onChangeText={setJudul} />
      <TextInput style={[g.isian, g.tinggi]} placeholder="Deskripsi iklan" value={deskripsi} onChangeText={setDeskripsi} multiline />
      {galat !== "" && <Text accessibilityRole="alert">{galat}</Text>}
      <Pressable style={[g.utama, !lengkap && g.mati]} disabled={!lengkap} onPress={kirim}>
        <Text style={g.teksUtama}>Siapkan produk ini untuk tayang</Text>
      </Pressable>
      <Pressable style={g.tombol} onPress={() => router.push("/produk/demo-1")}><Text>Coba contoh</Text></Pressable>
    </ScrollView>
  );
}

const g = StyleSheet.create({
  layar: { padding: 16, gap: 16 },
  judul: { fontSize: 22, fontWeight: "700" },
  baris: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  tombol: { borderWidth: 1, borderColor: "#999", borderRadius: 8, padding: 12, minHeight: 48, justifyContent: "center", alignItems: "center" },
  foto: { width: 88, height: 88, borderRadius: 8 },
  isian: { borderWidth: 1, borderColor: "#999", borderRadius: 8, padding: 12, fontSize: 16 },
  tinggi: { minHeight: 120, textAlignVertical: "top" },
  utama: { backgroundColor: "#111", borderRadius: 8, padding: 14, minHeight: 48, alignItems: "center" },
  teksUtama: { color: "#fff", fontWeight: "600" },
  mati: { opacity: 0.4 },
});
