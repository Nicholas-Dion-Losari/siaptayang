import { useState } from "react";
import { Image, View } from "react-native";
import type { Pertanyaan } from "../../lib/data";
import { pilihFoto, type FotoLokal } from "../../lib/foto";
import { IZIN } from "../../lib/kata";
import { warna } from "../../lib/tema";
import { Ikon, Kartu, Pesan, Tautan, Teks, Tombol } from "../dasar";
import { ContohIzin } from "../gambar";
import { Halaman } from "../Halaman";
import { Tekan } from "../Tekan";

type Props = {
  pertanyaan: Pertanyaan; urutan: number; jumlah: number; sibuk: boolean; galat: string; kembali: () => void;
  saatJawab: (jawaban: string | FotoLokal) => void;
};

/** Satu pertanyaan, satu layar. */
export function Tanya({ pertanyaan: q, urutan, jumlah, sibuk, galat, kembali, saatJawab }: Props) {
  const [jawaban, setJawaban] = useState<string | FotoLokal | null>(null);
  const [pesan, setPesan] = useState("");
  const soalIzin = q.pilihan?.includes("P-IRT") ?? false;
  const pilihan = soalIzin ? ["P-IRT", "MD", "ML", "Belum ada"].filter((p) => q.pilihan?.includes(p)) : (q.pilihan ?? []);
  const foto = jawaban !== null && typeof jawaban !== "string" ? jawaban : null;

  async function ambil(dari: "kamera" | "galeri") {
    setPesan("");
    try {
      const [baru] = await pilihFoto(dari);
      if (baru) setJawaban(baru);
    } catch (e) {
      setPesan((e as Error).message);
    }
  }

  const isiPesan = pesan || galat;
  return (
    <Halaman
      atas={`Pertanyaan ${urutan} dari ${jumlah}`} judul={soalIzin ? "Izin apa yang tertulis di kemasan?" : q.teks}
      kiri={{ teks: "Kembali", tekan: kembali }}
      kanan={{ teks: "Lanjut", sibuk, tekan: () => (jawaban === null ? setPesan("Pilih salah satu jawabannya dulu, ya.") : (setPesan(""), saatJawab(jawaban))) }}
      pesan={isiPesan ? <Pesan>{isiPesan}</Pesan> : null}
    >
      {soalIzin && <Teks>Cocokkan dengan tulisan yang ada di kemasan Anda.</Teks>}
      {q.jenis === "foto" && (
        <View style={{ gap: 4 }}>
          {foto && <Image source={{ uri: foto.uri }} accessibilityLabel="Foto jawaban" style={{ width: "100%", height: 220, borderRadius: 16, marginBottom: 8 }} />}
          <Tombol ikon="camera" teks={foto ? "Potret ulang" : "Potret sekarang"} tekan={() => void ambil("kamera")} />
          <Tautan ikon="image" teks="Pilih dari galeri" tekan={() => void ambil("galeri")} />
        </View>
      )}
      {pilihan.map((p) => {
        const aktif = jawaban === p;
        const izin = soalIzin ? IZIN[p] : undefined;
        return (
          <Tekan key={p} accessibilityRole="radio" aria-checked={aktif} testID={`pilih-${p}`} onPress={() => { setPesan(""); setJawaban(p); }}>
            <Kartu style={[{ flexDirection: "row", alignItems: "center", borderWidth: 2, borderColor: warna.garis }, aktif && { borderColor: warna.hijau, backgroundColor: warna.hijauMuda }]}>
              <View style={{ flex: 1, gap: 6 }}>
                <Teks jenis="sub">{izin?.nama ?? p}</Teks>
                {izin && <Teks>{izin.arti}</Teks>}
                {izin?.awalan && <ContohIzin awalan={izin.awalan} />}
              </View>
              <Ikon nama={aktif ? "check-circle" : "circle"} besar={26} warna={aktif ? warna.hijau : warna.tepi} />
            </Kartu>
          </Tekan>
        );
      })}
    </Halaman>
  );
}
