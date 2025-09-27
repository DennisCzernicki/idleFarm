# PixelPal Idle Farm

A tiny pixel-art idle farming prototype built with React, TypeScript, and Vite. Tend a 3×3 field, upgrade buildings, and collect coins while the farmer wanders the plots.

## Features

- ⚙️ Game loop ticking every second to advance crop growth and coin earnings.
- 🌱 Three seed types (wheat, corn, pumpkin) with distinct costs, growth times, and yields.
- 🏚️ Barn, Silo, and Well upgrades influencing storage, growth speed, and seed prices.
- 🧑‍🌾 Animated farmer with unlockable skins (mock purchases for now).
- 💾 Progress saved to `localStorage` every 10 seconds and on tab close.
- 🖼️ Pixel assets loaded dynamically from `/public/assets/pixelart/`.

## Getting Started

```bash
npm install
npm run dev
```

Open the reported URL (default `http://localhost:5173`) to play.

## Saving & Persistence

Game progress is restored automatically on load. Delete the browser's localStorage entry `pixelpal-idle-save-v1` to reset.

## Asset Swapping

Drop replacement PNG sprites into:

- `public/assets/pixelart/crops/<seed>.png`
- `public/assets/pixelart/farmer/<skin>.png`
- `public/assets/pixelart/buildings/<building>.png`

The UI fetches images by key, so new art will be picked up instantly without code changes.

### Farmer Sprite Sheets

- Farmer skins expect a 4×3 sprite sheet (4 columns, 3 rows of 32×32 frames).
- Row order: facing down (row 1), facing up (row 2), sideways walk cycle (row 3).
- Additional skins dropped into `public/assets/pixelart/farmer/` using that layout will automatically inherit the wandering walk animation.
# idleFarm
