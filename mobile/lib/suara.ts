// Memilih suara Bahasa Indonesia dari suara yang ada di ponsel.
import type { Voice } from "expo-speech";
import { Platform } from "react-native";

/** Android hanya menerima "id". Kalau diberi "id-ID", ia diam-diam memakai bahasa bawaan ponsel. */
export const BAHASA = Platform.OS === "android" ? "id" : "id-ID";

/** Kode bahasanya berbeda antar ponsel: id-ID, in-ID, atau ind-IDN. */
const indonesia = (v: Voice) => /^(id|in|ind)([-_]|$)/i.test(v.language);
/** Suara yang tersimpan di ponsel didahulukan, supaya tetap jalan tanpa internet. */
const nilai = (v: Voice) => (/network/i.test(v.identifier) ? 0 : 2) + (v.quality === "Enhanced" ? 1 : 0);

export const pilihSuara = (daftar: Voice[]): Voice | undefined =>
  daftar.filter(indonesia).sort((a, b) => nilai(b) - nilai(a))[0];
