// Iklan yang sedang disiapkan. Disimpan di HP, jadi tidak hilang kalau aplikasi tertutup di tengah jalan.
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSyncExternalStore } from "react";
import { Platform } from "react-native";
import { fotoTertunda, MAKS_FOTO, type FotoLokal } from "./foto";

type IklanBaru = { foto: FotoLokal[]; judul: string; deskripsi: string };
const KUNCI = "iklan_baru";
const KOSONG: IklanBaru = { foto: [], judul: "", deskripsi: "" };

let isi = KOSONG;
const pendengar = new Set<() => void>();
const dengar = (fn: () => void) => { pendengar.add(fn); return () => { pendengar.delete(fn); }; };

export function ubahIklanBaru(ubah: Partial<IklanBaru>): void {
  isi = { ...isi, ...ubah };
  pendengar.forEach((fn) => fn());
  // Alamat foto di browser tidak berlaku lagi setelah halaman dimuat ulang.
  void AsyncStorage.setItem(KUNCI, JSON.stringify(Platform.OS === "web" ? { ...isi, foto: [] } : isi)).catch(() => {});
}
export const kosongkanIklanBaru = () => ubahIklanBaru(KOSONG);
export const useIklanBaru = () => useSyncExternalStore(dengar, () => isi, () => isi);

/** Dipanggil sekali saat aplikasi dibuka. */
export async function muatIklanBaru(): Promise<void> {
  try {
    const lama = await AsyncStorage.getItem(KUNCI);
    if (lama) isi = { ...KOSONG, ...JSON.parse(lama) };
    const tertunda = await fotoTertunda();
    if (tertunda.length > 0) ubahIklanBaru({ foto: [...isi.foto, ...tertunda].slice(0, MAKS_FOTO) });
  } catch {
    isi = KOSONG;
  }
}
