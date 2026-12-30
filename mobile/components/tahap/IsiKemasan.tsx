import { useState } from "react";
import { Pressable, TextInput, View } from "react-native";
import { JENIS_IZIN, keteranganKurang, type Kemasan, type Produk } from "../../lib/data";
import { IZIN } from "../../lib/kata";
import { warna } from "../../lib/tema";
import { Kartu, Pesan, Stabilo, Teks } from "../dasar";
import { ContohIzin } from "../gambar";
import { Halaman } from "../Halaman";
import { gayaIsian } from "../isian";
import { Yakin } from "../Lembar";

type Props = { produk: Produk; sibuk: boolean; galat: string; kembali: () => void; saatSimpan: (kemasan: Kemasan) => void };
type KunciTeks = "nama_produk" | "daftar_bahan" | "berat_bersih" | "produsen" | "produksi" | "kedaluwarsa" | "asal_bahan";

const BARIS: [KunciTeks | "izin_edar" | "halal", string][] = [
  ["nama_produk", "Nama produk"], ["daftar_bahan", "Daftar bahan"], ["berat_bersih", "Berat bersih"],
  ["produsen", "Nama dan alamat produsen atau pengimpor"], ["izin_edar", "Nomor izin edar"], ["kedaluwarsa", "Kedaluwarsa"],
  ["produksi", "Tanggal dan kode produksi"], ["halal", "Keterangan halal"], ["asal_bahan", "Asal bahan tertentu"],
];
const BOLEH_KOSONG = ["halal", "asal_bahan"];
/** Koma di dalam kurung dan di angka desimal tidak memisahkan bahan: "bumbu (garam, gula)" dan "garam 1,5%" tetap satu. */
const pecahBahan = (teks: string) => teks.split(/(?:(?<!\d),|,(?!\d)|[;\n])(?![^()]*\))/).map((b) => b.trim()).filter(Boolean);
/** Nomor tanpa huruf ditampilkan bersama jenisnya, supaya jenis yang salah baca ikut terlihat. */
const tulisIzin = ({ jenis, nomor }: { jenis: string; nomor: string }) => (/[a-z]/i.test(nomor) ? nomor : `${IZIN[jenis]?.nama ?? jenis} ${nomor}`);

export function IsiKemasan({ produk, sibuk, galat, kembali, saatSimpan }: Props) {
  // Jenis izin yang sudah dijawab di pertanyaan tidak perlu dipilih lagi.
  const jenisDijawab = produk.pertanyaan.find((q) => q.jawaban !== null && JENIS_IZIN.includes(q.jawaban))?.jawaban;
  const [isi, setIsi] = useState<Kemasan>({
    ...produk.kemasan, izin_edar: produk.kemasan.izin_edar ?? (jenisDijawab ? { jenis: jenisDijawab, nomor: "" } : null),
  });
  const bahanAwal = produk.kemasan.daftar_bahan?.join(", ") ?? "";
  const [bahan, setBahan] = useState(bahanAwal);
  const [terbuka, setTerbuka] = useState<string | null>(null);
  const [pesan, setPesan] = useState("");
  const [tanya, setTanya] = useState<{ kemasan: Kemasan; kosong: string[] } | null>(null);
  // Yang belum terbaca ditaruh paling atas, supaya tidak terlewat di bawah daftar yang panjang.
  const [baris] = useState(() => {
    const hilang = (k: (typeof BARIS)[number][0]) => !BOLEH_KOSONG.includes(k) && !produk.kemasan[k];
    return [...BARIS.filter(([k]) => hilang(k)), ...BARIS.filter(([k]) => !hilang(k))];
  });

  const kurang = keteranganKurang(produk.kemasan);
  const sudahDisimpan = produk.kemasan.dikonfirmasi_penjual;
  const izin = isi.izin_edar;
  const catatan = produk.langkah.filter((l) => l.tool === "baca_kemasan").at(-1)?.ringkasan;

  const nilai = (kunci: (typeof BARIS)[number][0]) => {
    if (kunci === "daftar_bahan") return bahan.trim();
    if (kunci === "izin_edar") return izin?.nomor.trim() ? tulisIzin(izin) : "";
    if (kunci === "halal") return isi.halal ? "Ada" : "";
    return isi[kunci]?.trim() ?? "";
  };

  function simpan() {
    if (izin && !izin.nomor.trim()) {
      setTerbuka("izin_edar");
      return setPesan("Nomor izinnya belum diisi. Isi dulu, atau pilih “Belum ada izin”.");
    }
    setPesan("");
    const daftar = bahan === bahanAwal ? (produk.kemasan.daftar_bahan ?? []) : pecahBahan(bahan);
    const teks = Object.fromEntries(
      (["nama_produk", "berat_bersih", "produsen", "produksi", "kedaluwarsa", "asal_bahan"] as const).map((k) => [k, isi[k]?.trim() || null]),
    );
    const baru: Kemasan = {
      ...isi, ...teks, daftar_bahan: daftar.length > 0 ? daftar : null,
      izin_edar: izin ? { jenis: izin.jenis, nomor: izin.nomor.trim() } : null,
    };
    // Tidak ada yang diubah: tidak perlu memeriksa ulang.
    const sama = BARIS.every(([k]) => JSON.stringify(baru[k]) === JSON.stringify(produk.kemasan[k]));
    if (!sudahDisimpan || !sama) {
      // Kosong bisa berarti tidak tercetak atau hanya tidak terbaca. Hanya penjual yang tahu.
      const izinDijawab = produk.pertanyaan.some((q) => q.jawaban === "Belum ada");
      const kosong = keteranganKurang(baru).filter((nama) => !(izinDijawab && nama === "Nomor izin edar"));
      if (!sudahDisimpan && kosong.length > 0) return setTanya({ kemasan: baru, kosong });
      return saatSimpan(baru);
    }
    if (kurang.length > 0) return setPesan("Belum ada yang diubah. Tekan bagian yang kuning untuk mengisinya.");
    kembali();
  }

  const Pilihan = (teks: string, aktif: boolean, tekan: () => void) => (
    <Pressable
      key={teks} accessibilityRole="radio" aria-checked={aktif} onPress={tekan}
      style={{ minHeight: 48, justifyContent: "center", paddingHorizontal: 14, borderRadius: 12, borderWidth: 2, borderColor: aktif ? warna.hijau : warna.tepi, backgroundColor: aktif ? warna.hijauMuda : warna.kartu }}
    >
      <Teks jenis="tebal">{teks}</Teks>
    </Pressable>
  );

  const isiPesan = pesan || galat;
  return (
    <Halaman
      atas="Isi kemasan" judul="Apakah ini sesuai kemasan?"
      kiri={{ teks: "Kembali", tekan: kembali }} kanan={{ teks: "Ya, sesuai", tekan: simpan, sibuk }}
      pesan={isiPesan ? <Pesan>{isiPesan}</Pesan> : null}
    >
      {sudahDisimpan && kurang.length > 0 ? (
        <Pesan>{`Iklan belum bisa tayang. Yang belum ada: ${kurang.join(", ")}. Kalau memang tidak tercetak, kemasannya perlu dilengkapi dulu.`}</Pesan>
      ) : (
        <Teks>Cocokkan satu per satu, terutama daftar bahan, karena bisa salah baca. Tekan tulisannya untuk memperbaiki.</Teks>
      )}
      {!sudahDisimpan && catatan && <Teks jenis="kecil">{catatan}</Teks>}
      <Kartu style={{ paddingVertical: 4, gap: 0 }}>
        {baris.map(([kunci, nama], i) => {
          const buka = terbuka === kunci;
          const tulisan = nilai(kunci);
          return (
            <View key={kunci} style={{ borderTopWidth: i === 0 ? 0 : 1, borderTopColor: warna.garis, paddingVertical: 10, gap: 8 }}>
              <Pressable
                accessibilityRole="button" aria-expanded={buka} accessibilityLabel={`${buka ? "Selesai mengubah" : "Ubah"} ${nama}`}
                onPress={() => setTerbuka(buka ? null : kunci)} style={{ flexDirection: "row", gap: 12, alignItems: "center", minHeight: 48 }}
              >
                <View style={{ flex: 1 }}>
                  <Teks jenis="kecil">{nama}</Teks>
                  {!buka && (tulisan
                    ? <Teks>{tulisan}</Teks>
                    : BOLEH_KOSONG.includes(kunci) ? <Teks>Tidak ada</Teks> : <Stabilo>{sudahDisimpan ? "Belum ada" : "Belum terbaca"}</Stabilo>)}
                </View>
                <Teks jenis="tebal" style={{ textDecorationLine: "underline" }}>{buka ? "Selesai" : "Ubah"}</Teks>
              </Pressable>
              {buka && kunci === "izin_edar" && (
                <View style={{ gap: 10 }}>
                  <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                    {["P-IRT", "MD", "ML"].map((j) => Pilihan(IZIN[j].nama, izin?.jenis === j, () => setIsi({ ...isi, izin_edar: { jenis: j, nomor: izin?.nomor ?? "" } })))}
                    {Pilihan("Belum ada izin", izin === null, () => setIsi({ ...isi, izin_edar: null }))}
                  </View>
                  {izin && (
                    <>
                      <Teks jenis="kecil">Tulis nomornya seperti contoh ini:</Teks>
                      <ContohIzin awalan={IZIN[izin.jenis]?.awalan ?? ""} />
                      <TextInput accessibilityLabel="Nomor izin edar" style={gayaIsian.kotak} value={izin.nomor} onChangeText={(t) => setIsi({ ...isi, izin_edar: { ...izin, nomor: t } })} />
                    </>
                  )}
                </View>
              )}
              {buka && kunci === "halal" && (
                <View style={{ flexDirection: "row", gap: 8 }}>
                  {Pilihan("Ada", isi.halal !== null, () => setIsi({ ...isi, halal: isi.halal ?? "ada" }))}
                  {Pilihan("Tidak ada", isi.halal === null, () => setIsi({ ...isi, halal: null }))}
                </View>
              )}
              {buka && kunci === "daftar_bahan" && (
                <>
                  <TextInput accessibilityLabel={nama} style={[gayaIsian.kotak, gayaIsian.tinggi, { minHeight: 100 }]} multiline value={bahan} onChangeText={setBahan} />
                  <Teks jenis="kecil">Pisahkan tiap bahan dengan koma.</Teks>
                </>
              )}
              {buka && kunci !== "izin_edar" && kunci !== "halal" && kunci !== "daftar_bahan" && (
                <TextInput accessibilityLabel={nama} style={gayaIsian.kotak} value={isi[kunci] ?? ""} onChangeText={(t) => setIsi({ ...isi, [kunci]: t })} />
              )}
            </View>
          );
        })}
      </Kartu>
      <Yakin
        buka={tanya !== null} judul="Ada yang belum terisi" ya="Memang tidak ada" tidak="Isi dulu"
        isi={`${tanya?.kosong.join(", ") ?? ""}. Kalau tulisannya ada di kemasan, isi dulu, ya.`}
        tutup={() => { setTanya(null); setTerbuka(BARIS.find(([, nama]) => nama === tanya?.kosong[0])?.[0] ?? null); }}
        tekanYa={() => { setTerbuka(null); if (tanya) saatSimpan(tanya.kemasan); }}
      />
    </Halaman>
  );
}
