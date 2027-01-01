# Pro Baby Eyes

**Pro Baby Eyes** is a mobile-friendly camera app that helps parents approximate how their baby may see the world from birth to 12 months, capture those simulated views, and share them with loved ones.

The emotional hook is simple: parents often wonder _“what does my baby see right now?”_ This app turns that curiosity into a warm, educational, shareable camera experience.

> This is an approximate developmental-vision simulation, not a medical or diagnostic tool.

## What we are building

A parent opens the app, starts the camera, chooses the baby’s age, and sees a live baby-vision approximation. They can capture the filtered image and share it with family.

The simulation is based on the main developmental axes from the research report:

- **Acuity / spatial detail** — newborns see very low detail; acuity improves steeply over the first year.
- **Contrast sensitivity** — the biggest immaturity early on; newborns need much stronger contrast than adults.
- **Color vision** — weak at birth, red/green signals develop over the first months, and color is much stronger by ~3–6 months.
- **Depth / distance perception** — stereopsis is absent at birth and appears around ~3–5 months.
- **Newborn sweet spot** — faces around parent-feeding distance (~30 cm) are far more recognizable than farther faces.

The MVP should make these ideas understandable in seconds, not bury parents in science.

## Product principles

1. **Magic first, science underneath** — the first reaction should be “oh wow,” then “that makes sense.”
2. **Honest approximation** — never imply we can know exactly what a specific baby sees.
3. **Privacy by default** — process locally; do not upload baby/family images in the MVP.
4. **Fast sharing** — capture and share in under 30 seconds.
5. **Warm tone** — educational, reassuring, and beautiful; not clinical or anxiety-inducing.

## Current MVP stack decision

For the overnight MVP, use **TypeScript + Vite as a mobile-first web/PWA prototype**.

Why:

- Fastest path to a working camera demo.
- Runs on phones via browser with no app-store loop.
- HTML5 `getUserMedia` gives live camera access.
- CSS/canvas filters are enough for a first emotional prototype.
- The same age-mapping model can later feed WebGL shaders or a React Native/Expo app.

Native mobile can come later if camera performance, distribution, or app polish demands it.

## Implemented MVP shell

This repo currently includes a first web prototype:

- Live device camera preview
- Age slider from 0–12 months
- Presets for 0, 3, 6, and 12 months
- CSS-filter simulation for blur, contrast, grayscale, and saturation
- Age-specific educational copy
- Capture to canvas
- Native share sheet when supported, download fallback otherwise

Run locally:

```bash
npm install
npm run dev
```

The dev server is configured with Vite basic SSL and binds to `0.0.0.0:5173`, so phone testing can use the machine LAN IP over HTTPS. The browser may show a self-signed certificate warning.


## Current prototype status

A first running mobile-first browser prototype is implemented.

Additional implemented polish beyond the initial shell:

- Extracted `src/visionModel.ts` so the infant-vision parameters are separated from UI code.
- Explicit camera state handling for startup, errors, running, and captured states.
- Baby view vs. adult comparison toggle.
- Polished capture overlay with app name, selected age, active view mode, and disclaimer.
- PWA manifest and SVG icon.
- Morning handoff in `docs/morning-handoff.md`.

Useful docs:

- `docs/product-requirements.md` — Phase 1 product requirements.
- `docs/technical-spec.md` — Phase 2 technical task specification.
- `docs/implementation-plan.md` — staged implementation direction.
- `docs/research-notes.md` — initial public research notes.

## Current simulation model

The original MVP used simple CSS-filter anchor points from the report and linearly interpolated between them. The current prototype now uses a richer live canvas renderer: the camera video is hidden, each frame is rendered into a canvas, and an age-dependent infant vision profile controls blur/detail mixing, contrast compression, spatial-detail suppression, color-channel maturation, newborn veiling light, peripheral falloff, subtle noise, and a manual newborn distance/sweet-spot mode.

The current “Sweet Spot” model uses cited acuity anchors in cycles/degree and separate red/green vs. blue/yellow color maturation curves. Source notes and saved papers live in `papers/`; implementation planning lives in `docs/scientific-filter-implementation-plan.md`.

The old CSS anchors remain in `src/visionModel.ts` as a fallback/documentation reference.

| Age | Research-inspired interpretation | MVP filter |
|---|---|---|
| 0 months | Very poor acuity, weak contrast sensitivity, minimal color | `blur(4px) contrast(0.3) grayscale(0.7) saturate(0.2)` |
| 3 months | Better acuity/tracking, developing trichromatic color | `blur(2px) contrast(0.6) grayscale(0.2) saturate(0.7)` |
| 6 months | Near-adult low-frequency contrast, much stronger color | `blur(1px) contrast(0.8) grayscale(0) saturate(0.9)` |
| 12 months | Mostly functional, still not fully adult-like | `blur(0px) contrast(1.0) grayscale(0) saturate(1.0)` |

This is intentionally heuristic. It is a meaningful step beyond CSS filters, but still not clinical calibration. The next version should move the same model into WebGL/WebGPU shaders for smoother high-resolution preview, real spatial-frequency filtering, and better mobile performance.

## Development phases

### Version A — MVP web app

Goal: prove the parent-facing “aha” moment.

Implementation:

- HTML5 video camera
- Age slider
- CSS filters
- Canvas capture
- Native share/download
- Short educational facts

This is what the repo starts with.

### Version B — Better web/PWA prototype

Goal: make the simulation more believable while staying web-based.

Add:

- WebGL or canvas pipeline instead of only CSS filters
- Better age curves for acuity, contrast sensitivity, and color
- Before/after toggle
- Share-card layouts with captions
- Optional birth-date input
- PWA install metadata
- Lightweight analytics only if privacy-safe

### Version C — Production-quality visual model

Goal: visually closer to a modulation-transfer-function / contrast-sensitivity model at real-time speed.

Approach:

- Separable Gaussian blur for spatial acuity loss
- Blur/original mixing to approximate band-pass contrast sensitivity
- Age-dependent color matrix approximating cone gain development
- Face-size heuristic for the newborn 30 cm vs. 60 cm sweet-spot effect
- WebGL/WebGPU on web, or Metal/Vulkan/native shaders if mobile-native

Potential production formula:

```text
I_infant = colorMatrix(age) * mix(blur(I_original, sigma(age)), I_original, adultLikeness(age))
```

Distance refinement:

```text
A_eff(age, faceSize) = A(age) * faceSize / referenceFaceSizeAt30cm
```

Smaller faces imply greater distance, therefore more blur and weaker recognizability for early ages.

## Privacy and safety

Because this app deals with baby and family photos:

- MVP image processing stays local.
- No uploads by default.
- No account required for the first prototype.
- No face recognition identity features.
- No medical claims.
- Every share card should include conservative wording like “approximate simulation.”

## Scientific / clinical caution

The underlying infant-vision research is real, but a consumer camera app cannot reproduce a baby’s subjective visual experience exactly. The app should say:

- “approximately”
- “may see”
- “inspired by infant vision research”
- “not a diagnostic tool”

Before public launch, we should validate copy and parameter choices with pediatric ophthalmology/optometry expertise.

## Near-term roadmap

1. Polish the web MVP UI and test it on iPhone/Android browsers.
2. Add PWA manifest and icons.
3. Add side-by-side adult vs. baby comparison.
4. Move filtering from CSS to WebGL/canvas for better capture consistency.
5. Add a research-backed `visionModel.ts` with named age curves and citations.
6. Add newborn sweet-spot mode using optional face detection / face-size heuristics.
7. Decide whether to continue as PWA or move to Expo/React Native.

## Brand/name ideas

Current working name: **Pro Baby Eyes**.

Possible softer alternatives:

- Through Baby Eyes
- BabyView
- Little Eyes
- Tiny World
- First Sight

## Disclaimer

Pro Baby Eyes is intended for education, empathy, and family memory-making. It should not be used to assess, diagnose, or monitor a child’s vision. Parents with concerns about a baby’s eyes or visual development should speak with a pediatrician, ophthalmologist, or optometrist.
