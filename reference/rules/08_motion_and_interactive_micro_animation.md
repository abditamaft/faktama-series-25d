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

## 3. Siklus Jalan & Lari
`motionStyle: "walk_bob" | "run_bob"` menggerakkan kaki dan tangan (2 fase), pantulan badan, dan ayunan. Lari hujan wajib disertai `atmosphere: splashes` dan `footsteps`/`splash_footsteps`. Berhenti mendadak lewat keyframe `motionStyle: "calm"`.

## 4. Kamera Sinematik
| Teknik | Data |
|---|---|
| Pan-reveal (properti → tokoh) | `camera.panFrom`, `panLookAt`, `panFrames` |
| Push-in / dolly | `camera.dollyPercent` |
| Guncangan benturan | `camera.shake: [{frame, durationFrames, strength}]` |
| Dip-to-black | `fx.fadeInFrames` / `fx.fadeOutFrames` |
| Kilat / lampu / radio menyala | `fx.flashes` |
| Wipe kelopak kenangan | `fx.petalWipeFrames` |
| Gelombang radio | `fx.radioRings` |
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
