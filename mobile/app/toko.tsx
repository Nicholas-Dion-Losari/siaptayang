import { Stack, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Image, Pressable, ScrollView, Text, View } from "react-native";
import { ambilToko, type Produk } from "../lib/data";
import { g } from "../lib/gaya";

export default function LayarToko() {
  const [produk, setProduk] = useState<Produk[] | null>(null);
  const [galat, setGalat] = useState("");

  const muat = useCallback(() => {
    setGalat("");
    ambilToko().then(setProduk).catch((e: Error) => setGalat(e.message));
  }, []);
  useFocusEffect(muat);

  return (
    <ScrollView contentContainerStyle={g.layar}>
      <Stack.Screen options={{ title: "Toko simulasi" }} />
      <Text>Ini toko contoh untuk demo, bukan marketplace sungguhan.</Text>
      {galat !== "" && <Text accessibilityRole="alert">{galat}</Text>}
      {galat !== "" && <Pressable style={g.tombol} onPress={muat}><Text>Coba lagi</Text></Pressable>}
      {!produk && !galat && <Text>Memuat...</Text>}
      {produk?.length === 0 && <Text>Belum ada produk yang tayang.</Text>}
      {/* Yang tampil adalah versi yang disetujui penjual, bukan iklan lamanya. */}
      {produk?.map((p) => p.draf && (
        <View key={p.id} style={g.kotak} testID="barang">
          {p.foto[0]?.startsWith("http") && <Image source={{ uri: p.foto[0] }} style={g.foto} />}
          <Text style={g.sub}>{p.draf.judul}</Text>
          <Text>{p.draf.deskripsi}</Text>
        </View>
      ))}
    </ScrollView>
  );
}
