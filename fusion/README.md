# Fusion source templates

These are editable Lua source templates for a Fusion composition. They are generic adaptations of bodies previewed in a native editor. The substitutions and sample wording have changed, so these exact templates have not been rendered or approved.

## Wiring

1. Use a new, isolated, disposable Fusion composition with the intended frame format and range. Never run against an existing connected graph. The helpers find tools by name and reconnect the output, which can alter an existing composition.
2. Choose one body file and concatenate `base.lua` followed by that body as one Lua chunk. The body uses local helpers from the base. The templates do not launch an editor, save, render or start automatically.
3. Replace placeholders in the body before running. `__PIC1__` through `__PIC9__` are quoted Media Pool ID string contents, used only where present. `__W1__` through `__W9__` and `__H1__` through `__H9__` are positive numeric source pixel dimensions without quotes. `__P01__`, `__P03__`, `__P07__`, `__P08__` and `__P15__` are quoted Media Pool ID string contents for the title, glass, whip and miniature bodies. Supply only authorized inputs in the editor. Keep actual IDs and media outside this repository.
4. Inspect the resulting graph and output in the isolated composition. Check timing, framing, source access, picture, sound and saved state before considering use in a production timeline. These templates do not create audio.

## Bodies

| Body | Study | Input |
|---|---|---|
| title.lua | Layered title and glint | P01 |
| glass.lua | Glass panel and incoming prompt | P03 |
| departure.lua | Route label and circular handoff | None |
| drum.lua | Perspective photo planes | PIC, W, H 1–5 |
| shallow-arc.lua | Forward-moving photo arc | PIC, W, H 1–5 |
| portrait-orbit.lua | Lightweight upright photo orbit | PIC, W, H 1–5 |
| grid.lua | Sequential photo grid and expansion | PIC, W, H 1–9 |
| fan.lua | Four-word radial motion | None |
| type-roll.lua | Focus roll and panel | None |
| road.lua | Layered illustrated road and car | Optional ROAD_SEED, ROAD_STOP, ROAD_DATE, ROAD_CORAL, ROAD_MINT globals |

| homeletters.lua | Individual letter arrival | None |
| glint.lua | Moving light accents | None |
| window.lua | Expanding aperture | None |
| wave.lua | Phase-offset photo movement | PIC, W, H 1–5 |

| pan.lua | Directional whip | P08 outgoing, P07 incoming |
| miniature.lua | Tilt focus and layered scenery | P15 |

## Verification and resource limits

Run the source-only checks with `node --test fusion/templates.test.mjs`. They cover placeholder shapes, balanced delimiters and prohibited external operations. They cannot validate Fusion input names, rendering, typography, timing or picture quality. The JavaScript motion tests and guide control harness are separate from native Fusion checks.

High-resolution stacks inside nested timelines can exceed memory on a 16 GB machine. Use authorized low-resolution inputs and one layer at a time. Avoid modifying an existing connected graph. No template is a production render or a substitute for a saved-state and playback review. The road polygon fallback may produce rectangles on hosts without the expected mask support, so inspect the geometry.
