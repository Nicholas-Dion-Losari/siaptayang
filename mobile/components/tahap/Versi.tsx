import { useState } from "react";
import { Text, TextInput, View } from "react-native";
import { keteranganKurang, type Produk } from "../../lib/data";
import { sudahRapi } from "../../lib/kata";
import { huruf, warna } from "../../lib/tema";
import { Bacakan } from "../Bacakan";
import { Ikon, Kartu, Pesan, Tautan, Teks } from "../dasar";
import { Halaman } from "../Halaman";
import { Tekan } from "../Tekan";
import { gayaIsian } from "../isian";
import { Yakin } from "../Lembar";

type Tulisan = { judul: string; deskripsi: string };
type Sorotan = { kata: string; gaya: "coret" | "stabilo" | "baru" };

/** Menandai bagian tertentu di dalam tulisan. */
function Sorot({ teks, sorotan }: { teks: string; sorotan: Sorotan[] }) {
  const urut = sorotan.filter((s) => s.kata).sort((a, b) => b.kata.length - a.kata.length);
  if (urut.length === 0) return teks;
  const pola = new RegExp(`(${urut.map((s) => s.kata.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "gi");
  return teks.split(pola).map((bagian, i) => {
    const s = urut.find((x) => x.kata.toLowerCase() === bagian.toLowerCase());
    if (!s) return bagian;
    const gaya = s.gaya === "baru"
      ? { fontFamily: huruf.tebal, color: warna.hijau, textDecorationLine: "underline" as const }
      : { backgroundColor: warna.stabilo, borderRadius: 6, textDecorationLine: s.gaya === "coret" ? ("line-through" as const) : ("none" as const) };
    return <Text key={i} style={gaya}>{bagian}</Text>;
  });
}

type Props = {
  produk: Produk & { draf: NonNullable<Produk["draf"]> }; sibuk: boolean; galat: string; kembali: () => void;
  sebelum: Tulisan | null; saatUbah: (baru: Tulisan) => Promise<boolean>; lengkapi: () => void; tayangkan: (kataBaruDiperiksa: boolean) => void;
};

export function Versi({ produk, sibuk, galat, kembali, sebelum, saatUbah, lengkapi, tayangkan }: Props) {
  const { draf, iklan } = produk;
  const [ubah, setUbah] = useState<Tulisan | null>(null);
  const [versiDicentang, setVersiDicentang] = useState<number | null>(null);
  const [tanya, setTanya] = useState(false);
  const [pesan, setPesan] = useState("");

  const dicentang = versiDicentang === draf.versi;
  const kurang = keteranganKurang(produk.kemasan);
  const isiPesan = pesan || galat;

  if (ubah) {
    return (
      <Halaman
        atas="Versi baru" judul="Ubah tulisannya"
        kiri={{ teks: "Kembali", tekan: () => { setPesan(""); setUbah(null); } }}
        kanan={{
          teks: "Simpan", sibuk,
          tekan: () => {
            if (!ubah.judul.trim() || !ubah.deskripsi.trim()) return setPesan("Judul dan isi iklannya tidak boleh kosong.");
            setPesan("");
            void saatUbah({ judul: ubah.judul.trim(), deskripsi: ubah.deskripsi.trim() }).then((ok) => { if (ok) setUbah(null); });
          },
        }}
        pesan={isiPesan ? <Pesan>{isiPesan}</Pesan> : null}
      >
        <Teks>Setelah disimpan, iklannya kami periksa lagi.</Teks>
        <View style={{ gap: 6 }}>
          <Teks jenis="tebal">Judul iklan</Teks>
          <TextInput accessibilityLabel="Judul versi baru" style={gayaIsian.kotak} maxLength={200} value={ubah.judul} onChangeText={(judul) => setUbah({ ...ubah, judul })} />
        </View>
        <View style={{ gap: 6 }}>
          <Teks jenis="tebal">Isi iklan</Teks>
          <TextInput accessibilityLabel="Isi versi baru" style={[gayaIsian.kotak, gayaIsian.tinggi]} multiline maxLength={5000} value={ubah.deskripsi} onChangeText={(deskripsi) => setUbah({ ...ubah, deskripsi })} />
        </View>
      </Halaman>
    );
  }

  function tekanTayang() {
    if (kurang.length === 0 && draf.kata_baru.length > 0 && !dicentang) return setPesan("Cek dulu kata yang ditambahkan, lalu beri tanda centang.");
    setPesan("");
    if (kurang.length === 0) setTanya(true);
  }

  const lama = produk.temuan.flatMap((t): Sorotan[] => (t.kutipan ? [{ kata: t.kutipan, gaya: sudahRapi(produk, t) ? "coret" : "stabilo" }] : []));
  const baru = draf.kata_baru.map((kata): Sorotan => ({ kata, gaya: "baru" }));
  const berubah = sebelum && (sebelum.judul !== draf.judul || sebelum.deskripsi !== draf.deskripsi);
  return (
    <Halaman
      atas="Versi baru" judul="Sudah benar?"
      kiri={{ teks: "Kembali", tekan: kembali }}
      kanan={kurang.length > 0 ? { teks: "Lengkapi kemasan", tekan: lengkapi } : { teks: "Tayangkan", tekan: tekanTayang, sibuk }}
      pesan={
        kurang.length > 0 ? <Pesan>{`Belum bisa tayang. Yang belum ada di kemasan: ${kurang.join(", ")}.`}</Pesan>
          : isiPesan ? <Pesan>{isiPesan}</Pesan> : null
      }
    >
      <View style={{ gap: 6 }}>
        <Teks jenis="tebal" style={{ color: warna.hijau }}>Iklan baru</Teks>
        <Kartu style={{ borderColor: warna.hijau, borderWidth: 2 }} testID="draf">
          <Teks jenis="sub"><Sorot teks={draf.judul} sorotan={baru} /></Teks>
          <Teks><Sorot teks={draf.deskripsi} sorotan={baru} /></Teks>
          <Bacakan teks={`${draf.judul}. ${draf.deskripsi}`} />
        </Kartu>
      </View>
      {draf.kata_baru.length > 0 && (
        <Tekan accessibilityRole="checkbox" aria-checked={dicentang} onPress={() => { setPesan(""); setVersiDicentang(dicentang ? null : draf.versi); }}>
          <Kartu style={[{ flexDirection: "row", alignItems: "center", borderWidth: 2 }, dicentang && { borderColor: warna.hijau, backgroundColor: warna.hijauMuda }]}>
            <Ikon nama={dicentang ? "check-square" : "square"} besar={26} warna={dicentang ? warna.hijau : warna.tinta} />
            <Teks style={{ flex: 1 }}>{draf.kata_baru.map((k) => `“${k}”`).join(", ")} ditambahkan otomatis. Ya, sesuai produk saya.</Teks>
          </Kartu>
        </Tekan>
      )}
      <View>
        <Tautan ikon="edit-2" teks="Ubah tulisan" tekan={() => { setPesan(""); setUbah({ judul: draf.judul, deskripsi: draf.deskripsi }); }} />
        {berubah && <Tautan ikon="rotate-ccw" teks="Kembalikan tulisan sebelumnya" tekan={() => void saatUbah(sebelum)} />}
      </View>
      <View style={{ gap: 6 }}>
        <Teks jenis="tebal">Iklan lama</Teks>
        <Kartu>
          <Teks jenis="tebal"><Sorot teks={iklan.judul} sorotan={lama} /></Teks>
          <Teks><Sorot teks={iklan.deskripsi} sorotan={lama} /></Teks>
        </Kartu>
      </View>
      <Yakin
        buka={tanya} tutup={() => setTanya(false)} judul="Tayangkan iklan ini?"
        isi={`“${draf.judul}” akan tampil di toko contoh. Setelah tayang, tulisannya tidak bisa diubah lagi.`}
        ya="Ya, tayangkan" tidak="Belum dulu" tekanYa={() => tayangkan(dicentang)}
      />
    </Halaman>
  );
}
