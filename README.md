# Media department tools

Reusable, dependency-free motion studies and guide tooling. Examples use synthetic cards only. Keep production footage, identity mappings, credentials, private guide content and media references in their authorized storage.

## Motion guide

Open `guide/index.html` in a browser. Play or pause the five-card study, scrub frames, reverse direction and reset. The illustration runs at 30 frames per second for 120 frames.

## Motion math

`src/motion.mjs` exports frame conversion, bounded progress, smoothstep interpolation and normalized carousel positions. Coordinates are relative to the viewport. Depth is negative distance from the focused card. Use an application-specific adapter to map these values to editing controls.

Run the dependency-free tests with Node.js 18 or later.

```sh
node --test src/*.test.mjs
```

The guide contains a standalone copy of the math so it can open without a server. Keep it aligned with the module when changing the motion functions.

## Photo studies

`src/photo-motion.mjs` provides normalized CSS variables and updates existing elements for zoom, pan, stack, circular reveal and fade. The guide shows a synthetic illustration and optional diagram. Its image and source data can be supplied separately through an authorized application adapter.

## Verification status

The motion module passed 4 Node unit tests and the photo module passed 2. A simulated DOM control harness checked playback, scrubbing, direction, reset and the diagram toggle. This harness does not verify browser rendering or accessibility with assistive technology.

## Editing adapters

The [Fusion source templates](fusion/README.md) include isolated-composition wiring and source-only checks. Native previews informed their design, but the sanitized templates have not been rendered or approved. Treat editor adapters as proposals until tested in an isolated composition. Preserve existing timelines and source media. Verify frame timing, picture, sound and saved state in the editor before applying an adapter to a production edit.
