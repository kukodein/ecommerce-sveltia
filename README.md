# Web E-Commerce Minimalis (Sveltia CMS + Checkout WhatsApp)

Website katalog toko online **minimalis, cepat, dan ter-prerender sepenuhnya (SSG)** menggunakan **Astro**, **Tailwind CSS v4**, **shadcn/ui (React Islands)**, serta **Sveltia CMS** (Git-based CMS).

Pengunjung dapat menjelajahi katalog produk, memfilter berdasarkan kategori/harga/kata kunci, memilih kombinasi variasi produk dengan harga & gambar dinamis, menyimpannya ke dalam keranjang belanja (`localStorage`), lalu melakukan **Checkout langsung ke WhatsApp penjual (`wa.me`)** dengan format pesan pesanan yang rapi dan terstruktur.

---

## Daftar Isi

1. [Fitur Utama](#1-fitur-utama)
2. [Tech Stack & Arsitektur](#2-tech-stack--arsitektur)
3. [Struktur Direktori](#3-struktur-direktori)
4. [Cara Menjalankan Proyek di Lokal](#4-cara-menjalankan-proyek-di-lokal)
5. [Cara Mengakses Sveltia CMS di Lokal (`/admin`)](#5-cara-mengakses-sveltia-cms-di-lokal-admin)
6. [Model Konten & Aturan Validasi Variasi](#6-model-konten--aturan-validasi-variasi)
7. [Sistem Desain, Dark Mode & Warna Aksen (`--brand`)](#7-sistem-desain-dark-mode--warna-aksen---brand)
8. [Mekanisme Keranjang & Checkout WhatsApp](#8-mekanisme-keranjang--checkout-whatsapp)
9. [Deployment ke Production](#9-deployment-ke-production)

---

## 1. Fitur Utama

- **Performa Tinggi & Transisi Halaman Halus:** Seluruh halaman di-prerender menjadi HTML statis (SSG) dan dilengkapi **Astro View Transitions (`<ClientRouter />`)** dengan animasi crossfade yang halus tanpa reload penuh.
- **Eksplorasi Katalog Interaktif (`/produk`):**
  - Grid produk awal di-SSR ke dalam HTML untuk SEO, lalu di-hydrate di sisi klien.
  - Pencarian *substring* (nama produk & nama kategori) dengan *debounce* 200ms.
  - Filter multi-kategori (logika `OR`) dan slider rentang harga dua arah (mendukung irisan rentang harga produk bervariasi).
  - Pengurutan (*Terbaru*, *Harga terendah*, *Harga tertinggi*, *Nama A–Z*) dan pagination *Muat lebih banyak* (24 produk per langkah).
  - Sinkronisasi state filter dua arah dengan URL query string (`?kategori=&min=&max=&urut=&q=`).
- **Detail Produk & Pemilih Variasi (`/produk/[slug]`):**
  - Galeri gambar 1:1 dengan navigasi *swipe* di mobile, keyboard (`←` / `→`) di desktop, dan transisi *fade*.
  - Pemilih variasi berbasis `ToggleGroup` yang secara cerdas menonaktifkan (*disabled* + garis coret) opsi kombinasi yang tidak dijual/tidak terdaftar.
  - Perubahan harga otomatis (`aria-live="polite"`) dan perpindahan gambar galeri otomatis sesuai variasi yang dipilih.
  - Sticky bottom bar di perangkat mobile untuk akses cepat tombol **Tambah ke Keranjang**.
- **Keranjang Belanja Persisten & Validasi Harga (`/keranjang`):**
  - Disimpan di `localStorage["cart-v1"]` menggunakan custom store `useSyncExternalStore` yang sinkron antar-tab browser.
  - **Harga tidak disimpan sebagai sumber kebenaran di localStorage** — setiap kali keranjang dibuka, harga & ketersediaan divalidasi ulang terhadap endpoint statis `/products.json`.
  - Menampilkan badge **Harga diperbarui** bila harga produk berubah sejak dimasukkan ke keranjang, atau menandai **Tidak tersedia** bila produk/varian dihapus dari katalog.
- **Checkout via WhatsApp Pintar:**
  - Normalisasi nomor telepon otomatis (`0812...` → `62812...`).
  - Memformat daftar pesanan lengkap dengan rincian variasi, kuantitas, harga satuan, subtotal, dan total keseluruhan.
  - **Pemecah Pesan Otomatis:** Jika pesanan sangat banyak hingga URL `wa.me` melebihi ~1.800 karakter ter-encode, sistem otomatis memecah tombol menjadi **Kirim bagian 1/N**, **Kirim bagian 2/N**, dst.
- **Sveltia CMS Terintegrasi (`/admin`):**
  - Pengelolaan penuh untuk **Produk**, **Kategori**, **Halaman Statis**, **Home Setting**, dan **General Setting** tanpa menyentuh kode.

---

## 2. Tech Stack & Arsitektur

| Layer | Teknologi | Keterangan |
|---|---|---|
| **Framework** | [Astro v5+](https://astro.build/) (`output: "static"`) | SSG, Content Collections (Zod), `astro:assets`, `ClientRouter` |
| **Styling** | [Tailwind CSS v4](https://tailwindcss.com/) (`@tailwindcss/vite`) | Token warna `oklch` monokrom + `@tailwindcss/typography` |
| **UI Components** | [shadcn/ui](https://ui.shadcn.com/) + Radix UI | Dipakai pada komponen interaktif (React Islands) |
| **Interaktivitas** | React 19 (`@astrojs/react`) | Islands: `ProductExplorer`, `ProductGallery`, `ProductPurchase`, `CartView`, `CartButton`, `ThemeToggle`, `MobileMenu` |
| **CMS** | [Sveltia CMS](https://github.com/sveltia/sveltia-cms) | Git-based CMS (kompatibel dengan skema Decap CMS + mendukung mode lokal) |
| **Font & Ikon** | `@fontsource-variable/inter` & `lucide-react` | Font Inter Variable *self-hosted* |

---

## 3. Struktur Direktori

```text
.
├── PRD.md                         # Spesifikasi kebutuhan produk (Product Requirements Document)
├── DESIGN.md                      # Panduan sistem desain, warna, tipografi & komponen UI
├── README.md                      # Dokumentasi proyek
├── astro.config.mjs               # Konfigurasi Astro, Tailwind v4, Sitemap & middleware /admin
├── components.json                # Konfigurasi shadcn/ui
├── netlify.toml                   # Konfigurasi build & cache headers untuk Netlify
├── public/
│   ├── robots.txt                 # Aturan crawler (mengecualikan /keranjang & /admin/)
│   └── admin/
│       ├── index.html             # Entry point Sveltia CMS
│       └── config.yml             # Skema koleksi & pengaturan Sveltia CMS (local_backend: true)
└── src/
    ├── content.config.ts          # Definisi Content Collections + validasi Zod superRefine
    ├── content/
    │   ├── products/*.md          # Data produk (frontmatter + deskripsi Markdown)
    │   ├── categories/*.md        # Data kategori produk
    │   ├── pages/*.md             # Halaman statis (Tentang, Syarat & Ketentuan, dll)
    │   └── settings/
    │       ├── general.json       # Nama toko, logo, menu header/footer, nomor WA, warna aksen
    │       └── home.json          # Hero banner, kategori pilihan, produk pilihan, highlights
    ├── assets/uploads/            # Folder penyimpanan gambar produk, kategori, hero & logo
    ├── components/
    │   ├── ui/                    # Komponen dasar shadcn/ui (Button, Sheet, Slider, ToggleGroup, dll)
    │   ├── react/                 # React Islands interaktif
    │   └── *.astro                # Komponen statis Astro (Navbar, Footer, Hero, ProductCard, dll)
    ├── layouts/
    │   └── BaseLayout.astro       # Layout utama, SEO, View Transitions, dark mode & injeksi --brand
    ├── lib/
    │   ├── brand.ts               # Kalkulasi rasio kontras WCAG 2.1 AA untuk --brand & --brand-foreground
    │   ├── cart.ts                # Store keranjang (useSyncExternalStore + localStorage["cart-v1"])
    │   ├── format.ts              # Formatter mata uang Rupiah ("Rp 100.000") & tanggal Indonesia
    │   ├── routes.ts              # Definisi terpusat seluruh route URL aplikasi
    │   ├── utils.ts               # Helper cn() (clsx + tailwind-merge)
    │   ├── variants.ts            # Resolusi harga varian, variantKey & cek ketersediaan kombinasi
    │   └── whatsapp.ts            # Normalisasi nomor WA, builder teks pesanan & pemecah pesan panjang
    ├── pages/
    │   ├── index.astro            # Halaman Beranda (Home)
    │   ├── produk/index.astro     # Halaman Katalog + Filter Produk
    │   ├── produk/[slug].astro    # Halaman Detail Produk (Single Product)
    │   ├── keranjang.astro        # Halaman Keranjang Belanja (noindex)
    │   ├── page/[slug].astro      # Template Halaman Statis
    │   ├── products.json.ts       # Endpoint JSON statis untuk validasi keranjang
    │   └── 404.astro              # Halaman 404 Not Found
    └── styles/
        └── global.css             # Variabel CSS oklch (Light/Dark), @theme inline & View Transitions
```

---

## 4. Cara Menjalankan Proyek di Lokal

Pastikan Anda menggunakan **Node.js v20+** (direkomendasikan v22 atau v24).

```bash
# 1. Install seluruh dependensi
npm install

# 2. Jalankan server development lokal (http://localhost:4321)
npm run dev

# 3. Jalankan build production (hasil berada di folder dist/)
npm run build

# 4. Pratinjau hasil build production secara lokal
npm run preview
```

---

## 5. Cara Mengakses Sveltia CMS di Lokal (`/admin`)

Sveltia CMS mendukung pengeditan file langsung di komputer lokal Anda menggunakan **File System Access API** (didukung penuh di browser berbasis Chromium seperti **Google Chrome**, **Microsoft Edge**, atau **Brave**).

### Langkah-langkah akses lokal:

1. Pastikan repositori Git sudah terinisialisasi di folder proyek (`.git` sudah diaktifkan di root proyek ini).
2. Jalankan server development:
   ```bash
   npm run dev
   ```
3. Buka browser Chrome/Edge/Brave dan kunjungi:
   ```text
   http://localhost:4321/admin
   ```
   *(atau `http://localhost:4321/admin/index.html`)*.
4. Klik tombol **"Work with Local Repository"**.
5. Saat dialog pemilihan folder muncul, **pilih folder root proyek ini** (`ecommerce-sveltia` — folder yang memuat file `package.json` dan direktori `.git`).
6. Setujui izin akses baca/tulis folder pada browser. Seluruh produk, kategori, halaman, dan pengaturan kini dapat langsung diedit dan disimpan ke folder `src/content/` serta `src/assets/uploads/`.

> **Catatan Mengatasi Error `The selected folder is not a repository root directory`:**
> Sveltia CMS memverifikasi keberadaan folder `.git` di dalam direktori yang Anda pilih. Pastikan:
> - Folder proyek memiliki direktori `.git` (sudah diinisialisasi dengan `git init -b main`).
> - Folder yang Anda pilih pada dialog browser adalah **root folder `ecommerce-sveltia`**, bukan subfolder seperti `public` atau `src`.

---

## 6. Model Konten & Aturan Validasi Variasi

Seluruh konten divalidasi saat build menggunakan **Zod** di [`src/content.config.ts`](src/content.config.ts). Jika terdapat kesalahan input oleh admin di CMS, proses build akan berhenti dengan pesan error Bahasa Indonesia yang spesifik.

### Aturan Validasi Produk (`src/content/products/*.md`):
1. **Harga Dasar vs Variasi:** Produk wajib memiliki `price` (untuk produk tunggal tanpa variasi) **atau** `variants` (untuk produk bervariasi).
2. **Kelengkapan Atribut:** Jika `variants` diisi, maka daftar `attributes` wajib didefinisikan.
3. **Konsistensi Kombinasi:** Setiap item di `variants[].options` wajib mencantumkan tepat satu nilai untuk setiap atribut yang terdaftar di `attributes`, dan nilainya harus ada di dalam `attributes[].values`.
4. **Anti-Duplikat:** Tidak boleh ada dua kombinasi varian yang identik dalam satu produk.
5. **Kombinasi Tidak Dijual:** Kombinasi atribut yang sengaja tidak didaftarkan di `variants` dianggap tidak tersedia/tidak dijual, dan tombol opsinya di halaman produk akan otomatis dinonaktifkan (*disabled* + coret).

---

## 7. Sistem Desain, Dark Mode & Warna Aksen (`--brand`)

- **Monokrom + Satu Warna Aksen:** Seluruh elemen antarmuka menggunakan skala netral murni (`oklch` dengan `chroma 0`), kecuali **satu warna aksen (`--brand`)** yang diambil dari `general.json` (`accentColor`).
- **Penggunaan Terbatas Warna Aksen:** Warna `--brand` hanya digunakan pada tombol konversi (**Tambah ke Keranjang**, **Checkout via WhatsApp**), badge jumlah item keranjang, dan border indikator variasi terpilih.
- **Jaminan Kontras Otomatis ([`src/lib/brand.ts`](src/lib/brand.ts)):**
  Saat build, sistem menghitung rasio kontras WCAG antara `accentColor` pilihan admin terhadap teks putih (`#FFFFFF`) dan teks gelap (`#0A0A0A`):
  - Sistem memilih warna teks (`--brand-foreground`) dengan kontras tertinggi.
  - Jika kontras terbaik **< 4.5:1** (tidak memenuhi standar aksesibilitas WCAG AA), sistem otomatis kembali ke warna default (`#15803D`) dan mencetak peringatan di log build.
- **Dark Mode Tanpa Flicker:** Menggunakan script *inline & blocking* di `<head>` serta listener `astro:after-swap` yang membaca `localStorage["theme"]` (`light | dark | system`) sebelum halaman dirender.

---

## 8. Mekanisme Keranjang & Checkout WhatsApp

1. **Penyimpanan Ringan:** Keranjang disimpan di `localStorage["cart-v1"]` berisi `{ productSlug, variantKey, qty }`.
2. **Validasi Real-time via `/products.json`:** Saat pengguna membuka `/keranjang`, aplikasi mengambil data terbaru dari `/products.json` untuk memastikan harga yang dihitung adalah harga paling mutakhir dari build terakhir.
3. **Format Pesan WhatsApp:**
   ```text
   Halo MONO Studio, saya ingin memesan:

   1. Kaos Katun Bambu Esensial (Warna: Hitam, Ukuran: L)
      2 x Rp 129.000 = Rp 258.000
   2. Topi Baseball Katun Washed
      1 x Rp 115.000 = Rp 115.000

   Total: Rp 373.000

   Mohon info ketersediaan dan total dengan ongkir. Terima kasih.
   ```

---

## 9. Deployment ke Production

Proyek ini siap di-deploy ke **Netlify**, **Cloudflare Pages**, atau **Vercel** sebagai situs statis:

- **Build command:** `npm run build`
- **Publish directory:** `dist`
- **Konfigurasi Sveltia CMS di Production:**
  Ubah bagian `backend.repo` di [`public/admin/config.yml`](public/admin/config.yml) menjadi nama repositori GitHub Anda (contoh: `username/nama-repo`), lalu gunakan OAuth proxy (mis. Cloudflare Worker / Netlify OAuth) atau login menggunakan GitHub Personal Access Token (PAT) pada halaman `/admin`.
