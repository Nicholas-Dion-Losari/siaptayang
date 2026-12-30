# Rencana `baca_kemasan` (dibuat di `alat/baca-kemasan.ts`)

Diputuskan Keenan, 30 Desember 2026.

## Alur

1. Dua bacaan `gemini-3.5-flash-lite` dijalankan **bersamaan**, sebagai dua permintaan terpisah.
2. Kalau **keduanya berhasil** tetapi ada yang berbeda: bacaan **ketiga** (Flash-Lite) menjadi penentu.
   Isi dipakai kalau **2 dari 3 sama**, selain itu dikosongkan.
3. Kalau **salah satu gagal**: bacaan ketiga (Flash-Lite) menjadi pembanding. Yang berbeda dikosongkan.
4. Kalau **keduanya gagal**: coba `gemini-3.8-flash` satu kali.
   Kalau akhirnya **hanya satu bacaan** berhasil, dari model apa pun: `daftar_bahan`, `izin_edar`, `kedaluwarsa`,
   dan `berat_bersih` dikosongkan. Isian lain ditandai `ragu`.
5. Kalau semua gagal: status produk `gagal`.

Paling banyak **3 permintaan**, total **di bawah 50 detik**.
Hasil apa pun tetap **wajib dikonfirmasi penjual**.

## Untuk setiap permintaan

- `maxRetries: 0`, batas 25 detik; cadangan memakai sisa waktu sampai 49 detik.
- Log server mencatat model yang dipakai, tanpa isi foto atau kunci.
- Tanda `ragu` disimpan di hasil internal agen, tidak menambah kolom di `tipe.ts`.

## Cara membandingkan (`banding.ts`)

- Spasi, huruf besar-kecil, dan tanda baca diabaikan. Angka (termasuk koma desimal) dan nama harus sama.
- Komposisi diminta sebagai satu teks utuh berbahasa Indonesia. Kode yang memecahnya menjadi daftar,
  karena Gemini kadang memecah teks yang sama dengan cara berbeda.
- Daftar bahan yang tidak lengkap, ragu, atau memuat bagian tidak terbaca tidak disimpan,
  karena bahan yang hilang bisa menyembunyikan ketidakcocokan.
- Kode memotong komposisi mulai dari "Ingredients". Kalau masih memuat "bebas gula", "sugar free", atau "tanpa ...",
  daftar bahan dikosongkan dan dicatat di langkah.

## Isian `produsen` (diputuskan Keenan)

- Boleh berisi produsen atau pengimpor. Produsen diutamakan kalau terbaca lengkap.
- Pengimpor selalu diawali "Pengimpor: ". Awalan ini dipasang kode, bukan Gemini.

## Nomor P-IRT (diputuskan Keenan)

- Harus 15 angka. Kalau jumlahnya lain, nomor tidak disimpan dan langkah mencatat bahwa nomor perlu dicek penjual.
- Kode tidak menambah atau menebak angka. Salah baca yang tetap 15 angka tidak tertangkap cara ini.

## Batas cara ini

Dua bacaan yang sama belum tentu benar: model yang sama bisa mengarang hal yang sama dua kali.
Karena itu konfirmasi penjual tetap pengaman terakhir.
