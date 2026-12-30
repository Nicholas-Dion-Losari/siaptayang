// Gaya sementara yang dipakai semua layar. Tampilan akhirnya belum didesain.
import { StyleSheet } from "react-native";

export const g = StyleSheet.create({
  layar: { padding: 16, gap: 12 },
  bar: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12, paddingHorizontal: 16, backgroundColor: "#fff3c4", borderBottomWidth: 1, borderBottomColor: "#d9c36a" },
  judul: { fontSize: 22, fontWeight: "700" },
  sub: { fontSize: 16, fontWeight: "600", marginTop: 12 },
  kotak: { gap: 8 },
  baris: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  tombol: { borderWidth: 1, borderColor: "#999", borderRadius: 8, padding: 12, minHeight: 48, justifyContent: "center", alignItems: "center" },
  terpilih: { borderColor: "#111", borderWidth: 2, backgroundColor: "#eee" },
  utama: { backgroundColor: "#111", borderRadius: 8, padding: 14, minHeight: 48, justifyContent: "center", alignItems: "center" },
  teksUtama: { color: "#fff", fontWeight: "600" },
  mati: { opacity: 0.4 },
  isian: { borderWidth: 1, borderColor: "#999", borderRadius: 8, padding: 12, fontSize: 16 },
  tinggi: { minHeight: 120, textAlignVertical: "top" },
  foto: { width: 88, height: 88, borderRadius: 8 },
});
