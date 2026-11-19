# Landing polish — 1 November 2026

Home now opens onto the ambient planet, with no visible introduction or central playback control. The header reads “Brían Diolún — music, mixes, software” on desktop and just the name on phones. A hidden primary heading preserves the document outline. The full introduction remains in the home description and on About.

The existing bottom player is the sole home transport, also rendered in the initial HTML. Before selection it shows the featured track’s artwork, title, artist and Listen button, without progress or an audio request. Play uses the existing native-audio engine; navigating with an active item preserves it. The ready and playing strip share their layout. Removed the obsolete duplicate-player synchronization and unused RoomNow visibility observer to keep eager JavaScript within the previous size.

The idle planet sits slightly higher, with a smaller desktop radius, leaving its lower limb clear of the player/footer. Regenerated the desktop and phone home posters. The stage normalizes file-format production paths so they cannot select a reading-page poster for home; the build checks this mapping on every page. Captions remain small, low and temporary, above the bar. Removed the framing control from the shared shell entirely. Production HTML checks reject Framing:, fps, GPU, DPR and links to /sky or /cues; production navigation excludes Sky.

Motion fixes:

- Late storyboards, item changes and seeks retain the current camera instead of snapping. Existing shot glides remain, with an additional 1.2-second eased handoff between browse and musical framing.
- Final continuous controls share VisualSmoother, based on the existing time-based exponential approach helper. This covers framing, journey, marker and instrument amplitudes, density, colour, mode blending and palette arrival. Exact clocks, event ages, seeds and discrete identifiers remain exact. Existing integrated movement clocks and input envelopes are retained.
- Colour-front history survives seeks and track changes. Palette responses ease from the live values. Particle shading interpolates between modes instead of switching at a threshold.
- Text protection now fades through the same previous/current exclusion fields in the body, particles and final lens. Previously only particle culling faded, allowing the body/lens to darken instantly on navigation. The shared fade takes about 500 ms and retains the existing per-frame bound.
- Quality still fades particle cohorts. Quality-driven DPR changes wait until transport is not playing. Explicit viewport changes still resize the framebuffer.
- The live canvas fades over an opaque poster. Simultaneously fading both layers previously produced a brightness dip halfway through the dissolve.

Validation:

| Check | Result |
| --- | --- |
| node scripts/test.mjs | 88 passed |
| pnpm check | 0 errors, 0 warnings; 6 existing deprecation hints |
| pnpm build | Passed, including public HTML and PWA checks |
| Eager home JavaScript | 89,504 → 89,458 bytes; renderer remains lazy |
| Home idle/playing | 1440×900, 1920×1080, 1280×720, 375×812 |
| First paint without JavaScript | Correct home poster and visible ready player |
| Reduced motion | Poster retained; ready player usable |
| Detector capture | Median 30.03 fps |
| Playing render performance during final detector | Median 60 fps; GPU 3.98 ms |

Evidence is in artifacts/landing-polish/ (eight idle/playing production screenshots plus a JavaScript-disabled first-paint screenshot, layout assertions, eager-byte manifests and check logs) and artifacts/jumps/. Screenshots from production contain no development navigation. The screenshot script also exercised the same layouts against the development build.

The original capture produced 51 raw median-threshold candidates; examining neighbouring frames identifies three isolated cuts, with most other candidates representing sustained travel. The final capture produced only two candidates, both during the deliberately requested viewport resize, and zero unexpected jump flags. Both image pairs and the full canvas recording are retained. Intermediate captures remain available as after-initial, after-exclusions and after-camera. comparison.json records the totals and performance.

The detector compares mean RGB differences on a 160×90 sample at up to 30 fps against 4× a trailing median, with a 0.8/255 noise floor. It retains every candidate before checking neighbouring motion; sustained glides are distinguished from impulses rather than discarded by increasing the threshold. The final video includes the displayed poster/canvas dissolve, actual native song and mix excerpts, route changes, two seeks, pause/resume, track change, F entry/exit, delayed storyboard responses and a phone resize.

Rerun with a development server running:

```sh
node scripts/detect-jumps.mjs --label=after
node scripts/verify-landing-polish.mjs
```

Set LAB_URL to use another local server. The detector needs development module URLs; the screenshot check also works against a production preview. Native Chrome is used through the existing visual-browser helper. No extra browser/video packages are required; video uses the browser’s MediaRecorder.

These are bounded excerpts, not an uninterrupted full-length song/mix test. Performance is from this Mac’s Chrome, not physical-phone hardware. The detector is evidence for this scenario, not a guarantee about every future recording or GPU.

Decisions D-LANDING-001 and D-LANDING-002 cite Brian’s request and identify the superseded choices. No wording decision is required: the suggested descriptor is implemented and can be changed later.

Changes remain local and uncommitted. Another active chat is editing the same player/scene files; its uncommitted cue/layer and focus-mode work has been preserved. Creating the requested two commits from whole shared files would also capture that work. No deployment was performed.
