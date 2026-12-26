# 07 — Gaya Visual "3D Cartoon Diorama"

Seluruh set, properti, dan *diegetic insert* adalah **panggung kartun 3D sederhana (Three.js)** yang menyatu dengan karakter 2D standee ber-outline tegas — **bukan** lukisan anime, **bukan** kotak 3D polos, **bukan** latar PNG/AI. Frame referensi hanya dipakai sebagai acuan lokal saat bekerja dan **tidak pernah di-commit**.

## 1. Ink Outline Wajib `#1b161e` (`src/sets/cartoonPrimitives.tsx`)
| Helper | Dipakai untuk |
|---|---|
| `InkBox`, `InkCylinder`, `InkPanel` | furnitur, kusen, tiang, rak (outline `<Edges threshold={18}>`) |
| `InkShape` | bidang 2D datar: atap, bukit, tirai, kap lampu, sapu |
| `InkSphere` | lampion, pot, tombol (outline *backface hull*) |
| `InkCard` | papan, kalender, poster bertekstur |
| `Glow`, `LightPoolCone`, `ContactShadow` | pendar lampu, kerucut cahaya, bayangan kontak |

## 2. CanvasTexture Deterministik & Ter-cache (`src/sets/cartoonTextures.ts`)
- `diamondTileTexture`: keramik belah ketupat oranye-krem; varian malam tetap hangat (hanya digelapkan).
- `windowGoboTexture`: cahaya kisi jendela yang menyalakan motif ubin.
- `doorSpillTexture`: trapesium amber, sempit di pintu dan melebar ke kamera.
- `woodPlankTexture`, `wallPlasterTexture` (+ retak zigzag), `minimarketShelfTexture` (kotak warna polos).
- `rustedSignTexture`: margin teks lega, 4 baut, border tinta.
- `asphaltWetTexture`, `verticalReflectionTexture`, `softBokehTexture` (gradasi radial, bukan poligon), `tearTexture`.

## 3. Komposisi 9:16
Lebar terlihat sempit. Di dinding belakang (jarak kamera ±7,5) hanya sekitar **x −1,4 … +1,4**. Properti cerita (kalender, saklar, pintu, papan) wajib berada di rentang itu. Ruang vertikal berlimpah: manfaatkan untuk lampu, atap, dan jam.

- Papan nama tidak boleh terpotong tepi; papan jembatan 2026 digantung cukup tinggi agar payung tidak menutupi teks.
- Insert (`DiegeticInsertSet`) ditulis dalam koordinat layar `1080×1920`; kamera baku `from [0,1.05,4.05]`, `lookAt [0,1.05,0]`, `fov 38`. Isi penting di `x 90–990`, `y 200–1500`.

## 4. Karakter Menyatu dengan Set
- Sprite dirender **unlit** (`meshBasicMaterial`, canvas `flat` tanpa tone mapping) supaya warna kartun tidak pucat; suasana diberi lewat *tint* multiply.
- Outline tinta dan **rim light tipis satu sisi** (`rimSide`) dibakar ke sprite. Tidak ada halo keliling.
- Aura lembut hanya untuk bayangan kenangan (`opacity` rendah + `tintColor`, atau `ghost: "gold"`). NPC tidak pernah beraura.
- Pakaian konsisten di semua `facing` (flanel tetap kotak-kotak, termasuk lengan).

## 5. Cahaya & Lantai
- Malam: kolam cahaya lampu hangat di lantai bermotif + cahaya dingin dari jendela/bulan.
- Kontak bayangan di bawah setiap karakter dan furnitur utama.
- Pantulan ringan (tekstur buram + sprite terbalik) untuk aspal dan papan basah; tanpa SSR/FBO.

## 6. Larangan
- NPC ditanam di file set (NPC hanya dari `shot.npcs[]`).
- Bidang 3D polos tanpa outline atau tekstur.
- `Math.random()` / `Date.now()` pada apa pun yang dirender.
