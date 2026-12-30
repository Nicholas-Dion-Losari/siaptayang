// Mengambil foto dan mengecilkannya sebelum dikirim.
import { File } from "expo-file-system";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { Platform } from "react-native";

export type FotoLokal = { uri: string; nama: string };

export const MAKS_FOTO = 5;
/** Batas total satu kiriman, disepakati dengan backend: 4 MB. */
export const BATAS_TOTAL = 4_000_000;
/** Dicoba dari yang paling jelas. Tulisan kecil di label harus tetap terbaca. */
const TINGKAT = [
  { sisi: 3000, mutu: 0.85 }, { sisi: 2400, mutu: 0.8 }, { sisi: 2000, mutu: 0.8 }, { sisi: 1600, mutu: 0.7 }, { sisi: 1280, mutu: 0.6 }, { sisi: 1024, mutu: 0.5 }, { sisi: 800, mutu: 0.4 },
];

const jadiFoto = (aset: ImagePicker.ImagePickerAsset[]): FotoLokal[] =>
  aset.map((a) => ({ uri: a.uri, nama: a.fileName ?? "kemasan.jpg" }));

/** Android bisa menutup aplikasi saat kamera terbuka. Foto yang sudah diambil diambil kembali di sini. */
export async function fotoTertunda(): Promise<FotoLokal[]> {
  if (Platform.OS !== "android") return [];
  const hasil = await ImagePicker.getPendingResultAsync();
  return hasil && "assets" in hasil && hasil.assets ? jadiFoto(hasil.assets) : [];
}

/** Hasil kosong berarti penjual menutup kamera atau galeri. */
export async function pilihFoto(dari: "kamera" | "galeri", maks = 1): Promise<FotoLokal[]> {
  if (dari === "kamera") {
    const izin = await ImagePicker.requestCameraPermissionsAsync();
    if (!izin.granted) throw new Error("Rapiklan belum diizinkan memakai kamera. Izinkan di pengaturan HP, atau pilih foto dari galeri.");
  }
  const hasil = dari === "kamera"
    ? await ImagePicker.launchCameraAsync({ quality: 1 })
    : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 1, allowsMultipleSelection: maks > 1, selectionLimit: maks });
  return hasil.canceled ? [] : jadiFoto(hasil.assets.slice(0, maks));
}

async function ukuran(uri: string): Promise<number> {
  return Platform.OS === "web" ? (await (await fetch(uri)).blob()).size : new File(uri).size;
}

async function kecilkanSatu(foto: FotoLokal, jatah: number, urutan: number): Promise<FotoLokal> {
  let gambar = await ImageManipulator.manipulate(foto.uri).renderAsync().catch(() => {
    throw new Error("Ada foto yang tidak bisa dibuka. Hapus foto itu, lalu potret lagi.");
  });
  for (const { sisi, mutu } of TINGKAT) {
    const { width, height } = gambar;
    // Tiap tingkat mengecilkan hasil sebelumnya, jadi foto asli yang besar cukup dibuka sekali.
    if (Math.max(width, height) > sisi) {
      gambar = await ImageManipulator.manipulate(gambar).resize(width >= height ? { width: sisi } : { height: sisi }).renderAsync();
    }
    const jadi = await gambar.saveAsync({ compress: mutu, format: SaveFormat.JPEG });
    if ((await ukuran(jadi.uri)) <= jatah) return { uri: jadi.uri, nama: `kemasan-${urutan}.jpg` };
  }
  throw new Error("Fotonya terlalu besar. Pakai foto lain, ya.");
}

/** Semua foto jadi JPEG dan totalnya paling banyak BATAS_TOTAL. */
export async function kecilkan(foto: FotoLokal[]): Promise<FotoLokal[]> {
  const jatah = Math.floor(BATAS_TOTAL / Math.max(foto.length, 1));
  const hasil: FotoLokal[] = [];
  for (const f of foto) hasil.push(await kecilkanSatu(f, jatah, hasil.length + 1));
  return hasil;
}

/** Di ponsel, Expo 58 hanya bisa mengirim File dari expo-file-system, bukan objek { uri, name, type }. */
export async function tambahFoto(isi: FormData, foto: FotoLokal): Promise<void> {
  if (Platform.OS === "web") isi.append("foto", await (await fetch(foto.uri)).blob(), foto.nama);
  else isi.append("foto", new File(foto.uri) as unknown as Blob);
}
