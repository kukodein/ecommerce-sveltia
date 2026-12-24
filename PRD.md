# PRD — Web E-Commerce (Checkout via WhatsApp)

> Sumber kebenaran produk. Untuk visual & UI, lihat `DESIGN.md`.
> Agent/AI coding assistant: baca file ini dan `DESIGN.md` sebelum menulis kode. Jika ada konflik, tanyakan; jangan berasumsi.
> Tanda **✚** = penambahan di luar daftar permintaan awal, dibutuhkan agar fitur lain bisa jalan (daftar lengkap di Lampiran B).

---

## 1. Ringkasan

Website toko online **minimalis dan cepat** untuk katalog produk, dengan konten dikelola lewat **Sveltia CMS** (Git-based) dan di-deploy sebagai situs statis. **Tidak ada pembayaran online**: pengunjung menyusun keranjang, lalu klik **Checkout** untuk mengirim daftar pesanan ke WhatsApp penjual lewat `wa.me`. Transaksi, ongkir, dan pembayaran diselesaikan di chat.

**Prinsip utama:** katalog mudah dijelajahi, pemilihan variasi jelas, dan jalur dari "lihat produk" ke "kirim pesan WhatsApp" sependek mungkin.

## 2. Tujuan & Non-Tujuan

### Tujuan (v1)
1. Pengunjung dapat menjelajah produk, memfilter, melihat detail + variasi, memasukkan ke keranjang, dan mengirim pesanan ke WhatsApp.
2. Admin dapat mengelola produk (termasuk variasi & gallery), kategori, halaman statis, tampilan Home, dan pengaturan umum lewat Sveltia CMS tanpa menyentuh kode.
3. Skor Lighthouse ≥ 95 (Performance, Accessibility, Best Practices, SEO) pada Home dan Single Product (mobile).
4. Dark mode, tersimpan di perangkat pengunjung.

### Non-Tujuan (v1)
- Pembayaran online, akun pengguna, riwayat pesanan, kupon, ongkir otomatis.
- **Manajemen stok** (tidak ada field stok; ketersediaan dikonfirmasi penjual lewat WhatsApp).
- Harga coret/diskon, ulasan/rating, wishlist.
- Multi-mata uang / multi-bahasa (v1: Rupiah, Bahasa Indonesia).

## 3. Tech Stack

| Layer | Pilihan | Catatan |
|---|---|---|
| Framework | **Astro** (SSG, output `static`) | Content Collections untuk konten |
| Styling | **Tailwind CSS** v4 (`@tailwindcss/vite`) | Token via CSS variables |
| UI Kit | **shadcn/ui** | Berbasis React → dipakai sebagai **island** |
| Interaktivitas | React islands (`@astrojs/react`) | Filter, pemilih variasi, keranjang, navbar interaktif |
| CMS | **Sveltia CMS** | Git-based; commit ke repo → trigger build |
| Hosting | **Netlify** (atau host statis lain) | Auth CMS: lihat §8 |
| Ikon | `lucide-react` / `@lucide/astro` | |
| State keranjang | Store ringan buatan sendiri (`useSyncExternalStore` + `localStorage`) | Tanpa dependensi tambahan |

### Keputusan arsitektur penting
- **Sveltia CMS bukan backend.** Ia menulis file Markdown/JSON ke repo Git. Tidak ada database/API runtime. Setiap edit memicu rebuild.
- **Semua halaman di-prerender (SSG).** Keranjang berjalan 100% di browser (`localStorage`); tidak ada server pesanan.
- **Island React untuk bagian interaktif saja.** Halaman `/produk` memakai island yang **tetap di-SSR saat build** (grid produk ada di HTML awal untuk SEO) lalu di-hydrate untuk filter.
- **Endpoint data statis `/products.json`** (dibuat saat build dari Content Collection). Dipakai keranjang untuk **menghitung ulang harga & validasi** item, dan oleh filter bila perlu.
- **Pencarian = client-side** (substring pada nama produk + nama kategori). Tidak memakai Pagefind.
- **Tema tidak boleh flicker** → script inline di `<head>` (lihat `DESIGN.md` §7).
- **Warna aksen berasal dari CMS** dan di-inject sebagai CSS variable saat build (lihat `DESIGN.md` §2.3).

## 4. Persona

| Persona | Kebutuhan |
|---|---|
| **Pembeli mobile** (utama) | Halaman cepat, filter mudah dipakai satu tangan, pilih variasi tanpa bingung, checkout ke WhatsApp dalam beberapa ketukan |
| **Pembeli desktop** | Gallery besar, filter terlihat di samping, ringkasan keranjang jelas |
| **Admin/penjual** | Form CMS jelas untuk produk + variasi, upload gambar, draft vs publish, menerima pesan WhatsApp yang rapi dan terbaca |

## 5. Peta Halaman & Routing

| Halaman | Route | Catatan |
|---|---|---|
| Home | `/` | Diatur dari Home Setting |
| Product (daftar + filter) | `/produk` | State filter di query string (`?kategori=&min=&max=&urut=&q=`) |
| Single Product | `/produk/[slug]` | |
| Pages (1 template) | `/page/[slug]` | T&C, Privacy, Tentang, Kontak, dll |
| Cart | `/keranjang` | `noindex` |
| 404 | `/404` | |

> Nama route (`/produk`, `/keranjang`) bisa diganti ke Inggris bila diinginkan; ubah satu tempat di `src/lib/routes.ts`.
> Tidak ada halaman kategori terpisah (`/kategori/[slug]`); kategori diakses lewat filter `/produk?kategori=slug` dan kartu kategori di Home. Trade-off: SEO halaman kategori tidak ada di v1.

## 6. Requirements Fungsional

### 6.1 Navbar (semua halaman)
- Sticky. Isi: **Logo** (dari General Setting; fallback ke teks `siteName`), **Header Menu** (dari CMS), **ikon Keranjang** dengan badge jumlah item, **Toggle dark mode**.
- Mobile: menu collapse ke Sheet (hamburger). Ikon keranjang tetap terlihat di bar.
- Badge keranjang membaca `localStorage` dan sinkron antar tab (event `storage`).
- Item menu aktif ditandai sesuai route.

### 6.2 Home
Seluruh isi diatur dari **Home Setting** (§7.5). Urutan section:
1. **Hero**: judul, subjudul, gambar, tombol CTA (label + URL).
2. **Kategori pilihan** (opsional): grid kartu kategori → `/produk?kategori=...`.
3. **Produk pilihan** (opsional): daftar produk yang dipilih admin.
4. **Produk terbaru** (opsional): N produk terbaru (`publishedAt` desc).
5. **Highlights** ✚ (opsional): 2–4 poin singkat (mis. "Pengiriman ke seluruh Indonesia").
Section kosong tidak dirender.

### 6.3 Product — Daftar + Filter (`/produk`)
- **Grid** `ProductCard`: gambar utama, nama, harga, badge kategori.
- **Filter**:
  | Filter | Perilaku |
  |---|---|
  | Cari | Substring case-insensitive pada nama produk & kategori; debounce 200 ms |
  | Kategori | Multi-pilih (checkbox); logika OR antar kategori |
  | Rentang harga | Slider dua ujung, batas = min/max harga seluruh produk. Produk cocok bila rentang harganya (min–max varian) **beririsan** dengan rentang terpilih |
  | Urutkan | Terbaru (default) · Harga terendah · Harga tertinggi · A–Z |
- Desktop: panel filter di kiri (sticky). Mobile: tombol **Filter** → Sheet dari bawah, tombol **Terapkan** / **Reset**.
- State filter disinkronkan ke URL (`history.replaceState`) agar bisa dibagikan dan tombol Back tidak rusak.
- Menampilkan jumlah hasil. State kosong: "Tidak ada produk yang cocok." + tombol Reset filter.
- Pagination: **"Muat lebih banyak"** (24 item per langkah), client-side.
- Harga produk bervariasi ditampilkan sebagai `Rp min – Rp max` (atau `Mulai dari Rp min` di kartu sempit).

### 6.4 Single Product (`/produk/[slug]`)
- **Gallery**: gambar utama + thumbnail; geser/ketuk untuk ganti; keyboard (←/→) pada thumbnail; klik gambar utama membuka lightbox *(opsional)*.
- **Nama** (H1), **kategori** (link ke `/produk?kategori=`), **harga**, **Deskripsi** (Markdown, `Prose`).
- **Variasi** (jika produk punya atribut):
  - Setiap atribut = satu grup pilihan (`ToggleGroup`, mis. Warna, Ukuran).
  - Sebelum semua atribut dipilih: harga menampilkan rentang; tombol **Tambah ke Keranjang** nonaktif dengan petunjuk "Pilih {atribut}".
  - Setelah semua dipilih: harga berubah ke harga kombinasi tersebut; bila kombinasi punya `image`, gallery pindah ke gambar itu.
  - **Kombinasi yang tidak terdaftar di `variants` dianggap tidak dijual** → opsi yang mengarah ke kombinasi mustahil dinonaktifkan (disabled, bukan disembunyikan).
- **Kuantitas** (stepper, min 1, maks 99) dan tombol **Tambah ke Keranjang**. Setelah ditekan: toast "Ditambahkan ke keranjang" + aksi "Lihat keranjang". Tidak berpindah halaman.
- Mobile: bar bawah sticky berisi harga + tombol Tambah ke Keranjang.
- **Produk terkait** ✚ (opsional): maks 4 produk dari kategori sama.
- SEO: `<title>`, meta description (160 karakter pertama deskripsi, tanpa Markdown), Open Graph (gambar utama), structured data `Product` dengan `Offer` (atau `AggregateOffer` bila bervariasi; `priceCurrency: IDR`). Properti `availability` **tidak diisi** karena tidak ada data stok.

### 6.5 Cart & Checkout WhatsApp (`/keranjang`)
**Penyimpanan** — `localStorage['cart-v1']`: daftar `{ productSlug, variantKey | null, qty }`.
`variantKey` = pasangan atribut=nilai sesuai urutan atribut produk, mis. `Warna=Merah|Ukuran=L`. **Harga tidak disimpan di keranjang**.

**Validasi saat halaman keranjang dibuka** (fetch `/products.json`, di-cache):
- Produk/varian sudah tidak ada → item ditandai **"Tidak tersedia"**, tidak ikut checkout, bisa dihapus.
- Harga berubah sejak ditambahkan → tampilkan harga terbaru + label "Harga diperbarui".

**Tampilan**: daftar item (gambar, nama, varian, harga satuan, stepper kuantitas, hapus), subtotal per item, **Total**. State kosong: "Keranjang kosong" + tombol ke `/produk`.

**Checkout**:
- Tombol **Checkout via WhatsApp** → membuka `https://wa.me/{nomor}?text={pesan ter-encode}` di tab baru (`encodeURIComponent`).
- `nomor` dari General Setting `whatsappNumber`; dinormalisasi ke format internasional tanpa `+`/spasi (`0812…` → `62812…`).
- Format pesan (baris baru = `\n`):

```
Halo {siteName}, saya ingin memesan:

1. Kaos Polos (Warna: Merah, Ukuran: L)
   2 x Rp 100.000 = Rp 200.000
2. Topi Baseball
   1 x Rp 75.000 = Rp 75.000

Total: Rp 275.000

Mohon info ketersediaan dan total dengan ongkir. Terima kasih.
```
- Keranjang **tidak dikosongkan otomatis** setelah klik (pesanan belum terkonfirmasi). Tersedia tombol **Kosongkan keranjang**.
- Batas panjang: URL `wa.me` yang terlalu panjang bisa gagal. Bila hasil encode > ~1.800 karakter, tampilkan peringatan "Pesanan terlalu panjang, kirim dalam beberapa bagian" dan pecah menjadi beberapa pesan (tombol "Kirim bagian 1/2", dst). **Perlu diuji** di perangkat nyata.
- Tombol Checkout nonaktif bila tidak ada item valid.
- Teks bantu di bawah tombol: harga final & ketersediaan dikonfirmasi penjual lewat WhatsApp.

### 6.6 Pages (1 template)
- Satu layout: H1, "Terakhir diperbarui", konten Markdown (`Prose`), `max-w-3xl`.
- Tautan muncul di Header/Footer Menu sesuai pengaturan CMS (menu berupa daftar label + URL bebas).

### 6.7 Footer
- Nama situs, **Footer Menu** (dari CMS), copyright (tahun otomatis).

## 7. Content Model (Astro Content Collections + Sveltia CMS)

Disimpan di `src/content/`. Skema divalidasi **Zod** di `src/content.config.ts`. Relasi memakai `reference()`. Konten dengan `draft: true` tidak dirender.

### 7.1 `products` → `src/content/products/*.md`
| Field | Tipe | Wajib | Catatan |
|---|---|---|---|
| `name` | string | ✔ | Sumber slug (`identifier_field: name`) |
| `category` ✚ | reference → `categories` | ✔ | Dasar filter kategori |
| `price` | number (Rupiah, integer) | ⚠ | **Wajib bila tanpa variasi**; diabaikan bila `variants` ada |
| `gallery` | list image | ✔ | ≥ 1; gambar pertama = utama; rasio 1:1, min 800×800 |
| `attributes` | list `{ name, values: string[] }` | – | Mis. `Warna: [Merah, Biru]`, `Ukuran: [S, M, L]` |
| `variants` | list `{ options, price, image? }` | – | `options` = list `{ attribute, value }`; `price` wajib per kombinasi |
| `draft` ✚ | boolean | – | Default `false` |
| `publishedAt` ✚ | datetime | ✔ | Untuk urutan "Terbaru" |
| body (**Deskripsi**) | markdown | ✔ | |

**Aturan validasi (Zod `superRefine` + gagal build dengan pesan jelas):**
1. `price` ada **atau** `variants` ada (tidak boleh keduanya kosong).
2. Bila `variants` ada, `attributes` wajib ada.
3. Setiap `variants[].options` memuat **tepat satu nilai untuk setiap atribut**, dan nilainya terdaftar di `attributes[].values`.
4. Tidak ada kombinasi duplikat.
5. Kombinasi yang tidak didaftarkan = tidak dijual (bukan error).

> **Keterbatasan penting:** Sveltia/Decap tidak bisa membuat kombinasi otomatis seperti WooCommerce. Admin menginput **tiap kombinasi manual** (3 warna × 4 ukuran = 12 baris), dan nama atribut/nilai diketik ulang sebagai teks. Validasi build di atas adalah pengaman terhadap salah ketik. Untuk produk dengan puluhan kombinasi, alur ini melelahkan; lihat Risiko §12.

### 7.2 `categories` ✚ → `src/content/categories/*.md`
`name` (✔), `image` (opsional, dipakai kartu kategori di Home), `description` (opsional).

### 7.3 `pages` → `src/content/pages/*.md`
`title` (✔), `updatedAt` (datetime), `description` ✚ (opsional, meta SEO), body markdown (✔).

### 7.4 Settings — General Setting → `src/content/settings/general.json`
| Field | Tipe | Wajib | Catatan |
|---|---|---|---|
| `siteName` | string | ✔ | Nama web |
| `logo` | image | – | Fallback: teks `siteName` |
| `logoDark` ✚ | image | – | Varian untuk dark mode; fallback ke `logo` |
| `headerMenu` | list `{ label, url }` | ✔ | |
| `footerMenu` | list `{ label, url }` | – | |
| `whatsappNumber` ✚ | string | ✔ | Format bebas (`0812…`/`62812…`), dinormalisasi di kode |
| `accentColor` ✚ | color (hex) | – | Default `#15803D`; lihat aturan kontras di `DESIGN.md` §2.3 |

### 7.5 Settings — Home Setting → `src/content/settings/home.json`
| Field | Tipe | Catatan |
|---|---|---|
| `hero.title`, `hero.subtitle` | string | |
| `hero.image` | image | |
| `hero.ctaLabel`, `hero.ctaUrl` | string | |
| `featuredCategories` | list relation → `categories` | Opsional |
| `featuredProductsTitle` | string | Opsional; default "Produk Pilihan" |
| `featuredProducts` | list relation → `products` | Opsional |
| `showLatest` | boolean | Default `true` |
| `latestCount` | number | Default 8 |
| `highlights` ✚ | list `{ title, text }` | Opsional, maks 4 |

> Settings dimuat sebagai **dua collection `glob` terpisah** (`generalSettings`, `homeSettings`) agar field gambar bisa memakai helper `image()` dan dioptimalkan `astro:assets`. **Verifikasi** pada prototipe (M2) bahwa `image()` bekerja untuk file JSON; bila tidak, simpan gambar di `public/` atau pakai Markdown front-matter.

## 8. Sveltia CMS & Deployment

- File: `public/admin/index.html` (memuat Sveltia CMS) dan `public/admin/config.yml`.
- `backend`: `github` (atau `gitlab`), `branch: main`.
- `media_folder: src/assets/uploads`, `public_folder: /src/assets/uploads` → **verifikasi** kompatibilitas dengan `astro:assets` (`image()` di schema).
- **Autentikasi:** Netlify Identity/Git Gateway tidak lagi direkomendasikan. Gunakan **OAuth GitHub** (via OAuth proxy, mis. Cloudflare Worker/Netlify Function) atau **Personal Access Token** untuk admin tunggal. **Putuskan sebelum M5; cek dokumentasi Sveltia terbaru.**
- Editorial workflow v1: cukup field `draft`.
- Build: `npm run build` → publish `dist`.

**Sketsa `config.yml`** (sintaks Decap-compatible; **verifikasi** terhadap versi Sveltia yang dipakai):

```yaml
collections:
  - name: products
    label: Produk
    folder: src/content/products
    identifier_field: name
    create: true
    extension: md
    format: frontmatter
    summary: "{{name}}"
    fields:
      - { label: Nama, name: name, widget: string }
      - { label: Kategori, name: category, widget: relation, collection: categories,
          search_fields: [name], value_field: "{{slug}}", display_fields: [name] }
      - { label: Harga (Rp), name: price, widget: number, value_type: int, min: 0,
          required: false, hint: "Wajib jika produk tanpa variasi" }
      - { label: Gallery, name: gallery, widget: list,
          field: { label: Gambar, name: image, widget: image } }
      - label: Atribut
        name: attributes
        widget: list
        required: false
        fields:
          - { label: Nama atribut, name: name, widget: string }
          - { label: Opsi, name: values, widget: list,
              field: { label: Opsi, name: value, widget: string } }
      - label: Variasi
        name: variants
        widget: list
        required: false
        fields:
          - label: Kombinasi
            name: options
            widget: list
            fields:
              - { label: Atribut, name: attribute, widget: string }
              - { label: Nilai, name: value, widget: string }
          - { label: Harga (Rp), name: price, widget: number, value_type: int, min: 0 }
          - { label: Gambar, name: image, widget: image, required: false }
      - { label: Publikasi, name: publishedAt, widget: datetime }
      - { label: Draft, name: draft, widget: boolean, default: false, required: false }
      - { label: Deskripsi, name: body, widget: markdown }

  - name: categories   # name, image, description
  - name: pages        # title, updatedAt, description, body

  - name: settings
    label: Pengaturan
    files:
      - { name: home,    label: Home Setting,    file: src/content/settings/home.json,    fields: [...] }
      - { name: general, label: General Setting, file: src/content/settings/general.json, fields: [...] }
```

## 9. Requirements Non-Fungsional

**Performa**
- JS minimal: island hanya untuk navbar interaktif, filter produk, pemilih variasi + gallery, dan keranjang. Gunakan `client:idle`/`client:visible` bila memungkinkan; `client:load` hanya untuk `/produk` dan komponen above-the-fold yang interaktif.
- Gambar: `astro:assets`, WebP/AVIF, `loading="lazy"` kecuali above-the-fold, dimensi eksplisit (cegah CLS). Gambar utama Single Product dan hero Home: `fetchpriority="high"`.
- Font: self-host (`@fontsource-variable/inter`), `font-display: swap`, subset Latin.
- Ukuran `/products.json` dipantau; bila > ~200 KB gzip, pecah atau kurangi field.

**Aksesibilitas (WCAG 2.1 AA)**
- Kontras teks ≥ 4.5:1 di kedua tema, **termasuk teks pada tombol aksen** (dijamin helper kontras, `DESIGN.md` §2.3).
- Semua kontrol dapat dijangkau keyboard; pemilih variasi, stepper, dan filter punya label & `aria-live` untuk perubahan harga/jumlah hasil.
- Landmark semantik, skip-link "Lewati ke konten", `prefers-reduced-motion`, `prefers-color-scheme`.

**SEO**
- `<title>` & meta description unik, canonical, Open Graph & Twitter Card.
- `sitemap.xml` (`@astrojs/sitemap`; kecualikan `/keranjang`), `robots.txt`.
- Structured data: `Product` (Single Product), `Organization` (Home).

**Privasi**
- Tanpa tracking pihak ketiga di v1. Keranjang hanya di perangkat pengunjung. Nomor WhatsApp penjual bersifat publik (tertanam di tautan).

**Responsif**
- Mobile-first, diuji di 360px, 768px, 1280px.

## 10. Struktur Folder (usulan)

```
.
├── PRD.md
├── DESIGN.md
├── astro.config.mjs
├── components.json
├── netlify.toml
├── public/
│   └── admin/
│       ├── index.html
│       └── config.yml
└── src/
    ├── content.config.ts            # Zod + collections + validasi varian
    ├── content/
    │   ├── products/
    │   ├── categories/
    │   ├── pages/
    │   └── settings/{general,home}.json
    ├── assets/uploads/
    ├── components/
    │   ├── ui/                      # shadcn (React)
    │   ├── react/                   # island: CartButton, ProductExplorer, ProductPurchase,
    │   │                            #   ProductGallery, CartView, ThemeToggle, MobileMenu
    │   └── *.astro                  # Navbar, Footer, ProductCard, CategoryCard, Hero, Prose
    ├── layouts/
    │   └── BaseLayout.astro         # navbar, footer, inject --brand, anti-flicker tema
    ├── lib/
    │   ├── cart.ts                  # store localStorage + subscribe
    │   ├── whatsapp.ts              # normalisasi nomor + builder pesan + pemecah pesan
    │   ├── variants.ts              # resolve harga/kombinasi, variantKey
    │   ├── brand.ts                 # hitung --brand-foreground, cek kontras
    │   ├── format.ts                # format Rupiah (Intl.NumberFormat id-ID)
    │   └── routes.ts
    ├── pages/
    │   ├── index.astro
    │   ├── produk/index.astro
    │   ├── produk/[slug].astro
    │   ├── keranjang.astro
    │   ├── page/[slug].astro
    │   ├── products.json.ts
    │   └── 404.astro
    └── styles/global.css
```

## 11. Milestone

| # | Milestone | Hasil |
|---|---|---|
| M0 | **Setup** | Astro + Tailwind + React + shadcn, deploy kosong |
| M1 | **Design system** | Token, `--brand` dari CMS, dark mode tanpa flicker, `BaseLayout`, navbar, footer |
| M2 | **Content model** | `content.config.ts` + validasi varian, dummy (8 produk, 3 kategori, 2 pages); prototipe `image()` untuk JSON & media Sveltia |
| M3 | **Katalog** | Home, `/produk` (filter + sort + cari), Pages |
| M4 | **Single Product** | Gallery, pemilih variasi, harga dinamis, Tambah ke Keranjang |
| M5 | **Cart & WhatsApp** | Store keranjang, `/keranjang`, validasi via `/products.json`, builder pesan, uji URL panjang |
| M6 | **Sveltia CMS** | Config semua collection, auth, uji end-to-end tambah produk bervariasi |
| M7 | **Polish** | SEO, sitemap, a11y audit, Lighthouse ≥ 95 |
| M8 | **Launch** | Domain, konten awal, halaman T&C & Privacy |

## 12. Risiko & Hal yang Perlu Diverifikasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| **Input variasi manual** (tiap kombinasi diketik) | Admin lambat, salah ketik | Validasi build dengan pesan error spesifik; sediakan contoh produk di dummy; bila kombinasi sering > ~20, evaluasi skrip generator kombinasi atau skema lebih sederhana |
| **Panjang URL `wa.me`** | Pesan terpotong / gagal terbuka | Batas ~1.800 karakter + pemecah pesan; uji di Android, iOS, WhatsApp Web |
| **Keranjang basi** (harga/produk berubah setelah rebuild) | Pesan berisi harga lama | Harga tidak disimpan; dihitung ulang dari `/products.json` |
| **Tanpa stok** | Pembeli memesan barang habis | Dikomunikasikan di UI ("ketersediaan dikonfirmasi penjual"); stok masuk backlog |
| **Kontras warna aksen pilihan admin** | Teks tombol tak terbaca | `brand.ts` memilih foreground terbaik; bila < 4.5:1 → fallback ke warna default + peringatan build |
| **Kompatibilitas image Sveltia ↔ `astro:assets`** (terutama JSON settings) | Gambar tidak teroptimasi / path rusak | Prototipe di M2 |
| **Autentikasi CMS** | Admin tidak bisa login | Putuskan metode auth di awal M6 |
| **Build time** bila katalog sangat besar | Deploy lambat | Ukur dengan 500+ produk dummy di M2 |
| **`/products.json` membengkak** | Keranjang/filter lambat | Pantau ukuran; kurangi field |
| **Terlalu banyak island** | JS membengkak | `.astro` untuk semua yang statis; `client:idle/visible` |

## 13. Kriteria Penerimaan (Definition of Done v1)

- [ ] Semua route di §5 tersedia dan ter-prerender.
- [ ] Filter (cari, kategori, harga, urut) berfungsi, tersinkron dengan URL, dan grid awal ada di HTML (cek *view source*).
- [ ] Produk bervariasi: harga dinamis, kombinasi tidak valid dinonaktifkan, tombol keranjang nonaktif sampai semua atribut dipilih.
- [ ] Keranjang persisten, badge navbar akurat, validasi harga/ketersediaan berjalan.
- [ ] Klik Checkout membuka WhatsApp dengan pesan sesuai format §6.5 (uji nomor `0…` dan `62…`; uji keranjang besar).
- [ ] Admin dapat membuat produk dengan variasi + gallery + kategori lewat Sveltia, hasil tampil setelah deploy.
- [ ] Draft tidak muncul; `/keranjang` tidak ada di sitemap.
- [ ] Warna aksen berubah dari CMS tanpa ubah kode; teks tombol tetap terbaca di terang & gelap.
- [ ] Dark mode konsisten, tanpa flicker.
- [ ] Lighthouse ≥ 95 untuk 4 kategori pada Home dan Single Product (mobile); lolos axe tanpa isu kritis.

## 14. Di Luar Lingkup (Backlog Pasca-v1)

Stok & status "habis", harga coret/diskon, catatan pesanan dan data pembeli (nama/alamat) di keranjang, tautan produk di pesan WhatsApp, halaman kategori terpisah, wishlist, ongkir, pembayaran online, multi-bahasa/mata uang, analytics privacy-friendly.

---

## Lampiran A — Panduan untuk AI Coding Agent

1. Kerjakan **per milestone** (§11); jangan lompat.
2. Jangan menambah dependensi di luar §3 tanpa alasan tertulis (state keranjang **tanpa** library).
3. Komponen statis = `.astro`; hanya bagian interaktif yang menjadi React island.
4. Jangan hardcode warna; pakai token `DESIGN.md`. Satu-satunya warna dinamis adalah `--brand` dari CMS.
5. Harga **tidak boleh** disimpan di keranjang; selalu resolve dari data produk.
6. Setiap halaman wajib memakai `BaseLayout` dan mengisi meta SEO.
7. Jika ada ambiguitas atau konflik antar dokumen, **berhenti dan tanyakan**.

## Lampiran B — Penambahan & Asumsi di Luar Permintaan Awal

| Item | Alasan |
|---|---|
| Collection **Categories** | Dibutuhkan filter kategori (keputusan Anda) |
| Field produk `category`, `publishedAt`, `draft` | Filter, urutan "Terbaru", draft |
| `whatsappNumber` di General Setting | Tanpa ini `wa.me` tidak bisa dibuat |
| `accentColor` di General Setting | Keputusan Anda: warna aksen dari CMS |
| `logoDark` | Logo terbaca di dark mode |
| Opsional: `highlights`, Produk terkait, lightbox, `pages.description` | Nilai tinggi, biaya kecil; boleh dibuang |
| Pencarian client-side (bukan Pagefind) | Katalog kecil–menengah; hemat langkah build |
| Rupiah only, tanpa stok | Asumsi v1; ubah bila perlu |
