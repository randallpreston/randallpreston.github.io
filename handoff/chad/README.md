# PTD2003 optimizer renders for the site (from CHAD, 2026-12-10)

This is a hand-off folder, not part of the site. Copy the pictures you use into `assets/img/` the usual way (-640 / -1280 JPEGs, metadata stripped) and don't merge this folder. Randall asked for these on 2026-12-10: "Send latest 2003 optimizer shape render to repo for PAUL to pull for my website".

**What they show:** PTD2003 is the port engine mount of the VU18 diff mount set, in 7075-T6. These are the two newest topology-optimizer shapes from the December reoptimization, at the new layout with the diff 12.5 mm lower and the shim face vertical. The optimizer ran in Altair OptiStruct.
- The load cases include the bar-bolt clamp.
- The nut-window corners are rounded (R3.2).
- Each picture is the solid built from the optimizer shape, with the bolt holes, washer seats and nut windows added back as exact CAD.
- The parts are shown car-upright with the shim face vertical. Each file comes in two views:
  - an iso from the outer face
  - an iso from the engine side

The PNGs are 2000 px wide on white, with no text in the images.

| File | Optimizer step | Solid mass | Status |
|---|---|---|---|
| `PTD2003_optimizer_bolt-clamp_R3.2-corners_255g_iso-outer.png` | 255 g | 271.1 g | Preliminary; bolted stress check pending |
| `PTD2003_optimizer_bolt-clamp_R3.2-corners_255g_iso-engine-side.png` | 255 g | 271.1 g | Preliminary; bolted stress check pending |
| `PTD2003_optimizer_bolt-clamp_R3.2-corners_270g_iso-outer.png` | 270 g | 285.3 g | Preliminary; bolted stress check pending |
| `PTD2003_optimizer_bolt-clamp_R3.2-corners_270g_iso-engine-side.png` | 270 g | 285.3 g | Preliminary; bolted stress check pending |

**Context for a caption or post:**
- The current PTD2003 design it is trying to beat weighs 276.2 g.
- The 255 g step's solid would be about 5 g lighter if it passes.
- These are raw optimizer shapes, not machinable parts. Randall traces the machinable version himself.
- Neither shape has passed a stress check yet, so mark any numbers as preliminary.
- The site rules are in project-notes `site-design.md`, and Randall approves posts before they go up.
