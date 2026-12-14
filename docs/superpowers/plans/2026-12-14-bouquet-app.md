# Bouquet App Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

> **Note:** after the first look the visuals were rebuilt in 3D (Three.js, starry night). Tasks 2–4 below describe the original SVG version; see the spec for the current decisions.

**Goal:** Installable ambient PWA to compose, wrap, card and share bouquets via link.
**Architecture:** Static Vite + TS app. Pure state module (types, encode/decode) under test; SVG renderers for flowers/wraps; screen controller in `app.ts`; ambient canvas + Web Audio.
**Tech Stack:** Vite, TypeScript, Vitest, SVG, Web Audio, localStorage.
**Spec:** docs/superpowers/specs/2026-12-14-bouquet-app-design.md

## Global Constraints
- No backend, no accounts. All art original SVG.
- Mobile-first, max content width 480px, touch drag must work.
- Bouquet max 24 stems; card max 280 chars.

## Review Focus
- Corrupt/truncated `#b=` link → show friendly "this bouquet wilted" message, not crash.
- Unknown flower/wrap ids in a link (future versions) → skipped/defaulted.
- Emoji / non-ASCII in card → survives encode/decode round-trip.
- Adding beyond 24 stems → refused gently.
- Audio must not start before a user gesture (iOS).

---

### Task 1: Scaffold + state module
**Files:** package.json, tsconfig.json, vite.config.ts, index.html, src/state.ts, tests/state.test.ts
**Produces:** `type Stem={f:string,x:number,y:number,r:number,s:number}`, `type Bouquet={v:1,stems:Stem[],wrap:string,ribbon:string,note:string,font:number,to:string,from:string}`, `emptyBouquet()`, `addStem(b,f):Bouquet|null` (null at 24), `encode(b):string` (base64url UTF-8 JSON), `decode(s):Bouquet|null` (validates, clamps, drops unknown ids).
- [ ] Tests: round-trip incl. emoji; decode("garbage")===null; unknown flower dropped; 25th addStem → null; note truncated to 280.
- [ ] Implement, run `npx vitest run`, commit.

### Task 2: Art — flowers & wraps
**Files:** src/flowers.ts, src/wraps.ts
**Produces:** `FLOWERS: {id,name,draw():string}[]` (12), `WRAPS`, `RIBBONS`, `wrapBack(id)/wrapFront(id)/ribbonSvg(c)` returning SVG markup.

### Task 3: Ambient + sound + garden
**Files:** src/ambient.ts (`startPetals(canvas)`), src/sound.ts (`chime()`, `toggleMusic()`; lazy AudioContext on gesture), src/garden.ts (`saveToGarden`, `listGarden`, `removeFromGarden`) + tests/garden.test.ts.

### Task 4: Screens & flow
**Files:** src/app.ts, src/main.ts, src/style.css
Screens: Home → Pick/Arrange (shelf + draggable stage) → Wrap → Card → Share (copy/Web Share) ; Garden; Recipient view when `#b=` present (unwrap animation, card flip). Verify with Playwright screenshot at phone size.

### Task 5: PWA + deploy
**Files:** public/manifest.webmanifest, public/icon.svg, public/sw.js, .github/workflows/pages.yml. `npm run build` passes.
