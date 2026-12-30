import { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import type { Produk } from "../../lib/data";
import { namaAlat } from "../../lib/kata";
import { warna } from "../../lib/tema";
import { CaraPeriksa } from "../CaraPeriksa";
import { Ikon, Kartu, Pesan, Tautan, Teks } from "../dasar";
import { Halaman } from "../Halaman";
import { Yakin } from "../Lembar";

type Props = { produk: Produk; memeriksa: boolean; galat: string; kembali: () => void; cobaLagi: () => void; batalkan: () => void };

export function Periksa({ produk, memeriksa, galat, kembali, cobaLagi, batalkan }: Props) {
  const [detik, setDetik] = useState(0);
  const [tanya, setTanya] = useState(false);
  useEffect(() => {
    if (!memeriksa) return;
    const mulai = Date.now();
    setDetik(0);
    const jam = setInterval(() => setDetik(Math.floor((Date.now() - mulai) / 1000)), 1000);
    return () => clearInterval(jam);
  }, [memeriksa]);

  const selesai = produk.langkah.filter((l) => l.status === "berhasil");
  const berhenti = !memeriksa;
  return (
    <Halaman
      atas="Langkah 3 dari 3" judul={berhenti ? "Pemeriksaannya berhenti" : "Sebentar, iklan sedang diperiksa"}
      kiri={{ teks: "Kembali", tekan: kembali }}
      kanan={berhenti ? { teks: "Coba lagi", tekan: cobaLagi } : undefined}
      pesan={berhenti ? <Pesan>{`${galat || "Ada langkah yang belum berhasil."} Data Anda masih tersimpan.`}</Pesan> : null}
    >
      {!berhenti && <Teks testID="memeriksa">{detik} detik. Tiap langkah biasanya 10–30 detik.</Teks>}
      {selesai.map((l) => (
        <Kartu key={l.urutan} style={{ flexDirection: "row", alignItems: "center", backgroundColor: warna.hijauMuda }}>
          <Ikon nama="check" warna={warna.hijau} />
          <Teks jenis="tebal" style={{ flex: 1, color: warna.hijau }}>{namaAlat(l.tool)}</Teks>
        </Kartu>
      ))}
      {!berhenti && (
        <Kartu style={{ flexDirection: "row", alignItems: "center", borderColor: warna.tinta, borderWidth: 2 }}>
          <ActivityIndicator color={warna.tinta} />
          <Teks jenis="tebal" style={{ flex: 1 }} accessibilityLiveRegion="polite">
            {selesai.length === 0 ? "Membaca foto kemasan..." : "Melanjutkan ke langkah berikutnya..."}
          </Teks>
        </Kartu>
      )}
      <View>
        <Teks>{berhenti ? "Tekan “Coba lagi” untuk melanjutkan." : "Tetap buka halaman ini. Kalau tertutup, buka lagi dari “Produk saya”."}</Teks>
        <CaraPeriksa produk={produk} />
        <Tautan ikon="x-circle" teks="Batalkan pemeriksaan" tekan={() => setTanya(true)} />
      </View>
      <Yakin
        buka={tanya} tutup={() => setTanya(false)} batal judul="Batalkan pemeriksaan ini?"
        isi="Produk ini hilang dari daftar dan tidak bisa dikembalikan." ya="Ya, batalkan" tidak="Tidak jadi" tekanYa={batalkan}
      />
    </Halaman>
  );
}
