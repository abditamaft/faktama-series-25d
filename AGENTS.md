# AGENTS.md — Faktama Series 2.5D

Instruksi wajib untuk agen AI (Muse / kontributor) di repo ini. Baca file ini dan `reference/STYLE_BIBLE.md` sebelum bekerja.

## Aturan Dasar
- `reference/STYLE_BIBLE.md` adalah acuan kanonis wajib untuk episode, set, dan karakter baru. Jangan mengkloning referensi visual; pertahankan identitas orisinal series.
- Watermark wajib **`FAKTAMA`** — semua huruf kapital, tanpa titik, tanpa dot warna emas (lihat STYLE_BIBLE Bagian 6).
- Selalu variasikan framing kamera per shot (`hero_waist_up` tanpa kaki, `slow_push_in_crop`, `close_up_chest`, `full_body_establish`).
- **JANGAN jalankan render final** (`npm run render`) di sisi agen — render selalu di PC lokal pemilik proyek.
- **JANGAN commit** file media (`.mp4`, `.wav`, `.mp3`), `node_modules/`, atau referensi lokal ke Git.
- Setelah mengubah `scenes.json` atau kode TypeScript: wajib lolos `python scripts/validate_scenes.py <scenes.json>` (bila menyentuh episode) dan `npx tsc --noEmit` (0 error).
- Ambil file dari GitHub satu per satu (jangan paralel) agar tidak kena HTTP 429.

## Skill Otomasi SFX & Ambience Berbasis Naskah (SOP Wajib)
Mesin: `scripts/build_sfx.py` (Python stdlib murni) men-generate `.wav` 44.1kHz mono 16-bit ke `public/audio/sfx/` dari cue `audio.sfx` di `scenes.json`. Detail lengkap: STYLE_BIBLE Bagian 10.

1. Setiap menerima `naskah.txt` episode baru, ekstrak objek, aksi, cuaca, dan latar suasana yang relevan. Pasang seperlunya sebagai penegas emosi/adegan — jangan menumpuk ambience ramai di setiap detik agar vokal tetap bersih.
2. Petakan tiap cue ke `audio.sfx` di `scenes.json` lengkap dengan `id`, `src` (`audio/sfx/<nama>.wav`), `frame` sinkron timestamp VO, `volume`, `recipe`, `durationSec`, dan `params`.
3. Jika naskah menyebut objek/suara yang BELUM punya resep di `scripts/build_sfx.py`, wajib tambahkan fungsi resep barunya ke `scripts/build_sfx.py` lalu commit sekalian. (`validate_scenes.py` menolak recipe tak dikenal.)
4. BGM TIDAK di-generate agen — BGM selalu disediakan manual pemilik proyek sebagai `.mp3` dari luar di `public/audio/bgm/`. Agen cukup menulis target `audio.bgm.src` di `scenes.json` beserta rekomendasi mood, tempo, dan durasi minimal. Jangan buat fallback BGM / resep pad / flag sejenis.
5. Setelah push, selalu beri pemilik proyek 2 perintah lokal siap salin:
   - `git pull`
   - `python scripts/build_sfx.py <path-scenes.json>`

Resep tersedia (`python scripts/build_sfx.py --list-recipes`): ambience `rain_ambience`, `wind_night`, `thunder_rumble`; SFX `radio_static`, `glass_crack`, `door_slam`, `door_knock`, `footsteps`, `teacup_clink`, `pour_liquid`, `clock_tick`, `fireworks`, `station_bell`, `chime`, `phone_vibrate`, `notification`, `page_flip`, `heartbeat`, `sub_impact`, `tension_riser`.
