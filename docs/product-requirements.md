# Product Requirements — Pro Baby Eyes MVP

## What

Pro Baby Eyes is a mobile-friendly web application that uses the device camera to approximate how an infant may see the world from birth to 12 months. Parents can select an age, preview the simulated view live, capture an image, and share it with loved ones as a keepsake.

## Why

Parents naturally wonder what their baby experiences. Existing baby apps mostly track milestones from the outside; Pro Baby Eyes creates an emotional, educational “tiny window into my baby’s world” moment. The MVP should prove that this visual empathy experience is compelling enough to continue into a richer PWA/native app.

## Target users

- Parents of babies from birth to 12 months.
- Family members who want to understand the baby’s perspective.
- Parenting educators who want a simple visual teaching aid.

## User stories and acceptance criteria

### US-01 — Start a live camera preview

As a parent, I want to open the app on my phone and start the camera so that I can point it at a real scene my baby might be seeing.

Acceptance criteria:

- A clear “Start camera” button is visible before permission is granted.
- When permission is granted, a live video preview appears.
- The app requests video only, not audio.
- If camera permission fails, the app shows a helpful error instead of crashing.
- The app works on mobile-sized screens.

### US-02 — Select baby age from 0–12 months

As a parent, I want to select my baby’s age so that the simulation roughly matches their developmental stage.

Acceptance criteria:

- An age slider covers 0 to 12 months.
- The selected age is visible in months.
- Quick presets exist for key anchors: 0, 3, 6, and 12 months.
- Changing the age immediately changes the visual simulation.

### US-03 — See an age-based infant-vision simulation

As a parent, I want the camera feed to visibly change by age so that newborn vision looks much blurrier, lower contrast, and less colorful than later infant vision.

Acceptance criteria:

- 0 months has the strongest blur, lowest contrast, and most desaturation.
- 3 months is visibly improved but still immature.
- 6 months is close to adult-like but still slightly softened.
- 12 months appears effectively adult-like in the MVP.
- The simulation uses documented heuristic anchors from the infant-vision research report.
- The UI clearly says this is approximate and not diagnostic.

### US-04 — Learn one short developmental fact

As a parent, I want a short explanation for the selected age so that the visual effect feels grounded rather than arbitrary.

Acceptance criteria:

- The app displays one short age-relevant fact.
- The fact changes as the selected age moves through developmental stages.
- Copy is warm, concise, and not anxiety-inducing.
- Medical claims are conservative: “may,” “approximate,” “inspired by research.”

### US-05 — Capture a simulated image

As a parent, I want to capture the current simulated view so that I can save a memory.

Acceptance criteria:

- Capture is disabled until the camera is running.
- Pressing Capture creates a PNG from the current camera frame with the current simulation applied.
- The captured image includes a simple label with the app name, selected age, and disclaimer.
- Capture failure does not crash the app.

### US-06 — Share or download a capture

As a parent, I want to share the captured image so that family members can see the baby-vision view.

Acceptance criteria:

- Share is disabled until an image has been captured.
- If the browser supports native file sharing, use the native share sheet.
- If native file sharing is unsupported, download the PNG.
- The shared/downloaded file has a meaningful filename.

### US-07 — Understand privacy posture

As a parent, I want to know that baby/family images are handled safely.

Acceptance criteria:

- The app states that the MVP processes images locally.
- The README documents no uploads, no accounts, no face identity recognition, and no medical diagnosis.
- The UI includes a short non-diagnostic disclaimer.

## Out of scope for v1

- Accounts, login, cloud sync, or galleries.
- Uploading baby/family photos to a backend.
- Medical diagnosis or personalized vision assessment.
- Exact clinical reproduction of infant subjective vision.
- Native iOS/Android app packaging.
- WebGL/WebGPU shader implementation.
- Face detection and distance-based sweet-spot simulation.
- Video recording.
- Pediatric expert approval workflow.

## MVP success criteria

The MVP is successful if a parent can open the app on a phone, start the camera, select an age, immediately understand the visual difference, capture an image, and share/download it within 30 seconds.
