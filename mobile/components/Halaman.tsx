import { useState, type ReactNode } from "react";
import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { warna } from "../lib/tema";
import { Bantuan } from "./Bantuan";
import { Ikon, Teks, Tombol } from "./dasar";

type Aksi = { teks: string; tekan: () => void; sibuk?: boolean };
type Props = { atas: string; judul: string; kiri?: Aksi; kanan?: Aksi; pesan?: ReactNode; children: ReactNode };

/** Kerangka semua layar. "Kembali" selalu di kiri bawah dan tombol utama selalu di kanan bawah. */
export function Halaman({ atas, judul, kiri, kanan, pesan, children }: Props) {
  const { top, bottom } = useSafeAreaInsets();
  const [bantuan, setBantuan] = useState(false);

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: warna.kertas }}>
      <View style={[s.atas, { paddingTop: top + 10 }]}>
        <Teks jenis="tebal" style={{ flex: 1 }}>{atas}</Teks>
        <Pressable accessibilityRole="button" onPress={() => setBantuan(true)} style={({ pressed }) => [s.bantuan, pressed && { opacity: 0.7 }]}>
          <Ikon nama="help-circle" />
          <Teks jenis="tebal">Bantuan</Teks>
        </Pressable>
      </View>
      <ScrollView
        style={{ flex: 1 }} keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 20, paddingTop: 10, gap: 16, paddingBottom: kiri || kanan ? 24 : 24 + bottom }}
      >
        <Teks jenis="judul">{judul}</Teks>
        {children}
      </ScrollView>
      {/* Pesan menempel di atas tombol, supaya terlihat tepat di tempat jari menekan. */}
      {pesan && <View style={{ paddingHorizontal: 20, paddingBottom: 12 }}>{pesan}</View>}
      {(kiri || kanan) && (
        <View style={[s.bawah, { paddingBottom: 14 + bottom }]}>
          <View style={{ flex: 2 }}>{kiri && <Tombol teks={kiri.teks} tekan={kiri.tekan} />}</View>
          <View style={{ flex: 3 }}>{kanan && <Tombol teks={kanan.teks} tekan={kanan.tekan} sibuk={kanan.sibuk} gaya="utama" testID="utama" />}</View>
        </View>
      )}
      <Bantuan buka={bantuan} tutup={() => setBantuan(false)} />
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  atas: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 20, paddingBottom: 8 },
  bantuan: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 48, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1.5, borderColor: warna.tepi, backgroundColor: warna.kartu },
  bawah: { flexDirection: "row", alignItems: "stretch", gap: 12, paddingHorizontal: 20, paddingTop: 14, borderTopWidth: 1, borderTopColor: warna.garis, backgroundColor: warna.kartu },
});
