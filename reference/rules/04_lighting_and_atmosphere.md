# 04 — Pencahayaan, Kontras Dual-Tone & Atmosfer

Gunakan kontras cahaya emosional di **setiap shot** agar frame 2.5D terasa sinematik tanpa postprocessing mahal.

## 1. Dual-Tone Warm-vs-Cool Wajib
Setiap shot memadukan **dua suhu cahaya** (utama + aksen praktis):
- **`golden_hour` (kenangan / hangat):**
  - Langit 4-stop: `#4e2e4f` (mauve puncak) → `#b9757e` (rose-coral) → `#f0ad70` (amber-peach) → `#fce5b4` (krem horizon).
  - Sun bloom radial multi-lapisan lembut di balik bahu subjek (bukan lingkaran putih keras).
  - Aksen dingin penyeimbang tipis pada bayangan lembut dan lipatan.
- **`midnight_teal` (malam / hujan / terasing):**
  - Langit/ruang: `#030612` → `#060e26` → `#132752`.
  - Aksen hangat praktis: cahaya amber radio tua, lampu gantung peron, atau *spill* pintu kuning hangat di kejauhan.

## 2. Gobo, Spill & Rim Edge Berarah
- **Gobo Moonlight Window Lattice:** pola kisi jendela bulan biru-perak lembut jatuh di lantai/dinding kamar malam (geometry/canvas mask tipis, nol FBO).
- **Volumetric Door Spill:** bidang trapesium cahaya hangat additive dari celah pintu dengan gradasi alpha lembut.
- **Rim Edge Karakter (`rimSide`):**
  - **Dilarang halo stiker putih tebal (`dieCutBorder: false`).**
  - Ekstrusi 2.5D tipis `~3–4px` (4 slice) tersinkron otomatis ke mood: `#ffdca0` (`golden_hour`) / `#6f96c8` (`midnight_teal`).
  - Arah rim dapat diatur per shot via `rimSide: "left" | "right" | "top" | "both"`.

## 3. `lightingDimOut` (Penurunan Cahaya Dramatis)
- Opsional di level `ShotConfig`: `lightingDimOut: { startFrame, durationFrames, targetOpacity, color }`.
- Berjalan deterministik di atas dunia 3D & atmosfer, namun **tetap di bawah subtitle & watermark** agar teks mudah dibaca pada akhir adegan atau momen pengakuan.

## 4. Lantai Basah Reflektif & Retakan Kaca `#d8efff`
- **Pantulan Lantai (`ReflectiveFloor.tsx`):** gunakan klon terbalik ter-blur lembut (`depthWrite={false}`). Urutan `renderOrder`: lantai dasar `0` → pantulan karakter `2` → retakan kaca tajam `3` → karakter `4`.
- **Retakan Kaca:** warna **putih-es tajam `#d8efff`** (bukan neon biru kabur). Bila retak terjadi di tengah shot, tampilkan lantai utuh terlebih dahulu lalu pecahkan tepat pada `crackStartFrame`.

## 5. Efek Atmosfer (`AtmosphereFX.tsx`, 100% Deterministik)
- Pilihan layer SVG ringan (nol beban WebGL): `rain`, `petals` (kelopak bokeh), `dust_motes`, `steam` (uap cangkir hangat), `fireworks`.
- Wajib deterministik berbasis `useCurrentFrame()` + fungsi hash ber-seed. Dilarang `Math.random()` atau `Date.now()`.
