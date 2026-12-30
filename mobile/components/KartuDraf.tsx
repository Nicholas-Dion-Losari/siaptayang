import { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import type { Produk } from "../lib/data";
import { g } from "../lib/gaya";

type Props = { draf: NonNullable<Produk["draf"]>; bisaUbah: boolean; saatSimpan: (judul: string, deskripsi: string) => Promise<boolean> };

export function KartuDraf({ draf, bisaUbah, saatSimpan }: Props) {
  const [isi, setIsi] = useState<{ judul: string; deskripsi: string } | null>(null);

  if (!isi) {
    return (
      <View style={g.kotak}>
        <Text testID="draf">{draf.judul}: {draf.deskripsi}</Text>
        <Pressable accessibilityRole="button" style={[g.tombol, !bisaUbah && g.mati]} disabled={!bisaUbah} onPress={() => setIsi({ judul: draf.judul, deskripsi: draf.deskripsi })}>
          <Text>Ubah versi ini</Text>
        </Pressable>
      </View>
    );
  }

  const kosong = !isi.judul.trim() || !isi.deskripsi.trim();
  const mati = !bisaUbah || kosong;
  return (
    <View style={g.kotak}>
      <TextInput accessibilityLabel="Judul versi baru" style={g.isian} value={isi.judul} onChangeText={(judul) => setIsi({ ...isi, judul })} />
      <TextInput accessibilityLabel="Deskripsi versi baru" style={[g.isian, g.tinggi]} value={isi.deskripsi} onChangeText={(deskripsi) => setIsi({ ...isi, deskripsi })} multiline />
      <View style={g.baris}>
        <Pressable
          accessibilityRole="button" style={[g.utama, mati && g.mati]} disabled={mati}
          onPress={async () => { if (await saatSimpan(isi.judul.trim(), isi.deskripsi.trim())) setIsi(null); }}
        >
          <Text style={g.teksUtama}>Simpan dan periksa lagi</Text>
        </Pressable>
        <Pressable accessibilityRole="button" style={g.tombol} onPress={() => setIsi(null)}><Text>Tutup tanpa menyimpan</Text></Pressable>
      </View>
    </View>
  );
}
