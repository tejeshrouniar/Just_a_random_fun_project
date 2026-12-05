# Solar System Explorer — Design Plan

**Goal:** A family-friendly, educational website about the solar system with an interactive 3D scene where visitors can select each planet to read factual information.

**Constraints:** React + Three.js + React Three Fiber; Motion (Framer Motion) for UI transitions; GSAP for scroll-linked animations; accessible, responsive, and respectful of reduced-motion settings.

---

## 1. Audience & goals

- **Audience:** kids, parents, teachers, casual learners — so tone should be friendly, language plain, and interactions forgiving (large tap targets, no precise clicking required).
- **Primary goals:**
  1. Let visitors explore a 3D model of the solar system.
  2. Select any planet (Sun included) and read key facts in a readable panel.
  3. Keep the experience usable on phones, tablets, and desktops.
  4. Never force motion: honor `prefers-reduced-motion` and offer a manual motion toggle.

---

## 2. Tech stack (no code yet — just the plan)

| Layer | Tool | Purpose |
|-------|------|---------|
| Framework | React (Vite) | Pages, state, data fetching |
| 3D | Three.js + @react-three/fiber | Scene graph, meshes, lighting, camera, raycaster |
| 3D helpers | @react-three/drei | OrbitControls, Stars, Text, Bloom/Glow (optional) |
| UI animation | Motion (Framer Motion) | Route transitions, modals/panels, hover/stagger effects |
| Scroll animation | GSAP + ScrollTrigger | Reveal-on-scroll, parallax, size-comparison bars |
| Styling | Tailwind CSS | Responsive utilities, dark space theme |
| Icons | Lucide React | Navigation, planet categories |
| Data | Local JSON | Planet facts (no external API dependency) |

---

## 3. Information architecture (routes)

```
/                 Hero + intro + "Explore the solar system" CTA
/solar-system   Main 3D scene + planet info panel
/planet/:id     Dedicated deep-dive page for one planet (facts, images, comparison)
/about          How the model was made, credits, accessibility statement
```

- The 3D scene lives on `/solar-system`; selecting a planet opens an in-page info panel and/or navigates to `/planet/:id`.
- A persistent mini planet list (or dropdown) lets users jump directly to a planet without finding it in 3D space.

---

## 4. 3D scene design (Three.js / R3F)

### Scene composition
- **Sun at center** with a point light emanating from it (planets lit from the sun side).
- **Planets:** one sphere mesh each, with scaled diameters (visual scale — not true astronomical scale, otherwise inner planets would be invisible dots next to the Sun).
- **Orbits:** subtle ring/line per planet showing its orbital path; concentric but not to scale.
- **Background:** starfield (drei `Stars` or a point-cloud sphere).
- **Camera:** OrbitControls with damping, clamped min/max distance so the camera can't fly off into empty space or clip through the Sun.

### Selection interaction
- **Pointer events:** raycast on click/tap to detect which planet was selected.
- **Visual feedback on select:** subtle scale pulse + glow/highlight ring around the chosen planet; camera gently orbits toward it (unless reduced motion is on — then snap or no camera move).
- **Fallback:** a scrollable planet list below/beside the canvas works identically (click a name → same selection state), so the site is fully usable without touching the 3D canvas.

### Motion defaults
- Planets slowly rotate on their axes and orbit the Sun (optional ambient motion).
- **Under `prefers-reduced-motion`:** all auto-rotation stops; camera moves only on explicit user action; no pulsing/glow animations.

---

## 5. UI animations

### Motion (Framer Motion)
- **Route transitions:** fade + slight slide between pages.
- **Info panel:** slide-in from the side (desktop) or bottom sheet (mobile) with staggered fade-in of fact lines.
- **Buttons:** scale down on press, hover lift.
- **Staggered lists:** planet facts appear one after another when the panel opens.

### GSAP + ScrollTrigger (applied on fact pages and long landing sections)
- **Reveal on scroll:** paragraphs and fact cards fade/slide up as they enter the viewport.
- **Planet size comparison:** animated bars showing relative planet sizes as the user scrolls past them.
- **Subtle parallax:** hero text only (disabled under reduced motion).
- All GSAP tweens check `window.matchMedia('(prefers-reduced-motion: reduce)')` and either skip animation or use instant/fade-only variants.

---

## 6. Accessibility plan

| Area | Approach |
|------|----------|
| Reduced motion | Respect `prefers-reduced-motion: reduce` globally. Add a site-level "Reduce motion" toggle that overrides OS setting. Disable auto-rotation, parallax, pulsing, scroll jacking. |
| Keyboard | Every planet selectable via keyboard: Tab through the planet list, Enter/Space to select. Focus-visible styles on all interactive elements. |
| 3D canvas | `<canvas>` gets `aria-label="Interactive 3D model of the solar system"` and `tabIndex="-1"` fallback content describing how to use the planet list instead. |
| Screen readers | Planet facts use semantic HTML (`<h2>`, `<p>`, `<dl>` for fact/value pairs). ARIA `aria-expanded` on collapsible panels. Live regions for selection changes ("Selected: Mars"). |
| Color | Dark space background; text meets WCAG AA contrast (4.5:1). Avoid color-only meaning (use icons + text for planet categories like "gas giant"). |
| Text scaling | Supports browser text zoom up to 200% without horizontal scrolling or overlap. Responsive type sizes. |
| Touch | Tap targets ≥ 44×44 px. OrbitControls work with touch drag; no double-tap requirements. |
| Motion sickness | No auto-playing video, no flashing/strobe effects, no unexpected camera flights. |

---

## 7. Responsive design strategy

- **Mobile (< 640px):** 3D scene full-width; info panel as a bottom sheet that slides up on selection. OrbitControls tuned for touch drag. Planet list as a bottom tab row or collapsible menu.
- **Tablet / Desktop (≥ 640px):** Scene on the left or center (roughly 60% width); info panel fixed to the right side. Hover effects available.
- **Breakpoints:** 640px and 1024px via Tailwind.
- Images/textures serve smaller sizes on mobile where practical.

---

## 8. Planet data model (local JSON)

Each planet entry:
- `id`, `name`, `orderFromSun`
- `diameterKm`, `massKg`, `distanceFromSunKm`, `avgTemperatureC`
- `moons`, `composition`, `orbitalPeriodDays`, `rotationPeriodHours`
- `funFact` (kid-friendly one-liner)
- `color` / texture reference

The Sun is treated as a selectable "planet" entry for UI consistency.

---

## 9. Performance considerations

- Compressed texture formats; limit to one texture per planet plus a shared starfield.
- Dispose geometries/materials when unmounting pages.
- Use instanced meshes for moons/stars if counts grow.
- Lazy-load the heavy `/planet/:id` pages.
- Cap orbit line segments so they don't overwhelm the GPU.

---

## 10. Suggested file structure (idea only)

```
src/
  data/planets.json
  components/
    SolarSystem.jsx        # R3F scene wrapper
    OrbitRing.jsx
    PlanetMesh.jsx
    PlanetList.jsx
    InfoPanel.jsx          # Motion-animated panel
    MotionToggle.jsx       # reduce-motion user setting
  pages/
    Home.jsx               # Hero + GSAP reveals
    SolarSystem.jsx
    PlanetDetail.jsx       # GSAP scroll animations
    About.jsx
  hooks/
    usePlanetSelection.js
    useReducedMotion.js
```

---

## 11. Development phases

1. **Setup & static shell:** Vite + React, Tailwind, routes, planet data JSON.
2. **3D prototype:** Sun + planets + orbits in R3F, OrbitControls, basic raycaster selection.
3. **Facts UI:** Info panel with Motion transitions, wired to planet selection.
4. **Animations:** Route transitions (Motion), scroll reveals (GSAP), parallax.
5. **Accessibility & responsiveness:** keyboard navigation, ARIA, reduced-motion toggle, mobile bottom sheet, contrast audit.
6. **Polish & test:** performance (dispose, textures), cross-browser check, deploy.

---

## 12. What success looks like

- A child can open the site on a phone, tap "Mars," and read a short fact without needing a keyboard.
- A user with `prefers-reduced-motion` gets a usable, static experience with no auto-playing animation.
- All interactive elements are reachable via Tab key and readable by a screen reader.
- Page loads quickly because planet textures are optimized and the 3D scene unloads cleanly.

This is a plan only — no implementation code has been written. Let me know if you'd like me to proceed with any phase (e.g., scaffolding the React project or building the 3D scene).