# Technical foundation

```mermaid
flowchart LR
  PR --> Checks[Type check, tests, build]
  Main --> Build --> Pages[GitHub Pages]
```

Goal: reproducible builds and a tested app at the Pages sub-path.
Scope: license, package metadata, CI, deployment, and model/renderer tests.

- [x] Pin dependencies and add MIT license.
- [x] Build and publish main; check pull requests.
- [ ] Verify model behavior and renderer helpers, including a deliberate regression.
- [ ] Verify a clean clone and browser loading under /first-sight/.
