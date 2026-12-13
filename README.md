# Brine & Bobber — Coastal Fishing Chronicle

Built for [make.fun](https://make.fun/bounty/best-fishing-game-20261213-1200) ("Make the best fishing game").

**Brine & Bobber** is a 100% offline, storybook hand-inked coastal fishing game for desktop browsers featuring a signature **"Reading the Fish"** combat system, shifting tides & weather, **42 distinct coastal species** across **6 waters**, **Harbor Bounties**, **Harbor Brass Medals**, and procedural Web Audio soundscapes.

## Key Features
- **Signature Mechanic — Reading the Fish**:
  - **Deep Dive**: Fish noses downward with rising gill bubbles — feather steady tension in the sweet spot.
  - **Surface Surge**: Blazing crimson wake & screaming drag — release the line to let the sprinter tire itself out.
  - **Head-Shake / Leap**: Golden counter ring + directional chevron (`←` / `→`) — execute a timed Counter-Pull (`A`/`D`, `Space`, or Click) for a hit-stop parry that shatters fish stamina.
- **Live Tides, Currents & Weather**: 4 tide phases (*Low Slack, Rising Flood, High Spring, Ebbing Fall*) and 4 coastal weather states (*Crisp Sunbreak, Salt Mist, Brisk Squall, Lantern Dusk*) visibly raise/lower the waterline, drift your lure, and shift active species (`Active this tide` indicator).
- **42 Hand-Inked Coastal Species & 6 Waters**: Driftwood Pier, Kelp Arch Reef, Saltmarsh Flats, Sunken Wreck, Sea-Cave Grotto, and Lighthouse Trench — with 10 anatomical fish morphologies and genuine weight-proportional scaling ("weight you can see") plus a brass measuring ruler on every catch card.
- **Sell vs. Release Conservation Loop**: Sell catches for full harbor market coins or release them for a conservation stipend + stacking Rare Luck streak (`+15% / +30% / +45%`).
- **Tackle Progression, Harbor Bounties & 8 Brass Medals**: 5 handcrafted rods, 5 reels, 6 baits, 3 rotating Harbor Orders, and a 42-species illustrated Field Journal persisted in `localStorage`.

## Controls
- **Hold Left Click / Space**: Charge & release to cast; hold to reel during fights.
- **Click / Space on `!` Alert**: Strike during the shrinking ring window for a **Perfect Strike**.
- **W / Up / Hold Click (when lure is sinking)**: Jig lure upward to target Shallow, Mid, or Deep bands.
- **A / D (or Click / Space) on Leap**: Directional **Counter-Pull**.
- **R**: Retrieve line early.

## Run & Build Locally
```bash
npm install
npm run build
node main.ts
```
Open `out/index.html` in any desktop browser (plays completely offline with zero network calls).
