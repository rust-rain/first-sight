# Pro Baby Eyes

**Pro Baby Eyes** is an MVP concept for a mobile app that helps parents approximate how their baby sees the world at different stages of visual development, capture those simulated views, and share them with family and loved ones.

The emotional idea is simple: parents already wonder _“what does my baby see right now?”_ This app turns that curiosity into a beautiful, educational, shareable experience.

> Working principle: this is an approximate educational simulation, not a medical or diagnostic tool.

## Product vision

Build a gentle, parent-friendly camera experience where a parent can:

1. Open the camera.
2. Select the baby’s age or enter their birth date.
3. See a real-time approximation of the baby’s visual perception.
4. Capture a photo or short clip with the baby-vision effect applied.
5. Save or share it with loved ones.
6. Learn short, reassuring facts about what develops at that age.

The app should feel warm, magical, and trustworthy — less like a clinical filter app, more like a tiny window into the baby’s developing world.

## Why this is worth building

Parents take thousands of photos of their children, but almost none from the child’s perspective. Pro Baby Eyes creates a new kind of memory:

- “This is how our baby might have seen the Christmas tree at 2 months.”
- “This is how the garden may look to her at 5 months.”
- “This is what grandma’s face might look like from newborn focus distance.”

It combines emotional storytelling, developmental education, and camera-based sharing in a way that is immediately understandable.

## Target users

Primary users:

- New parents with babies from birth to ~12 months
- Family members who want to understand the baby’s world
- Parents who enjoy milestone tracking, baby photos, and keepsakes

Secondary users:

- Pediatric educators
- Midwives, doulas, and parenting-course creators
- Baby-development content creators

## MVP scope

The first MVP should be deliberately small and charming.

### Core MVP features

- **Age selector**
  - Newborn
  - 1 month
  - 2–3 months
  - 4–5 months
  - 6–8 months
  - 9–12 months

- **Live camera preview**
  - Apply an approximate age-based visual filter in real time.

- **Capture image**
  - Save a still image with the selected baby-vision simulation.

- **Share image**
  - Use native share sheet for WhatsApp, Signal, Discord, Instagram, etc.

- **Tiny educational card**
  - One short fact per age stage.
  - Clear disclaimer that perception varies and the simulation is approximate.

### Nice-to-have after MVP

- Birth-date based automatic age calculation
- Before/after slider
- Short video capture
- “Baby perspective” framing guide based on typical focus distance
- Milestone timeline
- Custom share cards with age label and caption
- Partner/family album
- Pediatric-reviewed content

## Visual simulation model

The simulation should start simple and transparent. The goal is not perfect scientific fidelity; it is a believable approximation grounded in known infant visual development.

Potential filter dimensions:

- **Visual acuity / blur** — younger babies see less detail.
- **Contrast sensitivity** — newborns respond strongly to high contrast.
- **Color perception** — color vision develops over the first months and is relatively good by around 5 months, though not adult-like.
- **Focus distance** — newborns are most interested in close objects, roughly parent-face distance.
- **Tracking / motion** — younger babies are still developing coordinated eye movement.
- **Depth perception** — begins developing more fully around 5 months as binocular vision improves.

### First-pass age presets

These should be treated as product approximations, to be refined with better research and expert review.

| Age stage | Approximate experience | Possible filter treatment |
|---|---|---|
| Newborn | Light-sensitive, low detail, strongest interest in close high-contrast shapes | Heavy blur, muted colors, high-contrast emphasis, vignette / close-focus guidance |
| 1 month | Brief focus on nearby faces/objects, bright colors begin to attract attention | Strong blur, limited detail, mild color boost for bright objects |
| 2–3 months | Better tracking and focusing, eyes increasingly work together | Medium blur, improved contrast/color, less vignette |
| 4–5 months | Depth perception and color vision improve significantly | Mild blur, richer colors, more natural scene depth |
| 6–8 months | Better reaching, recognition, visual memory, room-scale interest | Light blur, near-normal color, broader usable field |
| 9–12 months | Better distance judgment and object grasping | Very light blur, mostly natural color, subtle “still developing” softness |

## Scientific grounding to validate

Initial public references used for the README:

- American Academy of Ophthalmology: newborns are sensitive to bright light; central vision develops after birth; by about 2–3 months babies track and focus better; around 5 months depth perception and color vision are more developed; by 9–12 months distance judgment improves.
- American Optometric Association: newborn focus is mainly around 8–10 inches from the face; visual abilities including focus, eye movement, and eye teaming develop over time; depth perception begins around the fifth month; good color vision is generally believed to be present by about 5 months.

Before launch, the app should have:

- A clearer evidence table per age preset
- Pediatric ophthalmology / optometry review if possible
- Conservative language everywhere: “approximately,” “may,” “inspired by research,” “not diagnostic”

## UX tone

The app should avoid fear or over-medicalizing. It should feel:

- Warm
- Curious
- Beautiful
- Reassuring
- Honest about approximation
- Built for memory-making, not anxiety

Example copy:

> “At this age, your baby is still learning to focus and track the world. This view is an approximation — a tiny glimpse into a rapidly developing visual system.”

## Possible tech direction

Likely MVP path:

- **React Native / Expo** for fast mobile prototyping
- Native camera preview via Expo Camera or Vision Camera
- GPU/image filters via Skia, WebGL, or native image processing
- Local-only image processing for privacy
- Native share sheet

Alternative fast prototype:

- Web app / PWA using browser camera APIs
- Faster to demo, weaker native camera/share polish

Recommended first build: **Expo mobile MVP**, unless camera-filter performance becomes a blocker.

## Privacy principles

This app touches baby/family photos, so privacy must be a first-class product feature.

- Process images locally by default.
- Do not upload baby photos unless a future feature explicitly requires it and the parent consents.
- No face recognition in MVP.
- No growth profiling or medical inference.
- Clear, plain-language privacy explanation.

## MVP success criteria

The MVP is successful if a parent can:

1. Select an age.
2. Point the camera at a familiar scene or face.
3. Immediately feel: “Oh wow, this helps me imagine my baby’s world.”
4. Capture and share the result in under 30 seconds.

## Open questions

- Should the app use exact baby age from birth date or simple age buckets first?
- Should the first prototype be mobile-native or browser-based?
- How stylized should the simulation be: scientifically restrained vs. emotionally expressive?
- Should the share output include educational text, or only the filtered image?
- What is the brand name: Pro Baby Eyes, Baby Eyes, Through Baby Eyes, or something softer?

## Immediate next steps

1. Paste or export the Perplexity research report into this repo once available.
2. Convert the report into an evidence-backed age-preset table.
3. Build a camera-filter spike with 3 presets: newborn, 3 months, 6 months.
4. Test whether the emotional “aha” moment works with real family scenes.
5. Decide on mobile stack and visual identity.

## Disclaimer

Pro Baby Eyes is intended for education, empathy, and family memory-making. It should not be used to assess, diagnose, or monitor a child’s vision. Parents with concerns about a baby’s eyes or visual development should speak with a pediatrician, ophthalmologist, or optometrist.
