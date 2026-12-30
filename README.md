# Media department tools

Reusable, dependency-free motion studies and guide tooling. Examples use synthetic cards only. Keep production footage, identity mappings, credentials, private guide content and media references in their authorized storage.

## Production standard

All editing agents must follow [AGENTS.md](AGENTS.md): cloud-first parallel production, coherent visual identity, energetic picture and sound, continuous work across unfinished sections, and separate revision/QC work. Read the private project-specific guidance and actual references before generating assets.

## Cloud and Mac mini handoff

Start in the **private project Directory**. Open the production desk’s **Resolve setup** tab, then the **Resolve media** tab in the Directory. Those records identify the active cut and the last verified transfer. The public files here are reusable tools and synthetic studies. Keep project identifiers, private links, production footage, screenshots and recovery files in their existing authorized storage.

```text
Cloud coordinator  →  Private production desk  →  Mac mini
   plan and check          active cut + cues       one Resolve writer
          ↑                                                │
          └────────────── verified playback and save ──────┘
```

### Resume in the cloud

1. Read the private checkpoint before allocating work. Reconcile the live cut, the source manifest and outstanding holds. A historical review, old chat or longer storyboard is never the current cut by default.
2. Delegate independent source checks, design studies and documentation in parallel. Keep a single owner for each task and a single writer for each active timeline. Route approvals through the project lead.
3. Keep the existing desk and Directory current. Record the last saved version, unresolved checks and next action in place. Keep experiments separate from approved material. Never publish private inputs in repository issues, job logs or build artifacts.

### Accept on the Mac mini

| Check | Evidence to record privately |
| --- | --- |
| Identify | Open the existing Blackmagic Cloud library and project from the desk. Compare the working timeline ID, duration, frame rate, markers and track counts. Check for a newer save or an active editor before writing. |
| Connect | If the project uses Resolve AI Bridge, start its installed Lua bridge from Workspace → Scripts → Resolve AI Bridge. Read `resolve_status`, then `timeline_overview` using all pages. Reacquire item IDs after any duplication. |
| Sync | Check collaboration, Live Save, backup availability and the transfer queue. Match the actual used media, including nested timelines, connected Fusion inputs and each image-sequence member. Distinguish proxy coverage from original coverage. |
| Play | At the desk’s cue points, check picture, sound, titles, still decoding, framing and both sides of transitions. Listen across a busy effect. Note the exact timecode of any gap or offline frame. |
| Confirm | Verify the latest saved cut on the receiving machine. For a two-way check use a separate, authorized review timeline and have a second editor confirm a saved change. Until that happens, leave two-way acceptance pending. |

If a check fails, keep the last verified cut intact. Compare the exact source item, format and bytes before a targeted repair. Avoid global relinking, bulk uploads, another live writer or a new project. Preserve originals and prior cuts. Leave final export, narration, access changes and paid work subject to the project’s existing approvals.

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
