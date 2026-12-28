# Faktama Series 2.5D

Engine video vertikal 2.5D die-cut chibi (`1080×1920 @ 30fps`, Remotion + React Three Fiber) untuk GPU **RTX 3050 4GB**.

> **Status:** Episode 1 *"Hujan di Dua Tahun"* (komposisi **`Eps01HujanDuaTahun`**, 4296 frame / 2:23) sudah lengkap: set *3D Cartoon Diorama*, gerak bibir dan siklus jalan/lari, transisi `shot.fx`, serta auto-SFX tersinkron kata. Watermark resmi: **`FAKTAMA`**. Render final dilakukan di PC lokal pemilik proyek.

## Perintah Cepat

```bash
npm install
npm run typecheck        # tsc --noEmit, wajib 0 error
npm run studio
python scripts/validate_scenes.py episodes/eps-01-hujan-dua-tahun/scenes.json
python scripts/build_sfx.py episodes/eps-01-hujan-dua-tahun/scenes.json --force
python scripts/build_sfx.py --self-test
python scripts/radio_voice_fx.py episodes/eps-01-hujan-dua-tahun   # opsional, butuh ffmpeg
```

Media lokal yang harus ada (tidak di-commit): `public/vo/narasi.mp3` dan `public/audio/bgm/piano_hujan_ambient.mp3`.

## QA Still & Render Episode 1

```bash
npx remotion still src/index.ts Eps01HujanDuaTahun out/qa_retak.png --frame=2215 --gl=angle
npx remotion render src/index.ts Eps01HujanDuaTahun out/eps01.mp4 --gl=angle --concurrency=2 --crf=16 --pixel-format=yuv420p
```

`npm run render` masih menunjuk komposisi demo (`FaktamaDemo`), bukan Episode 1.

## Struktur

| Lokasi | Isi |
|---|---|
| `reference/STYLE_BIBLE.md` + `reference/rules/01–09` | Aturan wajib (baca sebelum membuat episode/set/karakter) |
| `src/characters/` | Registry, renderer sprite canvas, NPC |
| `src/props/` | *Hero prop* kanonis (`radioTua.ts`, `RadioTua3D.tsx`) |
| `src/engine/` | `ToonWorld`, `CutoutCharacter25D`, `CameraRig`, `ShotFx`, `AtmosphereFX`, `AudioTrackLayer`, tipografi |
| `src/sets/` | `KamarRakaSet`, `MinimarketSet`, `TokoRadioSet`, `KedaiNayaSet`, `JembatanStasiunSet`, `DiegeticInsertSet`, set demo; `cartoonPrimitives.tsx`, `cartoonTextures.ts` & `dioramaLighting.tsx` |
| `episodes/eps-01-hujan-dua-tahun/` | `naskah.txt`, `cast.json`, `scenes.json`, `word_timings.json`, `series_state.json` |
| `scripts/` | `validate_scenes.py`, `build_sfx.py`, `radio_voice_fx.py`, `align_subtitles.py`, `transcribe_vo.py` |

## Aturan Kerja Tetap

- `reference/STYLE_BIBLE.md` adalah acuan wajib; jangan mengkloning referensi visual.
- Variasikan framing kamera; jangan semua adegan *full body*.
- Jangan commit media (`.mp4`, `.wav`, `.mp3`, `.zip`, PNG referensi), `node_modules/`.
- Setelah mengubah `scenes.json` atau kode TypeScript: wajib lolos `validate_scenes.py` dan `npx tsc --noEmit`.
