[![make.fun · best-household-budget-site-20261126-1457](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/lalangweb3/best-household-budget-site-20261126-1457/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/lalangweb3/best-household-budget-site-20261126-1457/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)

# DompetKu — Anggaran Rumah Tangga

Entry for the make.fun competition **"Make the best household budget site"** (`best-household-budget-site-20261126-1457`).

Kompetisi: https://make.fun/bounty/best-household-budget-site-20261126-1457

Website anggaran rumah tangga statis untuk keluarga Indonesia.
Dibuat dari nol (HTML + CSS + JavaScript murni, tanpa build step,
tanpa library eksternal, tanpa network request).

## Cara menjalankan

Buka `app/index.html` di peramban (Chrome desktop atau HP).
Tidak perlu server dan tidak perlu instalasi apa pun.

## Struktur

```
hb-repo-v2/
  README.md            — berkas ini
  LICENSE              — lisensi MIT
  main.ts              — pembangun dossier makefun/dossier/v1
  app/
    index.html         — semua halaman (Beranda, Kalkulator, Pelacak,
                         Tujuan, Simulasi, Tips, Tentang) + navigasi hash
    style.css          — seluruh gaya (mobile-first, responsif,
                         tema gelap/terang, animasi, nav bawah HP)
    app.js             — logika: state, grafik Canvas, semua kontrol,
                         skor hemat, wawasan, simulasi, tantangan
  vendor/
    makefun-frontend.ts — helper frontend make.fun
  .makefun/
    owner.json         — pemilik entry (wallet Solana)
  scripts/
    test-shots.js      — uji Playwright headless + screenshot
  screenshots/         — tangkapan layar hasil render (Playwright)
```

## Halaman

- **Beranda** — ringkasan anggaran (pemasukan, anggaran belanja, terlacak,
  sisa tabungan), kartu kesehatan anggaran, grafik donat pembagian anggaran,
  grafik batang anggaran vs terlacak, dan tabel rincian per kategori.
- **Kalkulator** — isi pemasukan dan pengeluaran per kategori; sisa,
  porsi tabungan, patokan 50/30/20, dan grafik batang langsung berubah.
  Disimpan dan dipakai Beranda serta Pelacak.
- **Pelacak** — tambah/hapus pengeluaran, filter per kategori, total
  per kategori (grafik batang). Data tersimpan di localStorage.
- **Tujuan** — buat target tabungan, tambah dana, hapus tujuan,
  progress bar per tujuan. Data tersimpan di localStorage. Plus
  **Tantangan Hemat 30 Hari** (checklist harian + streak).
- **Simulasi** — proyeksi tabungan 1/5/10 tahun dari setoran bulanan
  (default = sisa anggaran saat ini) dengan imbal hasil 0/3/5/8% per tahun.
- **Tips Hemat** — 12 tips praktis dengan perkiraan hemat per bulan,
  bisa difilter per kategori.
- **Tentang** — cara pakai, patokan 50/30/20, dan privasi.

## Fitur inovatif (mengikuti perkembangan zaman)

- **Tema gelap/terang** — tombol di pojok kanan atas, tersimpan di
  localStorage, mengikuti preferensi sistem saat pertama kali dibuka.
- **Gamifikasi** — Skor Hemat bulanan (0–100, cincin progres + animasi
  angka) dihitung dari tabungan, kepatuhan anggaran, konsistensi mencatat,
  dan progres tujuan; 5 lencana (Penabung Disiplin, Pencatat Rajin,
  Anggaran Sehat, Target Tercapai, Hemat 7 Hari) yang terbuka otomatis.
- **Wawasan otomatis** — panel di Beranda yang menghitung dari data nyata:
  kategori terbesar, kategori paling mendekati batas, proyeksi akhir bulan
  dari laju harian (hari ke-26 dari 30), dan saran hemat spesifik (potong
  20% kategori keinginan terbesar = Rp/bulan dan Rp/tahun).
- **Animasi halus** — transisi halaman (fade + naik), grafik donat/batang
  yang menggambar bertahap saat halaman dibuka, angka ringkasan yang
  menghitung naik (count-up), micro-interaction di tombol.
- **Tampilan aplikasi di HP** — navigasi bawah tetap (5 menu utama + ikon
  SVG) dengan area sentuh besar, kartu besar, dan padding aman (safe-area).

## Angka contoh (konsisten di semua halaman)

Keluarga contoh: pemasukan **Rp 8.000.000/bulan**.
Anggaran belanja **Rp 6.000.000** (Makan & Dapur 2,4 jt; Transport 600 rb;
Listrik & Air 500 rb; Pendidikan 800 rb; Kesehatan 300 rb; Hiburan 500 rb;
Belanja & Pakaian 600 rb; Lainnya 300 rb). Sisa **Rp 2.000.000 (25%)**.
Pelacak berisi 14 catatan contoh senilai **Rp 3.460.000** — semuanya
di bawah anggaran kategorinya.

## Privasi

Semua data (anggaran, catatan, tujuan) tersimpan hanya di perangkat
pengguna (localStorage). Tidak ada akun, server, atau pengiriman data.
