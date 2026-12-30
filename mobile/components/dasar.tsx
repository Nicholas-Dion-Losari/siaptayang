// Bagian terkecil tampilan: tulisan, tombol, kartu, stabilo, dan pesan.
import Feather from "@expo/vector-icons/Feather";
import type { ComponentProps, ReactNode } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type TextProps, type ViewProps } from "react-native";
import { huruf, warna } from "../lib/tema";

export type NamaIkon = ComponentProps<typeof Feather>["name"];
export const Ikon = ({ nama, besar = 20, warna: w = warna.tinta }: { nama: NamaIkon; besar?: number; warna?: string }) => (
  <Feather name={nama} size={besar} color={w} aria-hidden />
);

type Jenis = "judul" | "sub" | "isi" | "tebal" | "kecil";
export function Teks({ jenis = "isi", style, ...sisa }: TextProps & { jenis?: Jenis }) {
  return (
    <Text
      maxFontSizeMultiplier={1.6} accessibilityRole={jenis === "judul" ? "header" : undefined}
      {...sisa} style={[teks.dasar, teks[jenis], style]}
    />
  );
}

type PropsTombol = {
  teks: string; tekan: () => void; gaya?: "utama" | "biasa" | "batal"; ikon?: NamaIkon; sibuk?: boolean; besar?: boolean; testID?: string;
};
/** Tombol tidak pernah "mati": kalau belum bisa dipakai, layar menjelaskan alasannya saat ditekan. */
export function Tombol({ teks: tulisan, tekan, gaya = "biasa", ikon, sibuk = false, besar = false, testID }: PropsTombol) {
  const warnaIsi = gaya === "utama" ? "#FFFFFF" : gaya === "batal" ? warna.merah : warna.tinta;
  return (
    <Pressable
      accessibilityRole="button" aria-busy={sibuk} testID={testID} onPress={sibuk ? undefined : tekan}
      style={({ pressed }) => [s.tombol, s[gaya], besar && s.besar, pressed && s.ditekan]}
    >
      {sibuk ? <ActivityIndicator color={warnaIsi} /> : ikon && <Ikon nama={ikon} warna={warnaIsi} besar={besar ? 24 : 20} />}
      <Teks jenis="tebal" style={{ color: warnaIsi, textAlign: "center", flexShrink: 1, fontSize: besar ? 19 : 16 }}>{tulisan}</Teks>
    </Pressable>
  );
}

/** Tulisan bergaris bawah yang bisa ditekan, untuk hal tambahan. */
export const Tautan = ({ teks: tulisan, tekan, ikon }: { teks: string; tekan: () => void; ikon?: NamaIkon }) => (
  <Pressable accessibilityRole="button" onPress={tekan} style={({ pressed }) => [s.tautan, pressed && s.ditekan]}>
    {ikon && <Ikon nama={ikon} besar={18} />}
    <Teks jenis="tebal" style={{ textDecorationLine: "underline", flexShrink: 1 }}>{tulisan}</Teks>
  </Pressable>
);

export const Kartu = ({ style, ...sisa }: ViewProps) => <View {...sisa} style={[s.kartu, style]} />;

/** Goresan stabilo kuning. Memakai kotak sendiri, karena Android tidak bisa membulatkan sudut di dalam kalimat. */
export const Stabilo = ({ children, jenis = "tebal" }: { children: ReactNode; jenis?: Jenis }) => (
  <View style={s.stabilo}><Teks jenis={jenis}>{children}</Teks></View>
);

/** Label keadaan: selalu gambar dan kata, tidak hanya warna. */
export function Tanda({ jenis, children }: { jenis: "aman" | "perhatian" | "biasa"; children: string }) {
  const ikon: NamaIkon = jenis === "aman" ? "check" : jenis === "perhatian" ? "alert-circle" : "clock";
  return (
    <View style={[s.tanda, jenis === "aman" && { backgroundColor: warna.hijauMuda }, jenis === "perhatian" && { backgroundColor: warna.stabilo }]}>
      <Ikon nama={ikon} besar={16} warna={jenis === "aman" ? warna.hijau : warna.tinta} />
      <Teks jenis="tebal" style={{ fontSize: 15, flexShrink: 1, color: jenis === "aman" ? warna.hijau : warna.tinta }}>{children}</Teks>
    </View>
  );
}

/** Pesan untuk pengguna: apa yang terjadi dan apa yang bisa dilakukan. */
export const Pesan = ({ children, tombol }: { children: string; tombol?: ReactNode }) => (
  <View style={s.pesan} accessibilityRole="alert" accessibilityLiveRegion="assertive">
    <View style={{ flexDirection: "row", gap: 10 }}>
      <Ikon nama="alert-circle" />
      <Teks style={{ flex: 1 }}>{children}</Teks>
    </View>
    {tombol}
  </View>
);

const teks = StyleSheet.create({
  dasar: { color: warna.tinta },
  judul: { fontFamily: huruf.tebal, fontSize: 24, lineHeight: 32 },
  sub: { fontFamily: huruf.tebal, fontSize: 18, lineHeight: 26 },
  isi: { fontFamily: huruf.biasa, fontSize: 17, lineHeight: 26 },
  tebal: { fontFamily: huruf.sedang, fontSize: 16, lineHeight: 24 },
  kecil: { fontFamily: huruf.biasa, fontSize: 15, lineHeight: 22, color: warna.tintaMuda },
});

const s = StyleSheet.create({
  tombol: { flexDirection: "row", gap: 10, minHeight: 56, paddingVertical: 14, paddingHorizontal: 14, borderRadius: 14, borderWidth: 1.5, alignItems: "center", justifyContent: "center" },
  utama: { backgroundColor: warna.hijau, borderColor: warna.hijau },
  biasa: { backgroundColor: warna.kartu, borderColor: warna.tepi },
  batal: { backgroundColor: warna.kartu, borderColor: warna.merah },
  besar: { minHeight: 76, borderRadius: 18 },
  ditekan: { opacity: 0.7 },
  tautan: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 48, alignSelf: "flex-start" },
  kartu: { backgroundColor: warna.kartu, borderColor: warna.garis, borderWidth: 1, borderRadius: 16, padding: 16, gap: 10 },
  stabilo: { backgroundColor: warna.stabilo, borderRadius: 6, paddingHorizontal: 6, alignSelf: "flex-start" },
  tanda: { flexDirection: "row", alignItems: "center", alignSelf: "flex-start", gap: 6, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4 },
  pesan: { backgroundColor: warna.stabilo, borderRadius: 14, padding: 14, gap: 12 },
});
