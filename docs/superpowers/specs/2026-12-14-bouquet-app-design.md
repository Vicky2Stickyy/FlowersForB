# FlowersForB — Bouquet Maker Design

## Intent
A calm, ambient mobile app for composing custom bouquets — pick flowers, arrange,
wrap, add a handwritten-style card — and send it to someone (B) as a link that
opens into a special unwrapping moment. A gift-maker, not a shop.

## Goals
- Feels dreamy and 3D: starry night sky with live shooting stars, milky way, fireflies, mist and
  hills for depth; serif + handwritten type; soft sound (mutable).
- The bouquet is real 3D: spin it around freely to look at every flower.
- Flow: Pick flowers → Arrange → Wrap (paper + ribbon) → Card → Share link.
- Recipient opens link: bouquet unwraps, petals drift, card flips open. No install needed.
- Garden: saved bouquets on device.

## Non-goals / anti-goals
- No accounts, server, payments, or store-like UI.
- Not a recreation of any existing game/app; all art original (SVG drawn in code).
- Anti-goal: anything that feels busy, salesy, or janky on a phone.

## Approaches
1. **Installable web app (PWA), static, bouquet encoded in URL** — picked. Works on iOS/Android, links open anywhere, no backend, free hosting (e.g. GitHub Pages).
2. Native (React Native/Expo) — app-store friction; recipients would need the app or a separate web viewer.
3. Web app + backend storage — short links, but adds a server to run for no real gain.

## Decisions (builder's calls)
- Revised after first look: the user wanted 3D + a starry night instead of flat SVG.
- Vite + vanilla TypeScript + Three.js. Flowers built procedurally from curved petal meshes,
  merged per type. OrbitControls for rotating, UnrealBloom for glow. HTML UI floats over the canvas.
- Stem state is 3D placement: azimuth, lean, height nudge, scale.
- State serialized to compact JSON → base64url in URL hash (`#b=...`).
- Garden in localStorage. Sound synthesized with Web Audio (no audio assets).
- ~12 flower types, ~6 wraps, ribbon colours, 3 handwriting fonts (Google Fonts with fallbacks).
- Unit tests (Vitest) for encode/decode and state logic.
