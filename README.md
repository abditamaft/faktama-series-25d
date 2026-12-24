# Faktama Series 2.5D

Reusable 2.5D Die-Cut Chibi vertical animation engine (`1080×1920 @ 30fps`, Remotion + Three.js / React Three Fiber) designed to run smoothly on an **RTX 3050 4GB** GPU.

> **Status Tahap 2A (selesai):** Engine visual + audio modular sudah terpasang dan siap produksi Episode 1 *"Hujan di Dua Tahun"*. Watermark resmi adalah **`FAKTAMA`** (semua huruf kapital, tanpa titik, tanpa dot warna emas). Audio engine (`AudioTrackLayer`: VO, BGM auto-ducking, SFX cues dengan safe-guard) sudah terpasang di `VideoComposition`, 4 set inti Episode 1 sudah siap, ekspresi `merem_tenang` terpisah dari `tertawa`, properti pegangan (`heldProp`, termasuk cangkir teh) tersedia, dan skrip Python produksi sudah ada. Yang tersisa adalah produksi Episode 1 itu sendiri (naskah final, `word_timings.json`, daftar file BGM/SFX, dan `scenes.json` episode).

## Quick Commands

```bash
npm install
npm run typecheck   # tsc --noEmit, wajib 0 error
npm run studio
python scripts/validate_scenes.py src/data/demo_scenes.json
python scripts/align_subtitles.py --help
```

Render video final (`npm run render`) dilakukan di PC lokal pemilik proyek, bukan di sisi agen/Muse.

## Key Documentation & Structure

- Canonical art style, motion, lighting, audio, watermark, framing, and working rules — **wajib dibaca sebelum membuat episode/set/karakter baru**: [`reference/STYLE_BIBLE.md`](reference/STYLE_BIBLE.md)
- Character modularity & registry (`oval_taper_female` / `soft_taper_male`, mata rapat iris 2-nada, `merem_tenang` vs `tertawa`, `heldProp`): `src/characters/` (`types.ts`, `registry.ts`, `spriteBuilder.tsx`)
- Engine components (`ToonWorld`, `CutoutCharacter25D`, `ReflectiveFloor`, `CameraRig`, `AtmosphereFX`, `DualFontSubtitle`, `WatermarkFaktama`, `AudioTrackLayer`): `src/engine/`
- 4 set inti Episode 1 (`KamarRakaSet`, `MinimarketSet`, `KedaiNayaSet`, `JembatanStasiunSet`) plus set demo (`GoldenFieldSet`, `MidnightVoidSet`): `src/sets/`
- Preset framing/zoom per shot termasuk `hero_waist_up` (tanpa kaki), `slow_push_in_crop`, `close_up_chest`, `full_body_establish`: lihat `reference/STYLE_BIBLE.md` Bagian 4
- Watermark: `FAKTAMA` (`src/engine/WatermarkFaktama.tsx`)
- Komposisi Remotion saat ini: `FaktamaDemo` (`src/Root.tsx`, data demo 10 detik di `src/data/demo_scenes.json`)
- Episode 1 scaffold: `episodes/eps-01-hujan-dua-tahun/` (`naskah.txt`, `series_state.json`); template episode: `episodes/_template/`
- Skrip produksi: `scripts/align_subtitles.py`, `scripts/validate_scenes.py`

## Aturan Kerja Tetap

- `reference/STYLE_BIBLE.md` adalah acuan wajib; jangan mengkloning referensi visual.
- Variasikan framing kamera per shot; jangan memaksa semua adegan full body.
- Jangan commit file media berat (`.mp4`, `.wav`, `.mp3`), `node_modules/`, atau referensi lokal ke Git.
- Setelah mengubah `scenes.json` atau kode TypeScript: wajib lolos `scripts/validate_scenes.py` (bila menyentuh episode) dan `npx tsc --noEmit` (0 error).
