import { useRouter } from "expo-router";
import { useState } from "react";
import { Image, Pressable, View } from "react-native";
import { Ikon, Pesan, Tautan, Teks, Tombol } from "../../components/dasar";
import { GambarKemasan } from "../../components/gambar";
import { Halaman } from "../../components/Halaman";
import { MAKS_FOTO, pilihFoto, type FotoLokal } from "../../lib/foto";
import { ubahIklanBaru, useIklanBaru } from "../../lib/iklan-baru";
import { warna } from "../../lib/tema";

const kotak = { width: "48%", aspectRatio: 1, borderRadius: 16, borderWidth: 1.5, alignItems: "center", justifyContent: "center", overflow: "hidden", gap: 4 } as const;

export default function LayarFoto() {
  const router = useRouter();
  const { foto } = useIklanBaru();
  const [pesan, setPesan] = useState("");
  const [terhapus, setTerhapus] = useState<{ foto: FotoLokal; urutan: number } | null>(null);
  const kosong = foto.length === 0 ? (["depan", "belakang"] as const) : foto.length === 1 ? (["belakang"] as const) : [];

  async function ambil(dari: "kamera" | "galeri") {
    setPesan("");
    setTerhapus(null);
    if (foto.length >= MAKS_FOTO) return setPesan(`Paling banyak ${MAKS_FOTO} foto. Hapus satu dulu kalau mau mengganti.`);
    try {
      const baru = await pilihFoto(dari, MAKS_FOTO - foto.length);
      if (baru.length > 0) ubahIklanBaru({ foto: [...foto, ...baru].slice(0, MAKS_FOTO) });
    } catch (e) {
      setPesan((e as Error).message);
    }
  }

  function hapus(urutan: number) {
    setPesan("");
    setTerhapus({ foto: foto[urutan], urutan });
    ubahIklanBaru({ foto: foto.filter((_, i) => i !== urutan) });
  }

  function urungkan() {
    if (terhapus) ubahIklanBaru({ foto: [...foto.slice(0, terhapus.urutan), terhapus.foto, ...foto.slice(terhapus.urutan)] });
    setTerhapus(null);
  }

  return (
    <Halaman
      atas="Langkah 1 dari 3" judul="Foto kemasannya"
      kiri={{ teks: "Kembali", tekan: () => router.dismissTo("/") }}
      kanan={{ teks: "Lanjut", tekan: () => (foto.length === 0 ? setPesan("Potret kemasannya dulu, ya. Satu foto sudah cukup untuk mulai.") : router.push("/baru/tulis")) }}
      pesan={pesan ? <Pesan>{pesan}</Pesan> : terhapus ? <Pesan tombol={<Tombol teks="Kembalikan foto" ikon="rotate-ccw" tekan={urungkan} />}>Foto dihapus.</Pesan> : null}
    >
      <Teks>Potret sisi depan dan belakang. Kalau ada tulisan kecil, potret lagi dari dekat.</Teks>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
        {foto.map((f, i) => (
          <View key={`${f.uri}-${i}`} style={[kotak, { borderColor: warna.garis, backgroundColor: warna.kartu }]}>
            <Image source={{ uri: f.uri }} accessibilityLabel={`Foto ${i + 1}`} style={{ position: "absolute", width: "100%", height: "100%" }} />
            <Pressable
              accessibilityRole="button" accessibilityLabel={`Hapus foto ${i + 1}`} onPress={() => hapus(i)}
              style={{ position: "absolute", left: 6, right: 6, bottom: 6, minHeight: 48, borderRadius: 12, backgroundColor: warna.kartu, flexDirection: "row", gap: 6, alignItems: "center", justifyContent: "center" }}
            >
              <Ikon nama="trash-2" besar={18} />
              <Teks jenis="tebal">Hapus</Teks>
            </Pressable>
          </View>
        ))}
        {kosong.map((sisi) => (
          <Pressable key={sisi} accessibilityRole="button" accessibilityLabel={`Potret sisi ${sisi}`} onPress={() => void ambil("kamera")} style={[kotak, { borderColor: warna.tepi, borderStyle: "dashed" }]}>
            <GambarKemasan sisi={sisi} />
            <Teks jenis="tebal">{sisi === "depan" ? "Sisi depan" : "Sisi belakang"}</Teks>
          </Pressable>
        ))}
      </View>
      <Tombol ikon="camera" teks={foto.length === 0 ? "Potret kemasan" : "Potret sisi lain"} tekan={() => void ambil("kamera")} />
      <Tautan ikon="image" teks="Pilih dari galeri" tekan={() => void ambil("galeri")} />
    </Halaman>
  );
}
