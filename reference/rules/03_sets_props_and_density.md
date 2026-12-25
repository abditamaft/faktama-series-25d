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

