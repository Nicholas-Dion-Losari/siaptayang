import { Linking } from "react-native";
import { WA_BANTUAN } from "../lib/bagikan";
import { Kartu, Teks, Tombol } from "./dasar";
import { Lembar } from "./Lembar";

const TANYA_JAWAB = [
  ["Apa gunanya Rapiklan?", "Rapiklan mengecek foto kemasan dan tulisan iklan makanan Anda, lalu menuliskan versi yang lebih rapi."],
  ["Apakah iklan langsung tayang?", "Tidak. Iklan baru tayang setelah Anda menekan “Ya, tayangkan”."],
  ["Bagaimana kalau hasilnya salah?", "Tulisannya bisa Anda ubah sendiri. Setelah diubah, iklan diperiksa lagi."],
  ["Apakah ini izin resmi BPOM?", "Bukan. Rapiklan hanya membantu mengecek. Izin tetap diurus ke BPOM atau Dinas Kesehatan."],
];

export const Bantuan = ({ buka, tutup }: { buka: boolean; tutup: () => void }) => (
  <Lembar
    buka={buka} tutup={tutup} judul="Butuh bantuan?"
    bawah={
      <>
        <Tombol teks="Tanya lewat WhatsApp" ikon="message-circle" gaya="utama" tekan={() => void Linking.openURL(WA_BANTUAN)} />
        <Tombol teks="Tutup" tekan={tutup} />
      </>
    }
  >
    {TANYA_JAWAB.map(([tanya, jawab]) => (
      <Kartu key={tanya} style={{ gap: 4 }}>
        <Teks jenis="tebal">{tanya}</Teks>
        <Teks>{jawab}</Teks>
      </Kartu>
    ))}
  </Lembar>
);
