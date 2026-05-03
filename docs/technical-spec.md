# Technical Specification — Pro Baby Eyes MVP

## Exact stack

- Runtime/build: Node.js + Vite
- Language: TypeScript in strict mode
- UI: vanilla HTML/CSS/TypeScript for fastest MVP iteration
- Camera: browser `navigator.mediaDevices.getUserMedia`
- Image processing v1: CSS filters for live preview, canvas 2D filter for capture
- Sharing: Web Share API with file support, anchor download fallback
- Testing gate: `npm run build` after each implementation task

## Constraints

- No backend in v1.
- No account system.
- No cloud uploads.
- No Redux or heavy frontend framework until the UX proves itself.
- No medical/diagnostic claims.
- Keep the infant-vision model isolated enough to replace CSS filters with WebGL later.
- Camera code must fail gracefully on unsupported browsers or denied permissions.

## Technical tasks

### T01 — Phase 1 product requirements document

User stories: all.

Implementation:

- Create `docs/product-requirements.md`.
- Capture What/Why, user stories, product AC, and v1 constraints.

Technical AC:

- File exists.
- Each user story has acceptance criteria.
- Build still passes after commit.

Status: complete.

### T02 — Phase 2 technical specification document

User stories: all.

Implementation:

- Create `docs/technical-spec.md`.
- Define stack, constraints, discrete tasks, and technical acceptance criteria.

Technical AC:

- File exists.
- Each remaining task has concrete verification steps.
- Build still passes after commit.

### T03 — Extract infant vision model into dedicated module

User stories: US-02, US-03, US-04.

Implementation:

- Create `src/visionModel.ts`.
- Move filter anchor points, interpolation, stages, and formatting into named exported functions.
- Keep model data documented with conservative comments.
- Update `src/main.ts` to use the module.

Technical AC:

- `npm run build` passes.
- `main.ts` no longer owns raw model constants.
- Age 0 returns the strongest blur/lowest contrast/desaturation.
- Age 12 returns adult-like CSS filter values.

### T04 — Add app state and resilient camera errors

User stories: US-01, US-05, US-06.

Implementation:

- Add lightweight app-state handling for idle, camera starting, camera running, error, captured.
- Prevent double camera-start clicks.
- Show a visible error message when camera access fails.
- Reset latest capture when age changes or camera restarts.

Technical AC:

- `npm run build` passes.
- Start button disables while camera is starting.
- Capture button is disabled until camera is running.
- Share button is disabled until capture succeeds.
- Permission failure displays human-readable copy.

### T05 — Add adult/baby comparison toggle

User stories: US-03.

Implementation:

- Add a toggle for “Baby view” vs. “Adult view.”
- Adult view removes the filter without changing selected age.
- Baby view restores the age-based filter.
- Copy makes clear that adult view is comparison only.

Technical AC:

- `npm run build` passes.
- Toggle changes live preview filter immediately.
- Capture uses whichever view is currently active.
- Age educational fact remains visible in both modes.

### T06 — Improve share card rendering

User stories: US-05, US-06, US-07.

Implementation:

- Render a more polished bottom label on captured images.
- Include selected age, current view mode, app name, and short disclaimer.
- Add a soft gradient behind the label for readability.

Technical AC:

- `npm run build` passes.
- Captured canvas includes readable overlay text.
- Download/share filename includes age and view mode.

### T07 — Add PWA metadata

User stories: US-01, US-07.

Implementation:

- Add `public/manifest.webmanifest`.
- Add simple generated SVG icon assets.
- Link manifest and icons from `index.html`.
- Add theme and description metadata.

Technical AC:

- `npm run build` passes.
- Manifest is copied to `dist`.
- App has name, short name, display mode, theme color, and icons.

### T08 — Add README running/testing/handoff polish

User stories: all.

Implementation:

- Update README with current status, run instructions, browser camera constraints, and roadmap.
- Add morning handoff notes in `docs/morning-handoff.md`.

Technical AC:

- `npm run build` passes.
- README accurately describes implemented features.
- Handoff includes commits, how to run, known limitations, and next best tasks.

### T09 — Run prototype server for morning review

User stories: all.

Implementation:

- Start Vite dev server bound to `0.0.0.0`.
- Keep it running in the background for Ray to open in a browser.

Technical AC:

- Server process is running.
- Local URL is visible in tool output.
- Final handoff mentions the URL and HTTPS/camera caveat.
