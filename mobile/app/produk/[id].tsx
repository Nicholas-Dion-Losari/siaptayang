import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { BackHandler } from "react-native";
import { Pesan, Teks } from "../../components/dasar";
import { Halaman } from "../../components/Halaman";
import { Hasil } from "../../components/tahap/Hasil";
import { IsiKemasan } from "../../components/tahap/IsiKemasan";
import { Periksa } from "../../components/tahap/Periksa";
import { Tanya } from "../../components/tahap/Tanya";
import { Tayang } from "../../components/tahap/Tayang";
import { Versi } from "../../components/tahap/Versi";
import { ambilProduk, keteranganKurang, kirimJawaban, kirimKeputusan, koreksiKemasan, perluDiperiksa, ubahDraf, type Produk } from "../../lib/data";
import { usePemeriksaan } from "../../lib/pemeriksaan";

type Tahap = "periksa" | "tanya" | "kemasan" | "menunggu" | "hasil" | "versi" | "tayang" | "dibatalkan";
type Pilihan = "kemasan" | "hasil" | "versi";

/** Status dari server menentukan layar. Penjual hanya berpindah bebas setelah hasilnya siap. */
function tentukanTahap(p: Produk, memeriksa: boolean, pilihan: Pilihan): Tahap {
  if (memeriksa || perluDiperiksa(p) || p.status === "gagal") return "periksa";
  if (p.status === "tayang" || p.status === "dibatalkan") return p.status;
  if (p.status === "perlu_jawaban") {
    if (p.pertanyaan.some((q) => q.jawaban === null)) return "tanya";
    return !p.kemasan.dikonfirmasi_penjual || keteranganKurang(p.kemasan).length > 0 ? "kemasan" : "menunggu";
  }
  if (!p.kemasan.dikonfirmasi_penjual) return "kemasan";
  return pilihan === "versi" && !p.draf ? "hasil" : pilihan;
}

export default function LayarProduk() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { produk, galat, sibuk, memeriksa, jalankan, muat, batalkan } = usePemeriksaan(id);
  const [pilihan, setPilihan] = useState<Pilihan>("hasil");
  const [sebelum, setSebelum] = useState<{ judul: string; deskripsi: string } | null>(null);

  const tahap = produk && tentukanTahap(produk, memeriksa, pilihan);
  const keBeranda = useCallback(() => router.dismissTo("/"), [router]);
  const bisaMundur = produk?.status === "siap_ditinjau" && produk.kemasan.dikonfirmasi_penjual && (tahap === "versi" || tahap === "kemasan");
  const kembali = useCallback(() => (bisaMundur ? setPilihan("hasil") : keBeranda()), [bisaMundur, keBeranda]);

  // Tombol kembali bawaan Android sama dengan tombol "Kembali" di layar.
  useFocusEffect(useCallback(() => {
    const langganan = BackHandler.addEventListener("hardwareBackPress", () => { kembali(); return true; });
    return () => langganan.remove();
  }, [kembali]));

  if (!produk || !tahap) {
    return (
      <Halaman
        atas="Rapiklan" judul={galat ? "Belum bisa dibuka" : "Memuat..."} kiri={{ teks: "Kembali", tekan: keBeranda }}
        kanan={galat ? { teks: "Coba lagi", tekan: () => void muat(), sibuk } : undefined} pesan={galat ? <Pesan>{galat}</Pesan> : null}
      >
        {null}
      </Halaman>
    );
  }

  switch (tahap) {
    case "periksa":
      return (
        <Periksa
          produk={produk} memeriksa={memeriksa} galat={galat} kembali={keBeranda} batalkan={() => void batalkan()}
          cobaLagi={() => void jalankan(() => ambilProduk(id), produk.status === "gagal")}
        />
      );
    case "tanya": {
      const urutan = produk.pertanyaan.findIndex((q) => q.jawaban === null);
      const q = produk.pertanyaan[urutan];
      return (
        <Tanya
          key={q.id} pertanyaan={q} urutan={urutan + 1} jumlah={produk.pertanyaan.length} sibuk={sibuk} galat={galat} kembali={keBeranda}
          saatJawab={(jawaban) => void jalankan(() => kirimJawaban(id, q.id, jawaban))}
        />
      );
    }
    case "kemasan":
      return (
        <IsiKemasan
          produk={produk} sibuk={sibuk} galat={galat} kembali={kembali}
          saatSimpan={(k) => { setPilihan("hasil"); void jalankan(() => koreksiKemasan(id, k)); }}
        />
      );
    case "menunggu":
      return (
        <Halaman
          atas="Isi kemasan" judul="Isi kemasan sudah tersimpan" kiri={{ teks: "Kembali", tekan: keBeranda }}
          kanan={{ teks: "Lanjut periksa", sibuk, tekan: () => void jalankan(() => ambilProduk(id), true) }} pesan={galat ? <Pesan>{galat}</Pesan> : null}
        >
          <Teks>Tekan “Lanjut periksa” untuk memeriksa iklannya.</Teks>
        </Halaman>
      );
    case "hasil":
      return <Hasil produk={produk} kembali={keBeranda} lanjut={() => setPilihan("versi")} lihatKemasan={() => setPilihan("kemasan")} />;
    case "versi":
      return (
        <Versi
          produk={{ ...produk, draf: produk.draf! }} sibuk={sibuk} galat={galat} kembali={kembali} sebelum={sebelum}
          lengkapi={() => setPilihan("kemasan")}
          saatUbah={(baru) => {
            const lama = { judul: produk.draf!.judul, deskripsi: produk.draf!.deskripsi };
            return jalankan(async () => {
              const p = await ubahDraf(id, baru.judul, baru.deskripsi);
              setSebelum(lama);
              return p;
            });
          }}
          tayangkan={(kataBaruDiperiksa) => void jalankan(() => kirimKeputusan(id, "setuju", produk.draf!.versi, kataBaruDiperiksa))}
        />
      );
    case "tayang":
      return <Tayang produk={produk} keBeranda={keBeranda} keToko={() => router.push("/toko")} />;
    case "dibatalkan":
      return (
        <Halaman atas="Rapiklan" judul="Produk sudah dibatalkan" kanan={{ teks: "Ke beranda", tekan: keBeranda }}>
          <Teks>Iklannya tidak ditayangkan. Anda bisa mulai lagi kapan saja dari beranda.</Teks>
        </Halaman>
      );
  }
}
