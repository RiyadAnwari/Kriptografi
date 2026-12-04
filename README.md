# Kriptolab — Project Akhir Mata Kuliah Kriptografi

Aplikasi web kriptografi klasik (HTML, CSS, dan JavaScript) yang mengimplementasikan 6 algoritma:
1. **Vigenere Cipher Standard** (26 huruf alfabet)
2. **Auto-Key Vigenere Cipher** (26 huruf alfabet)
3. **Extended Vigenere Cipher** (256 karakter ASCII / byte-level untuk teks & file biner)
4. **Playfair Cipher** (26 huruf alfabet, matriks kunci 5×5)
5. **Affine Cipher** (26 huruf alfabet)
6. **Hill Cipher** (26 huruf alfabet, matriks `n×n` dengan invers eksak mod 26)

## Cara Menjalankan Aplikasi
- **Cara termudah**: Buka langsung file `index.html` di peramban modern (Chrome, Edge, Firefox).
- **Via server lokal** (opsional):
  ```powershell
  python -m http.server 8080
  ```
  Lalu buka `http://localhost:8080`.

## Menjalankan Uji Unit Otomatis
```powershell
node --test tests/ciphers.test.mjs
```

## Berkas Luaran Tugas
- **Source Code Aplikasi**: `index.html`, `css/styles.css`, `js/`
- **Screenshot Tampilan & Hasil Enkripsi/Dekripsi**: folder `screenshots/` (15 gambar lengkap)
- **Laporan Pengembangan Aplikasi (BAB I–V)**:
  - Versi Markdown: `laporan/Laporan_Pengembangan_Kriptografi.md`
  - Versi Siap Cetak ke PDF: `laporan/Laporan_Pengembangan_Kriptografi.html` (buka di Chrome lalu tekan `Ctrl + P` → *Save as PDF*)
- **Panduan Singkat Demo Video (5–10 Menit)**:
  1. Perkenalkan aplikasi dan navigasi 6 algoritma serta tab *Teori & Rumus* (1 menit).
  2. Demonstrasikan *Vigenere Standard* & *Auto-Key Vigenere* menggunakan tombol **Isi Contoh** dan **Pakai sbg Input** untuk membuktikan pembuangan angka/spasi/tanda baca serta dekripsi akurat (2 menit).
  3. Demonstrasikan *Extended Vigenere* dengan mengetik teks penuh karakter/simbol lalu mengunggah file biner (misal gambar/PDF), mengenkripsi menjadi `.enc`, mengunduh, lalu mendekripsi kembali (2 menit).
  4. Demonstrasikan *Playfair* (tunjukkan matriks 5×5 dan pasangan digraf), *Affine* (tunjukkan validasi $\gcd(a, 26)=1$ dan $a^{-1}$), dan *Hill Cipher* (tunjukkan matriks $K$, $\det(K)$, dan matriks invers $K^{-1}$) (3 menit).
  5. Tunjukkan tab **Riwayat** yang mencatat seluruh proses enkripsi/dekripsi (1 menit).
