# Filter Upgrade Tasks

Goal: move Pro Baby Eyes from a rudimentary CSS-filter demo toward a more believable infant-vision simulation while keeping the prototype local, fast, and honest about uncertainty.

## Task 1 — Replace CSS preview with processed canvas

Status: done.

- Hide the raw camera video.
- Add a visible preview canvas.
- Render camera frames manually so the simulation is not limited to browser CSS filters.
- Capture/share from the processed canvas.

Verification: `npm run build` passes.

## Task 2 — Add age-dependent infant vision profile

Status: done.

Parameters now modeled separately:

- acuity / spatial detail
- blur radius
- original-detail survival
- contrast maturity
- overall saturation
- red/green channel maturity
- blue/yellow channel maturity
- newborn veiling light
- peripheral falloff
- subtle newborn noise

Verification: `npm run build` passes.

## Task 3 — Implement richer per-frame rendering

Status: done.

Pipeline:

1. Draw camera frame into an offscreen source canvas.
2. Draw a blurred copy into a second offscreen canvas.
3. Blend original + blurred data according to the age profile.
4. Apply per-pixel contrast compression and color-channel maturation.
5. Add newborn haze/light sensitivity and peripheral degradation.
6. Render the result into the visible preview canvas.

Verification: `npm run build` passes.

## Task 4 — Tune realism with real-device testing

Status: partially superseded by the evidence-backed Sweet Spot implementation; still needs Ray/mobile-device review.

Needs Ray/mobile-device review:

- Check whether 0m feels too washed out or too extreme.
- Check whether 3m and 6m are visibly distinct enough.
- Check whether mobile preview frame rate is acceptable.
- Decide if the simulation should be more emotional/dramatic or more conservative/scientific.

## Task 4.5 — Evidence-backed Sweet Spot implementation

Status: done.

- Added `docs/scientific-filter-implementation-plan.md`.
- Saved papers/source notes under `papers/`.
- Replaced pure heuristic acuity with cycles-per-degree anchors from saved sources.
- Added explicit acuity-to-blur mapping.
- Added separate red/green and blue/yellow color development curves.
- Added manual distance mode for the newborn close-face sweet spot: near / room / far.
- Added citations into model notes and app UI copy.

Verification: `npm run build` passes.

## Task 5 — Move renderer to WebGL

Status: planned.

Why:

- CPU canvas processing is fine for a prototype but not ideal for high-resolution live mobile preview.
- The same profile can drive fragment shaders for blur, color matrix, contrast, and overlays.

## Task 6 — Add newborn sweet-spot / distance heuristic

Status: planned.

Options:

- Simple manual “close / room / far” distance toggle.
- Optional browser FaceDetector-based face-size heuristic where supported.
- Keep identity-free; no recognition, no uploads.

## Task 7 — Calibrate with better research inputs

Status: planned.

- Replace heuristic curves with documented age anchors.
- Keep product copy conservative.
- If this becomes public-facing, review parameter choices with pediatric ophthalmology/optometry expertise.
