// Warna, huruf, dan jarak Rapiklan. Semua layar mengambil dari sini.
export const warna = {
  kertas: "#FAF8F5", // latar layar
  kartu: "#FFFFFF",
  garis: "#E5E0D8", // tepi kartu
  tepi: "#8A8175", // tepi tombol, cukup gelap supaya tombol jelas terlihat
  tinta: "#1C1917",
  tintaMuda: "#57534E",
  stabilo: "#FEF08A", // perlu perhatian
  hijau: "#0B5D3B", // lanjut atau aman
  hijauMuda: "#E3F3EA",
  merah: "#A3261B", // hanya untuk membatalkan
} as const;

export const huruf = {
  biasa: "PlusJakartaSans_400Regular",
  sedang: "PlusJakartaSans_600SemiBold",
  tebal: "PlusJakartaSans_700Bold",
} as const;
