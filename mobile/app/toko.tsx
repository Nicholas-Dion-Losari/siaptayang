import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { Image } from "react-native";
import { Kartu, Pesan, Teks } from "../components/dasar";
import { Halaman } from "../components/Halaman";
import { ambilToko, type Produk } from "../lib/data";

export default function LayarToko() {
  const router = useRouter();
  const [produk, setProduk] = useState<Produk[] | null>(null);
  const [galat, setGalat] = useState("");
  const muat = useCallback(() => {
    setGalat("");
    ambilToko().then(setProduk).catch((e: Error) => setGalat(e.message));
  }, []);
  useFocusEffect(muat);

  return (
    <Halaman
      atas="Toko contoh" judul="Produk yang sudah tayang"
      kiri={{ teks: "Kembali", tekan: () => router.dismissTo("/") }}
      kanan={galat ? { teks: "Coba lagi", tekan: muat } : undefined}
      pesan={galat ? <Pesan>{galat}</Pesan> : null}
    >
      <Teks>Ini hanya toko contoh, bukan toko online sungguhan.</Teks>
      {!produk && !galat && <Teks>Memuat...</Teks>}
      {produk?.length === 0 && <Teks>Belum ada produk yang tayang.</Teks>}
      {/* Yang tampil adalah versi yang disetujui penjual, bukan iklan lamanya. */}
      {produk?.map((p) => p.draf && (
        <Kartu key={p.id} testID="barang">
          {p.foto[0]?.startsWith("http") && <Image source={{ uri: p.foto[0] }} style={{ width: "100%", height: 180, borderRadius: 10 }} />}
          <Teks jenis="sub">{p.draf.judul}</Teks>
          <Teks>{p.draf.deskripsi}</Teks>
        </Kartu>
      ))}
    </Halaman>
  );
}
