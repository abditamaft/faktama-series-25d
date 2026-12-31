## Standar Visual Terpadu — Level Referensi 3D 11-Pass

### 1. Aturan Keras: NO FLAT CUTAWAY (Satu Pipeline untuk Semua Shot)
- DILARANG merender shot *insert / cutaway* (close-up radio, baterai, stiker, tiang pagar `NR 23`, peron retak/seng, arsip petugas, ponsel, kalender, lapak bekas, kereta, bel peron) sebagai **komponen SVG/2D datar di luar panggung 3D atau di luar pipeline pencahayaan**.
- Semua *insert* wajib berupa **angle kamera close-up/macro di dalam scene/sub-stage yang sama** (atau stage Three.js kecil dengan shader & post-processing pass identik), sehingga pencahayaan, bayangan, bloom, grain, dan depth tetap "menyala" penuh dari detik pertama sampai terakhir.
- Khusus **UI layar** (artikel berita, kalender/jam ponsel) atau **infografis ingatan** (filmstrip, lompatan tahun): letakkan sebagai **objek fisik diegetik** (ponsel sungguhan di atas meja/tangan di dalam ruangan bercahaya dengan *DOF/blur* latar + pantulan kaca + *emissive bloom* layar), BUKAN papan slide di atas gradien polos.

### 2. Wajib Aktif di Global Compositor (11 Teknik — Tidak Hanya di Shot Karakter)
Terjemahkan seluruh 11 teknik ke setiap material yang relevan:
1. **Procedural Noise (`fbm(worldPos)`):** wajib pada kayu peron/meja/tiang, plaster dinding, aspal/batu, seng, kertas arsip, dan cat terkelupas (dilarang *solid flat fill*).
2. **Bump / Normal Mapping:** kedalaman serat kayu, karat baterai/tiang, tekstur seng bergelombang, mortar bata, retakan beton.
3. **Roughness Map:** pembeda tajam antara bidang *matte* (kayu kering, kertas, kain jaket) vs *glossy/wet* (genangan air, seng basah, kaca ponsel, bezel logam radio, bodi baterai AA, rel baja).
4. **Ambient Occlusion (GTAO / Contact AO):** lipatan bayangan lembut di bawah kaki karakter, kaki meja, radio di meja, tepi lubang peron retak, sekrup/seng tambalan, dan sudut dinding-lantai.
5. **Directional Shadow:** satu arah lampu kunci jelas (*key light*) per set dengan bayangan jatuh konsisten di lantai/meja pada semua angle kamera.
6. **Subsurface Scattering (wrap light):** cahaya hangat menembus tirai jendela, kap lampu, payung, dial radio buram, dan lembaran kertas arsip yang terkena cahaya belakang.
7. **Planar Reflection (genangan & permukaan basah):** lantai peron basah 2026 wajib memantulkan bayangan terbalik lampu stasiun, papan `JALUR 3`, dan lampu kereta (bukan elips biru datar).
8. **Fresnel Rim (`pow(1.0 - dot(N,V), 4.0)`):** tepi bercahaya halus pada bahu/rambut karakter, bodi `radio_tua`, ujung tiang pagar, seng tambalan, bel logam, dan siluet kereta.
9. **Distance Fog (`THREE.Fog` / atmospheric haze):** minimal 3 lapis kedalaman; gunung/gedung jauh harus melunak ke warna kabut biru-gelap (malam) atau abu-lembab (siang mendung) — dilarang segitiga gunung polos.
10. **Emissive Bloom (`UnrealBloomPass`, kekuatan moderat ±0.28–0.38):** wajib menyala pada bohlam/lampu gantung, papan neon/lampu sorot `JALUR 3`, dial oranye `radio_tua`, layar ponsel, lampu peron, dan *headlight* kereta.
11. **ACES Tone Mapping (`ACESFilmicToneMapping`):** diterapkan secara global pada output render agar *highlight* lampu dan *shadow* gelap menyatu sinematik.

### 3. Standar Kepadatan Latar (*Set Dressing* 3 Lapis — Anti-Kosong)
Setiap lokasi utama maupun *insert* baru wajib memenuhi kepadatan minimum (kalibrasi referensi warung):
- **Foreground framing (1–3 elemen):** kabel melintang, dedaunan basah, bingkai jendela, pagar tepi, atau ujung payung (sedikit *blur*/gelap untuk kedalaman).
- **Midground hidup (≥ 8–12 mikro-properti kontekstual):** bukan hanya 1 meja + 1 radio atau 1 bangku; tambahkan papan jadwal, kabel listrik, kotak utilitas, poster pudar, botol/gelas, buku bertumpuk, ranting/daun gugur di dek basah, baut/paku berkarat, kerikil ballast di rel, genangan tak beraturan.
- **Background arsitektur berlapis:** tiang listrik, bangunan/perumahan jauh dengan jendela menyala kecil yang mundur oleh kabut (*Distance Fog*) dan partikel debu/kabut tipis yang bergerak.
- Saat episode bertambah, aset panggung **diperkaya (akumulatif)** dari commit sebelumnya, bukan disederhanakan.

### 4. Koherensi Perspektif Kendaraan, Rel & Properti
- Arah gerak dan orientasi kendaraan (kereta, mobil, perahu) **WAJIB sejajar dengan sumbu geometri lintasannya (rel/jalan)**:
  - Gerak menyamping = rel horizontal di latar.
  - Gerak menuju kamera (POV depan) = rel **perspektif 1-titik hilang** menuju kamera (lebar di bawah, menyempit ke horizon).
- DILARANG menggambar *sprite* depan yang di-*scale* membesar di atas rel horizontal.
- Prop mekanis/stasiun (bel peron, jam, lampu, arsip) ditempatkan pada **dudukan fisiknya** (tiang/kanopi/dinding), tidak mengambang menutup subjek utama.

### 5. Verifikasi QA Wajib Sebelum Diserahkan
- Setiap laporan selesai episode wajib menyertakan lembar *still* (`--gl=angle`) berisi minimal:
  1. 2 shot karakter (*wide* & *medium*) — cek *set dressing* 3 lapis, AO, rim, bloom, dan refleksi basah.
  2. 3 shot *insert/cutaway* (mis. properti tangan, tekstur tanah/pagar, UI ponsel/dokumen) — membuktikan **nol fallback SVG datar** dan 11 teknik aktif juga di luar shot karakter.
  3. 1 shot kendaraan/lintasan (bila ada) — cek sumbu perspektif rel/jalan.
- Dilarang menambah beban berlebihan pada GPU kecil (target lokal RTX 3050 4 GB VRAM, `--concurrency=2`): gunakan *procedural texture* kanvas ter-cache (`useMemo`), bukan file tekstur 4K berat atau *shadow map* > 2048px.

---

## Implementasi di Repo

| Kebutuhan | Berkas / cara pakai |
|---|---|
| Aktifkan pipeline | `"lookdev": "unified3d"` di `scenes.json` (**wajib untuk episode baru**) |
| Bloom 0.32, ACES, grain, DOF latar, clamp firefly | `src/engine/PostFx.tsx` (DOF: `setOptions.dof` = radius blur px) |
| Noise `fbm(worldPos)` semua material padat | `src/engine/worldNoise.ts` (otomatis di compositor) |
| GTAO setengah resolusi (depth prepass hormati alpha) | `PostFx.tsx` (`ao`, default 0.85); contact AO tetap dipakai di kaki benda |
| Bloom terkendali | Bloom memakai warna penuh piksel di atas ambang: beri HDR hanya pada elemen kecil (bohlam, garis tepi layar, headlight), jangan pada huruf/bidang besar |
| Papan `JALUR 3` menyala | `SignLamp` di `dressing.tsx` (`backlit={0}` untuk angle makro) |
| Ukur beban GPU lokal | `scripts/bench_render.ps1` |
| Insert 3D | `setOptions.stage: "3d"` + `insertType` → `src/sets/lookdev/stages.tsx` |
| Tekstur fbm/bump/roughness | `src/sets/lookdev/textures.ts` |
| Prop 3D (radio, tangan, ponsel, baterai, bel, hujan) | `src/sets/lookdev/props.tsx` |
| Set dressing 3 lapis | `setOptions.dressing: "rich"` → `src/sets/lookdev/dressing.tsx` |
| Penjaga otomatis | `validate_scenes.py` menolak insert tanpa `stage: "3d"` pada episode `unified3d` |

Eps 1–2 tidak memakai flag ini, sehingga tampilannya tidak berubah. `diegetic_insert` 2D lama (`Eps02Inserts.tsx` dan insert klasik) hanya untuk kompatibilitas Eps 1–2 dan **tidak boleh dipakai** di episode baru.
