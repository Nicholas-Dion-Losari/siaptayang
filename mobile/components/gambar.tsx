// Gambar sederhana buatan sendiri: kemasan depan, kemasan belakang, dan contoh nomor izin.
import { View } from "react-native";
import Svg, { Circle, Line, Path, Rect } from "react-native-svg";
import { warna } from "../lib/tema";
import { Teks } from "./dasar";

const garis = { stroke: warna.tinta, strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", fill: "none" } as const;

/** Kemasan plastik berdiri. Depan memuat nama produk, belakang memuat tulisan kecil. */
export const GambarKemasan = ({ sisi, besar = 84 }: { sisi: "depan" | "belakang"; besar?: number }) => (
  <Svg width={besar} height={besar} viewBox="0 0 64 64" accessible={false}>
    <Path {...garis} fill={warna.kartu} d="M16 6h32l2 7c3 13 3 28 0 41q-18 6-36 0c-3-13-3-28 0-41z" />
    <Line {...garis} x1="15" y1="13" x2="49" y2="13" />
    {sisi === "depan" ? (
      <>
        <Rect x="20" y="20" width="24" height="9" rx="2" fill={warna.stabilo} />
        <Line {...garis} x1="23" y1="24.5" x2="41" y2="24.5" />
        <Circle {...garis} cx="32" cy="41" r="7" />
        <Path {...garis} d="M28 41q4-5 8 0" />
      </>
    ) : (
      <>
        {[20, 25, 30, 35].map((y) => <Line key={y} {...garis} strokeWidth={1.6} x1="21" y1={y} x2={y === 35 ? 34 : 43} y2={y} />)}
        <Rect x="20" y="41" width="24" height="7" rx="2" fill={warna.stabilo} />
        <Line {...garis} strokeWidth={1.6} x1="23" y1="44.5" x2="41" y2="44.5" />
      </>
    )}
  </Svg>
);

/** Contoh bentuk tulisan izin di kemasan, supaya penjual cukup mencocokkan dengan mata. */
export const ContohIzin = ({ awalan }: { awalan: string }) => (
  <View style={{ alignSelf: "flex-start", backgroundColor: warna.kertas, borderWidth: 1.5, borderStyle: "dashed", borderColor: warna.tepi, borderRadius: 6, paddingHorizontal: 10, paddingVertical: 4 }}>
    <Teks style={{ fontSize: 15 }}><Teks jenis="tebal" style={{ fontSize: 15 }}>{awalan}</Teks> 1234567…</Teks>
  </View>
);
