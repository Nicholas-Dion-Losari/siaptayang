import { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { JENIS_IZIN, type Kemasan } from "../lib/data";
import { g } from "../lib/gaya";

type Props = { kemasan: Kemasan; bisaUbah: boolean; saatSimpan: (kemasan: Kemasan) => Promise<boolean> };
type KunciTeks = "nama_produk" | "berat_bersih" | "produsen" | "produksi" | "kedaluwarsa" | "asal_bahan";

const ISIAN: [KunciTeks, string][] = [
  ["nama_produk", "Nama produk"], ["berat_bersih", "Berat bersih"], ["produsen", "Nama dan alamat produsen atau pengimpor"],
  ["produksi", "Tanggal dan kode produksi"], ["kedaluwarsa", "Kedaluwarsa"], ["asal_bahan", "Asal bahan tertentu (jika ada)"],
];
const rapi = (teks: string | null) => teks?.trim() || null;
/** Koma di dalam kurung tidak memisahkan bahan: "bumbu (garam, gula)" tetap satu. */
const pecahBahan = (teks: string) => teks.split(/[,\n](?![^()]*\))/).map((b) => b.trim()).filter(Boolean);

export function KartuKemasan({ kemasan, bisaUbah, saatSimpan }: Props) {
  const [isi, setIsi] = useState<Kemasan | null>(null);
  const [bahan, setBahan] = useState("");

  if (!isi) {
    return (
      <View style={g.kotak}>
        {ISIAN.slice(0, 5).map(([kunci, nama]) => <Text key={kunci}>{nama}: {kemasan[kunci] ?? "belum ada"}</Text>)}
        <Text>Daftar bahan: {kemasan.daftar_bahan?.join(", ") || "belum ada"}</Text>
        <Text>Izin edar: {kemasan.izin_edar ? `${kemasan.izin_edar.jenis}, ${kemasan.izin_edar.nomor || "nomor belum ada"}` : "belum ada"}</Text>
        <Text>Keterangan halal: {kemasan.halal ?? "tidak ada"}</Text>
        {kemasan.asal_bahan && <Text>Asal bahan: {kemasan.asal_bahan}</Text>}
        <View style={g.baris}>
          {!kemasan.dikonfirmasi_penjual && (
            <Pressable accessibilityRole="button" style={[g.tombol, !bisaUbah && g.mati]} disabled={!bisaUbah} onPress={() => saatSimpan(kemasan)}>
              <Text>Isi kemasan sudah benar</Text>
            </Pressable>
          )}
          <Pressable
            accessibilityRole="button" style={[g.tombol, !bisaUbah && g.mati]} disabled={!bisaUbah}
            onPress={() => { setIsi(kemasan); setBahan(kemasan.daftar_bahan?.join(", ") ?? ""); }}
          >
            <Text>Koreksi isi kemasan</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  async function simpan(k: Kemasan) {
    const nomor = k.izin_edar?.nomor.trim() ?? "";
    const daftar = pecahBahan(bahan);
    const bersih: Kemasan = {
      ...k,
      daftar_bahan: daftar.length > 0 ? daftar : null,
      izin_edar: k.izin_edar ? { jenis: k.izin_edar.jenis, nomor } : null,
    };
    for (const [kunci] of ISIAN) bersih[kunci] = rapi(k[kunci]);
    if (await saatSimpan(bersih)) setIsi(null);
  }

  const izin = isi.izin_edar;
  const izinBelumLengkap = izin !== null && (!izin.jenis || !izin.nomor.trim());
  const pilihan = (teks: string, aktif: boolean, tekan: () => void) => (
    <Pressable key={teks} accessibilityRole="radio" accessibilityState={{ checked: aktif }} style={[g.tombol, aktif && g.terpilih]} onPress={tekan}><Text>{teks}</Text></Pressable>
  );

  return (
    <View style={g.kotak}>
      <Text>Tulis persis seperti yang tercetak di kemasan. Kosongkan yang memang tidak ada.</Text>
      {ISIAN.map(([kunci, nama]) => (
        <View key={kunci} style={{ gap: 4 }}>
          <Text>{nama}</Text>
          <TextInput accessibilityLabel={nama} style={g.isian} value={isi[kunci] ?? ""} onChangeText={(t) => setIsi({ ...isi, [kunci]: t })} />
        </View>
      ))}
      <Text>Daftar bahan, pisahkan dengan koma</Text>
      <TextInput accessibilityLabel="Daftar bahan" style={g.isian} value={bahan} onChangeText={setBahan} multiline />
      <Text>Izin edar</Text>
      <View style={g.baris}>
        {JENIS_IZIN.map((j) => pilihan(j, izin?.jenis === j, () => setIsi({ ...isi, izin_edar: { jenis: j, nomor: izin?.nomor ?? "" } })))}
        {pilihan("Belum ada", izin === null, () => setIsi({ ...isi, izin_edar: null }))}
      </View>
      {izin && (
        <TextInput accessibilityLabel="Nomor izin edar" placeholder="Nomor izin edar" style={g.isian} value={izin.nomor} onChangeText={(t) => setIsi({ ...isi, izin_edar: { ...izin, nomor: t } })} />
      )}
      <Text>Keterangan halal di kemasan</Text>
      <View style={g.baris}>
        {pilihan("Ada", isi.halal !== null, () => setIsi({ ...isi, halal: isi.halal ?? "ada" }))}
        {pilihan("Tidak ada", isi.halal === null, () => setIsi({ ...isi, halal: null }))}
      </View>
      {izinBelumLengkap && <Text>Isi nomor izin edarnya, atau pilih &quot;Belum ada&quot;.</Text>}
      <View style={g.baris}>
        <Pressable accessibilityRole="button" style={[g.utama, (!bisaUbah || izinBelumLengkap) && g.mati]} disabled={!bisaUbah || izinBelumLengkap} onPress={() => simpan(isi)}>
          <Text style={g.teksUtama}>Simpan, isi ini benar</Text>
        </Pressable>
        <Pressable accessibilityRole="button" style={g.tombol} onPress={() => setIsi(null)}><Text>Tutup tanpa menyimpan</Text></Pressable>
      </View>
    </View>
  );
}
