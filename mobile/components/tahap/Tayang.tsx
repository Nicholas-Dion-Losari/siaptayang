import { useState } from "react";
import { View } from "react-native";
import { bagikan, kirimWhatsApp, salin } from "../../lib/bagikan";
import type { Produk } from "../../lib/data";
import { CaraPeriksa } from "../CaraPeriksa";
import { Kartu, Pesan, Tanda, Tautan, Teks, Tombol } from "../dasar";
import { Halaman } from "../Halaman";

export function Tayang({ produk, keBeranda, keToko }: { produk: Produk; keBeranda: () => void; keToko: () => void }) {
  const [pesan, setPesan] = useState("");
  const { judul, deskripsi } = produk.draf ?? produk.iklan;
  const teks = `${judul}\n\n${deskripsi}`;

  const coba = (kerja: () => Promise<unknown>, berhasil: string, gagal: string) => async () => {
    setPesan("");
    try {
      await kerja();
      setPesan(berhasil);
    } catch {
      setPesan(gagal);
    }
  };

  return (
    <Halaman
      atas="Selesai" judul="Iklan Anda siap dipakai" kanan={{ teks: "Ke beranda", tekan: keBeranda }}
      pesan={pesan ? <Pesan>{pesan}</Pesan> : null}
    >
      <Tanda jenis="aman">Sudah tayang di toko contoh</Tanda>
      <Kartu>
        <Teks jenis="sub">{judul}</Teks>
        <Teks>{deskripsi}</Teks>
      </Kartu>
      <Tombol
        besar gaya="utama" ikon="message-circle" teks="Salin & kirim ke WhatsApp"
        tekan={coba(() => kirimWhatsApp(teks), "Tulisannya juga sudah disalin.", "WhatsApp tidak bisa dibuka. Tulisannya sudah disalin, jadi bisa langsung Anda tempel.")}
      />
      <View>
        <Tautan ikon="copy" teks="Salin tulisannya saja" tekan={coba(() => salin(teks), "Tulisan sudah disalin. Tinggal ditempel di toko online Anda.", "Belum bisa disalin. Coba lagi, ya.")} />
        <Tautan ikon="share-2" teks="Kirim ke aplikasi lain" tekan={() => void bagikan(teks).catch(() => {})} />
        <Tautan ikon="shopping-bag" teks="Lihat toko contoh" tekan={keToko} />
        <CaraPeriksa produk={produk} />
      </View>
    </Halaman>
  );
}
