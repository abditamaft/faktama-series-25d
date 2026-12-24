# Faktama Series 2.5D

Reusable 2.5D Die-Cut Chibi vertical animation engine (`1080×1920 @ 30fps`, Remotion + Three.js / React Three Fiber) designed to run smoothly on an **RTX 3050 4GB** GPU.

> **Phase 1 Status:** Silent visual engine skeleton + 10-second (`300` frame) validation demo (*Hujan di Dua Tahun*). Audio / VO / SFX will be integrated in Phase 2.

## Quick Commands

```bash
npm install
npm run typecheck
npm run studio
```

*(Note: `npm run render` renders `FaktamaDemo` to `out/demo.mp4` using `--gl=angle --concurrency=2`.)*

## Key Documentation

- Canonical art style, motion, lighting, and Phase 2 audio rules: [`reference/STYLE_BIBLE.md`](reference/STYLE_BIBLE.md)
- Character modularity & registry: `src/characters/`
- Engine components (`ToonWorld`, `CutoutCharacter25D`, `ReflectiveFloor`, `CameraRig`, `AtmosphereFX`, `DualFontSubtitle`, `WatermarkFaktama`): `src/engine/`
- Reusable sets (`GoldenFieldSet`, `MidnightVoidSet`): `src/sets/`
- 10-second validation demo data (3 shots, persistent hook card, cracked-glass timing): `src/data/demo_scenes.json`
- Watermark: `SUGOINIME` (`src/engine/WatermarkFaktama.tsx`)
- Episode template for future episodes: `episodes/_template/`
