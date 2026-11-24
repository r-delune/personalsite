# Ableton locator convention v2 — PROPOSED (Plan 26)

Names are case-insensitive. Everything after `#` is a comment. Plain working names are major boundaries and retain their words as section labels and private score notes. Plain names less than eight seconds apart merge to the later name. Duplicate labels and pure numbers within four seconds of another major are discarded. Explicit prefixed majors keep the existing strict validation. Unknown @ directives are ignored.

| Name | Meaning |
|---|---|
| `Intro`, `rain comes in` | Major boundary, no renaming needed |
| `== Intro` | Explicit major boundary |
| `== Drop 4` | Major with intensity 1–5 |
| `== Breakdown BREAK` | Break, rung 1 |
| `== Drop 5 PEAK` | Major containing the single peak |
| `PEAK` | Peak moment inside the current section |
| `~ pads in` | Palette shift, no motion |
| `@arc rise-fall` | Default arc; also slow-build, two-peak, plateau, fade |
| `@sig river` | Peak signature; also storm, rain, corona, none |

Errors block compilation: multiple peaks, intensity outside 1–5, unknown arc/signature, majors less than four seconds apart, non-finite or out-of-render times. Warnings: no peak (infer from score), majors less than 15 seconds apart, minor within two seconds of a major (merge), fewer than two majors, BREAK on the first major. There is always an implicit first section at zero. PEAK wins if a section is also marked BREAK.

The shared parser fixture is `tests/fixtures/locator-grammar.json`. F1 must copy it into ableton_manager and exercise the same cases. This repository does not change its SQLite database, planner, upload code or tempo-map reader.

## Personalsite inputs

Reviewed `/cues` markers take precedence. Local version-1 authoring may supply `structure` in the feed shape below, or use convention names on its existing `anchors` (whose `seconds` already include export origin). Without convention names, existing reviewed trial sections remain intact and the ladder itself is inferred. Feed structure takes precedence over detected sections. Invalid supplied structure fails rather than silently falling back.

```json
{"version":1,"majors":[{"t":0,"name":"Intro"},{"t":30,"name":"Drop","intensity":4}],"minors":[{"t":45,"name":"pads"}],"peak":60,"arc":"slow-build","sig":"river","source":"locators"}
```

`structure` is projected through the publication snapshot and player fixture without retaining private fields. The website consumes published seconds; F1 owns full tempo automation and export-offset conversion upstream. Local authored seconds are still verified by the existing authoring-v1 tempo/origin contract; variable-tempo local trials require an upstream seconds import/schema extension before authoring-v1 anchor timing can represent them.

Minor times snap to the nearest beat, merge within two seconds of majors, and have a four-second cooldown after snapping. A minor changes only cover-tone weighting using the section-hit commit curve. Convention minors and ignored labels never become new sections.

## Checklist

1. Name downbeat majors in plain words (or use `== name` for explicit grammar).
2. Mark PEAK exactly once.
3. Put BREAK on break majors.
4. Optionally mark `~` entries/harmony changes.
5. Use intensity or `@arc` if the structural ladder is wrong.
6. Run the upstream locator CLI once F1 is installed; fix errors. Run `npm run storyboards` and `npm run arcs:report` here for the visual compilation report.

Do not tune per-song looks. `/sky?ladder=1` enables the ladder; `?ladder=0` keeps the previous renderer path. The strip shows rung blocks, hatched breaks, peak diamond and minor ticks. The live control overlay reports rung and source. Legacy storyboards without `arc` remain unchanged.
