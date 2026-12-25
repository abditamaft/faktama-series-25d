# 06 — Audio Engine, VO, BGM Manual & Auto-SFX

Audio dijalankan melalui `src/engine/AudioTrackLayer.tsx` dengan *safe-guard* `enabled` dan `audioAvailable` (bila `false` atau `src` kosong, Remotion Studio & render tidak pernah error).

## 1. Track VO & BGM Manual
- **VO (`audio.vo`):** target loudness `-14 LUFS`, `volume: 1.0`, file disimpan lokal di `public/vo/`.
- **BGM (`audio.bgm`):** **TIDAK pernah di-generate agen.** Pemilik proyek menyediakan `.mp3` manual di `public/audio/bgm/`. Agen hanya menulis target `audio.bgm.src`, rekomendasi mood, tempo, dan durasi minimal di laporan/komentar. Dilarang membuat fallback BGM / resep pad ambience.
- **Auto-ducking:** saat VO aktif, BGM turun halus dari `baseVolume` ke `duckVolume` (ramp 10 frame) lalu kembali saat VO selesai.

## 2. SOP Wajib Auto-SFX (`scripts/build_sfx.py`)
Mesin: Python stdlib murni (tanpa `pip install`), menghasilkan `.wav` `44.1kHz mono 16-bit` ke `public/audio/sfx/` dari cue `audio.sfx` di `scenes.json`.

1. Saat menerima `naskah.txt` episode baru, ekstrak objek, aksi, cuaca, dan suasana yang relevan. Pasang **seperlunya** sebagai penegas emosi/adegan — jangan menumpuk ambience ramai di setiap detik agar vokal VO tetap bersih.
2. Petakan tiap cue di `audio.sfx`: `id`, `src` (`audio/sfx/<slug>_<nama>.wav`), `frame` (sinkron timestamp VO), `volume`, `recipe`, `durationSec`, dan `params` (mis. `intensity`, `pitch`, `seed`, `surface`, `pace`). **Wajib beri awalan slug episode** pada nama file SFX (mis. `eps02_door_slam.wav`) agar SFX episode baru tidak menimpa episode lama.
3. Jika naskah menyebut suara yang **BELUM** punya resep di `scripts/build_sfx.py`, wajib tambahkan fungsi resep barunya lalu commit sekalian (`validate_scenes.py` menolak `recipe` tak dikenal).
4. Generator bersifat **idempoten** (lewatkan file yang sudah ada kecuali `--force`). Jika merevisi `naskah.txt` / `recipe` / `durationSec` / `params` pada episode yang sama, **wajib cantumkan flag `--force`** pada perintah serah terima agar file `.wav` lama ikut diperbarui. Uji tanpa mengotori `public/`: `python scripts/build_sfx.py --self-test`.
5. Setelah push, selalu beri pemilik proyek 2 perintah lokal siap salin:
   - `git pull`
   - `python scripts/build_sfx.py <path-scenes.json>` (tambahkan `--force` bila ada revisi cue/resep/durasi/params)

## 3. Pustaka Resep (`python scripts/build_sfx.py --list-recipes`)
- **Ambience:** `rain_ambience` (`intensity`: `light`/`medium`/`heavy`), `wind_night`, `thunder_rumble`.
- **SFX aksi & properti:** `radio_static`, `glass_crack`, `door_slam`, `door_knock`, `footsteps` (`surface`: `wet_pavement`/`wood`/`gravel`, `pace`: `walk`/`run`), `teacup_clink`, `pour_liquid`, `clock_tick`, `fireworks`, `station_bell`, `chime`, `phone_vibrate`, `notification`, `page_flip`, `heartbeat`, `sub_impact`, `tension_riser`.

## 4. Larangan Media
- **JANGAN commit** `.mp4`, `.wav`, `.mp3`, `node_modules/`, atau referensi lokal ke Git (folder `public/vo/`, `public/audio/bgm/`, `public/audio/sfx/` hanya melacak `.gitkeep`).

