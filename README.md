# Vestra — Build Tender Intelligence Dashboard

Dibuat oleh [Lalu Arif Trasna Ashari](https://github.com/LALUARIFTA) · [Portofolio](https://porto.laluarif.site/)

Template frontend untuk memantau tender konstruksi, dari undangan hingga hasil penawaran. Dashboard langsung terbuka dengan data demo, tanpa login, backend, atau API key.

**[Buka demo](https://laluarifta.github.io/build_tender_intelligence_dashboard-/)** · **[Gunakan template ini](https://github.com/LALUARIFTA/build_tender_intelligence_dashboard-/generate)**

![Preview dashboard Vestra: ringkasan KPI, pipeline tender, nilai per sektor, dan kalender pengajuan](docs/images/dashboard-preview.png)

## Fitur

- Ringkasan KPI, grafik pipeline tender, tren nilai per sektor, dan analisis harga penawaran.
- Kalender pengajuan, filter, pencarian lintas menu, dan ekspor tender ke CSV.
- Direktori tender, tugas dan persetujuan, pustaka harga satuan, log aktivitas, serta pengaturan workspace.

Perubahan data demo tersimpan di browser yang sama dengan `localStorage`. Tidak ada sinkronisasi antarpengguna, pengiriman undangan, maupun autentikasi sungguhan. Gunakan **Settings → Reset Data Default** untuk mengembalikan data awal. Jangan masukkan data tender sungguhan ke demo publik.

## Menjalankan secara lokal

Butuh Node.js 22.12+ (CI menggunakan Node.js 24).

```sh
npm ci
npm run dev
```

Untuk meninjau hasil build produksi:

```sh
npm run build
npm run preview
```

## Struktur proyek

```text
.github/workflows/   Workflow deploy GitHub Pages
docs/images/         Gambar preview README
src/
  assets/            Logo dan avatar demo
  dashboard/         Grafik, kalender, dan halaman dashboard
  data/              Data contoh yang dapat diganti
  state/             State workspace dan penyimpanan lokal
  styles/            Tailwind dan gaya dashboard
  ui/                Helper UI, ikon, dan format tampilan
  main.js            Entry point, navigasi, dan event global
index.html           Kerangka aplikasi
```

Edit `src/data/demo.js` untuk mengganti data awal, `tailwind.config.js` untuk palet, dan `src/styles/dashboard.css` untuk gaya. Jika data demo lama masih tampil setelah pengeditan, reset data dari menu **Settings**.

## Deploy salinan template

Buat repositori dari tombol **Use this template**. Pilih **Settings → Pages → Build and deployment → Source → GitHub Actions**, lalu jalankan workflow **Deploy dashboard to GitHub Pages** dari tab **Actions** atau push ke `main`. URL demo salinan tampil di **Settings → Pages**. Build memakai path relatif agar aset berfungsi baik di domain utama maupun di subfolder GitHub Pages. Folder `dist/` juga dapat diunggah ke hosting statis lain.
