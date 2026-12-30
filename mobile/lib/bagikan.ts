// Menyalin iklan dan mengirimnya ke aplikasi lain.
import * as Clipboard from "expo-clipboard";
import { Linking, Share } from "react-native";

/** Nomor bantuan. Terlihat oleh semua pengguna dan di GitHub. */
const NOMOR_BANTUAN = "6281334620673";
export const WA_BANTUAN = `https://wa.me/${NOMOR_BANTUAN}?text=${encodeURIComponent("Halo Rapiklan, saya butuh bantuan.")}`;

export const salin = (teks: string) => Clipboard.setStringAsync(teks);

/** Disalin dulu, jadi tulisannya tetap bisa ditempel kalau WhatsApp tidak terbuka. */
export async function kirimWhatsApp(teks: string): Promise<void> {
  await salin(teks);
  await Linking.openURL(`https://wa.me/?text=${encodeURIComponent(teks)}`);
}

export const bagikan = (teks: string) => Share.share({ message: teks });
