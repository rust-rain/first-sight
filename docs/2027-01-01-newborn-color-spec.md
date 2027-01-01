# Newborn color adjustment

Goal: keep strongly saturated red faintly visible at birth, consistent with the direction of the cited evidence, while keeping blue and weak colors muted.

```mermaid
flowchart LR
  A[Source pixels] --> B[Age-dependent opponent gains]
  B --> C[Overall saturation]
  C --> D[Glare and output pixels]
```

- [x] Raise the newborn red-green gain, interpolating smoothly to the existing value by three months.
- [x] Test real pixel output for red, blue, weak color, and age progression.
- [x] Regenerate and inspect the app images, document assumptions, and run checks.
