# 05 — Tipografi, Subtitle, Hook Card & Diegetic UI

Tipografi menjaga identitas editorial **Faktama Series 2.5D** agar tajam di layar `1080×1920` baik di atas `golden_hour` terang maupun `midnight_teal` gelap.

## 1. Font Resmi (`@remotion/google-fonts`)
- Sans-serif utama: **`Plus Jakarta Sans`** (`600`, `700`, `800`) + fallback `Inter`.
- Serif Italic aksen: **`Playfair Display`** (`italic`, `700`).

## 2. Watermark Wajib (`src/engine/WatermarkFaktama.tsx`)
- Teks wajib persis: **`FAKTAMA`** — **semua huruf kapital, TANPA tanda titik `.`, TANPA dot warna emas**.
- Gaya: sans-serif `fontWeight: 600`, `fontSize: 24px`, `letterSpacing: "0.14em"`, `color: "rgba(255,255,255,0.55)"`, shadow lembut.
- Posisi aman kiri atas: `top: 64px`, `left: 42px`.

## 3. `DualFontSubtitle` (`src/engine/DualFontSubtitle.tsx`)
- Posisi aman bawah: `bottom: 16%`, 2–3 kata per segmen, tanpa kotak hitam solid.
- **Tanpa delay fade-in awal:** segmen aktif langsung tampil penuh (`opacity: 1`) tepat di `startFrame` agar sinkron tajam dengan vokal VO.
- **Bottom gradient scrim:** gradasi gelap tipis (`0% → 0.50` alpha) di 28% area bawah agar tetap kontras di atas warna terang.
- **Spasi eksplisit:** wajib `display: "inline-flex"` + **`columnGap: "0.28em"`** antar span kata agar tidak pernah menempel.
- Kata biasa: sans putih tebal `#ffffff`; kata kunci emosi (`highlightWords`): serif italic emas hangat **`#f8cf4e`**.
- Shadow berlapis bersih tanpa stroke hitam kaku.

## 4. Opening Title / `HookTitleCard` (Wajib di Setiap Episode, 0–4 Detik)
- **Setiap episode** (cerita baru maupun lanjutan) **wajib** memakai `EpisodeData.hookTitle` (`HookTitleCard` di `src/engine/DualFontSubtitle.tsx`) pada **0–4 detik pertama** (`startFrame: 0`, `endFrame ≤ 120`, `subRevealFrame` ±60).
- Contoh episode lanjutan (Eps 2): `"dua tahun lalu / kupikir selesai"` → `"malam ini / jalur tiga menjawab"`.
- Latar di belakang kartu harus bersih: hindari papan/teks set di sepertiga atas (mis. `setOptions.hideSign`).
- **Pola kontras dua blok kanonis (acuan Episode 1):**
  - Blok atas (masa lalu / premis): `kicker: "dua tahun lalu"`, `mainLead: "hujan di"`, `mainHighlight: "bukit"`
  - Blok bawah (masa kini / konflik): `subKicker: "malam ini"`, `subLead: "radio itu"`, `subHighlight: "menyala"`
  - Kata `mainHighlight` / `subHighlight` memakai serif italic emas `#f8cf4e` (`Playfair Display Italic`), baris utama sans putih tebal `#ffffff` (`Plus Jakarta Sans`).
- Field skema `HookTitleConfig`: `kicker?`, `mainLead`, `mainHighlight?`, `subKicker?`, `subLead?`, `subHighlight?`, `startFrame?`, `subRevealFrame?`, `endFrame?`.
- Posisi sepertiga atas aman (`top: 10.6%`, lift `-24px` single / `-56px` dual-block), tetap memakai `columnGap: "0.28em"` dan di bawah watermark `FAKTAMA`.
- Bila dipasang di level `EpisodeData.hookTitle`, kartu **bertahan melintasi *hard-cut*** dan baris kontras kedua muncul **tepat di `subRevealFrame`** tanpa delay fade. Gunakan `shot.hideHookTitle: true` pada shot yang membutuhkan ruang atas bersih.

## 5. `EndingCard` Sinematik — 3 Mode Wajib (`src/engine/EndingCard.tsx`)
- **Pemilihan mode per seri (6–8 episode):** `continue` untuk Eps 1 sampai sebelum terakhir, `finale` di episode terakhir seri, `oneshot` untuk cerita lepas.
- Setiap episode & cerita wajib menutup video memakai `EpisodeData.endingCard` (opsional di skema TypeScript untuk backward-compat demo/preview, namun standar produksi semua episode & cerita baru).
- **Hanya memakai 2 font resmi komposisi:** `Playfair Display` (Bold upright + Italic) dan `Plus Jakarta Sans` — jangan menambah font baru.
- **3 mode resmi (`EndingCardMode`) dengan skala hero setara di kanvas `1080×1920`:**
  | Mode | Susunan Hierarki | Skala Visual Minimum |
  |---|---|---|
  | `continue` | Teaser 2 baris (`teaserHighlight` gradasi emas + `teaser` italic putih hangat) → divider emas + `✦` → pill badge *glowing* **`BERSAMBUNG KE EPISODE {N+1}`** | Hero `88–104px`, sub `54–66px`, pill `26–30px` (1 baris) |
  | `finale` | Kalimat penutup serial (`teaserHighlight?` + `teaser`) → divider emas + `✦` → **`TAMAT`** monumental gradasi emas | Penutup `52–64px`, **`TAMAT`** `104–116px` |
  | `oneshot` | **`TAMAT`** monumental gradasi emas → divider emas + `✦` → kalimat reflektif singkat (`teaserHighlight?` + `teaser`) | **`TAMAT`** `104–116px`, reflektif `52–62px` |
- **Token visual wajib (jangan polos/kecil di 9:16):**
  - **Teks hero & gradasi emas:** `Playfair Display` Bold (`fontStyle: "normal"`, `fontWeight: 700`, `lining-nums`), `letter-spacing: -0.01em` (teaser) / `0.14em` (`TAMAT`), gradasi emas hangat (`#d49424` → `#f8cf4e` → `#fff2c2` → `#f8cf4e` → `#d49424` via `background-clip: text`) + `filter: drop-shadow(...)` gelap lembut.
  - **Baris pendamping italic:** `Playfair Display` Italic (`fontWeight: 700`), putih hangat **`#fffdf8`**, *text-shadow* gelap lembut.
  - **Ornamen divider SVG:** lebar total **`380–460px`** (default `420px`) — dua garis emas yang memudar ke ujung luar (`transparent` → `#f8cf4e` → `#ffe58a`) mengapit **1 bintang 4 sudut (`✦`)** emas bercahaya halus di tengah.
  - **Pill badge (`continue`):** `Plus Jakarta Sans` Bold uppercase **`26–30px`**, `letter-spacing: 0.15em`, warna `#ffe58a`, padding lega (`18px 40px`), border `1.5px solid rgba(248, 207, 78, 0.72)`, latar `rgba(14, 15, 22, 0.72)`, *outer glow* emas tipis + `text-shadow`, serta ikon `✦` kecil di kiri & kanan teks. Wajib tetap **1 baris rapi** di *safe area* 9:16.
  - **Radial scrim & posisi:** *radial gradient scrim* gelap sangat halus tepat di belakang blok teks (memudar ke `0%` di tepi agar siluet karakter/papan latar tetap terasa). Posisikan seimbang di tengah–sedikit bawah agar tidak menabrak elemen atas maupun watermark `FAKTAMA`.
- **Skema `EndingCardConfig`:** `mode`, `teaserHighlight?` (opsional, *backward-compatible*; bila kosong otomatis *fallback* ke 1 baris `teaser`), `teaser?`, `label?`, `nextEpisode?`, `startFrame?`, `endFrame?`, `fadeInFrames?` (default `24`), `fadeOutFrames?` (default `22`). **Jangan** mengunci nama lokasi/teks episode tertentu sebagai nilai default.
- **Animasi stagger deterministik (`useCurrentFrame()`, tanpa CSS transition):**
  1. Scrim + teks hero (`translateY(16px → 0)`, `scale(0.96 → 1)`), lalu baris italic menyusul tipis.
  2. Divider emas melebar dari tengah (`scaleX: 0 → 1`) dan bintang `✦` tengah muncul.
  3. Pill badge / blok bawah masuk terakhir (`translateY(10px → 0)`).
  4. *Shimmer* gradasi & denyut glow sangat halus saat teks tampil penuh, lalu semua elemen memudar mulus bersama selama `fadeOutFrames`.
- **Timing & keamanan watermark:** mulai *fade-in* tepat setelah subtitle terakhir selesai saat *fade-out* ending (`lightingDimOut`) meredup. Boleh perpanjang ekor *fade-out* maksimal **`+45 frame` (1,5 detik)** pada `durationInFrames` episode & shot terakhir **tanpa menggeser audio VO (`audio.vo.startFrame` / `durationFrames`)**. Dirender **di bawah `WatermarkFaktama`** agar logo `FAKTAMA` tetap utuh.

## 6. Shot Diegetic UI Insert
Gunakan `framingPreset: "prop_insert_macro"` untuk menyisipkan informasi langsung di dalam dunia cerita:
- Layar HP (pesan singkat / jam malam / notifikasi) dengan cahaya dingin lembut.
- Papan stasiun / peron (contoh `"JALUR 3"`, `"02:14"`).
- Skala frekuensi radio tua bercahaya amber saat `radio_static` aktif.
- Insert tambahan (`src/sets/Eps02Inserts.tsx`): `fence_post` (`era`, `zoom`, `drawAt`, `litAt`, `handFrame`), `station_clock` (`time`, `dimFrame`), `key_spin`, `phone_news` (`mode: search | list | article | photo`), `ribbon_photo` (`compact`), `ticket_2023`. Teks berita/tiket di dalamnya khusus cerita *Hujan di Dua Tahun*.

## 7. Alur Wajib Sinkronisasi Subtitle
1. Ekstrak timestamp kata dari VO final lewat **`scripts/transcribe_vo.py`** (dijalankan lokal bila tersedia Whisper/ASR).
2. Alirkan file timing ke **`scripts/align_subtitles.py --timings`** untuk memecah naskah menjadi segmen 2–3 kata dan menandai `highlightWords` secara otomatis.
3. Validasi range `[startFrame, endFrame)` terhadap durasi tiap shot lewat `python scripts/validate_scenes.py <scenes.json>`.

