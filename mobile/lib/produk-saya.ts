// Daftar produk yang pernah dibuka di HP ini. Isinya tetap di server; di HP hanya ID dan judulnya.
import AsyncStorage from "@react-native-async-storage/async-storage";
import { ambilProduk, PAKAI_CONTOH, type Produk } from "./data";

export type ProdukSaya = { id: string; judul: string; status: Produk["status"] | null };
const KUNCI = "produk_saya";
const MAKS = 10;
const CONTOH = ["demo-1", "demo-2", "demo-3", "demo-4"];

async function bacaDaftar(): Promise<{ id: string; judul: string }[]> {
  if (PAKAI_CONTOH) return CONTOH.map((id) => ({ id, judul: "Contoh" }));
  try {
    return JSON.parse((await AsyncStorage.getItem(KUNCI)) ?? "[]");
  } catch {
    return [];
  }
}

export async function catatProduk(p: Produk): Promise<void> {
  if (PAKAI_CONTOH) return;
  const lain = (await bacaDaftar()).filter((x) => x.id !== p.id);
  await AsyncStorage.setItem(KUNCI, JSON.stringify([{ id: p.id, judul: p.iklan.judul }, ...lain].slice(0, MAKS)));
}

/** status null berarti belum bisa dimuat, misalnya karena tidak ada internet. */
export async function produkSaya(): Promise<ProdukSaya[]> {
  const daftar = await bacaDaftar();
  const hasil = await Promise.all(daftar.map(async ({ id, judul }): Promise<ProdukSaya> => {
    try {
      const p = await ambilProduk(id);
      return { id, judul: p.draf?.judul ?? p.iklan.judul, status: p.status };
    } catch {
      return { id, judul, status: null };
    }
  }));
  return hasil.filter((p) => p.status !== "dibatalkan");
}
