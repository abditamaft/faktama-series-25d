# 03 — Set 3D, Kedalaman 3-Layer & Kepadatan Micro-Props

Seluruh set di `src/sets/` wajib terasa **hidup, berlapis, dan akrab dengan ruang harian Indonesia**, tanpa mengorbankan anggaran RTX 3050 4GB VRAM.

## 1. Aturan Wajib 3-Layer Depth
Setiap shot wajib memiliki pemisahan kedalaman visual yang jelas:
1. **Foreground (Depan):** elemen oklusi / bokeh lembut di tepi layar (daun/ranting pohon, kusen pintu, siluet bahu OTS `otsBlur`, tepi meja, percikan hujan dekat lensa).
2. **Midground (Tengah — Fokus Aktif):** bidang aksi utama, meja/bangku/peron, karakter utama (`CutoutCharacter25D`), dan NPC `layer: "midground"`.
3. **Background (Belakang — Atmosfer & Arsitektur):** bangunan, langit gradasi frustum, perbukitan bulat, tiang listrik/kabel, rak kaca redup, kabut lembut, serta NPC `layer: "background"` / `"behind_glass"` yang ter-desaturasi.

## 2. Kepadatan Minimum: 8–12 Micro-Props Akrab Lokal Indonesia per Set
Setiap set **dilarang tampak kosong seperti kubus polos**. Pasang minimal **8–12 micro-props** bersiluet ringan (primitif/cutout hemat poligon):
- **Interior kamar (`kamar_raka`):** radio tua amber, meja kayu, kursi lipat/plastik, kalender dinding, stopkontak + kabel charger, gelas belimbing / kopi dingin, tirai kisi jendela, tumpukan buku/kaset, saklar lampu, sandal jepit, pigura miring, kipas angin meja.
- **Minimarket malam (`minimarket`):** plang `WARUNG 24 JAM` / papan harga, kursi plastik hijau/merah, rak kaca samar, kulkas minuman menyala dingin, galon air biru, keset basah, tong sampah, parkir aspal basah reflektif, tiang lampu neon, kabel listrik melintang, kotak paket/kerdus, spanduk promo kecil.
- **Kedai teh bukit (`kedai_naya`):** meja kayu, cangkir keramik ber-uap, teko tanah liat/kaleng, toples kerupuk/gula, lampu gantung rotan/amber, atap kayu, papan menu kapur, vas kecil lokal, bangku kayu panjang, tirai bambu, ranting pohon sudut atas, pot terakota sederhana.
- **Jembatan / peron stasiun (`jembatan_stasiun`):** papan `"JALUR 3"`, pagar besi berkarat, tiang lampu gantung berkedip, bangku beton/kayu peron, garis kuning batas aman, jam analog bundar, kabel listrik atas, tempat sampah stasiun, koper/tas tertinggal, papan jadwal kertas, genangan hujan di lantai, pilar beton bernoda air.

## 3. Aturan Set Modular & Performa
- **Jangan tanam NPC mati di file set.** Semua figur tambahan wajib datang dari `shot.npcs[]`.
- Gunakan `ReflectiveFloor.tsx` (`depthWrite={false}`) tanpa FBO ganda; semua bayangan via `alphaTest`.
- Setiap set wajib *mood-switchable* (`golden_hour` ↔ `midnight_teal`) lewat prop `mood` dan dapat dikontrol via `setOptions` (mis. `era: "2023" | "2026"`, `radioOn`, `crackStartFrame`).
- Jangan memakai `EffectComposer`, raytracing, atau SSR berat.

## 4. Prop Scale & Grip Consistency (wajib)
*Hero prop* (benda cerita yang muncul di lebih dari satu shot) punya **satu definisi kanonis** di `src/props/`, dan semua tampilan (sprite dibawa, properti 3D set, insert close-up) digambar dari definisi itu.

Setiap hero prop wajib menetapkan:
- rasio aspek tetap dan ukuran kanonis (`spriteWidth`, `worldWidth`, `widthRatioToHead`);
- detail ikon yang jumlah dan posisinya tidak berubah;
- panel untuk `front`, `back`, dan `side`.

Dilarang memendekkan, memipihkan, atau mengubah jumlah tombol antar scene. Ukuran di layar boleh berubah **hanya** karena perspektif atau kamera close-up.

**Aturan genggam:**
- Benda kecil atau ber-handle: **satu tangan pada handle**.
- Benda sedang/besar tanpa handle: **wajib dua tangan**.
- Tali menggantung melengkung mengikuti gravitasi, tidak pernah mencuat ke atas.

### Kanon Episode 1: `radio_tua` (`src/props/radioTua.ts`)
| Atribut | Nilai |
|---|---|
| Bentuk | persegi panjang horizontal, rasio **1.55 : 1** (tebal 56/155 lebar) |
| Ukuran dibawa | `spriteWidth` 120 px ≈ 0.8× lebar bahu, `widthRatioToHead` 0.57 (lebar wajah) |
| Ikon tetap | handle atas, kisi speaker garis (kiri), jendela dial kuning `FM · MHz` 88–108 (kanan), **2 tombol bulat**, antena teleskopik kanan |
| Belakang | bodi kayu polos, tutup baterai, 4 sekrup, *spill* amber samar |
| 3D set | `RadioTua3D` (meja kamar) |

Cincin gelombang suara hanya boleh muncul di insert radio dan **sudah pudar sebelum cut** ke wajah tokoh.
