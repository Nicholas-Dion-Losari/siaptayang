import { StyleSheet } from "react-native";
import { huruf, warna } from "../lib/tema";

export const gayaIsian = StyleSheet.create({
  kotak: { fontFamily: huruf.biasa, fontSize: 17, color: warna.tinta, backgroundColor: warna.kartu, borderWidth: 1.5, borderColor: warna.tepi, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, minHeight: 52 },
  tinggi: { minHeight: 160, textAlignVertical: "top" },
});
