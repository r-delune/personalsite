# Brian's visual ideas

_Kept by Claude. Every visual idea Brian offers goes here with where it stands. Agents: read this before proposing or removing techniques. Add new ideas with the date; never delete one, change its status instead._

Status: **built** (in the code, may still need tuning), **planned** (in a plan), **open** (not yet planned), **parked** (Brian said later), **changed** (Brian changed his mind, with what replaced it).

## Rhythm and time
| Idea | Said | Status |
|---|---|---|
| Something happens every 16, 32 and 64 bars, biggest at the locators | 1 Dec | built for Sometimes Rain++ (phrase clock, `43c81a8`), planned for all tracks (plan 61 D, I) |
| A pulse: a subtle rhythmic element connecting the music to the listener, e.g. a glow pulsing at half-time BPM | 1 Dec | planned (plan 61 C). The first version (beat arc on the rim) is too subtle |
| Things firing across the globe on every beat | 1 Dec | built as the bar arc, too subtle; planned (plan 61 C) |
| Never sudden: every change eases, in time with the music | 1 Dec | built (`ae55369`) |
| A visible change at every locator, at least a change in the glow behind the globe | 1 Dec | planned (plan 61 D) |
| Evolution: never the same thing for 10 seconds or more | 1 Dec | planned (plan 61 D) |
| Read BPM from the Ableton projects, including tracks with two tempos (don't over-architect) | 1 Dec | built for Sometimes Rain++, planned for all (plan 61 H) |

## Light and perspective
| Idea | Said | Status |
|---|---|---|
| Light coming from behind the globe, with many phases, types and intensities | 1 Dec | built (phrase clock: eclipse glow and rim) |
| Perspective shifts, sparingly, mid-song, then back to the main globe | 1 Dec | built for Sometimes Rain++, planned for most tracks (plan 61 I) |
| Effects tied to a perspective, e.g. beams firing from the top when looking over the globe | 1 Dec | built (beams). Brian: flicker less, wider rays (plan 61 F) |
| Sharpness of the landing-page globe in the album, not blur | 1 Dec | planned (plan 61 B) |

## Big moments, later in songs and the album
| Idea | Said | Status |
|---|---|---|
| Black hole: the planet fades and a swirling mass is left | 29 Nov, 1 Dec | built for Sometimes Rain++, planned for tracks 6 to 9 (plan 61 I) |
| p5-style organic noise texture briefly filling the whole background | 1 Dec | built (texture takeover), planned for tracks 6 to 9 |
| Later stages and later tracks get the more dramatic effects | 1 Dec | planned (plan 61 I) |
| Reveals: slime mould, recursive tree, Mandelbrot, inside or outside the globe in late sections | 30 Nov | built (plan 56), too faint to see (plan 60) |
| Later in the album the globe can give way to other scenes | late Nov | open |
| Particle storms behind the globe at peaks (from the Luminous Bazaar p5 sketches) | Nov | changed: Brian disliked the burst (30 Nov), maybe revisit |
| Rising particles as an emotive moment | late Nov | built (device `rising`, catalogue) |

## Openings and particles
| Idea | Said | Status |
|---|---|---|
| A title screen: animated words with the track name (maybe "View" and the name), not complete darkness | 1 Dec | planned (plan 61 G) |
| The globe's outline forms in particles first, slowly, then a round shroud of particles | 1 Dec | planned (plan 61 G) |
| Particles circling the globe and spiralling outward towards the viewer, with a gradient | 1 Dec | planned (plan 61 G) |
| Space between the globe and the swirling particles, nothing covering the face | 1 Dec | planned (plan 61 E) |
| Rain heavier behind the globe; mist and rain not covering the planet | 30 Nov, 1 Dec | built (rain world), planned (plan 61 E) |
| Per-particle colour gradients; play with count, density, size | 30 Nov | built (plans 52, 53) |
| Organic Perlin-style flowing lines, several kinds of rain with parallax | Nov | partly built (worlds, curl noise) |

## Worlds, songs and variety
| Idea | Said | Status |
|---|---|---|
| Snow for Cloud Again: the globe alone, first flakes one by one, a 4/4 pulse when the drums come in | 30 Nov | built (plan 56). Needs: snow only (no rain), full screen, mostly behind the globe |
| Spread the techniques evenly across the album as defaults, rearrangeable in the storyboard | 30 Nov | built (worlds, reveals, catalogue) |
| Other songs get an improvised storyboard from the same techniques | 30 Nov | built (plan 57). Gentle changes in the browse view planned |
| Keep all past work; decide in the storyboard which techniques stay | 1 Dec | built (catalogue, plan 58) |
| Mist only sparingly; glow washes back as moments; no rings ("Saturn") | 30 Nov, 1 Dec | built (catalogue statuses) |

## Working together
| Idea | Said | Status |
|---|---|---|
| Notes in the storyboard at the top, per section, skipping ahead | 1 Dec | built (`fa70e34`) |
| A picture with each note | 1 Dec | built (`d54e204`) |
| Click anywhere inside a section | 1 Dec | built (`d54e204`) |
| A way to iterate on notes as they go out of date | 1 Dec | planned (plan 61 A) |
| The server always up to date before a review pass | 1 Dec | built (`npm run dev` restarts itself, `.cache/restart-dev`) |

## Parked
- Instrument-layer analysis per track (drums, bass, pads, lead). Later.
- A per-song geo-locator with travel photos. Maybe later.
