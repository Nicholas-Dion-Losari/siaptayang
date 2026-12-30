// Agen memilih tool dari isi produk. Tool baru cukup ditambahkan ke daftar ini.
import type { Produk } from "../../mobile/lib/tipe";
import { bacaKemasan } from "./alat/baca-kemasan";
import type { Alat } from "./tipe-alat";

const DAFTAR_ALAT: Alat[] = [bacaKemasan];

/** Tool pertama di daftar yang dibutuhkan produk ini. undefined = belum ada yang bisa dikerjakan. */
export const pilihAlat = (produk: Produk) => DAFTAR_ALAT.find((alat) => alat.perlu(produk));
