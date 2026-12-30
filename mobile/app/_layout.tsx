import Feather from "@expo/vector-icons/Feather";
import { PlusJakartaSans_400Regular } from "@expo-google-fonts/plus-jakarta-sans/400Regular";
import { PlusJakartaSans_600SemiBold } from "@expo-google-fonts/plus-jakarta-sans/600SemiBold";
import { PlusJakartaSans_700Bold } from "@expo-google-fonts/plus-jakarta-sans/700Bold";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { muatIklanBaru } from "../lib/iklan-baru";
import { warna } from "../lib/tema";

export default function Tata() {
  const [hurufSiap, hurufGagal] = useFonts({ ...Feather.font, PlusJakartaSans_400Regular, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold });
  const [isiSiap, setIsiSiap] = useState(false);
  useEffect(() => { void muatIklanBaru().finally(() => setIsiSiap(true)); }, []);

  // Kalau huruf gagal dimuat, aplikasi tetap jalan dengan huruf bawaan ponsel.
  if ((!hurufSiap && !hurufGagal) || !isiSiap) return <View style={{ flex: 1, backgroundColor: warna.kertas }} />;
  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: warna.kertas } }} />
    </>
  );
}
