# Soft generative surfaces — plan 45

D-159–D-161. Main-only local commits; no deploy/push. Public visuals remain classic.

Eight seed-stable main layers: nebula, feedback, warm digital, ink, heat, cloud, growth and marble. Scale .5–6, warp 0–1, chromatic bleed 0–.2, strength 0–1, seed 0–65535 in the compact renderer recipe. Section seeds persist on authoring cards; presets persist in inputs/surface-presets.json. Main layers avoid adjacent repeats and use elapsed-time variety. Shared background synthesis, bloom, grain and soft focus support the main layer.

Digital, x-ray, contours, veins and cells keep their saved IDs but use softer fields, lower exponents and broader boundaries. Bands already use broad sinusoidal fields. Digital's scan reveal is noisy and rotates slowly. The old crisp digital grid is replaced by warm, blurred compression noise. The native renderer uses 0.65 DPR and a 0.4 point ceiling on desktop Vũ only. Public classic framing/resolution is unchanged.

Feedback and long-exposure trails share one quarter-resolution ping-pong pair, one extra small draw only while enabled; seeks, seed changes and resize reset its history. Reduced motion disables feedback. The glow and chromatic bleed remain bounded and never flash the full frame.

## Tools and evidence

/lab/surfaces is dev/local only, with layer, scale, warp, bleed, strength and seed controls, random and save-as-preset. Writes require loopback and same-origin JSON, validate every recipe and atomically replace the preset file. Storyboard advanced controls can reroll a section seed or pin a saved preset.

- .cache/soft-surfaces/kohnut-charm-24-seeds.png
- .cache/soft-surfaces/eve-24-seeds.png
- .cache/soft-surfaces/face-audit.png (six old faces and their successors)
- .cache/soft-surfaces/digital-before.png and digital-after.png

The before audit loads faces.ts from commit 0bb1c55 into a separate browser context; the after audit uses the current shader. Actual face timelines are changed for each image, avoiding the saved-face adapter overriding a probe uniform.

## GPU results

Whole-stage medians and incremental surface cost versus synth-off, using GPU timer queries. Desktop is 1280×800; phone is a 390×844 mobile-renderer profile on this Mac. Isolated surface/post budget is 3 ms desktop / 5 ms phone. These deltas include synth background and selected feedback.

| Profile | Layer | Whole-stage ms | Delta ms |
| --- | --- | --- | --- |
| Desktop | synth off | 4.244 | 0.000 |
| Desktop | nebula | 5.005 | 0.762 |
| Desktop | feedback | 5.330 | 1.087 |
| Desktop | warm-digital | 5.243 | 1.000 |
| Desktop | ink | 5.068 | 0.824 |
| Desktop | heat | 5.102 | 0.859 |
| Desktop | cloud | 5.157 | 0.913 |
| Desktop | growth | 5.144 | 0.900 |
| Desktop | marble | 5.159 | 0.916 |
| Phone profile | synth off | 2.403 | 0.000 |
| Phone profile | nebula | 2.960 | 0.557 |
| Phone profile | feedback | 3.263 | 0.859 |
| Phone profile | warm-digital | 3.184 | 0.781 |
| Phone profile | ink | 3.056 | 0.653 |
| Phone profile | heat | 3.067 | 0.664 |
| Phone profile | cloud | 3.062 | 0.659 |
| Phone profile | growth | 3.071 | 0.668 |
| Phone profile | marble | 3.104 | 0.701 |

## Public subset and verification

The flag inputs/catalogue-edits.json publicVisuals is classic. Shuffle uses only the public surface module, halo/still/smoke/swarm/burst and modest rain, plus a bounded modulation bus. A focus-mode New visuals button rerolls only that listen. No public void, themes, rising, embers, wall of noise, private progressions/devices or off-planet scenes. Coming-soon/private-renderer build checks and private-note scan are run with the flag left off.

The synth uses analytic domain-warped fields and cellular-looking growth, not a reaction-diffusion simulation. Low-resolution feedback supplies the actual temporal moshing/trails. A shader-wide guaranteed three-physical-pixel minimum has not been formally proved for every procedural contour at every zoom; before/after evidence records the softened legacy faces.
