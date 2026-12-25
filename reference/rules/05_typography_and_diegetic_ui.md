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

## 4. `HookTitleCard`
- Posisi sepertiga atas aman (`top: 10.6%`, lift `-24px` single / `-56px` dual-block), tetap memakai `columnGap: "0.28em"`.
- Bila dipasang di level `EpisodeData.hookTitle`, kartu **bertahan melintasi *hard-cut*** dan baris kontras kedua muncul **tepat di `subRevealFrame`** tanpa delay fade.

## 5. Shot Diegetic UI Insert
Gunakan `framingPreset: "prop_insert_macro"` untuk menyisipkan informasi langsung di dalam dunia cerita:
- Layar HP (pesan singkat / jam malam / notifikasi) dengan cahaya dingin lembut.
- Papan stasiun / peron (contoh `"JALUR 3"`, `"02:14"`).
- Skala frekuensi radio tua bercahaya amber saat `radio_static` aktif.

## 6. Alur Wajib Sinkronisasi Subtitle
1. Ekstrak timestamp kata dari VO final lewat **`scripts/transcribe_vo.py`** (dijalankan lokal bila tersedia Whisper/ASR).
2. Alirkan file timing ke **`scripts/align_subtitles.py --timings`** untuk memecah naskah menjadi segmen 2–3 kata dan menandai `highlightWords` secara otomatis.
3. Validasi range `[startFrame, endFrame)` terhadap durasi tiap shot lewat `python scripts/validate_scenes.py <scenes.json>`.

