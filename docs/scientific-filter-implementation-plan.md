# Scientific Filter Implementation Plan

Ray asked for a staged implementation based on the previously described three-level roadmap: MVP, Sweet Spot, and Perfect Scientific Calculation.

## Task 1 — Read the provided report / recover specification

Status: completed with blocker.

Findings:

- The repo contains MVP docs and current heuristic notes, but not the referenced full report with the explicit “MVP / Sweet Spot / Perfect Scientific Calculation” sections.
- `docs/research-notes.md` says the original Perplexity report could not be fetched and only two public references were used for MVP seeding.
- Therefore the exact report-provided formulas are not available locally.

Decision:

- Do not pretend we have the missing report.
- Use the three-stage structure Ray described.
- Research and save sources before implementing formulas beyond the MVP.

## Task 2 — Implementation plan

### Stage A — MVP baseline

Already implemented and now superseded:

- Live camera.
- 0–12 month slider.
- CSS/canvas heuristic blur, contrast, grayscale, saturation.
- Adult comparison and capture/share.

### Stage B — The Sweet Spot

Goal: close most of the perceptual gap versus apps like BabySee without overbuilding a clinical simulator.

Implement:

1. Evidence-backed age anchors for grating acuity in cycles/degree.
2. A visual acuity to Gaussian blur mapping that is explicit and documented.
3. Contrast sensitivity as a spatial-frequency problem, not only a global contrast slider:
   - preserve low spatial frequencies more than fine detail,
   - strongly suppress high-frequency detail for newborn/early months,
   - increase detail survival month by month.
4. Color development based on separate opponent channels:
   - red/green mechanism develops first,
   - blue/yellow follows around 4–8 weeks later,
   - color becomes much more useful by ~6 months.
5. A newborn close-face sweet spot approximation:
   - manual `Near / Room / Far` distance control first,
   - no identity recognition,
   - later optional face-size heuristic.
6. In-app citation panel or citation text in the model notes.

### Stage C — Perfect Scientific Calculation

Goal: future production/science track, not something we should fake in a quick iteration.

Needed before claiming this:

1. Full research report or a new literature review with exact parameter extraction.
2. Display-geometry calibration:
   - camera FOV,
   - screen pixel density,
   - viewing distance,
   - cycles/degree ↔ pixels conversion.
3. Shader implementation of a contrast sensitivity function / modulation transfer model.
4. Color-space correct processing:
   - linear RGB or LMS/OKLab-like transforms,
   - age-dependent cone/opponent-channel thresholds.
5. Optional face/distance estimation.
6. Expert review by pediatric ophthalmology/optometry before public scientific claims.

## Task 3 — Implementation

Current implementation target: Stage B Sweet Spot.

Planned concrete subtasks:

- B01: save source papers/notes into `papers/`.
- B02: replace heuristic acuity with cited cycles/degree anchors.
- B03: implement explicit acuity-to-blur model.
- B04: implement manual distance/sweet-spot control.
- B05: expose model/citation information in app copy.
- B06: verify with `npm run build`.

## Sources selected so far

Saved under `papers/`:

- Leat, Yadav & Irving — visual acuity and contrast sensitivity development review.
- Banks & Salapatek — 1/2/3 month CSF cutoff anchors.
- Skelton, Maule & Franklin — infant color perception development.
- Boston Children’s BabySee overview — competitive benchmark/product behavior.

## Important scientific caveat

This remains an educational simulation. The app should say “research-informed approximation,” not “scientifically exact baby vision,” until the full Stage C calibration exists.
