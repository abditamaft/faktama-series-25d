# 09 — Shading, Bayangan Terarah & PBR Stylized (WAJIB semua set & episode)

Tujuan: kedalaman dan bayangan nyata **tanpa** keluar dari gaya *3D Cartoon Diorama* (outline `#1b161e`, warna bersih, bukan fotorealistis). Target GPU **RTX 3050 4GB**, `--gl=angle`, 100% deterministik `useCurrentFrame()`.

**Larangan keras:** tidak boleh ada set baru tanpa **bayangan terarah** dan **contact AO**.

## A. Cara Kerja untuk Set Baru
1. Tambahkan entri di `resolveSetLighting()` (`src/sets/dioramaLighting.tsx`): posisi key light = **posisi sumber cahaya yang terlihat** (bohlam, matahari, sorot toko).
2. Set yang belum punya entri otomatis mendapat matahari default kiri-belakang + *shadow catcher*; itu jaring pengaman, bukan hasil akhir.
3. Lantai **tanpa** `receiveShadow` (bayangan digambar *shadow catcher*); dinding dan meja memakai `receiveShadow`.
4. Lampu yang bisa berkedip/mati: satukan kap, bohlam, *cone*, dan `ShadowKeyLight` dalam **satu `<group>` di apex kerucut** (contoh: `JembatanStasiunSet`).
5. Pasang `ContactAO` / `CreviceAO`, lalu jalankan checklist QA di bawah.

## B. 11 Teknik Wajib
| # | Teknik | Implementasi | Angka default |
|---|---|---|---|
| 01 | Procedural noise (`fbm`) | `fbm()`, `noiseOverlay()` di `cartoonTextures.ts` (sudah dipakai kayu, plester, aspal, papan besi) | 4 oktaf, amplitudo 0.13–0.24 |
| 02 | Bump mapping | `bumpTexture("wood" \| "tile" \| "asphalt" \| "plaster")` | `bumpScale` 1.2–1.6 |
| 03 | Roughness map | `roughnessTexture(seed)`, material `roughness={1}` | kering 0.90, basah 0.12 |
| 04 | Ambient occlusion | `ContactAO` (pijakan, kaki properti), `CreviceAO` (sambungan, sudut, bawah rak). **Bukan** GTAO full-screen | opacity 0.6–0.95 |
| 05 | Directional shadow | `ShadowKeyLight` + *shadow catcher*; satu key per set | `PCFShadowMap` (three r187 sudah menghapus `PCFSoftShadowMap`), 1024², `radius` 3.5, `bias` −0.0004, `normalBias` 0.025; catcher 0.36 (senja) – 0.68 (malam) |
| 06 | Subsurface (stylized) | `SssGlow` (bahan unlit), `materialFx(_, sss)` (bahan standar), `canopyGlow` (payung) | pendar hangat 0.2–0.4 |
| 07 | Planar reflection | `PuddleReflector` dengan `puddleMaskTexture(seed)` — **hanya** tampak di genangan; seed sama dengan roughness | 512×768, strength 0.3–0.5 |
| 08 | Fresnel rim | prop `rim` pada `InkBox/InkCylinder/InkSphere` (`pow(1 - dot(N,V), 4.0)`) | strength 0.6 |
| 09 | Distance fog | `fog` per set di `resolveSetLighting` | near ≥ 9 (tokoh tidak berkabut), far 19–30 |
| 10 | Emissive bloom | Halo aditif lokal (`Glow`, `SssGlow`) **plus** `UnrealBloomPass` via `PostFx.tsx` pada episode `unified3d` (lihat `10_unified_3d_lookdev.md`) | halo 0.15–0.8; bloom 0.32 |
| 11 | ACES tone mapping | `ToonWorld`: `ACESFilmicToneMapping`; color map `SRGBColorSpace`, data map (bump/roughness/mask) `NoColorSpace` | exposure 1.05–1.22 |

## C. Bayangan & Shading Karakter 2D
- Standee wajib `castShadow` dengan `customDepthMaterial` (`MeshDepthMaterial`, `RGBADepthPacking`, `map`, `alphaTest: 0.5`) **dan** `shadowSide={THREE.DoubleSide}` pada materialnya. Tanpa `shadowSide`, lampu dari depan tidak menghasilkan bayangan.
- Key light tidak boleh sejajar bidang standee (bayangan jadi garis). Jaga komponen Z yang jelas, dan arahkan agar bayangan jatuh **serong di samping badan**, tidak seluruhnya di balik tubuh/subtitle.
- Sprite tetap **unlit dan tanpa tone mapping**; `receiveShadow` pada sprite **mati** (by design: material lit membuat warna kartun kusam dan garis acne di wajah). Kedalaman diberikan oleh `zoneTint(x, t)` per set.
- *Self-shading*: gradien 12–22% di sisi yang membelakangi lampu (`shade`, hanya piksel padat). Sisi dan `rimSide` otomatis dari posisi sumber cahaya (`shadingFor`).
- `ContactAO` di kaki mengecil dan memudar pada fase melayang saat lari.
- Jangan menggambar pendar lembut di canvas sprite (outline tinta membungkusnya jadi cakram gelap); pakai bidang aditif 3D (contoh: halo dial radio).

## D. Checklist QA Tiap Set
- [ ] Lolos `10_unified_3d_lookdev.md`: tidak ada cutaway 2D datar, dressing 3 lapis, sumbu kendaraan sejajar rel, lembar *still* §5.
- [ ] Bayangan tokoh berbentuk siluet (rambut, kaki, payung), **tidak persegi**, arahnya sesuai sumber cahaya.
- [ ] Furnitur melempar bayangan; kaki tidak "ngambang".
- [ ] Tidak ada *shadow acne* / bercak berkedip pada dinding dan meja.
- [ ] Genangan memantul, area kering tidak.
- [ ] Outline tetap tajam, subtitle putih tidak silau, teks properti terbaca.
- [ ] Zoom atau uji warna catcher (merah sementara) bila bayangan tidak terlihat: biasanya lantai terlalu gelap, tambahkan tumpahan cahaya di bawah catcher.
