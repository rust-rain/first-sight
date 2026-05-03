# Implementation Plan

This plan translates the infant-vision research report into concrete software stages.

## Chosen first stack

Use TypeScript + Vite for the first MVP.

Reasoning:

- It is the fastest way to get a shareable mobile camera prototype.
- Browser camera APIs are enough for a first demo.
- CSS/canvas filters validate the user experience before we invest in shaders.
- The model functions can later be reused in WebGL, Expo, or native mobile.

## Version A: CSS-filter MVP

Status: started.

Core pieces:

- `index.html` — mobile-first app shell
- `src/main.ts` — camera access, age slider, filter interpolation, capture/share
- `src/styles.css` — warm responsive UI

Filter anchors:

```ts
[
  { month: 0, blur: 4, contrast: 0.3, gray: 0.7, saturation: 0.2, alpha: 0.9 },
  { month: 3, blur: 2, contrast: 0.6, gray: 0.2, saturation: 0.7, alpha: 0.7 },
  { month: 6, blur: 1, contrast: 0.8, gray: 0.0, saturation: 0.9, alpha: 0.4 },
  { month: 12, blur: 0, contrast: 1.0, gray: 0.0, saturation: 1.0, alpha: 0.0 },
]
```

## Version B: model extraction and improved capture

Next engineering tasks:

1. Move filter math into `src/visionModel.ts`.
2. Add unit tests for interpolation.
3. Add a side-by-side compare mode.
4. Improve capture quality and watermark/share-card rendering.
5. Add PWA manifest and app icons.

## Version C: shader model

Production visual direction:

1. Compute age-dependent acuity/CSF parameters on CPU.
2. Use separable Gaussian blur in two passes.
3. Mix blurred and original frame using age-dependent alpha.
4. Apply precomputed age-dependent color matrix.
5. Optionally detect face size for newborn sweet-spot distance simulation.

Formula:

```text
sigma(age) = sigmaMax * (1 - acuity(age))^gamma
infantFrame = colorMatrix(age) * mix(blurredFrame, originalFrame, 1 - alpha(age))
```

## Open engineering questions

- Is CSS-filter capture consistent enough on iOS Safari?
- Does `navigator.share` with files work on Ray’s target devices?
- Should face-size heuristic be included in the MVP or kept for v2?
- Should the app default to selfie camera for parent faces or rear camera for “baby’s view” scenes?
- How much scientific copy should appear in the capture/share card?
