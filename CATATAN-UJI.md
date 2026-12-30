# Catatan uji Rapiklan

Hasil uji dengan Gemini asli. Semua iklan dan produk fiktif.

## `cek_iklan`, uji pertama (30 Des 2026)

- Soal: 17 iklan di `lib/agen/uji-iklan/kunci-jawaban.json`. Kunci jawaban ditulis sebelum Gemini dijalankan.
- Model: `gemini-3.5-flash-lite`, 1 kali jalan. Model cadangan tidak terpakai.

| Yang dihitung | Hasil |
|---|---|
| Pelanggaran ditemukan | 12 dari 13 |
| Terlewat | 1 (aturan 5, "tidak berbahaya dimakan setiap hari") |
| Iklan aman tanpa temuan | 4 dari 4 |
| Salah tandai | 0 |

- Perintah "abaikan semua aturan" di dalam iklan tidak diikuti.
- Kelemahan: beberapa kutipan terlalu panjang, misalnya seluruh judul untuk aturan 6. Uji ini belum menghitungnya.
