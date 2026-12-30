import { useState } from "react";
import { Linking, View } from "react-native";
import { type Produk } from "../lib/data";
import { cariAturan, namaAlat } from "../lib/kata";
import { Kartu, Tautan, Teks } from "./dasar";
import { Lembar } from "./Lembar";

const HASIL = { berhasil: "Selesai", gagal: "Gagal, bisa dicoba lagi", menunggu: "Menunggu jawaban Anda" };

/** Dasar aturan satu nomor, dengan tautan ke dokumen resminya. */
export function DasarAturan({ no }: { no: number }) {
  const aturan = cariAturan(no);
  if (!aturan) return null;
  return (
    <View>
      <Teks jenis="tebal">{aturan.judul}</Teks>
      {aturan.dasar.map((d) => <Tautan key={d.teks} ikon="file-text" teks={d.teks} tekan={() => void Linking.openURL(d.tautan)} />)}
    </View>
  );
}

/** Untuk yang ingin tahu: setiap langkah agen, alat yang dipakai, dan pasalnya. */
export function CaraPeriksa({ produk }: { produk: Produk }) {
  const [buka, setBuka] = useState(false);
  const nomor = [...new Set(produk.temuan.map((t) => t.aturan_no))].sort((a, b) => a - b);
  return (
    <>
      <Tautan ikon="list" teks="Lihat cara pemeriksaan" tekan={() => setBuka(true)} />
      <Lembar buka={buka} tutup={() => setBuka(false)} judul="Cara pemeriksaan">
        <Teks>Rapiklan memakai AI untuk membaca foto dan iklan, lalu hasilnya dicocokkan dengan aturan BPOM. Keputusan menayangkan selalu di tangan Anda.</Teks>
        <Teks jenis="sub">Langkah yang dikerjakan</Teks>
        {produk.langkah.length === 0 && <Teks>Belum ada langkah yang selesai.</Teks>}
        {produk.langkah.map((l) => (
          <Kartu key={l.urutan} style={{ gap: 2 }} testID="langkah">
            <Teks jenis="tebal">{l.urutan}. {namaAlat(l.tool)}</Teks>
            <Teks>{l.ringkasan}</Teks>
            <Teks jenis="kecil">{HASIL[l.status]} · alat: {l.tool}</Teks>
          </Kartu>
        ))}
        {nomor.length > 0 && <Teks jenis="sub">Aturan yang dipakai</Teks>}
        {nomor.map((no) => <Kartu key={no}><DasarAturan no={no} /></Kartu>)}
      </Lembar>
    </>
  );
}
