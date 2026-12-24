# DESIGN — Web E-Commerce

> Panduan visual & UI. Pasangan dari `PRD.md`. Semua nilai adalah **token**; jangan hardcode warna/ukuran di komponen.

---

## 1. Prinsip Desain

1. **Produk dulu.** Foto produk adalah bintangnya; UI mundur ke belakang.
2. **Monokrom + satu aksen.** Hitam, putih, abu-abu, ditambah **satu warna aksen (`--brand`) dari CMS**. Aksen hanya untuk aksi konversi (Tambah ke Keranjang, Checkout WhatsApp) dan badge keranjang. Hierarki lain dibangun lewat ukuran, ketebalan, spasi, kontras.
3. **Tenang.** Sedikit dekorasi, tanpa gradien. Border tipis 1px sebagai pemisah utama.
4. **Jalur beli pendek.** Harga, variasi, dan tombol aksi selalu terlihat tanpa banyak scroll di mobile.
5. **Konsisten.** Satu set komponen shadcn di seluruh situs.

## 2. Token Warna

Konvensi variabel shadcn dengan nilai **netral murni (chroma 0)**. Tema lewat class `.dark` pada `<html>`.

### 2.1 Light
| Token | Nilai (oklch) | Ekuivalen | Kegunaan |
|---|---|---|---|
| `--background` | `oklch(1 0 0)` | `#FFFFFF` | Latar halaman |
| `--foreground` | `oklch(0.145 0 0)` | ≈ `#0A0A0A` | Teks utama |
| `--card` | `oklch(1 0 0)` | `#FFFFFF` | Kartu |
| `--card-foreground` | `oklch(0.145 0 0)` | ≈ `#0A0A0A` | |
| `--muted` | `oklch(0.97 0 0)` | ≈ `#F5F5F5` | Latar sekunder, placeholder gambar |
| `--muted-foreground` | `oklch(0.45 0 0)` | ≈ `#595959` | Teks sekunder (≥ 4.5:1) |
| `--border` | `oklch(0.922 0 0)` | ≈ `#E5E5E5` | Garis pemisah |
| `--input` | `oklch(0.922 0 0)` | ≈ `#E5E5E5` | Border input |
| `--primary` | `oklch(0.145 0 0)` | ≈ `#0A0A0A` | Tombol utama umum |
| `--primary-foreground` | `oklch(0.985 0 0)` | ≈ `#FAFAFA` | |
| `--secondary` | `oklch(0.97 0 0)` | ≈ `#F5F5F5` | Tombol sekunder |
| `--accent` | `oklch(0.97 0 0)` | ≈ `#F5F5F5` | Hover item (**bukan** warna aksen merek) |
| `--ring` | `oklch(0.145 0 0)` | ≈ `#0A0A0A` | Focus ring |
| `--destructive` | `oklch(0.4 0 0)` | abu gelap | Tetap monokrom |

### 2.2 Dark
| Token | Nilai (oklch) | Ekuivalen |
|---|---|---|
| `--background` | `oklch(0.145 0 0)` | ≈ `#0A0A0A` |
| `--foreground` | `oklch(0.985 0 0)` | ≈ `#FAFAFA` |
| `--card` | `oklch(0.175 0 0)` | ≈ `#121212` |
| `--muted` | `oklch(0.22 0 0)` | ≈ `#1C1C1C` |
| `--muted-foreground` | `oklch(0.72 0 0)` | ≈ `#A3A3A3` |
| `--border` | `oklch(1 0 0 / 12%)` | putih 12% |
| `--input` | `oklch(1 0 0 / 15%)` | putih 15% |
| `--primary` | `oklch(0.985 0 0)` | ≈ `#FAFAFA` |
| `--primary-foreground` | `oklch(0.145 0 0)` | ≈ `#0A0A0A` |
| `--ring` | `oklch(0.85 0 0)` | ≈ `#D4D4D4` |

Latar dark **bukan `#000` murni**.

### 2.3 Warna Aksen (`--brand`) dari CMS

| Token | Sumber | Kegunaan |
|---|---|---|
| `--brand` | `generalSettings.accentColor` (hex, default `#15803D`) | Latar tombol aksi, badge jumlah keranjang, ring pada opsi variasi terpilih |
| `--brand-foreground` | Dihitung saat build | Teks/ikon di atas `--brand` |

**Injeksi:** `BaseLayout` menulis satu blok `<style>` inline di `<head>`:
```html
<style is:inline>:root{--brand:#15803D;--brand-foreground:#FFFFFF}</style>
```
Nilai sama untuk terang & gelap (v1). Daftarkan di Tailwind: `@theme inline { --color-brand: var(--brand); --color-brand-foreground: var(--brand-foreground); }` sehingga kelas `bg-brand text-brand-foreground` tersedia.

**Helper `src/lib/brand.ts` (wajib):**
1. Hitung rasio kontras `--brand` terhadap putih dan terhadap `#0A0A0A` (rumus luminansi relatif WCAG).
2. `--brand-foreground` = yang kontrasnya lebih tinggi.
3. Bila kontras terbaik **< 4.5:1** → **pakai warna default** dan cetak peringatan di log build (warna tengah-terang seperti abu sedang/kuning pucat rawan gagal).
4. Peringatan (non-blokir) bila `--brand` vs `--background` kedua tema < 3:1 (batas tombol kurang terlihat).

**Aturan pemakaian aksen**
- ✔ Tombol **Tambah ke Keranjang**, **Checkout via WhatsApp**, badge keranjang, indikator opsi variasi terpilih, bar bawah sticky mobile.
- ✘ Teks isi, tautan biasa, judul, border umum, ikon navbar, harga.
- Tombol primary umum (`--primary`, hitam/putih) tetap dipakai untuk aksi non-konversi (Terapkan filter, Kirim).
- Satu-satunya warna lain adalah foto produk dan gambar hero.

## 3. Tipografi

| Peran | Font | Fallback |
|---|---|---|
| **Semua teks** (UI, judul, deskripsi) | **Inter** (variable) | `ui-sans-serif, system-ui, sans-serif` |

Self-host via `@fontsource-variable/inter`, subset Latin, `font-display: swap`. Tidak ada font serif (tidak ada teks baca panjang).

| Token | Ukuran / Line-height | Pemakaian |
|---|---|---|
| `text-xs` | 12 / 16 | Meta, badge, label filter |
| `text-sm` | 14 / 20 | Navbar, nama di kartu produk, deskripsi kartu |
| `text-base` | 16 / 24 | Body, harga di kartu |
| `text-lg` | 18 / 28 | Sub-judul, harga Single Product |
| `text-2xl` | 24 / 32 | Judul section |
| `text-3xl`→`text-4xl` | 30–36 / 1.2 | H1 halaman, nama produk, headline hero (responsif) |

- Harga: `font-semibold`, `tabular-nums`. Format **`Rp 100.000`** (`Intl.NumberFormat('id-ID')`), spasi setelah "Rp".
- Rentang harga: `Rp 100.000 – Rp 150.000` (en dash, spasi di kedua sisi).
- Deskripsi produk & Pages: `Prose` 16–17px, line-height 1.7, lebar `max-w-prose` (~65ch).

## 4. Spasi, Radius, Elevasi

- **Skala spasi:** kelipatan 4px.
- **Container:** `max-w-6xl` (1152px) untuk listing & Single Product; `max-w-3xl` untuk Pages; padding `px-4` / `px-6` (≥ md).
- **Radius:** `--radius: 0.5rem`. Gambar produk: `rounded-md`. Badge: `rounded-full`.
- **Elevasi:** hampir tidak ada; **border 1px**. Bayangan hanya untuk Popover/Sheet (`shadow-md`).
- **Grid kartu produk:** 2 kolom (< sm) · 3 (sm) · 4 (lg); dengan sidebar filter di desktop: 3 kolom (lg), 4 (xl). Gap `gap-4` → `gap-6`.

## 5. Komponen

### 5.1 Komponen shadcn yang dipakai
`Button`, `Badge`, `Sheet`, `Input`, `Select`, `Checkbox`, `Slider` (rentang harga), `ToggleGroup` (pemilih variasi), `Separator`, `Breadcrumb`, `Skeleton` (hemat), `Sonner`/`Toast` (konfirmasi keranjang), `Label`, `Accordion` (grup filter di mobile, opsional).
Pasang lewat CLI shadcn sesuai `components.json`; **hanya** yang dipakai.

### 5.2 Komponen kustom (`.astro` kecuali disebut React)
| Komponen | Tipe | Keterangan |
|---|---|---|
| `Navbar` | Astro (+ island menu mobile) | Logo, header menu, keranjang, tema |
| `CartButton` | **React island** | Ikon keranjang + badge; link ke `/keranjang` |
| `ThemeToggle` | **React island** | Sun/Moon; sinkron `localStorage` |
| `Hero` | Astro | Gambar, judul, subjudul, CTA |
| `CategoryCard` | Astro | Gambar (opsional) + nama; link ke filter |
| `ProductCard` | Astro (varian React di `/produk`) | Lihat §5.3 |
| `ProductGrid` | Astro | Grid responsif |
| `ProductExplorer` | **React island** | Cari + filter + sort + grid + "Muat lebih banyak"; di-SSR saat build |
| `FilterPanel` | React (di dalam `ProductExplorer`) | Sidebar desktop / Sheet mobile |
| `ProductGallery` | **React island** | Gambar utama + thumbnail |
| `ProductPurchase` | **React island** | Harga dinamis, variasi, kuantitas, tombol keranjang |
| `QuantityStepper` | React | −, input, + (dipakai Single Product & Cart) |
| `CartView` | **React island** | Daftar item, total, Checkout WhatsApp |
| `Highlights` | Astro | Poin singkat di Home |
| `Prose` | Astro | Markdown (`@tailwindcss/typography` + override token) |
| `Footer` | Astro | |

### 5.3 Spesifikasi visual utama

**Tombol**
- **Brand (konversi):** latar `--brand`, teks `--brand-foreground`; hover opacity 90%; disabled opacity 50% + `cursor-not-allowed`.
- **Primary:** `--primary` / `--primary-foreground`.
- **Outline:** border `--border`, hover `--accent`.
- **Ghost (ikon navbar):** area sentuh **min 44×44px**, ikon 20px.

**ProductCard**
- Gambar **1:1**, `object-cover`, border 1px, `rounded-md`. Hover: gambar naik −2px + border menggelap, 150ms.
- Di bawah gambar: nama (`text-sm`, semibold, `line-clamp-2`), harga (`text-base`, semibold), badge kategori (`text-xs`, secondary).
- Seluruh kartu = satu tautan (satu tab stop). Tidak ada tombol "tambah" di kartu (v1) agar tidak memaksa memilih variasi.

**Pemilih variasi (`ToggleGroup`)**
- Satu baris per atribut, label di atas (`text-sm`, medium) + nilai terpilih di samping label.
- Opsi = chip `rounded-md`, border 1px, tinggi min 44px. **Terpilih:** border 2px `--brand` + latar `--muted` (bukan hanya warna; tambahkan centang/ketebalan teks agar tidak bergantung pada warna). **Tidak tersedia:** teks `--muted-foreground`, garis coret tipis, `aria-disabled`.
- Atribut "Warna" tetap berupa **chip teks** (tidak ada swatch warna di v1, menjaga prinsip monokrom).

**Badge jumlah keranjang:** lingkaran kecil `--brand` / `--brand-foreground`, `text-xs`, tampil bila > 0, "99+" di atas 99.

**Slider harga:** dua handle; di bawahnya dua label `Rp min` dan `Rp max`, dapat diketik (opsional).

## 6. Layout & Wireframe

### 6.1 Navbar (sticky)
Tinggi 56px (mobile) / 64px (desktop). Latar `--background` + `backdrop-blur` opacity 80%; border-bottom 1px.

```
Desktop
┌─────────────────────────────────────────────────────────────┐
│ ◼ LOGO     Beranda  Produk  Tentang          [🛒³]  [☀/🌙]   │
└─────────────────────────────────────────────────────────────┘

Mobile
┌─────────────────────────────────────────────┐
│ ◼ LOGO                       [🛒³] [☀/🌙] [☰]│
└─────────────────────────────────────────────┘
   [☰] → Sheet dari kanan berisi header menu
```

### 6.2 Home
```
[Navbar]
┌ Hero (full width, gambar + overlay netral) ──────────────────┐
│  H1 Headline                                                  │
│  Subjudul                          [ CTA ]  (tombol primary)  │
└───────────────────────────────────────────────────────────────┘
┌ container max-w-6xl ─────────────────────────┐
│ Kategori Pilihan                              │
│ ┌────┐ ┌────┐ ┌────┐ ┌────┐                   │
│ └────┘ └────┘ └────┘ └────┘                   │
│ Produk Pilihan                  Lihat semua → │
│ [grid ProductCard]                            │
│ Produk Terbaru                  Lihat semua → │
│ [grid ProductCard]                            │
│ Highlights  ▢ Judul  ▢ Judul  ▢ Judul         │
└───────────────────────────────────────────────┘
[Footer]
```
Section kosong tidak dirender. Hero memakai teks `--foreground` di atas panel semi-transparan `--background` bila gambar ramai (jaga kontras).

### 6.3 Product — Daftar + Filter
```
Desktop
Breadcrumb: Beranda / Produk
H1 Produk                              [Urutkan: Terbaru ▾]
┌ Filter (sticky) ─┬ ──────────────────────────────────────┐
│ [🔍 Cari…]       │  24 produk                             │
│ Kategori         │  ┌────┐ ┌────┐ ┌────┐                  │
│ ☐ Kaos           │  │img │ │img │ │img │                  │
│ ☐ Topi           │  └────┘ └────┘ └────┘                  │
│ Harga            │  Nama    Nama    Nama                   │
│ ──●━━━━●──       │  Rp ...  Rp ...  Rp ...                 │
│ Rp 0  Rp 500rb   │                                         │
│ [Reset]          │        [ Muat lebih banyak ]            │
└──────────────────┴─────────────────────────────────────────┘

Mobile
H1 Produk
[🔍 Cari…                    ]
[Filter (2)]        [Urutkan ▾]
24 produk
[grid 2 kolom]
[ Muat lebih banyak ]
   Filter → Sheet dari bawah: Kategori, Harga, [Reset] [Terapkan]
```
- Badge pada tombol Filter menampilkan jumlah filter aktif.
- Chip filter aktif (dapat dihapus satu per satu) di atas grid.

### 6.4 Single Product
```
Desktop
Breadcrumb: Beranda / Produk / Nama Produk
┌──────────────────────┬──────────────────────────────┐
│  ┌────────────────┐  │ Badge Kategori                │
│  │                │  │ H1 Nama Produk                │
│  │  GAMBAR UTAMA  │  │ Rp 100.000 – Rp 150.000       │
│  │     (1:1)      │  │ ──────────                    │
│  └────────────────┘  │ Warna: Merah                  │
│  [▫][▫][▫][▫] thumb  │ [Merah] [Biru] [Hitam]        │
│                      │ Ukuran                        │
│                      │ [S] [M] [L] [XL]              │
│                      │ Jumlah  [− 1 +]               │
│                      │ [   Tambah ke Keranjang   ]   │ ← brand
│                      │ Ketersediaan dikonfirmasi via │
│                      │ WhatsApp (text-xs muted)      │
└──────────────────────┴──────────────────────────────┘
Deskripsi
─────────
(Prose)
Produk Terkait  [4 ProductCard]

Mobile: gambar (swipe, indikator titik) → info → deskripsi.
Bar bawah sticky:
┌─────────────────────────────────────────────┐
│ Rp 100.000          [ Tambah ke Keranjang ] │
└─────────────────────────────────────────────┘
```
- Sebelum semua atribut dipilih: tombol disabled + teks bantu "Pilih Warna dan Ukuran".
- Setelah ditambahkan: toast "Ditambahkan ke keranjang" + aksi "Lihat keranjang".

### 6.5 Pages (1 template)
Satu kolom `max-w-3xl`, H1, "Terakhir diperbarui" (`text-sm` muted), konten `Prose`.

### 6.6 Cart
```
Desktop
H1 Keranjang
┌ Item ──────────────────────────────┬ Ringkasan (sticky) ───┐
│ [img] Kaos Polos                    │ Jumlah item   3       │
│       Merah / L                     │ Total   Rp 275.000    │
│       Rp 100.000   [− 2 +]  [🗑]   │ [ Checkout via WA ]   │ ← brand
│ ─────────────────────────────────── │ Harga & ketersediaan  │
│ [img] Topi Baseball ...             │ dikonfirmasi penjual. │
│                                     │ [Kosongkan keranjang] │
└─────────────────────────────────────┴───────────────────────┘

Mobile: item bertumpuk; Ringkasan + tombol Checkout sebagai bar bawah sticky.
```
- Ikon WhatsApp (Lucide `message-circle`) di tombol; **jangan** memakai logo/hijau resmi WhatsApp (menjaga monokrom + aksen tunggal).
- Item **tidak tersedia**: gambar abu, label "Tidak tersedia", tanpa stepper, hanya tombol hapus, tidak dihitung ke Total.
- Item **harga diperbarui**: label kecil `Harga diperbarui` (badge outline).
- Keranjang kosong: ikon garis + "Keranjang kosong" + tombol "Lihat produk".
- Peringatan pesan panjang: `Alert` netral di atas tombol; tombol berubah menjadi "Kirim bagian 1/2", "Kirim bagian 2/2".

## 7. Dark Mode — Implementasi

- Strategi **class** (`.dark` di `<html>`). Tailwind v4: `@custom-variant dark (&:is(.dark *));`
- Sumber kebenaran: `localStorage['theme']` ∈ `light | dark | system` (default `system`).
- **Anti-flicker:** script **inline & blocking** di `<head>` (sebelum CSS render) membaca `localStorage` + `prefers-color-scheme`, set class `.dark` dan `color-scheme`.
- Toggle mengubah class + `localStorage`; mode `system` mendengarkan `matchMedia`.
- Foto produk tidak di-invert. Logo: pakai `logoDark` bila ada, selain itu `logo`.
- `--brand` tidak berubah antar tema (v1); `--brand-foreground` sudah dijamin kontras.

## 8. Interaksi & Motion

| Elemen | Perilaku | Durasi |
|---|---|---|
| Hover kartu | translate-y −2px, border menggelap | 150ms ease-out |
| Sheet / Popover | Bawaan shadcn | 200ms |
| Badge keranjang | Naik-turun skala 1 → 1.15 → 1 saat jumlah bertambah | 200ms |
| Ganti gambar gallery | Fade | 150ms |
| Perubahan harga saat pilih variasi | Tanpa animasi; update `aria-live="polite"` | – |
| Ganti tema | Tanpa transisi warna global | – |

Semua animasi dimatikan pada `prefers-reduced-motion: reduce`. Tidak ada animasi dekoratif atau parallax.

## 9. State Halaman

| State | Tampilan |
|---|---|
| **Belum ada produk** | "Belum ada produk." + ikon garis |
| **Filter tanpa hasil** | "Tidak ada produk yang cocok." + tombol Reset filter |
| **Gambar gagal / tidak ada** | Placeholder `--muted` dengan inisial nama produk |
| **Kombinasi variasi tidak tersedia** | Opsi disabled + coret; harga tidak berubah |
| **Keranjang kosong** | Lihat §6.6 |
| **Item keranjang tak tersedia** | Lihat §6.6 |
| **Home section kosong** | Section tidak dirender |
| **404** | "404", teks singkat, tombol kembali ke Beranda |
| **Draft** | Tidak dirender |

## 10. Aksesibilitas (UI)

- Kontras: teks utama ≥ 7:1; `muted` ≥ 4.5:1; **teks pada tombol brand ≥ 4.5:1** (dijamin `brand.ts`).
- Focus ring 2px `--ring`, offset 2px, terlihat di kedua tema dan di atas tombol brand (tambahkan `ring-offset-background`).
- Tombol ikon **wajib** `aria-label` ("Buka keranjang, 3 item", "Ganti tema", "Buka menu", "Tambah jumlah", "Kurangi jumlah", "Hapus dari keranjang").
- Pemilih variasi: `role="radiogroup"` per atribut, tiap chip `role="radio"` + `aria-checked`; opsi tak tersedia `aria-disabled="true"`.
- Perubahan harga, jumlah hasil filter, dan total keranjang diumumkan lewat `aria-live="polite"`.
- Sheet filter: focus trap + `Esc` (bawaan Radix).
- Status tidak bergantung warna saja (pilihan terpilih punya border tebal + centang).
- Area sentuh ≥ 44×44px pada chip variasi, stepper, tombol ikon.
- `lang="id"` pada `<html>`.

## 11. Ikon & Gambar

- Ikon: **Lucide**, stroke 1.5–2px, 16/20/24px, `currentColor`. Keranjang: `shopping-cart`; WhatsApp: `message-circle`.
- **Gambar produk:** rasio **1:1**, sumber min. 800×800, WebP/AVIF lewat `astro:assets`, `sizes` responsif; `width`/`height` eksplisit.
- Gambar kategori: 1:1 atau 4:3 (konsisten dalam satu grid). Hero: 16:9 desktop, crop aman untuk mobile.
- Gallery: semua gambar dalam satu produk dianjurkan rasio sama agar tidak melompat.
- Logo: monokrom/transparan; sediakan varian dark bila perlu.

## 12. Konfigurasi Tailwind / shadcn (catatan implementasi)

- Tailwind v4 via `@tailwindcss/vite`; token di `src/styles/global.css` dengan `@theme inline`. **Cek dokumentasi shadcn untuk Astro** saat setup.
- `@astrojs/react` aktif (wajib untuk shadcn).
- Alias `@/*` → `src/*` di `tsconfig.json`.
- `@tailwindcss/typography` untuk `Prose`; override ke token (`--tw-prose-body: var(--foreground)`, dst.).
- Base style shadcn: `neutral`.
- Tambah token `brand` & `brand-foreground` (§2.3); jangan menimpa `--accent`/`--primary`.

## 13. Checklist Desain per Halaman

- [ ] Terang & gelap benar, tanpa flicker saat reload
- [ ] Mobile 360px tanpa overflow horizontal (cek chip variasi & slider)
- [ ] Warna aksen hanya di elemen yang diizinkan §2.3
- [ ] Ubah `accentColor` di CMS (mis. kuning pucat) → teks tombol tetap terbaca atau fallback aktif
- [ ] Semua tombol ikon punya `aria-label`, area sentuh ≥ 44px
- [ ] Hanya token warna; tidak ada hex hardcode (kecuali `--brand` hasil injeksi)
- [ ] Gambar punya `width`/`height` (tanpa layout shift)
- [ ] Focus ring terlihat pada semua elemen interaktif, termasuk tombol brand
- [ ] Harga ber-format `Rp 100.000`, rentang memakai en dash
- [ ] Opsi variasi tak tersedia jelas terlihat tanpa bergantung pada warna
