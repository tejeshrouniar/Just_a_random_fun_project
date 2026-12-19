# City Drift — 3D Car Game

An arcade 3D street racing and free-roam driving game built with React, TypeScript, Three.js, and React Three Fiber using the bundled GLB assets (`red_car.glb`, `city_scene.glb`, and `road_bits.glb` copied from the root `.glb` files).

## Modes

- **Race (3 Laps):** Hit all 8 checkpoints around the outer city boulevard circuit, grab boost pads and coins, drift corners to recharge Nitro, and beat your best time for a Gold/Silver/Bronze medal.
- **Free Roam:** Drive anywhere across both the outer KayKit boulevard loop and straight through the J-Toastie downtown block.

## Controls

| Key | Action |
|-----|--------|
| `W` / `A` / `S` / `D` or Arrow keys | Drive & steer |
| `Space` | Drift (powerslide & recharge Nitro) |
| `Shift` | Nitro boost |
| `C` | Switch camera (`Chase` / `Hood` / `Top`) |
| `R` | Reset car to nearest road |
| `M` | Mute / unmute synthesized audio |
| `P` / `Esc` | Pause |

On touch devices and narrow screens, on-screen controls appear automatically.

## Run locally

```sh
npm install
npm run dev
```

Build and type-check:

```sh
npm run build
```

## Asset credits

- **Red Car** & **City Scene** by J-Toastie
- **Road Bits** by Kay Lousberg
