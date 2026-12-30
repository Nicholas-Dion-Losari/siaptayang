# Rencana `baca_kemasan` (belum dibuat)

Diputuskan Keenan, 30 Desember 2026.

## Alur

1. Dua bacaan `gemini-3.5-flash-lite` dijalankan **bersamaan**, sebagai dua permintaan terpisah.
2. Kalau **keduanya berhasil**: bagian yang berbeda antara dua bacaan dianggap **tidak terbaca**.
3. Kalau **hanya satu berhasil**: pakai hasilnya, tetapi tandai **semua** bagian `ragu`.
4. Kalau **keduanya gagal**: coba `gemini-3.8-flash` satu kali, dan tandai hasilnya `ragu`.
5. Kalau semua gagal: status produk `gagal`.

Paling banyak **3 permintaan**, total **di bawah 60 detik**.
Hasil apa pun tetap **wajib dikonfirmasi penjual**.

## Untuk setiap permintaan

- `maxRetries: 0`, batas 25 detik (dua tahap = paling lama 50 detik).
- Log server mencatat model yang dipakai, tanpa isi foto atau kunci.
- Tanda `ragu` disimpan di hasil internal agen, tidak menambah kolom di `tipe.ts`.

## Usul teknis (belum diputuskan)

- Bahan dibandingkan satu per satu, dengan mengabaikan spasi dan huruf besar-kecil.

## Batas cara ini

Dua bacaan yang sama belum tentu benar: model yang sama bisa mengarang hal yang sama dua kali.
Karena itu konfirmasi penjual tetap pengaman terakhir.
