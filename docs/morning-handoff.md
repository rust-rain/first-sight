# Morning Handoff — Pro Baby Eyes MVP

## Current status

A first running browser prototype exists. It is intentionally a lightweight mobile-first web/PWA MVP, not a native app yet.

Implemented:

- Product requirements spec: `docs/product-requirements.md`
- Technical task spec: `docs/technical-spec.md`
- Live camera preview through browser camera APIs
- 0–12 month age slider
- Quick presets for 0, 3, 6, and 12 months
- Extracted infant-vision model in `src/visionModel.ts`
- Baby view vs. adult comparison toggle
- Age-specific developmental explanation cards
- Canvas capture with polished share-card overlay
- Native file share when supported, download fallback otherwise
- PWA manifest and SVG app icon
- Local-only MVP privacy posture

## How to run

```bash
cd ~/Desktop/code/pro-baby-eyes
npm install
npm run dev
```

Open the local URL printed by Vite.

Important camera caveat:

- Desktop browser on `localhost` should work.
- Phone browser over LAN should use the HTTPS Vite dev URL and accept the local self-signed certificate warning.
- If that still fails, the next best step is a trusted local tunnel.

## Verification performed

The app has been built repeatedly after each implementation task:

```bash
npm run build
```

Latest build status: passing.

## Commit trail

Recent useful commits:

- `f615cd8 docs: define MVP product requirements`
- `c8f2e2b docs: add technical execution spec`
- `b519cba ref: isolate infant vision model`
- `fe7ebf3 app: harden camera state handling`
- `a281f34 app: add adult comparison toggle`
- `b383da6 app: polish captured share cards`
- `b1bbcea app: add PWA metadata and icon`

## Known limitations

- The visual model is still CSS/canvas-filter based and heuristic.
- Capture is still a single still image, not video.
- No WebGL shader pipeline yet.
- No face-size/distance heuristic yet.
- No automated browser tests yet.
- Phone camera testing over LAN likely needs HTTPS.
- The app has no backend by design.

## Recommended next tasks

1. Test on Ray’s phone through HTTPS.
2. Try the HTTPS Vite dev URL on Ray’s phone and note browser-specific camera issues.
3. Add a WebGL/canvas pipeline spike to replace CSS-only live filtering.
4. Add face-size heuristic for newborn sweet-spot mode.
5. Add before/after split slider for stronger demo value.
6. Create a softer brand direction and app icon set.

## Product note

The core emotional loop is now present:

1. Start camera.
2. Select baby age.
3. Compare baby/adult view.
4. Capture a labeled keepsake.
5. Share/download it.

That is enough to test whether the idea produces the intended parent “aha” moment.
