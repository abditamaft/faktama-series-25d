# Faktama Series 2.5D — Style Bible (Peta Indeks)

Dokumen ini adalah peta indeks kanonis **Faktama Series 2.5D**. Seluruh aturan teknis dan kreatif telah dipecah menjadi 10 modul ringkas (`01`–`10`) di `reference/rules/` agar mudah dibaca agen AI maupun kontributor.

## Spesifikasi Inti & Anggaran Hardware
| Parameter | Standar |
|---|---|
| Format & Resolusi | Vertikal `9:16` — `1080 × 1920` px @ `30 fps` |
| Durasi Episode | Minimal 2 menit (`≥ 3600` frame), ideal `02:05–02:25` |
| Panjang Seri | `6–8` episode per seri |
| Target GPU | **RTX 3050 4GB VRAM** (`--gl=angle`, fallback `--gl=swangle`) |
| Determinisme | 100% berbasis `useCurrentFrame()`, tanpa `Date.now()` / `Math.random()` bebas |
| Tekstur Sprite | `768 × 1024` canvas cache per definisi + outfit + ekspresi + facing + prop + blur |
| Render Final | Hanya di PC lokal pemilik proyek (bukan di sisi agen) |

## Struktur Seri, Tempo VO & Pacing
- **Seri:** 6–8 episode. Eps 1 s.d. sebelum terakhir ditutup `EndingCard` mode `continue`; episode terakhir `finale`; cerita lepas `oneshot`.
- **Pembuka:** `HookTitleCard` kuat (pola kontras 2 blok) pada 0–4 detik **setiap** episode.
- **VO:** `~120–125 WPM` (~2,0–2,1 kata/detik), naskah `245–290 kata`, jeda `0,3–0,6s`; jeda dramatis `0,8–1,2s` hanya di puncak emosi; potong hening panjang.
- **Visual:** ganti shot tiap `2–4s` (`60–120` frame).
- **Outfit:** sambungan langsung (waktu, cuaca, lokasi sama) memakai outfit akhir episode sebelumnya.

## Peta Modul Aturan (`reference/rules/`)
1. [01_characters_and_wardrobe.md](rules/01_characters_and_wardrobe.md) — Karakter & outfit parametrik (`cast.json`), anti-terkunci, wajah/mata 2-nada, `facing: "back"`, `heldProp`, `autoBlink`, `motionStyle`, SOP `NpcPlacement` dinamis, **Priority Object Orientation**, dan **Side-Profile Hairline & Ear Anatomy**.
2. [02_camera_pov_and_framing.md](rules/02_camera_pov_and_framing.md) — 16 preset POV & framing, ritme cut 2–4s, foreground bokeh `otsBlur`, `split_screen_era`, dan larangan selalu di tengah.
3. [03_sets_props_and_density.md](rules/03_sets_props_and_density.md) — Kedalaman 3-layer, minimal 8–12 micro-props akrab lokal Indonesia per set, 4 set inti Episode 1, serta **Prop Scale & Grip Consistency** (kanon `radio_tua`).
4. [04_lighting_and_atmosphere.md](rules/04_lighting_and_atmosphere.md) — Dual-tone warm-vs-cool, gobo moonlight lattice, volumetric door spill, `rimSide`, `lightingDimOut`, lantai reflektif, retakan kaca `#d8efff`, dan `AtmosphereFX`.
5. [05_typography_and_diegetic_ui.md](rules/05_typography_and_diegetic_ui.md) — Watermark `FAKTAMA`, `DualFontSubtitle` (tanpa delay fade-in), **Opening Title/`HookTitleCard`** (pola kontras 2 blok Episode 1), **`EndingCard` sinematik 3 mode (`continue` / `finale` / `oneshot`)** (hierarki 2 baris hero gradasi emas + putih hangat, divider SVG emas + `✦`, pill *glowing*, *radial scrim* halus, stagger deterministik), Diegetic UI Insert, serta alur `transcribe_vo.py -> align_subtitles.py --timings`.
6. [06_audio_and_autosfx.md](rules/06_audio_and_autosfx.md) — VO (`-14 LUFS`), BGM manual `.mp3`, `AudioTrackLayer.tsx`, dan SOP `scripts/build_sfx.py`, mixing anti-hiss, radio analog.
7. [07_cartoon_diorama_style.md](rules/07_cartoon_diorama_style.md) — Gaya **3D Cartoon Diorama**: ink outline `#1b161e`, primitif & tekstur kartun, komposisi 9:16, cahaya & pantulan.
8. [08_motion_and_interactive_micro_animation.md](rules/08_motion_and_interactive_micro_animation.md) — *Action-reaction*, pose & gerak bibir, **Locomotion & Walk/Run Rules**, kamera sinematik, properti interaktif.
9. [09_diorama_shading_shadows_and_pbr.md](rules/09_diorama_shading_shadows_and_pbr.md) — 11 teknik shading/PBR stylized, **bayangan terarah + contact AO wajib di setiap set**, bayangan siluet standee, checklist QA.
10. [10_unified_3d_lookdev.md](rules/10_unified_3d_lookdev.md) — **Standar Visual Terpadu**: NO FLAT CUTAWAY, bloom + ACES global, insert sebagai panggung 3D, set dressing 3 lapis, koherensi rel/kendaraan, lembar QA wajib.

## Kontrak Data Episode
- `episodes/<slug>/cast.json` — definisi tokoh & outfit cerita (anti-terkunci ke Naya/Raka).
- `episodes/<slug>/naskah.txt` — naskah narasi per adegan.
- `episodes/<slug>/scenes.json` — skema shot mengikuti `src/types/scene.ts`.
- `episodes/<slug>/series_state.json` — pelacak kontinuitas lintas episode.
- Validasi: `python scripts/validate_scenes.py <scenes.json>` (auto-deteksi `cast.json`) + `npx tsc --noEmit`.
