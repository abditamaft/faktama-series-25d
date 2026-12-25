# 02 — Kamera, POV & Variasi Framing

Semua shot di `scenes.json` **wajib** memakai variasi sudut, komposisi, dan pergerakan deterministik (`CameraRig.tsx`).

## 1. Ritme Cut & Larangan Komposisi Monoton
- **Ritme cut target:** `2.5–4.0 detik` (`75–120 frame` @ 30fps). Hindari satu shot statis panjang > 5 detik kecuali klimaks emosional terencana.
- **Dilarang menaruh karakter selalu di tengah!** Silangkan `off_center_left`, `off_center_right`, `ots_left`/`ots_right`, `back_view`, `frame_in_frame`, dan `prop_insert_macro`.
- **Foreground bokeh occlusion (`otsBlur: true`):** gunakan `otsBlurSide: "left" | "right" | "both"` hanya untuk membingkai bahu/objek depan yang kabur; subjek utama wajib tetap 100% tajam.

## 2. 16 Preset POV & Framing Wajib (`camera.framingPreset`)

| Preset | Kaki / Skala | Komposisi & Gerak | Kapan Dipakai |
|---|---|---|---|
| `hero_waist_up` *(alias: `thigh_up_opening`)* | Luar frame | Batas bawah paha atas–pinggang, ruang atas lega untuk `HookTitleCard`. | Pembuka *hook*, dialog dekat. |
| `slow_push_in_crop` | Luar frame | Dolly push-in `6%–12%` dari paha/lutut ke dada/pinggang. | Pembuka dramatis 2–4 detik. |
| `close_up_chest` | Luar frame | Batas dada ke atas, fokus mata & ekspresi. | Klimaks emosi, air mata, pengakuan. |
| `full_body_establish` | Terlihat penuh | Shot lebar menampilkan kaki, lantai reflektif, & arsitektur set. | Pengenalan lokasi & kaca retak. |
| `back_view` | Menyesuaikan | Punggung karakter (`facing: "back"`) menghadap ruang/jendela/rel. | Kesendirian, menatap kota/kenangan. |
| `ots_left` | Luar frame | Bahu/siluet depan di sisi kiri kabur (`otsBlur`), lawan bicara tajam di kanan. | Dialog dua tokoh, intimasi. |
| `ots_right` | Luar frame | Kebalikan `ots_left` (siluet depan kabur di kanan). | *Shot-reverse-shot* dialog. |
| `frame_in_frame` | Menyesuaikan | Subjek dibingkai kusen pintu, jendela, atau rak minimarket. | Introspeksi, rasa terkurung. |
| `prop_insert_macro` | Tanpa tubuh | Kamera dekat menyorot objek kunci (radio tua, HP, cangkir, papan jalur). | *Diegetic UI insert*, petunjuk naskah. |
| `mirror_reflection` | Terlihat pantulan | Menyorot lantai basah / kaca gelap reflektif dengan siluet terbalik. | Konflik batin, dualitas waktu. |
| `split_screen_era` | Ganda (kiri vs kanan) | Memakai `shot.splitScreen` membelah era hangat `2023` vs hujan gelap `2026`. | Kontras kenangan & realitas. |
| `dutch_empty` | Luar/penuh | Kemiringan kamera ~`-4.8°` + ruang kosong dominan. | Kegelisahan, disorientasi, kehampaan. |
| `low_angle_power` | Menyesuaikan | Kamera rendah mendongak, `fov` agak lebar (`40–42`). | Tekanan emosi, gedung/pintu menjulang. |
| `off_center_left` | Menyesuaikan | Subjek di sepertiga kiri frame, ruang negatif kanan terisi latar. | *Rule of thirds*, arah pandang ke kanan. |
| `off_center_right` | Menyesuaikan | Subjek di sepertiga kanan frame, ruang negatif kiri terisi latar. | *Rule of thirds*, arah pandang ke kiri. |
| `high_angle_top` | Penuh / atas | Sudut tinggi menunduk menyorot ruangan sempit & genangan lantai. | Terasing, kecil di tengah ruang kota. |

## 3. Split-Screen Era (`shot.splitScreen`)
- Gunakan `orientation: "vertical"` (default) dengan `splitRatio` (`0.5`), `dividerWidthPx` (`4`), dan `dividerColor` (mis. `#f8cf4e` atau `#d8efff`).
- Tiap sisi (`left` / `right`) memiliki `mood`, `setId`, `characters`, `npcs`, `camera`, `atmosphere`, `setOptions`, dan `label` opsional (mis. `"2023"` vs `"2026"`).
- Resolusi WebGL tiap sisi dibelah proporsional sehingga total piksel tetap setara 1 frame `1080×1920` (aman untuk RTX 3050 4GB).

