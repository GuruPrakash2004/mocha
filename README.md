# MOCHA — from bean to brim

A scroll-driven, real-time 3D coffee film. One persistent WebGL canvas, one continuous camera path,
and every prop, liquid and light is a **pure function of scroll progress**, so scrolling up plays the
whole process in reverse.

```bash
npm install
npm run dev        # http://localhost:5173
npm run build && npm run preview
```

## How it works
| Piece | File |
|---|---|
| Scroll → progress (GSAP ScrollTrigger scrub) | `src/scroll.js`, `src/state.js` |
| Camera path (C¹ Hermite keys, yaw/pitch orientation, DOF bokeh, lighting grade) | `src/journey.js`, `src/scene/CameraRig.jsx` |
| Every pose/level/pour as a function of `p` | `src/choreo.js` |
| Scene dressing + props | `src/scene/*` |
| Liquids (espresso → chocolate → milk → latte art) | `src/liquid.js`, `src/scene/Stream.jsx` |
| Spatial synthesized sound | `src/audio/audio.js` |
| Typography, HUD, hotspots, menu/ordering | `src/ui/*`, `src/hotspots.js` |

World units: 1 unit = 10 cm. Stations run along +x: beans → grinder → tamp → machine → chocolate → steam → cup.

## Performance model
- Single `<Canvas>`; no per-frame React renders (all animation is imperative in `useFrame` / the GSAP ticker).
- Instancing for beans, shelves, jars; GPU shaders for dust, steam, powder and pour streams.
- All shaders compile and textures upload behind the loader (`Warmup` in `Experience.jsx`).
- Adaptive quality tiers (`high`/`mid`/`low`) via drei `PerformanceMonitor`; mobile starts on `low` (no DOF, smaller shadows, fewer particles).
- `prefers-reduced-motion`: no camera sway, no inertia, calmer particles, instant text states.

## Swapping in real models (GLB)
Props are isolated components (`Grinder`, `Machine`, `Portafilter`, `Tamper`, `Cup`, `Pitcher`, `ChocolateStation`, `SteamStation`).
To use a Blender GLB, load it with drei `useGLTF` and render it in place of the component body, keeping the
outer `ref`/group that `Props.jsx` drives. Compress with `gltf-transform optimize --compress meshopt --texture-compress webp`.
Reference clips `Scene-1..9.mp4` in this folder are **not** used at runtime — they are art-direction reference only.

## Debug URL params (dev only)
`?p=0.45` lock progress · `?nopost` disable post · `?fx=dof,bloom,tone` choose effects · `?no=shafts,dust` hide layers.
