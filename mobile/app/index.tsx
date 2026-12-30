import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, View } from "react-native";
import { Ikon, Kartu, Stabilo, Tanda, Tautan, Teks, Tombol } from "../components/dasar";
import { Halaman } from "../components/Halaman";
import { PAKAI_CONTOH } from "../lib/data";
import { useIklanBaru } from "../lib/iklan-baru";
import { STATUS } from "../lib/kata";
import { produkSaya, type ProdukSaya } from "../lib/produk-saya";
import { warna } from "../lib/tema";

export default function Beranda() {
  const router = useRouter();
  const belumSelesai = useIklanBaru();
  const [produk, setProduk] = useState<ProdukSaya[] | null>(null);
  const muat = useCallback(() => { void produkSaya().then(setProduk); }, []);
  useFocusEffect(muat);

  const adaSisa = belumSelesai.foto.length > 0 || belumSelesai.judul !== "" || belumSelesai.deskripsi !== "";
  const pertamaKali = !adaSisa && (PAKAI_CONTOH || produk?.length === 0);

  return (
    <Halaman atas="Rapiklan" judul="Rapikan iklan makanan sebelum tayang">
      <Teks>Potret kemasannya, tempel iklannya, lalu kami cek dan rapikan.</Teks>
      <View style={{ gap: 8 }}>
        {pertamaKali && (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <Stabilo>Mulai dari sini</Stabilo>
            <Ikon nama="arrow-down" />
          </View>
        )}
        <Tombol besar gaya="utama" ikon="camera" teks={adaSisa ? "Lanjutkan iklan tadi" : "Periksa iklan baru"} tekan={() => router.push("/baru/foto")} />
      </View>

      {produk !== null && produk.length > 0 && <Teks jenis="sub" style={{ marginTop: 8 }}>{PAKAI_CONTOH ? "Contoh produk" : "Produk saya"}</Teks>}
      {produk?.map((p) => (
        <Pressable key={p.id} accessibilityRole="button" testID={`produk-${p.id}`} onPress={() => router.push(`/produk/${p.id}`)} style={({ pressed }) => pressed && { opacity: 0.7 }}>
          <Kartu style={{ flexDirection: "row", alignItems: "center" }}>
            <View style={{ flex: 1, gap: 6 }}>
              <Teks jenis="tebal">{p.judul}</Teks>
              {p.status ? <Tanda jenis={STATUS[p.status].jenis}>{STATUS[p.status].teks}</Tanda> : <Tanda jenis="biasa">Belum bisa dimuat</Tanda>}
            </View>
            <Ikon nama="chevron-right" warna={warna.tintaMuda} />
          </Kartu>
        </Pressable>
      ))}

      <View>
        {!PAKAI_CONTOH && <Tautan ikon="eye" teks="Lihat contoh dulu" tekan={() => router.push("/produk/demo-1")} />}
        <Tautan ikon="shopping-bag" teks="Lihat toko contoh" tekan={() => router.push("/toko")} />
      </View>
      {PAKAI_CONTOH && <Teks jenis="kecil">Versi uji coba: hasil pemeriksaan memakai data contoh.</Teks>}
    </Halaman>
  );
}
