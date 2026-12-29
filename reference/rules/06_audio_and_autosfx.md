# 06 — Audio Engine, VO, BGM Manual & Auto-SFX

Audio dijalankan `src/engine/AudioTrackLayer.tsx` dengan *safe-guard* `enabled` dan `audioAvailable` (bila `false` atau `src` kosong, Studio & render tidak error).

## 1. VO & BGM
- **VO (`audio.vo`):** target `-14 LUFS`, `volume: 1.0`, disimpan lokal di `public/vo/`. File asli tidak pernah diubah skrip.
- **BGM (`audio.bgm`):** **tidak pernah di-generate agen**; pemilik proyek menyediakan `.mp3` di `public/audio/bgm/`. Auto-ducking `baseVolume` → `duckVolume` saat VO aktif.

## 2. Mixing: VO Selalu Jernih
- **Anti white-noise hiss:** hujan wajib melalui *low-pass* hangat (profil di `rain_ambience`), diratakan berdasarkan RMS, bukan peak.
- Volume cue hujan **0.10–0.20**, dengan `duck` ±0.6–0.65 di bawah narasi (`audio.speech` = rentang frame bersuara).
- Ambience wajib `fadeInFrames` / `fadeOutFrames` agar tidak ada sambungan kasar.
- Profil hujan: `light_indoor` (teredam), `exterior_soft` (jalan), `bridge_night` (tetesan kanopi).

## 3. Word-Synced Foley & Impact
- Impact ditaruh tepat pada frame kata dari `word_timings.json` (mis. retak kaca di "ikut pecah", sinkron dengan `crackStartFrame`).
- Langkah lari berhenti *dead-stop* (`durationFrames`) saat naskah menyebut berhenti.
- Guntur jauh sangat pelan (`distance` mendekati 1).

## 4. Radio Analog
- **Dilarang** bunyi *beep* / *chime* UI modern di sekitar dialog lewat radio.
- Sebelum suara dari radio: `radio_tune_on` (klik mekanik → tuning hangat → dengung).
- Selama dialog: `radio_voice_bed` pelan (±0.13).
- Opsional, warnai vokal Naya seperti radio tanpa mengubah timing:
  `python scripts/radio_voice_fx.py episodes/<slug>` (butuh `ffmpeg`, menghasilkan `narasi_radio.mp3`).

## 5. SOP Auto-SFX (`scripts/build_sfx.py`)
Python stdlib murni; `.wav` 44.1 kHz mono 16-bit ke `public/audio/sfx/`.
1. Ambil suara yang relevan dari `naskah.txt`; pasang seperlunya.
2. Cue: `id`, `src` (`audio/sfx/<slug>_<nama>.wav`), `frame`, `durationFrames`, `durationSec`, `volume`, `recipe`, `params`, opsional `fadeInFrames`, `fadeOutFrames`, `duck`. **Wajib awalan slug episode.**
3. Suara tanpa resep → tambahkan fungsi resep baru (validator menolak `recipe` tak dikenal).
4. Idempoten: file yang ada dilewati kecuali `--force` (**wajib** bila cue/resep/durasi/params berubah).
5. Serah terima selalu menyertakan `git pull` dan `python scripts/build_sfx.py <scenes.json> --force`.

## 6. Pustaka Resep (`--list-recipes`)
- **Ambience:** `rain_ambience` (`profile`), `wind_night`, `thunder_rumble` (`distance`), `radio_voice_bed`, `morning_birds`, `train_rumble` (`distance`).
- **Radio:** `radio_tune_on`, `radio_static`.
- **Aksi & properti:** `glass_crack`, `metal_creak`, `metal_scratch` (`count`, `radio`), `splash_footsteps` (`pace`), `footsteps`, `door_slam`, `door_knock`, `teacup_clink`, `pour_liquid`, `clock_tick`, `phone_wake`, `phone_vibrate`, `page_flip`, `fireworks`, `window_tap`, `wood_crack`, `cover_click`.
- **Emosi & musikal:** `sub_impact`, `heartbeat`, `station_bell` (`distance`), `chime` (kotak musik), `tension_riser`, `notification`.

## 7. Larangan Media
**Jangan commit** `.mp4`, `.wav`, `.mp3`, `.zip`, PNG referensi, atau `node_modules/`.
