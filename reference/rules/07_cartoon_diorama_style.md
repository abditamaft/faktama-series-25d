# 07 — Gaya Visual "3D Cartoon Diorama" (Acuan `reference/frames/`)

Seluruh set 3D, properti, dan *diegetic insert* **Faktama Series 2.5D** mengikuti gaya **Stage 3D Kartun Diorama sederhana** yang menyatu 1:1 dengan karakter 2D standee ber-outline hitam tegas — **bukan** lukisan anime detail dan **bukan** kotak 3D polos.

## 1. Ink Outline Wajib (`src/sets/cartoonPrimitives.tsx`)
- Setiap furnitur, dinding, pintu, kusen, meja, kursi, tiang, rak, papan, cangkir, dan radio wajib dibungkus **outline hitam `#1b161e` tegas**.
- Gunakan helper `InkBox`, `InkCylinder`, dan `InkPanel` (berbasis `Edges` tipis-tegas / border gelap deterministik) agar beban GPU tetap ringan di **RTX 3050 4GB VRAM** (`--gl=angle`).

## 2. CanvasTexture 2D Kartun Berpola (`src/sets/cartoonTextures.ts`)
Gunakan tekstur vektor 2D bersih, cached, dan 100% deterministik (hindari noise foto-realistis atau label kecil berantakan):
- **`diamondTileTexture`**: keramik motif belah ketupat oranye-krem (`01_v2_ruang_tamu_lampu`, `05_v2_ruang_gelap_sorot`), mendukung opsi *night-tint* biru-indigo gelap.
- **`woodPlankTexture`**: papan kayu bergaris lurus tebal hangat untuk meja, teras kedai, dan jembatan stasiun.
- **`wallPlasterTexture`**: dinding gradasi polos + 2–3 garis retak zigzag vektor (`#594836` / gelap).
- **`minimarketShelfTexture`**: kotak-kotak produk persegi warna-warni polos (merah, biru, kuning, oranye, ungu, hijau) **tanpa tulisan rumit** (`02_v2_minimarket_refleksi`).
- **`rustedSignTexture`** & **`asphaltWetTexture`**: bidang datar bertekstur karat/basah ringan + garis outline tegas.
- **`softBokehTexture`**: lingkaran gradasi radial lembut (dilarang poligon segi-8 tajam untuk bokeh!).

## 3. Lighting Dual-Tone, Contact Shadow & Lantai Reflektif
- **Pool / Cone Sorot Hangat:** ruangan malam wajib memiliki lingkaran/kerucut sorot lampu lembut (`LightPoolCone` / `SpotLight` hemat) yang jatuh ke ubin bermotif agar punya kedalaman (bukan hitam kosong).
- **Door Spill & Gobo Lattice:** celah pintu memancarkan trapesium amber terang; kisi jendela memproyeksikan cahaya biru miring yang tetap terbaca saat kamera zoom.
- **Bayangan Kontak Wajib:** setiap karakter (`CutoutCharacter25D`) dan furnitur utama memiliki **elips bayangan kontak gelap lembut** tepat di bawah kaki/alas.
- **Pantulan Lantai Ringan:** `MinimarketSet` dan `JembatanStasiunSet` (2026) menambahkan *flipped vertical reflection texture* buram sehingga cahaya neon dan kuning terpantul memanjang tanpa SSR/FBO mahal.

## 4. Larangan Keras
- Dilarang memakai gambar PNG ilustrasi anime detail sebagai pengganti panggung 3D.
- Dilarang menanam NPC mati di dalam file set (`src/sets/*.tsx`).
- Dilarang meninggalkan kotak 3D polos tanpa outline `#1b161e` atau tanpa pola tekstur kartun.
- Seluruh `DiegeticInsertSet` digambar tajam dengan gaya 2D/Canvas ber-outline tebal (gagang cangkir, 4 baut papan, tangan kartun pemegang HP, jarum radio terpisah dari huruf).
