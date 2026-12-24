# Faktama Series 2.5D — Style Bible

Dokumen acuan kanonis untuk seluruh agen AI (GitHub / Muse AI) dan kontributor saat membangun episode, karakter, set 3D, dan animasi pada engine **Faktama Series 2.5D**.

---

## 1. Spesifikasi Format & Anggaran GPU

| Parameter | Standar |
|---|---|
| Orientasi & Resolusi | Vertikal `9:16` — `1080 × 1920` px |
| Frame Rate | `30 fps` |
| Durasi Episode | `2+ menit` (`3600+` frame) per episode |
| Target Hardware | **RTX 3050 4GB VRAM** (ringan, deterministik) |
| Renderer WebGL | `--gl=angle` (fallback: `--gl=swangle`), tanpa postprocessing berat |
| Tahap 2A Status | **Audio engine modular terpasang (safe-guard)**, 4 set inti Episode 1, skrip Python validasi & alignment |

### Aturan Performa Wajib
- Hindari `EffectComposer` bloom penuh, raytracing, atau SSR mahal. Gunakan shader gradasi langit terkoreksi frustum, bloom matahari radial multi-lapisan, `alphaTest` cutout shadow, dan vignette CSS.
- Semua animasi **100% deterministik berbasis `frame`** (`useCurrentFrame()` Remotion). Dilarang memakai `Date.now()`, `Math.random()` tanpa seed, atau `useFrame` delta non-deterministik.
- Resolusi tekstur sprite karakter: `768 × 1024` (di-cache sekali per kombinasi karakter + ekspresi + facing + prop).
- Pantulan lantai (`ReflectiveFloor.tsx` + `CutoutCharacter25D.tsx`): gunakan **inverted blurred vertical clone** (`depthWrite={false}` pada bidang lantai gelap `renderOrder={0}`, pantulan blur di `renderOrder={2}`, retakan kaca tajam di `renderOrder={3}`, karakter di `renderOrder={4}`) tanpa render target FBO ganda.

---

## 2. Art Style Wajib: "2.5D Character Standee" Orisinal (Anti-Kloning!)

### Aturan Anti-Kloning & Orisinalitas Karakter
- **DILARANG** menyalin ciri visual ikonik referensi (seperti rambut kribo + kacamata kotak + tahi lalat di bawah mata + pot bunga / jilbab pink polos).
- Setiap tokoh series **wajib memiliki siluet, gaya rambut/hijab, pakaian, dan properti orisinal** tersendiri:
  - **Naya** (`naya`, penjaga kedai teh bukit): hijab **krem-sage berlapis asimetris** (`hijab_layered` + pin emas kecil), **tanpa tahi lalat**, cardigan karamel hangat + **apron kedai teh linen**, lengan melengkung halus, memegang **cangkir teh hangat dengan uap tipis** (`tea_cup`).
  - **Raka** (`raka`, pekerja kota): rambut **comma hair lurus agak berantakan** cokelat gelap-hitam (`comma_messy`), **tanpa kacamata**, jaket **hoodie slate-navy** + drawstring krem, celana tapered gelap, sneakers membulat bersol krem.

### Proporsi, Anatomi Halus & Soft Cel Shading (`src/characters/spriteBuilder.tsx`)
- **Rasio Kepala : Badan** — sekitar `1 : 1.25–1.3` (kepala oval lembut dengan dagu membulat, bukan lingkaran kaku).
- **Anatomi Bersih** — bahu, lengan, siku, tangan, kaki, dan sepatu melengkung natural. Tampak samping (`left` / `right`) wajib berupa siluet kontinyu bersih **tanpa garis sambungan horizontal aneh di sisi kepala**.
- **Soft Cel Shading** — tambahkan bayangan cel lembut di bawah poni/dagu, lipatan hijab/hoodie, serta highlight halus di puncak rambut/hijab agar tidak tampak datar.
- **Pipi Blush Gradasi Lembut** — gunakan *radial gradient* lembut (bukan oval tajam seperti tempelan).
- **Outline Hitam Tajam** — stroke gelap bersih & konsisten (`#1b161e` / `#231719`).

### Anatomi Wajah & Mata Permanen (`faceShape`, `eyeLayout`, `eyeStyle`)
- **Bentuk Wajah & Lekukan Dagu (`faceShape`)**:
  - `oval_taper_female` (Naya & tokoh perempuan berhijab): **oval vertikal meruncing lembut ke dagu (*inverted egg*)** dengan rasio tinggi : lebar **`±1.18–1.25 : 1`** (contoh kanonis: `218 × 180 px` → `1.21 : 1`). Pipi melengkung tirus membentuk dagu membulat kecil yang manis, dan **bukaan hijab membingkai sisi wajah kiri-kanan lebih rapat & vertikal** (tidak gepeng melebar).
  - `soft_taper_male` (Raka & tokoh laki-laki tanpa hijab): **oval dagu meruncing halus (*soft tapered jaw*)** dengan rasio tinggi : lebar **`±1.05–1.12 : 1`** (contoh kanonis: `220 × 204 px` → `1.08 : 1`) — sedikit lebih lebar di pelipis/pipi atas dibanding perempuan karena sisi wajah & telinga tidak tertutup hijab.
- **Jarak Antar Mata & Segitiga Tengah Wajah (`eyeLayout: "tight_centered"`)**:
  - Kedua mata diposisikan **rapat mendekat ke tengah wajah**: jarak celah antar sudut dalam mata kiri & kanan **`±1.0–1.2×` lebar satu mata** (contoh: lebar mata `39px`, celah `43px` → `1.10×`, pusat `x = 215` dan `297` di kanvas logis `512px`).
  - **Segitiga tengah padu**: mata rapat di tengah → **1 goresan hidung mungil melengkung halus** tepat di bawah garis tengah antar mata → mulut kecil manis tepat di bawahnya, dengan *blush* gradasi lembut di bawah sudut luar tiap mata.
- **Detail & Ukuran Iris Dua-Nada (`eyeStyle`)**:
  - Ukuran mata oval vertikal proporsional berisi (tidak terlalu kecil mengambang dan tidak raksasa).
  - **Iris 2-nada**: bagian atas cokelat sangat gelap/hampir hitam (`#1d100c` → `#2a1812`), bagian bawah gradasi **amber/karamel hangat** (`#9e6032` → `#c9884a`), ditambah **1 kilau putih oval tajam di kiri-atas** dan **1 titik putih mikro di kanan-bawah** (ukuran ringkas).
  - **Perempuan (`female_almond`)**: kelopak atas melengkung tegas dengan **ekor bulu mata lentik (`wing flick` 1–2 goresan)** di sudut luar, bagian bawah terbuka bersih/sangat tipis. Alis tipis lembut, `tertawa` melengkung manis ber-ekor lentik, senyum standar kecil manis.
  - **Laki-laki (`male_calm`)**: kelopak atas melengkung bersih agak tebal (tenang `half-lidded` pada `datar`/`sedih`), lengkungan bawah **sangat tipis/transparan** agar *sclera* putih tidak membaur ke kulit pucat. Pada **`kaget`**, iris sedikit membesar (`+10%–15%`) terpusat seimbang di rongga mata, dan **kedua alis wajib digambar di atas poni** agar selalu terlihat jelas.
- **Tampak Samping (`left` / `right`)**: tinggi mata profil diperkecil **~35%–40%** agar menyatu alami di dalam kontur wajah samping tanpa menonjol.
- *Override Per Shot:* `faceShape` dan `eyeLayout` dapat diisi pada `CharacterPlacement` di `scenes.json` maupun pada profil dasar di `src/characters/registry.ts`.

### Perlakuan Tepi 2.5D Tipis Sinkron Lighting (`src/engine/CutoutCharacter25D.tsx`)
- **HAPUS / HINDARI halo putih tebal** ala stiker kertas tempelan (`dieCutBorder: false`).
- Gunakan **tepi ekstrusi 2.5D tipis (`~3–4px`, 4 slice)** yang warnanya **tersinkron otomatis dengan mood cahaya**:
  - `golden_hour`: krem-emas lembut **`#ffdca0`**
  - `midnight_teal`: biru-perak redup **`#6f96c8`**
- Outline terluar tetap hitam gelap tajam agar karakter menonjol natural dan menyatu dengan atmosfer dunia 3D.

### Gerakan Deterministik Hidup
- **Ayunan bandulan poros kaki**: sinus lambat yang terasa jelas **`±1.5°` – `±2.0°`** (default `±1.8°`).
- **Napas**: `scaleY` `1 ± 0.016` (`±1.6%`).
- **Animatic Sprite Swap**: pergantian ekspresi/pose terjadi **instan pada frame kata kunci**.

### Daftar Ekspresi & Pose Baku (10 Preset Aktif)
- `senyum` — mata terbuka berbinar, senyum mungil manis.
- `merem_tenang` — mata terpejam melengkung lembut ke bawah + mulut tipis tenang/sedih (khusus adegan galau/reflektif).
- `tertawa` — mata merem `^ ^` + mulut `"D"` terbuka mungil (khusus adegan bahagia). *(Alias lama `merem` dipetakan ke `tertawa` untuk kompatibilitas.)*
- `datar`, `sedih`, `kaget` (mulut `"O"`), `marah`, `bicara_O`, `menangis`, `berkacak_pinggang`.

### Properti Pegangan Tangan (`heldProp`)
- `"none"` | `"teacup"` (cangkir teh keramik hangat + uap tipis) | `"radio"` (radio tua amber portabel) | `"sketchbook"` (buku sketsa + pensil) | `"umbrella"` (payung lipat).
- Dapat ditentukan di profil karakter (`registry.ts`), per shot (`CharacterPlacement.heldProp`), atau saat swap ekspresi (`expressionKeyframes[].heldProp`).

---

## 3. Lighting, Color Grading & Dunia 3D (`src/engine/ToonWorld.tsx`)

### Preset A — `golden_hour` (Langit Senja Nostalgic)
- **Gradien langit 4-stop terkalibrasi frustum vertikal 9:16**: ungu-mauve gelap puncak (`#4e2e4f`) → rose-coral (`#b9757e`) → amber-peach (`#f0ad70`) → krem matahari hangat horizon (`#fce5b4`).
- **Matahari atmosfer lembut**: bloom radial multi-lapisan additive yang melimpah ke balik bahu subjek (**bukan bulatan putih keras**).
- **Padang bunga organik (`GoldenFieldSet.tsx`)**: bukit bulat landai dalam kabut hangat (*bukan kerucut segitiga tajam*), batang bunga melengkung tipis (`TubeGeometry`) berlapis kedalaman, siluet ranting pohon di sudut kiri atas, atap kayu kedai teh di sisi kanan, serta bokeh/kabut tipis latar belakang agar tokoh utama menonjol.
- **Rim edge karakter**: krem-emas `#ffdca0`.

### Preset B — `midnight_teal` (Malam Kontras & Kaca Retak)
- **Ruang biru-indigo dingin**: puncak (`#030612`) → navy (`#060e26`) → indigo gelap (`#132752`) dengan sentuhan cahaya praktis amber hangat di kejauhan.
- **Pantulan Lantai Nyata (`ReflectiveFloor.tsx`)**: cermin vertikal ter-blur lembut (*inverted semi-transparent clone*) langsung di bawah kaki karakter di atas lantai biru-hitam mengilap (`depthWrite={false}`).
- **Gaya & Timing Kaca Retak**: garis retakan **putih-es tajam tipis (`#d8efff`)** menyebar lebar mengikuti perspektif lantai (**bukan jaring neon biru kabur**). Bila adegan bercerita lantai mulai retak, tampilkan lantai **utuh mulus terlebih dulu** lalu munculkan retakan tajam tepat pada frame impact (`crackStartFrame`).
- **Rim edge karakter**: biru-perak redup `#6f96c8`.

### Daftar 4 Set Inti Episode 1 ("Hujan di Dua Tahun" — `src/sets/`)
Seluruh set ringan untuk **RTX 3050 4GB**, ber-outline tipis, dan *mood-switchable* (`golden_hour` ↔ `midnight_teal`):

| `setId` | Komponen | Ciri Visual & Opsi `setOptions` |
|---|---|---|
| `kamar_raka` | `KamarRakaSet.tsx` | Kamar sempit malam, jendela kisi dengan pola cahaya bulan di lantai/dinding, meja kayu + **radio tua bercahaya amber** (`radioOn?: boolean`), serta *volumetric light spill* trapesium hangat dari celah pintu. |
| `minimarket` | `MinimarketSet.tsx` | Fasad minimarket 24 jam hyper-lokal Indonesia (`WARUNG 24 JAM`, rak kaca samar, bangku plastik depan) + lantai aspal basah reflektif (`ReflectiveFloor`). |
| `kedai_naya` | `KedaiNayaSet.tsx` | Teras kedai teh bukit kayu (`golden_hour`), meja kayu & cangkir teh ber-uap tipis, bokeh padang bunga di latar jauh, siluet atap kayu kanan & ranting pohon kiri atas. |
| `jembatan_stasiun` | `JembatanStasiunSet.tsx` | Peron/jembatan kayu tua `"JALUR 3"` dengan mode `era`: `"2023"` (`golden_hour` hangat, lampu gantung utuh) vs `"2026"` (`midnight_teal` hujan deras, pagar besi tua berkarat & lampu redup berkedip). |

*(Set demo dasar `golden_field` dan `midnight_void` tetap tersedia untuk uji visual.)*

---

## 4. Tata Bahasa Kamera (`src/engine/CameraRig.tsx`)

- **Slow push-in dolly terasa jelas**: `8%–10%` selama shot `3–5 detik` (dipadukan sedikit penyesuaian FOV halus dan micro-breathing Y).
- **Variasi shot & hard-cut**: kombinasikan tampak samping (`side`) → *hard-cut* ke tampak depan (`front`) sedikit `low_angle` dengan ekspresi bertingkat pada momen dramatis.
- **Foreground Blur**: efek buram tepi layar **HANYA aktif bila `otsBlur: true`**; dilarang memburamkan subjek utama.

### Preset Variasi Framing & Zoom Kamera (Opsional Antar Episode/Shot)

> **Catatan Penggunaan:** Preset ini dipilih per shot di `scenes.json` untuk variasi sinematik antar episode — **tidak memaksa semua adegan *full body*** dan **tidak mengubah `src/data/demo_scenes.json` saat ini**.

| Preset Framing | Kaki / Sepatu | Komposisi & Gerak | Kapan Dipakai |
|---|---|---|---|
| `hero_waist_up` / `thigh_up_opening` | **Tidak terlihat** (100% di luar frame) | Batas bawah tubuh dipotong di area **paha atas–pinggang** tepat di tepi bawah layar `9:16`. Karakter mengisi ±`60%–65%` tinggi frame dengan puncak kepala di ±`28%–30%` dari atas agar ruang *Hook Title Card* tetap lega. | Pembuka *hook*, dialog dekat, momen intim. |
| `slow_push_in_crop` | **Tidak terlihat** (atau tersamar di tepi bawah) | Dimulai dari batas paha/lutut, lalu kamera *slow dolly push-in* **`6%–12%` selama `2–4 detik`** hingga berakhir lebih dekat di area pinggang/dada (ala *hook* pembuka `00:00–00:05`). | Pembuka dramatis & pengantar narasi awal. |
| `close_up_chest` | **Tidak terlihat** | **Batas dada ke atas** menyorot ekspresi mata, senyum lembut, atau air mata secara dekat. | Klimaks emosi, air mata, pengakuan berat. |
| `full_body_establish` | **Terlihat penuh** (+ sepatu) | Shot lebar menampilkan seluruh tubuh dan permukaan lantai/latar secara utuh. | Pengenalan lokasi baru, lantai reflektif, atau momen kaca retak. |

---

## 5. Efek Atmosfer Modular (`src/engine/AtmosphereFX.tsx`)

`rain` (hujan miring), `petals` (kelopak bunga), `dust_motes` (debu cahaya), `steam` (uap tipis di atas cangkir teh/kopi), `fireworks` (kembang api radial). Seluruhnya deterministik berbasis `frame`.

---

## 6. Tipografi: Watermark `FAKTAMA`, Subtitle & Persistent Hook Card

### Font Resmi (`@remotion/google-fonts`)
- Sans-serif utama: `Plus Jakarta Sans` (`600`, `700`, `800`) + fallback `Inter`.
- Serif Italic aksen: `Playfair Display` (`italic`, `700`).

### Watermark (`src/engine/WatermarkFaktama.tsx`)
- Teks wajib: **`FAKTAMA`** — **semua huruf kapital, TANPA tanda titik `.` maupun dot warna emas**.
- Gaya: sans-serif bersih `fontWeight: 600`, `fontSize: 24px`, `letterSpacing: "0.14em"`, `color: "rgba(255,255,255,0.55)"`, shadow tipis lembut.
- Posisi: pojok kiri atas (`top: 64px`, `left: 42px`).

### Subtitle Dual-Font (`src/engine/DualFontSubtitle.tsx`)
- Posisi: tengah-bawah aman (`bottom: 16%`), 2–3 kata per segmen, tanpa kotak hitam solid.
- **Bottom Gradient Scrim**: lapisan gradasi gelap tipis (`0% → 0.50` alpha) di 28% area bawah layar agar teks putih & emas tetap tajam di atas jalur terang `golden_hour`.
- **Wajib spasi eksplisit**: gunakan `display: "inline-flex"` dengan **`columnGap: "0.28em"`** antar span kata agar tidak pernah menempel (`Di kedai kecil`, bukan `Dikedaikecil`).
- **Tanpa stroke hitam tebal** — gunakan shadow berlapis bersih:
  `textShadow: "0 4px 18px rgba(0,0,0,0.92), 0 2px 8px rgba(0,0,0,0.88), 0 1px 3px rgba(0,0,0,0.96)"`.
- Kata biasa: sans putih tebal (`fontWeight: 700–800`, `#ffffff`).
- Kata kunci emosi (`highlightWords`): serif italic emas hangat **`#f8cf4e`**.

### Persistent `HookTitleCard`
- Posisi: sepertiga atas aman (`top: 10.6%` dengan lift `-24px` single / `-56px` dual-block agar tidak menyentuh ujung rambut saat zoom-in), memakai **`columnGap: "0.28em"`** eksplisit.
- Dapat dipasang di level `EpisodeData.hookTitle` agar **bertahan melintasi *hard-cut***:
  - Bagian atas tampil sejak awal (mis. `dua tahun lalu` / `hujan di` *`bukit`*).
  - Saat *hard-cut* ke mood kedua (`subRevealFrame`), baris payoff bawah muncul **tepat di frame *hard-cut*** (tanpa delay fade) melengkapi kontras dua dunia (mis. `tapi malam ini` / `kota terasa` *`retak`*).

---

## 7. Audio Engine Modular & Schema JSON (`src/engine/AudioTrackLayer.tsx`)

Terpasang pada `src/VideoComposition.tsx` dengan *safe-guard* `enabled` & `audioAvailable`: bila `src` kosong atau file audio belum di-generate (`audioAvailable: false`), Remotion Studio & render **tidak error**.

```json
"audio": {
  "enabled": false,
  "audioAvailable": false,
  "vo": { "src": "vo/eps01.mp3", "volume": 1.0, "startFrame": 0, "durationFrames": 3600 },
  "bgm": { "src": "audio/bgm/rain_theme.mp3", "baseVolume": 0.28, "duckVolume": 0.09, "fadeInFrames": 24, "fadeOutFrames": 36 },
  "sfx": [
    { "id": "radio_static", "src": "audio/sfx/radio_static.mp3", "frame": 120, "volume": 0.5, "durationFrames": 90 },
    { "id": "glass_crack", "src": "audio/sfx/glass_crack.mp3", "frame": 180, "volume": 0.72 }
  ]
}
```

- Folder aset: `public/vo/`, `public/audio/bgm/`, `public/audio/sfx/` (file media diabaikan git, `.gitkeep` tetap terlacak).
- Target loudness Tahap 2B: VO `-14 LUFS`, BGM auto-ducking halus saat VO aktif, SFX (`radio_static`, `glass_crack`, `rain_loop`, `door_slam`, `fireworks`, `footsteps`).

---

## 8. Skrip Produksi & Kontrak Data Episode (`episodes/<slug>/`)
- `scripts/align_subtitles.py` — memecah naskah/`word_timings` menjadi segmen 2–3 kata + penanda otomatis `highlightWords`.
- `scripts/validate_scenes.py` — mengecek tidak ada gap/tumpang tindih frame, kecocokan `durationInFrames`, validitas ID karakter/set/ekspresi/`heldProp`/`framingPreset`, serta `audio.sfx`.
- `episodes/<slug>/naskah.txt` — naskah narasi per adegan (dilacak git).
- `episodes/<slug>/scenes.json` — skema shot mengikuti `src/types/scene.ts` (dilacak git).
- `episodes/<slug>/series_state.json` — pelacak kontinuitas karakter, era (`2023` vs `2026`), set inti, dan *hook* episode berikutnya.

---

## 9. Aturan Kerja Tetap (Semua Episode)

- Dokumen ini (`reference/STYLE_BIBLE.md`) adalah acuan wajib setiap membuat episode, set, atau karakter baru. Jangan mengkloning referensi visual; pertahankan identitas orisinal series.
- Watermark wajib **`FAKTAMA`** — semua huruf kapital, **tanpa titik `.`** dan **tanpa dot warna emas** — dengan gaya dan posisi pada Bagian 6.
- Selalu variasikan *framing* kamera per *shot* (mis. `hero_waist_up` tanpa kaki, `slow_push_in_crop`, `close_up_chest`, dan `full_body_establish`), jangan memaksa semua adegan *full body*.
- Render video final (`npm run render`) dilakukan di PC lokal pemilik proyek, bukan di sisi agen/Muse.
- Jangan menambahkan/commit file media berat (`.mp4`, `.wav`, `.mp3`), `node_modules/`, atau referensi lokal ke Git.
- Setiap selesai mengubah `scenes.json` atau kode TypeScript, wajib lolos `scripts/validate_scenes.py` (bila menyentuh episode) dan `npx tsc --noEmit` dengan 0 error.

---

## 10. Skill Otomasi SFX & Ambience Berbasis Naskah (Auto-SFX)

Sistem reusable agar setiap episode baru (Eps 1, 2, 3, dst.) SFX aksi dan suara suasana (*ambience*) otomatis dirancang dari `naskah.txt`, tanpa pencarian manual. Mesinnya adalah `scripts/build_sfx.py` (Python stdlib murni, tanpa `pip install`) yang men-generate `.wav` 44.1kHz mono 16-bit ke `public/audio/sfx/` dari cue `audio.sfx` di `scenes.json`.

### SOP Wajib Agen (setiap episode baru)
1. **Ekstrak dari naskah**: setiap menerima `naskah.txt` episode baru, ekstrak objek, aksi, cuaca, dan latar suasana yang relevan. Pasang seperlunya sebagai penegas emosi/adegan — **jangan menumpuk ambience ramai di setiap detik** agar vokal (VO) tetap bersih.
2. **Petakan ke `audio.sfx`**: tiap cue ditulis lengkap dengan `id`, `src` (`audio/sfx/<nama>.wav`), `frame` sinkron timestamp VO, `volume`, `recipe`, `durationSec`, dan `params` (mis. `intensity`, `pitch`, `seed`, `surface`, `pace`).
3. **Resep baru wajib dibuat**: jika naskah menyebut objek/suara yang **belum** punya resep di `scripts/build_sfx.py`, wajib tambahkan fungsi resep barunya ke `scripts/build_sfx.py` lalu commit sekalian. `scripts/validate_scenes.py` akan menolak `recipe` yang tidak dikenal dengan pesan yang jelas.
4. **BGM tidak pernah di-generate agen**: BGM (musik piano/instrumental) selalu disediakan manual oleh pemilik proyek sebagai file `.mp3` dari luar di `public/audio/bgm/`. Agen cukup menulis target `audio.bgm.src` di `scenes.json` beserta rekomendasi mood, tempo, dan durasi minimal. **Jangan** membuat fallback BGM, resep pad ambience untuk BGM, atau flag sejenisnya.
5. **Serah terima lokal**: setelah push, selalu beri pemilik proyek 2 perintah lokal siap salin: `git pull` dan `python scripts/build_sfx.py <path-scenes.json>`.

### Pustaka Resep (`python scripts/build_sfx.py --list-recipes`)
- **Ambience** (loopable bila diperlukan): `rain_ambience` (`intensity`: `light`/`medium`/`heavy`), `wind_night`, `thunder_rumble`.
- **SFX aksi & properti**: `radio_static`, `glass_crack`, `door_slam`, `door_knock`, `footsteps` (`surface`: `wet_pavement`/`wood`/`gravel`, `pace`: `walk`/`run`), `teacup_clink`, `pour_liquid`, `clock_tick`, `fireworks`, `station_bell`, `chime`, `phone_vibrate`, `notification`, `page_flip`, `heartbeat`, `sub_impact`, `tension_riser`.
- Semua resep menerima `durationSec` dan `params` (`intensity`, `pitch`, `seed`, dll.) dan deterministik per `seed`.

### Kontrak & Larangan
- Contoh cue: `{"id": "rain_loop", "src": "audio/sfx/rain_loop.wav", "frame": 0, "volume": 0.35, "recipe": "rain_ambience", "durationSec": 12, "params": {"intensity": "medium", "seed": 7}}`
- Generator bersifat **idempoten**: file yang sudah ada dilewati kecuali `--force`. Uji semua resep tanpa mengotori `public/`: `python scripts/build_sfx.py --self-test`.
- **JANGAN commit file `.wav`/`.mp3` apa pun ke Git** (file hasil generate adalah artefak lokal), dan **JANGAN jalankan render final** (`npm run render`) di sisi agen — render selalu di PC lokal pemilik proyek.
