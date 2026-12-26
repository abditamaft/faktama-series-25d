# 01 — Karakter, Outfit Parametrik & NPC Dinamis

Acuan wajib karakter **Faktama Series 2.5D**: tidak ada karakter atau outfit yang dikunci pada satu desain tetap. Seluruh tampilan dirender murni dari data JSON (`CharacterDefinition` + `OutfitDefinition` + `NpcPlacement`) tanpa mengubah kode render.

## 1. Anti-Kloning & Identitas Orisinal
- Dilarang menyalin ciri visual ikonik referensi (rambut kribo + kacamata kotak + tahi lalat + pot bunga / jilbab pink polos).
- Setiap cerita memiliki `cast.json` sendiri di `episodes/<slug>/cast.json` (atau field `EpisodeData.cast`).

## 2. SOP Wajib Agen (3 Aturan Inti)
1. **Episode lanjutan dari cerita sama:** jaga identitas inti tokoh (`faceShape`, `eyeColors`, `skinTone`, `hair`), tetapi **wajib sesuaikan outfit (`outfit` / `outfitOverride`)** sesuai waktu, cuaca, atau lokasi baru.
2. **Cerita/serial baru:** **JANGAN memaksa pakai Naya/Raka** — buat entri tokoh utama baru sepenuhnya di `episodes/<slug>/cast.json`. Bila naskah membutuhkan gaya rambut, pakaian, atau aksesori yang belum ada di `src/characters/spriteBuilder.tsx`, wajib tambahkan preset parametriknya sekalian.
3. **NPC wajib di setiap episode baru:** isi `shot.npcs[]` pada tiap shot:
   - Adegan sepi / kamar / kosong eksplisit → `npcs: []`
   - Toko malam / lorong sepi → `1–2` NPC
   - Tempat ramai (stasiun aktif, kantor, pasar, kafe ramai, pos ronda) → `3–6` NPC dengan atribut & `seed` berbeda-beda (tambah `archetype` baru bila naskah menyebut peran yang belum ada).

## 3. Skema `CharacterDefinition` & `OutfitDefinition`
- **Wajah:** `faceShape`: `oval_taper_female` (H:W ~1.21:1) | `soft_taper_male` (H:W ~1.08:1) | `round_soft`.
- **Mata:** `eyeLayout: "tight_centered"` (celah dalam ~1.0–1.2× lebar mata), `eyeStyle`: `female_almond` | `male_calm` | `sharp_cool` | `cheerful_round`, dan iris 2-nada `eyeColors: { upper, lower }`.
- **Rambut & Aksesori (`hair`):**
  - `style`: `bob_layered` | `ponytail` | `long_straight` | `wolf_cut` | `comma` | `short_textured` | `bun` | `hijab_layered` | `hijab_simple`
  - `accessory`: `none` | `ribbon_clip` | `hairpin` | `glasses_round` | `glasses_rect` | `cap` | `peci` | `headband`
- **Outfit (`defaultOutfit`, `outfits{}`, `outfitOverride`):**
  - `topStyle`: `blouse_collar` | `crewneck_tee` | `shirt_button` | `sweater_knit` | `hoodie` | `kurta` (`+ topColor`)
  - `outerStyle`: `none` | `cardigan` | `field_jacket` | `coat_long` | `flannel_open` | `denim_jacket` | `blazer` | `apron` (`+ outerColor`)
  - `scarfColor?`, `bagStrapColor?`, `accentColor?`
  - `bottomStyle`: `pleated_skirt` | `trousers` | `jeans` | `shorts` (`+ bottomColor`)
  - `shoeStyle`: `sneakers` | `loafers` | `boots` (`+ shoeColor`)
- **Opsional:** `tiredLines` (garis lelah halus di bawah mata saat `sedih`/`datar`), `mole`, `defaultHeldProp`.

## 4. Placement, Facing, Properti & Micro-Motion
- `facing`: `"front" | "left" | "right" | "back"` (siluet belakang rambut, pita/syal/kerah/tali tas tetap terlihat).
- `heldProp`: `"none" | "teacup" | "radio" | "sketchbook" | "umbrella" | "umbrella_closed" | "phone" | "cold_coffee" | "portable_radio"` (`radio` dan `portable_radio` menggambar prop kanonis yang sama: `radio_tua`).
- `armPose`: `default_calm` (lengan rileks di samping), `hands_down`, `hands_chest`, `hand_reach`, `crossed`, `run_swing`, `hold_prop`, `hold_umbrella_radio` (payung di satu tangan, `radio_tua` dijinjing pada handle di tangan lain).
- Ekspresi: `senyum`, `merem_tenang`, `tertawa` (alias lama `merem`), `datar`, `sedih`, `sendu`, `kaget`, `kaget_tertahan`, `marah`, `bicara_O` (singkat saja), `menangis`, `berkacak_pinggang`.
- `autoBlink` (default `true`): kedip deterministik tiap ~3.0–4.5 detik (durasi 3–4 frame), mati saat `merem_tenang`/`tertawa`/`menangis`.
- `motionStyle` (anti-mantul kartun):
  - `calm`: sway `±1.3°` + napas `±1.4%`
  - `walk_bob` / `run_bob`: bob vertikal halus berirama
  - `tremble`: getar halus `±1.5px`
  - `impact_pop`: scale `1.0 → 1.035 → 1.0` sekali selama 5 frame di `motionTriggerFrame`
- `opacity` (efek *ghost memory*), `blurPx` (siluet OTS depan), `rimSide` (`left | right | top | both`).

## 5. `NpcPlacement` Dinamis (`src/characters/NpcFigure.tsx`)
- Dilarang menanam NPC mati di dalam file set 3D — selalu lewat `shot.npcs[]`.
- Field wajib: `id`, `archetype` (`casual | cashier | office_worker | student | vendor | neighbor_elder | commuter`), `gender`, `hairOrHat` (`short | bob | ponytail | cap | peci | hijab_simple`), `outfitColor`, `position`, `facing`, `action` (`idle | idle_talk | walk_across | seated_wait`), `seed`.
- Opsional: `walkSpeed`, `heldProp`, `layer` (`behind_glass | midground | background`), `blurPx`, `opacity`, `scale`.
- NPC otomatis mewarisi pencahayaan *mood*, desaturasi latar, `autoBlink`, serta batas performa ≤ 6 NPC/shot (validator memberi peringatan bila > 6).

## 6. Preset Story-Pack *Hujan di Dua Tahun* (`episodes/eps-01-hujan-dua-tahun/cast.json`)
- **Naya (non-hijab):** `bob_layered` espresso `#2b1b17` + poni tirai + `ribbon_clip` terracotta; `oval_taper_female` + `female_almond` (`#1d100c → #c9884a`); outfit `cafe_2023` & `winter_2023`. Tanpa hijab/kacamata/tahi lalat.
- **Raka Baru:** `wolf_cut` hitam arang kebiruan `#171c26`, tanpa kacamata, `tiredLines: true`; outfit `commute_2026`, `home_night`, & `flashback_2023`.

## 7. Priority Object Orientation (wajib)
Setiap benda yang dibawa atau dipakai **mengikuti `facing` karakter** dan lapisan z-order anatomis.

| `facing` | Yang digambar | Dilarang |
|---|---|---|
| `front` | muka depan benda (dial, speaker, layar) | — |
| `back` | panel **belakang** (tutup baterai, sekrup, *spill* cahaya samar), atau hanya tali/tepi yang mengintip bila benda ada di depan badan | menampilkan dial/layar depan ke kamera |
| `left` / `right` | **ketebalan samping** (+ muka depan yang terpendek menghadap arah jalan) | menempelkan sprite depan yang gepeng |

- Urutan lapisan: rambut belakang → badan → tali → benda → lengan → **tangan paling depan pada gagang** → kepala → kanopi payung.
- Tiang payung lurus dari tangan sampai kanopi. Lengan yang menekuk tajam wajib digambar sebagai dua segmen bersendi (satu kurva akan melingkar dan terlihat seperti tabung liar).
- Payung di dalam ruangan tetap terlipat (`umbrella_closed`); baru terbuka saat sudah di luar dan hujan.

## 8. Side-Profile Hairline & Ear Anatomy (wajib)
- Di tampak samping, rambut menutup **seluruh tengkorak** dari dahi sampai tengkuk dan turun di pelipis (`drawSideHair`). **Dilarang** celah kulit melengkung tinggi ("botak ke atas").
- Rambut pendek: telinga anatomis **wajib terlihat**, sejajar pangkal mata sampai dasar hidung. Rambut panjang/bob/hijab: telinga tertutup **penuh** dengan bayangan dalam.
- Rambut belakang tampak samping berlapis dan bervolume, konsisten dengan tampak depan dan belakang (bukan helm licin berduri).
- Profil wajah lembut: dahi membulat, hidung kecil, bibir dan dagu halus. Tampak depan: dagu bulat, mata besar, hidung dan mulut berdekatan.
- Kilau rambut berupa *sheen* transparan lembut, **bukan** garis lengkung putus-putus yang terbaca seperti bando.
