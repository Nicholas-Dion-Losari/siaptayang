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

## `cek_iklan`, uji kedua setelah perbaikan (30 Des 2026)

- Perbaikan: kata petunjuk dicari kode lalu dinilai Gemini, kutipan tidak boleh memuat nama produk, dan kode menandai judul atau deskripsi yang habis kalau kutipannya dihapus.
- Soal: 17 iklan lama dan 12 iklan baru (`kunci-baru.json`, 7 melanggar dan 5 aman). Kunci baru ditulis sebelum petunjuk diperbaiki dan tidak diubah setelahnya.
- 2 putaran, jeda 1 menit, satu iklan tiap 5 detik. Semua jawaban berasal dari `gemini-3.5-flash-lite`.

| Yang dihitung | Lama, putaran 1 | Lama, putaran 2 | Baru, putaran 1 | Baru, putaran 2 |
|---|---|---|---|---|
| Pelanggaran ditemukan | 10 dari 13 | 10 dari 13 | 7 dari 7 | 7 dari 7 |
| Terlewat | 1 (aturan 3) | 0 | 0 | 0 |
| Tidak teruji (Gemini gagal) | 2 | 3 | 0 | 0 |
| Iklan aman yang salah ditandai | 0 dari 4 | 0 dari 4 | 0 dari 5 | 0 dari 5 |
| Salah tandai di iklan lain | 0 | 0 | 0 | 0 |
| Kutipan terlalu panjang | 0 | 0 | 0 | 0 |

- "Terlalu panjang" berarti lebih panjang dari kutipan di kunci. Kunci memberi kelonggaran, jadi kutipan belum tentu yang terpendek.
- Percobaan sebelumnya pada hari yang sama tidak dipakai untuk iklan baru: 11 dari 12 iklan baru tidak terjawab di setiap putaran karena alat uji melewati kuota. Untuk iklan lama, percobaan itu menemukan 13 dari 13 di putaran 1, dan 10 dari 13 (3 tidak teruji) di putaran 2. Setelah itu hanya kecepatan alat uji dan cara menghitungnya yang diubah.
- Batas paket gratis yang terlihat: Flash-Lite 15 permintaan per menit; 3.8-flash 5 per menit dan 20 per hari.
