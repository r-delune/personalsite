# Living faces

Plan 59 E / plan 55, with the 1 December amendment. Implementation complete, visual and performance certification pending.

Five face choices are added to the existing catalogue. All start available with improv unchecked. None replaces an existing face or becomes a track default automatically. Existing face IDs and shaders stay intact, including off-but-previewable contours. Brian selects these in Section techniques or uses Solo in Tools → Technique catalogue.

| ID | Suggested world | Character |
|---|---|---|
| face-soft-cloud | Drift | Soft warm/cool clouds, gently parting at the signature |
| face-wet | Rain | Moving dark pools with small, soft day-side reflections |
| face-living-bands | Storm | Fuzzy latitude bands, strongest differential rotation |
| face-deep-glass | Ocean | Low-frequency colour and a broad reflection |
| face-cracks | Ember | Soft ridged seams with signature warmth |

The optional shader samples warped FBM at a rotating sphere normal, with native-clock differential motion and no screen-space grid. Three octaves on desktop and two on mobile keep the added work bounded. The selected family blends over the existing body. The grain shell and other selectable effects remain intact. Daylight moves slowly with native track time, and the family paint's night illumination is 6% of daylight. Existing additive highlights can remain above that floor when separately selected.

Bass changes pattern contrast between 0.85 and 1.15, without changing global exposure. Palette endpoints use exactly the particle world's linear ramp, interpolated over three native seconds. The signature grows once at the world signature or first peak, then returns over six seconds. Pauses and seeks reconstruct the same clock, light and signature. Reduced motion freezes the new rotation/light/signature and uses neutral bass contrast.

The existing storyboard has a Measure living face button. Solo a family, pause, then measure. It temporarily probes the body pass at the screen's native device-pixel ratio, alternates warmed on/off queries, reports eight pairs and restores the review resolution. The result includes physical pixel dimensions and the 1.5 ms budget. No number is reported when timer queries are unavailable.

Two export controls live in the catalogue: Record living face for 20 seconds (requires uninterrupted native playback and the chosen Solo), and Download terminator sheet (paused native positions 0/30/60/90, restored afterward). These capture the real canvas and change no authoring data.

Verification: 459 portable tests pass, check has no errors or warnings, build and privacy scan pass. Full-resolution M1 timing, five 20-second clips, the terminator sheet, shader/browser rendering and physical-phone performance remain unchecked because browser-control tools are unavailable. The export and measurement controls are implemented, not claimed as executed. No protected files were written, and nothing was pushed or deployed.
