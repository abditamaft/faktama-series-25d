# 08 — Gerak Hidup & Micro-Animation Interaktif

Semua gerak **100% fungsi dari `useCurrentFrame()`**. Aturannya: tidak ada shot yang membeku.

## 1. Action-Reaction Dua Arah
Saat satu tokoh beraksi atau berkata tajam, lawan bicara, latar, atau cahaya ikut bereaksi di frame yang sama.
- Naya bersuara → Raka berkedip lalu berubah ekspresi/pose (`expressionKeyframes`, dengan `armPose`).
- Kata puncak ("ikut pecah", "2023") → `camera.shake`, `fx.flashes`, SFX impact pada frame kata yang sama.
- Aksi tokoh menggerakkan properti: radio hilang dari meja saat diraih (`radioTakenFrame`), pintu membuka (`doorOpenFrame`), lampu padam (`lampDieFrame`).

## 2. Pose, Ekspresi, Mulut
- **Dilarang** pose tangan diam di perut terus-menerus. Ganti `armPose` antar shot sesuai emosi.
- Pergantian ekspresi otomatis diawali kedip 3 frame.
- Jangan spam mulut `"O"`. Gerak bibir memakai `talkRanges` (frame lokal dari `word_timings.json`): mulut kecil buka-tutup. Narator tidak perlu gerak bibir.
- Ekspresi emosional: `sendu` (alis naik di tengah), `kaget_tertahan` (mata lebar, mulut kecil), `merem_tenang`.
- Air mata: `tearStartFrame` (hanya `facing: "front"`), dipakai hemat di puncak emosi.

## 3. Locomotion & Walk/Run Rules (wajib)
**Dilarang** berjalan atau berlari di tempat dengan latar statis. Pilih salah satu opsi resmi:

| Opsi | Cara | Kapan |
|---|---|---|
| (a) Karakter melintasi frame | `moveTo` dari *entrance* ke *exit*, latar diam | jalan santai, masuk/keluar ruangan |
| (b) Latar bergerak / *parallax tracking* | karakter di zona nyaman `x`, `setOptions.scrollSpeed` | perjalanan panjang |
| (c) Kombinasi (a)+(b) | `moveTo` + `scrollSpeed` | **disarankan untuk lari cepat** |

Menjauh atau mendekat: ubah `z` lewat `moveTo` agar ukuran mengecil/membesar. Validator menolak `walk_bob`/`run_bob` tanpa `moveTo` atau `scrollSpeed`.

**Siklus anatomi kaki** (`spriteBuilder.tsx`, sendi paha–lutut–betis–pergelangan), 4 fase per langkah, 8 pose per siklus:
1. **Contact**: tumit kaki depan menyentuh tanah.
2. **Down**: lutut menumpu menekuk, badan di titik terendah.
3. **Passing**: kaki ayun melewati kaki tumpu dengan lutut tertekuk.
4. **Up**: badan terangkat (lari: dua kaki melayang).

- Samping/3⁄4: kaki belakang lebih gelap dan terhalang, torso condong ke depan saat lari (±9°), kepala/badan *bob* 2× per siklus, lengan berlawanan dengan kaki.
- Belakang: kaki yang terangkat memendek dan **memperlihatkan telapak sepatu**, pinggul bergoyang, bahu naik-turun, posisi bergeser menjauh.
- Tempo mengikuti SFX: lari 1 langkah per 9 frame, jalan 1 langkah per ±16 frame.
- Kaki harus berada **di atas area subtitle** (turunkan `lookAt` bila perlu).
- Lari hujan wajib disertai `atmosphere: splashes` dan `splash_footsteps`. Berhenti mendadak lewat keyframe `motionStyle: "calm"`.

## 4. Kamera Sinematik
| Teknik | Data |
|---|---|
| Pan-reveal (properti → tokoh) | `camera.panFrom`, `panLookAt`, `panFrames` |
| Push-in / dolly | `camera.dollyPercent` |
| Guncangan benturan | `camera.shake: [{frame, durationFrames, strength}]` |
| Dip-to-black | `fx.fadeInFrames` / `fx.fadeOutFrames` |
| Kilat / lampu / radio menyala | `fx.flashes` |
| Wipe kelopak kenangan | `fx.petalWipeFrames` |
| Gelombang radio | `fx.radioRings` (jangan menutupi wajah) |
| Grade kilas balik | `fx.grade: "memory"` + ganti latar total |

Pakai seperlunya: maksimal satu teknik transisi mencolok per cut.

## 5. Properti Interaktif Wajib
- Uap teh bergulung kontinu.
- Pintu, lampu, dan radio berubah **saat** aksi terjadi.
- Retakan lantai memancar dari titik pijak (rambut retak → pecah).
- Air mata mengalir, bukan stiker diam.
- Layar ponsel hidup: titik dua berkedip, notifikasi *slide-in*, tetes hujan meluncur.
- Hujan, debu, cipratan, NPC, dan lampu gantung selalu bergerak.

## 6. QA
Sebelum render penuh, cek *still* pada momen puncak (lihat `README.md`) untuk memastikan teks properti tidak tertutup, kepala tidak terpotong, dan subtitle tidak menimpa objek penting.
