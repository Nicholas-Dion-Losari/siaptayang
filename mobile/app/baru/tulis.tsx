import * as Clipboard from "expo-clipboard";
import { useRouter } from "expo-router";
import { useState } from "react";
import { TextInput, View } from "react-native";
import { Pesan, Tautan, Teks } from "../../components/dasar";
import { Halaman } from "../../components/Halaman";
import { gayaIsian } from "../../components/isian";
import { unggahProduk } from "../../lib/data";
import { kosongkanIklanBaru, ubahIklanBaru, useIklanBaru } from "../../lib/iklan-baru";

export default function LayarTulis() {
  const router = useRouter();
  const { foto, judul, deskripsi } = useIklanBaru();
  const [pesan, setPesan] = useState("");
  const [mengirim, setMengirim] = useState(false);

  async function tempel() {
    setPesan("");
    const teks = (await Clipboard.getStringAsync().catch(() => "")).trim();
    if (!teks) return setPesan("Belum ada tulisan yang disalin. Salin dulu iklannya dari WhatsApp atau toko online Anda.");
    ubahIklanBaru({ deskripsi: deskripsi ? `${deskripsi}\n${teks}` : teks });
  }

  async function kirim() {
    if (foto.length === 0) return setPesan("Foto kemasannya belum ada. Tekan “Kembali” untuk memotret dulu.");
    if (!judul.trim()) return setPesan("Nama atau judul iklannya belum diisi.");
    if (!deskripsi.trim()) return setPesan("Isi iklannya belum ditulis.");
    setPesan("");
    setMengirim(true);
    try {
      const { id } = await unggahProduk(foto, judul.trim(), deskripsi.trim());
      kosongkanIklanBaru();
      router.dismissTo("/");
      router.push(`/produk/${id}`);
    } catch (e) {
      setPesan(`${(e as Error).message} Foto dan tulisan Anda masih tersimpan.`);
      setMengirim(false);
    }
  }

  return (
    <Halaman
      atas="Langkah 2 dari 3" judul="Tulis iklannya"
      kiri={{ teks: "Kembali", tekan: () => router.back() }}
      kanan={{ teks: "Periksa", tekan: () => void kirim(), sibuk: mengirim }}
      pesan={pesan ? <Pesan>{pesan}</Pesan> : null}
    >
      <Teks>Tulis apa adanya, seperti yang biasa Anda pasang.</Teks>
      <View style={{ gap: 6 }}>
        <Teks jenis="tebal">Judul iklan</Teks>
        <TextInput accessibilityLabel="Judul iklan" style={gayaIsian.kotak} maxLength={200} value={judul} onChangeText={(t) => ubahIklanBaru({ judul: t })} />
      </View>
      <View style={{ gap: 6 }}>
        <Teks jenis="tebal">Isi iklan</Teks>
        <TextInput accessibilityLabel="Isi iklan" style={[gayaIsian.kotak, gayaIsian.tinggi]} maxLength={5000} multiline value={deskripsi} onChangeText={(t) => ubahIklanBaru({ deskripsi: t })} />
        <Tautan ikon="clipboard" teks="Tempel tulisan yang sudah disalin" tekan={() => void tempel()} />
      </View>
      {mengirim && <Teks jenis="kecil">Mengirim foto. Tunggu sebentar, ya.</Teks>}
    </Halaman>
  );
}
