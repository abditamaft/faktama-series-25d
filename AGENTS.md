# AGENTS.md — Faktama Series 2.5D

Index wajib untuk agen AI (Muse / kontributor). **Baca kesepuluh file (`01`–`10`) di `reference/rules/` sebelum membuat/mengubah episode, karakter, set, atau kode engine.**

## Peta Aturan Wajib (`reference/STYLE_BIBLE.md`)
1. `reference/rules/01_characters_and_wardrobe.md` — Karakter & outfit parametrik (`cast.json`), anti-terkunci, SOP lanjutan vs cerita baru, `shot.npcs[]`, **Priority Object Orientation**, dan **Side-Profile Hairline & Ear Anatomy**.
2. `reference/rules/02_camera_pov_and_framing.md` — 16 preset POV/framing, ritme cut 2–4s, `otsBlur`, `split_screen_era`.
3. `reference/rules/03_sets_props_and_density.md` — 3-layer depth & minimal 8–12 micro-props akrab lokal Indonesia per set, serta **Prop Scale & Grip Consistency** (hero prop di `src/props/`).
4. `reference/rules/04_lighting_and_atmosphere.md` — Dual-tone warm-vs-cool, gobo lattice, door spill, `rimSide`, `lightingDimOut`, lantai reflektif, retakan `#d8efff`.
5. `reference/rules/05_typography_and_diegetic_ui.md` — Watermark `FAKTAMA`, `DualFontSubtitle`, **Opening Title/`HookTitleCard`**, **`EndingCard` 3 mode (`continue`/`finale`/`oneshot`)**, diegetic UI, alur `transcribe_vo.py -> align_subtitles.py --timings`.
6. `reference/rules/06_audio_and_autosfx.md` — VO, BGM manual `.mp3`, dan SOP `scripts/build_sfx.py`.
7. `reference/rules/07_cartoon_diorama_style.md` — Gaya wajib **3D Cartoon Diorama** (ink outline `#1b161e`, `cartoonPrimitives.tsx`, `cartoonTextures.ts`, tanpa latar PNG anime detail).
8. `reference/rules/08_motion_and_interactive_micro_animation.md` — *Action-reaction*, **Locomotion & Walk/Run Rules** (dilarang lari di tempat), variasi `armPose`, gerak bibir `talkRanges`, kamera sinematik, `shot.fx`, properti interaktif.
9. `reference/rules/09_diorama_shading_shadows_and_pbr.md` — 11 teknik shading/PBR stylized. **Dilarang membuat set baru tanpa bayangan terarah + contact AO** (`src/sets/dioramaLighting.tsx`).
10. `reference/rules/10_unified_3d_lookdev.md` — **Standar Visual Terpadu**: NO FLAT CUTAWAY, 11 teknik di compositor global, set dressing 3 lapis, koherensi rel/kendaraan, lembar QA. Episode baru **wajib** `"lookdev": "unified3d"`. Bila bertentangan dengan `09`, `10` yang berlaku.

## Larangan & Standar Keras
- Jangan mengkloning karakter referensi; jaga identitas orisinal tiap cerita.
- **Episode lanjutan:** jaga `faceShape`/`eyeColors`/`skinTone`/`hair`, **wajib ubah outfit** sesuai waktu/cuaca/lokasi.
  - **Pengecualian *direct continuation*:** bila adegan **persis menyambung waktu, cuaca, dan lokasi yang sama** dengan akhir episode sebelumnya (mis. masih di `JALUR 3`, hujan, `22:14`), **JANGAN ganti outfit dulu**. Ganti baru begitu adegan berpindah hari, waktu, cuaca, atau lokasi.
- **Struktur seri:** tiap seri **6–8 episode**, durasi tiap episode **minimal 2 menit (`≥ 3600` frame @ 30fps)**, ideal `02:05–02:25`. Tiap episode **wajib** dibuka `HookTitleCard` kuat (0–4 detik) dan ditutup `EndingCard` (`continue` untuk Eps 1 sampai sebelum terakhir, `finale` di episode terakhir, `oneshot` untuk cerita lepas).
- **Tempo VO & pacing:** target **`~120–125 WPM`** (~2,0–2,1 kata/detik), naskah **`245–290 kata`**, jeda pendek **`0,3–0,6s`** (jeda dramatis `0,8–1,2s` hanya di puncak emosi), potong hening panjang, **ganti shot tiap `2–4s`**.
- **Cerita baru:** **JANGAN paksa Naya/Raka** — buat tokoh utama baru di `episodes/<slug>/cast.json` (+ preset parametrik di `spriteBuilder.tsx` bila belum ada).
- **NPC tiap episode baru:** sepi/kosong → `npcs: []`; toko malam/lorong → `1–2`; tempat ramai → `3–6` (berbeda atribut & `seed`). Jangan tanam NPC mati di set.
- Watermark wajib **`FAKTAMA`** — kapital semua, tanpa titik, tanpa dot warna emas.
- **Opening Title/`HookTitleCard` wajib** di **setiap episode** (0–4 detik pertama) mengikuti pola kontras 2 blok Episode 1 (`"dua tahun lalu / hujan di bukit"` → `"malam ini / radio itu menyala"` via `EpisodeData.hookTitle`).
- **Ending Card (`EndingCard` sinematik) wajib** di semua episode & cerita lewat `EpisodeData.endingCard` dengan 3 mode: `continue` (teaser 2 baris + divider emas `✦` + pill *glowing* `BERSAMBUNG KE EPISODE {N+1}`), `finale` (kalimat penutup serial + divider emas `✦` + `TAMAT` besar), atau `oneshot` (`TAMAT` besar + divider emas `✦` + kalimat reflektif singkat). Gunakan hanya 2 font resmi (`Playfair Display` Bold/Italic + `Plus Jakarta Sans`), skala hero tegas 9:16 (gradasi emas hangat + putih `#fffdf8`, *radial scrim* halus, animasi stagger + *shimmer* deterministik via `useCurrentFrame()`). Muncul saat *fade-out* ending (ekor boleh +45 frame maks tanpa menggeser VO) dan tidak boleh menutupi watermark `FAKTAMA`.
- Variasikan framing & posisi (jangan semua karakter di tengah / *full body*).
- **JANGAN jalankan `npm install` atau `npm run render`** di sisi agen — render final hanya di PC lokal pemilik proyek.
- **JANGAN commit** `.mp4`, `.wav`, `.mp3`, `node_modules/`, atau referensi lokal ke Git.
- Tetap ringan untuk **RTX 3050 4GB VRAM** (`--gl=angle`, 100% deterministik `useCurrentFrame()`).
- Ambil file dari GitHub satu per satu (jangan paralel) agar terhindar dari HTTP 429.

## Validasi Wajib Sebelum Selesai
- `python scripts/validate_scenes.py <scenes.json>` (bila menyentuh episode; mendukung `--cast` / `cast.json` otomatis).
- `python -m py_compile scripts/validate_scenes.py` (bila mengubah validator).
- `npx tsc --noEmit` (wajib 0 error).
- Lembar *still* QA sesuai `reference/rules/10_unified_3d_lookdev.md` §5 (karakter, insert, kendaraan).

## SOP Ringkas Auto-SFX (`scripts/build_sfx.py`)
1. Ekstrak objek, aksi, cuaca, suasana dari `naskah.txt`; pasang seperlunya agar vokal VO bersih.
2. Petakan cue ke `audio.sfx` (`id`, `src` `<slug>_<nama>.wav`, `frame`, `volume`, `recipe`, `durationSec`, `params`) — **wajib awalan slug episode** (mis. `eps02_door_slam.wav`) agar tidak menimpa episode lama.
3. Jika suara belum punya resep di `scripts/build_sfx.py`, tambahkan resep barunya lalu commit sekalian.
4. BGM selalu `.mp3` manual dari pemilik proyek di `public/audio/bgm/` — agen dilarang membuat fallback/generate BGM.
5. Setelah push, selalu beri 2 perintah lokal siap salin: `git pull` dan `python scripts/build_sfx.py <path-scenes.json>` (wajib tambah **`--force`** bila merevisi `naskah.txt`/`recipe`/`durationSec`/`params` pada episode yang sama).
