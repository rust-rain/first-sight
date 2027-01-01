# Pro Baby Eyes — Implementierungsplan V2

_Date: 2026-06-29_

## Kurzfassung

Ja — verstanden.

Für V2 bauen wir **die neue wissenschaftlichere Simulation zusätzlich zur bestehenden Lösung**, nicht an ihrer Stelle. Die aktuelle Darstellung bleibt als **Baseline / Legacy View** erhalten. Dazu kommt eine **neue Scientific View**, und im Querformat zeigen wir beide **parallel nebeneinander**, damit Ray Parameter direkt vergleichen kann.

Zusätzlich bauen wir eine **eigene wissenschaftliche Erklärungsseite** in der App/Web-App, auf der Nutzer:

- die verwendeten Modelle verständlich nachlesen können,
- Formeln und Annahmen sehen,
- die zugrunde liegenden Papers/Quellen anklicken können,
- verstehen, was evidenzbasiert ist und was abgeleitete Modellierung ist.

---

## V2-Ziele

1. **Aktuelle Implementierung sichtbar erhalten**
   - keine aggressive Ersetzung des bestehenden Filters
   - klare Trennung zwischen `Legacy` und `Scientific V2`

2. **Vergleichbarkeit verbessern**
   - beide Renderings gleichzeitig sichtbar
   - identischer Kamera-Input für beide Seiten
   - gleiche Alters- und Distanzparameter
   - zusätzliche experimentelle Parameter nur für V2 optional einblendbar

3. **Wissenschaftliche Glaubwürdigkeit erhöhen**
   - Scientific-Mode sauber dokumentieren
   - Quellen im Produkt sichtbar machen
   - „research-informed approximation“ klar kommunizieren

4. **Saubere Grundlage für spätere echte Implementierung**
   - Renderer entkoppeln
   - UI und Wissenschafts-Inhalte modularisieren
   - später WebGL/WebGPU leicht möglich machen

---

## Produktentscheidung

## 1) Zwei Simulationspfade statt ein Rewrite-in-place

V2 sollte architektonisch so gebaut werden:

- **Legacy Renderer** = aktuelle bestehende Simulation
- **Scientific Renderer** = neue verbesserte Version
- **Shared Camera Pipeline** = ein gemeinsamer Kamera-Stream
- **Shared Controls** = Alter, Distanz, Vergleichsmodus
- **Optional Advanced Controls** = nur für V2-Tuning

Warum das richtig ist:

- wir verlieren den aktuellen Stand nicht,
- wir können visuell ehrlich vergleichen,
- wir reduzieren Risiko,
- wir können später datenbasiert entscheiden, welche Version besser ist.

Empfehlung: den aktuellen Code explizit als **Baseline renderer** behandeln statt ihn still weiter umzubauen.

---

## 2) Scientific Info Page als eigene Produktfläche

Die wissenschaftliche Erklärung sollte **keine versteckte Fußnote** sein, sondern eine richtige Seite in der App.

Empfohlene Struktur:

- **Route / Ansicht:** `Science` oder `How baby vision develops`
- erreichbar aus dem Hauptscreen über einen gut sichtbaren Link/Button
- mobil gut lesbar, aber auch auf Desktop/Tablet sauber

### Inhalte dieser Seite

1. **Was die App simuliert**
   - Sehschärfe / Acuity
   - Kontrastempfindlichkeit
   - Farbentwicklung
   - Einfluss von Distanz / Nahbereich

2. **Was die App nicht behauptet**
   - keine Diagnose
   - keine exakte individuelle Wahrnehmung
   - keine klinische Messung

3. **Modelllogik**
   - Altersanker
   - Interpolation
   - Blur-/MTF-Annahme
   - Kontrastmodell
   - Farbentwicklungsmodell

4. **Formeln**
   - in lesbarer Darstellung
   - mit kurzer Plain-English / Plain-German Erklärung

5. **Quellen / Papers**
   - klickbare Referenzen
   - DOI/PMID/Link wenn vorhanden
   - Kennzeichnung: direkte Evidenz vs. abgeleitete Implementierungsannahme

6. **FAQ / Interpretation**
   - Warum sehen Neugeborene Gesichter in der Nähe besser?
   - Warum ist Farbe nicht einfach schwarz-weiß?
   - Warum ist das eine Approximation?

---

## Zielarchitektur V2

## A. Rendering-Architektur

### Shared Layer

- `CameraSource`
  - verwaltet `getUserMedia`
  - liefert Frames an beide Renderer

- `SimulationState`
  - `ageMonths`
  - `distanceMode`
  - `viewLayout`
  - `compareEnabled`
  - optionale V2-Tuning-Parameter

### Renderer Layer

- `LegacyRenderer`
  - kapselt den aktuellen bestehenden Pfad
  - soll visuell exakt so bleiben wie heute, außer minimalen Bugfixes

- `ScientificRenderer`
  - neue Pipeline
  - zuerst CPU/canvas-basiert, später shader-fähig vorbereiten

### UI Layer

- `Single View`
- `Compare View`
- `Science Page`
- `Model Notes / Citations`

---

## B. Layout-Architektur

### Standard / Hochformat

- zuerst normaler Haupt-Preview
- optional Toggle: `Compare`

### Querformat

Empfehlung:

- **zwei Panels nebeneinander**
  - links: `Legacy / Current`
  - rechts: `Scientific V2`
- jeweils Label oberhalb oder als Badge im Bild
- gemeinsame Controls darunter oder als Overlay

### Capture-Strategie

In Compare Mode sollte Capture idealerweise drei Varianten unterstützen:

1. **Legacy only**
2. **Scientific only**
3. **Split comparison capture**

Für V2-Plan reicht es, Split-Capture direkt mitzudenken, auch wenn es erst im zweiten Schritt umgesetzt wird.

---

## C. Scientific Content Architecture

Empfehlung: wissenschaftliche Inhalte nicht hart in UI-Strings verstreuen, sondern strukturiert speichern.

### Vorschlag

Neue Datenstruktur, z. B.:

- `src/science/references.ts`
- `src/science/formulas.ts`
- `src/science/sections.ts`

Jede Referenz enthält:

- `id`
- `title`
- `authors`
- `year`
- `journal`
- `doi`
- `url`
- `summary`
- `usedFor`
- `evidenceLevel` (`direct`, `derived`, `benchmark`)

Vorteil:

- dieselben Quellen können in UI, Science Page und Model Notes wiederverwendet werden
- spätere Übersetzungen und Pflege werden leichter

---

## Geplante V2-Implementierung in Phasen

## Phase 1 — Refactor ohne Verhaltensänderung

Ziel: den aktuellen Stand so aufräumen, dass V2 sauber daneben gebaut werden kann.

### Aufgaben

1. aktuellen Renderer aus `main.ts` herauslösen
2. `LegacyRenderer` einführen
3. Kamera-/Canvas-Grundlogik zentralisieren
4. Render-Loop so umbauen, dass mehrere Renderer denselben Frame nutzen können
5. gemeinsame State-Struktur einführen

### Ergebnis

- aktuelles Verhalten bleibt erhalten
- technische Basis für Parallelvergleich steht

---

## Phase 2 — Compare UI einführen

Ziel: heute vs. morgen direkt nebeneinander sichtbar machen.

### Aufgaben

1. `Compare Mode` Toggle einbauen
2. responsives Zwei-Panel-Layout für Landscape
3. gemeinsames Labeling:
   - `Current`
   - `Scientific V2`
4. gleiche Alters-/Distanzparameter auf beide Views anwenden
5. optional Performance-Fallback für schwächere Geräte

### Ergebnis

- beide Lösungen gleichzeitig sichtbar
- Ray kann direkt vergleichen

---

## Phase 3 — Scientific Renderer V2 aufbauen

Ziel: neue Implementierung als separaten, nachvollziehbaren Pfad bauen.

### Scientific-V2-Prinzipien

1. keine stille Mutation des Legacy-Renderers
2. jede wichtige Modellannahme dokumentieren
3. wissenschaftlich defensiver werden, ohne falsche Exaktheit zu behaupten

### Geplante Modellverbesserungen

1. **Log-space Interpolation** der Acuity-Anker
2. **explizitere Acuity→Blur-Abbildung**
3. **frequenzorientierteres Kontrastmodell**
   - zunächst pragmatisch als Multiband-/Multiscale-Approximation
4. **überarbeitete Farbentwicklung**
   - weiter getrennt nach Rot-Grün und Blau-Gelb
5. **weniger oder keine ungestützte Noise/Vignette**
6. **Veiling light nur reduziert oder szenenabhängig**
7. **Distanzmodell semantisch sauberer**
   - `near`, `room`, `far` als echte Annahmen kommunizieren

### Ergebnis

- neue Version ist sichtbar besser begründet
- direkter Side-by-Side-Vergleich mit Legacy möglich

---

## Phase 4 — Science Page implementieren

Ziel: Nutzer können die wissenschaftliche Basis wirklich lesen.

### Aufgaben

1. neue Seite/Modal/Route für Wissenschafts-Infos
2. verständliche Textsektionen schreiben
3. Formeln visuell sauber darstellen
4. Referenzliste mit Links/DOIs einbauen
5. Querverweise zwischen Hauptscreen und Science Page ergänzen
6. klare Disclaimer platzieren

### UX-Empfehlung

Auf dem Hauptscreen nur die kurze Version zeigen:

- „Research-informed approximation“
- Button: `See the science`

Auf der Science Page dann die Tiefe.

### Ergebnis

- App wird nachvollziehbarer und vertrauenswürdiger
- gute Basis für öffentliche Produktdarstellung

---

## Phase 5 — Tuning & Review Mode

Ziel: Ray soll mit Parametern spielen und Unterschiede gezielt beurteilen können.

### Aufgaben

1. optionales `Advanced tuning` Panel
2. Scientific-V2-Parameter live anpassbar machen
3. Reset auf Standardwerte
4. ggf. Presets:
   - `Conservative`
   - `Balanced`
   - `More dramatic`

### Wichtig

Diese Controls sollten standardmäßig eher versteckt sein, damit die normale Produkt-UX nicht technisch überladen wirkt.

---

## Empfohlene technische Dateistruktur

```text
src/
  main.ts
  app/
    state.ts
    layout.ts
  camera/
    cameraSource.ts
  renderers/
    legacyRenderer.ts
    scientificRenderer.ts
    rendererTypes.ts
  science/
    references.ts
    formulas.ts
    sections.ts
  ui/
    compareView.ts
    controls.ts
    sciencePage.ts
  vision/
    legacyModel.ts
    scientificModel.ts
    sharedModel.ts
```

Das muss nicht exakt so sein, aber die Trennung ist wichtig.

---

## UX-Entscheidungen

## Labels

Empfehlung für den Vergleich:

- `Current View`
- `Scientific V2`

Nicht:

- `Old` / `New`

Warum:

- klingt sauberer
- weniger abwertend gegenüber der bestehenden Version
- produktfähiger

## Science-CTA

Empfehlung:

- `See the science`
- `How this simulation works`

## Disclaimer

Kurzform im Hauptscreen:

> Research-informed approximation. Not a medical or diagnostic tool.

---

## Risiken und Gegenmaßnahmen

## 1) Performance-Risiko

Zwei parallele Renderer sind teurer.

### Gegenmaßnahmen

- gemeinsame Source-Frame-Nutzung
- interne Auflösung begrenzen
- Compare Mode nur aktiv rendern, wenn sichtbar
- ggf. Scientific V2 zuerst auf moderatem FPS-Limit

## 2) Wissenschaftliche Überclaim-Risiko

Mehr Formeln können fälschlich wie „exakte Wahrheit“ wirken.

### Gegenmaßnahmen

- direkte Evidenz vs. abgeleitete Modellierung klar markieren
- überall konservative Sprache

## 3) UX-Überladung

Zu viel Wissenschaft kann die Haupt-App schwer machen.

### Gegenmaßnahmen

- Wissenschaft auslagern auf eigene Seite
- Hauptscreen emotional und einfach halten

---

## Klare V2-Entscheidungen

Ich empfehle für V2 ausdrücklich:

1. **Bestehende aktuelle Simulation behalten**
2. **Neue Scientific-V2-Implementierung separat bauen**
3. **Landscape Compare View als Kernfeature priorisieren**
4. **Science Page früh mitdenken, aber nach dem Renderer-Refactor implementieren**
5. **Legacy vs. Scientific aus demselben Kamera-Frame rendern**
6. **Erst Canvas/CPU sauber, danach optional Shader/WebGL**

---

## Konkrete Reihenfolge für die Umsetzung

### Sprint V2.1

- Renderer-Refactor
- LegacyRenderer extrahieren
- Compare Layout einführen
- Side-by-side mit aktuellem Renderer + Platzhalter für V2

### Sprint V2.2

- ScientificRenderer implementieren
- erste verbesserte Modelllogik einbauen
- Side-by-side live vergleichbar machen

### Sprint V2.3

- Science Page bauen
- Quellen, Formeln, Erklärungstexte integrieren
- Model Notes mit Quellen verlinken

### Sprint V2.4

- Tuning-Panel
- Compare Capture
- Performance-Pass
- Copy/Disclaimer-Polish

---

## Definition of Done für V2

V2 ist aus meiner Sicht erst dann wirklich erreicht, wenn:

- die bestehende Ansicht weiterhin funktioniert,
- eine zweite Scientific-V2-Ansicht existiert,
- beide im Querformat parallel angezeigt werden können,
- beide dieselbe Kameraquelle und dieselben Basisparameter nutzen,
- eine Science Page mit Quellen und Formeln vorhanden ist,
- die App klar sagt, was evidenzbasiert und was modelliert ist.

---

## Meine Empfehlung

Das ist die richtige Richtung.

Nicht einfach „den Filter verbessern“, sondern **ein sauberes Vergleichssystem + wissenschaftliche Transparenz** bauen. Das ist produktseitig klüger, ehrlicher und für die Weiterentwicklung deutlich stärker.

Wenn du willst, gehe ich als Nächstes direkt in **Umsetzungsschritt 1**: den technischen Refactor-Plan auf Dateiebene und danach die konkrete Implementierung im Repo.
