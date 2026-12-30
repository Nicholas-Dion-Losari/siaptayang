# Catatan bantuan AI

Catatan bagian proyek yang dibantu AI, untuk surat orisinalitas.
Penanggung jawab backend: Keenan. Alat: Claude Code (Claude Sonnet 5.6).

| Tanggal | Bagian | Yang dikerjakan AI |
|---|---|---|
| 29 Des 2026 | Pemeriksaan repo | Membandingkan branch dan melaporkan beda antara dokumen backend dan kode aplikasi. |
| 29 Des 2026 | `lib/agen/cek-koneksi.mjs` | Menulis skrip cek koneksi Gemini dan Supabase. |
| 29 Des 2026 | `package.json`, `package-lock.json` | Memasang `@google/genai`, `@supabase/supabase-js`, `zod`, `vitest`; menambah perintah `typecheck`, `test`, `cek`. |
| 29 Des 2026 | `lib/agen/model.mjs`, `lib/agen/cek-koneksi.mjs` | Menambah model cadangan di satu daftar dan menguji tiap model secara terpisah. |
| 29 Des 2026 | `lib/agen/uji-database.mjs` | Menulis uji tabel, pengaman, dan fungsi database dengan data fiktif. |
| 29 Des 2026 | `lib/agen/uji-foto.mjs` | Menulis skrip pembanding model untuk membaca foto kemasan. |
| 30 Des 2026 | `lib/agen/uji-foto.mjs` | Menambah uji berulang untuk memeriksa konsistensi bacaan. |
| 30 Des 2026 | `lib/agen/RENCANA-baca-kemasan.md` | Menuliskan rencana `baca_kemasan` dari keputusan Keenan, serta usul teknis. |
| 30 Des 2026 | `lib/agen/uji-database.mjs` | Menambah uji untuk `pengaman-tambahan.sql`. |
| 30 Des 2026 | `app/api/produk`, `app/api/_lib` | Menulis `POST /api/produk`, `GET /api/produk/:id`, CORS, pemeriksaan foto, dan salinan contoh. |
| 30 Des 2026 | `app/api/_tes`, `vitest.config.mts` | Menulis tes Vitest dengan Supabase tiruan. |
| 30 Des 2026 | `lib/agen/penyimpanan.mjs`, `lib/agen/siapkan-bucket.mjs` | Menulis pengaturan dan skrip pembuatan bucket foto privat. |
| 30 Des 2026 | `lib/agen/alat/baca-kemasan.ts`, `gemini.ts`, `daftar-alat.ts`, `tipe-alat.ts`, `kemasan.ts` | Menulis tool `baca_kemasan` dan kerangka tool agen. |
| 30 Des 2026 | `app/api/_lib/periksa.ts`, `app/api/produk/[id]/periksa`, `app/api/_tes/periksa.test.ts` | Menulis `POST /periksa` dan tesnya dengan Gemini tiruan. |
| 30 Des 2026 | `lib/agen/banding.ts`, `lib/agen/alat/baca-kemasan.ts` | Memperbaiki pembandingan bacaan, menambah bacaan penentu, dan menguji dengan foto asli. |
| 30 Des 2026 | `app/api/produk/[id]/kemasan`, `app/api/_tes/kemasan.test.ts` | Menulis `PATCH /kemasan` dan tesnya. |
| 30 Des 2026 | `lib/agen/alat/cek-iklan.ts`, `lib/agen/kutipan.ts`, `lib/agen/uji-iklan` | Menulis tool `cek_iklan`, 17 iklan uji beserta kunci jawabannya, dan tesnya. |
| 30 Des 2026 | `lib/agen/alat/cek-iklan.ts`, `lib/agen/uji-iklan`, `CATATAN-UJI.md` | Memperbaiki `cek_iklan` (kata petunjuk, kutipan pendek, tanda teks habis), menulis 12 iklan uji baru, dan mencatat hasil uji. |
| 30 Des 2026 | `lib/agen/alat/baca-kemasan.ts`, `app/api/_tes/periksa.test.ts` | Menambah pemeriksaan 15 angka untuk nomor P-IRT dan tesnya. |
| 30 Des 2026 | `lib/agen/alat/baca-kemasan.ts`, `lib/agen/banding.ts` | Mengosongkan isian penting tanpa bacaan pembanding, memotong versi Inggris komposisi, dan menambah tesnya. |
