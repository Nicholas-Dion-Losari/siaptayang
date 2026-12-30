import { useState } from "react";
import { View } from "react-native";
import type { Produk, Temuan } from "../../lib/data";
import { keadaanTemuan, penjelasan, sudahRapi } from "../../lib/kata";
import { Bacakan } from "../Bacakan";
import { CaraPeriksa, DasarAturan } from "../CaraPeriksa";
import { Kartu, Stabilo, Tanda, Tautan, Teks } from "../dasar";
import { Halaman } from "../Halaman";

function KartuTemuan({ produk, temuan: t }: { produk: Produk; temuan: Temuan }) {
  const [buka, setBuka] = useState(false);
  const arti = penjelasan(t);
  return (
    <Kartu testID="temuan">
      {t.kutipan && <Stabilo jenis="sub">“{t.kutipan}”</Stabilo>}
      <Teks>{arti}</Teks>
      <Tanda jenis={sudahRapi(produk, t) ? "aman" : "perhatian"}>{keadaanTemuan(produk, t)}</Tanda>
      <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 20 }}>
        <Bacakan teks={`${t.kutipan ? `${t.kutipan}. ` : ""}${arti} ${keadaanTemuan(produk, t)}.`} />
        <Tautan ikon={buka ? "chevron-up" : "chevron-down"} teks={buka ? "Tutup aturannya" : "Lihat aturannya"} tekan={() => setBuka(!buka)} />
      </View>
      {buka && (
        <View style={{ gap: 6 }}>
          {arti !== t.alasan && <Teks>{t.alasan}</Teks>}
          <DasarAturan no={t.aturan_no} />
        </View>
      )}
    </Kartu>
  );
}

type Props = { produk: Produk; kembali: () => void; lanjut: () => void; lihatKemasan: () => void };

export function Hasil({ produk, kembali, lanjut, lihatKemasan }: Props) {
  const beres = produk.temuan.filter((t) => sudahRapi(produk, t));
  const sisa = produk.temuan.filter((t) => !sudahRapi(produk, t));
  const jumlah = produk.temuan.length;
  return (
    <Halaman
      atas="Hasil" judul={jumlah === 0 ? "Iklan Anda sudah rapi" : `Ada ${jumlah} hal yang kami temukan`}
      kiri={{ teks: "Kembali", tekan: kembali }} kanan={produk.draf ? { teks: "Lihat versi baru", tekan: lanjut } : undefined}
    >
      <Teks>
        {jumlah === 0
          ? "Kami tidak menemukan kata yang berisiko."
          : [beres.length > 0 && `${beres.length} sudah kami rapikan`, sisa.length > 0 && `${sisa.length} perlu Anda cek`].filter(Boolean).join(", ") + "."}
      </Teks>
      {/* Yang masih perlu dicek ditaruh paling atas. */}
      {[...sisa, ...beres].map((t) => <KartuTemuan key={t.id} produk={produk} temuan={t} />)}
      <View>
        <Tautan ikon="package" teks="Lihat isi kemasan" tekan={lihatKemasan} />
        <CaraPeriksa produk={produk} />
      </View>
    </Halaman>
  );
}
