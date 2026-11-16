# Vũ studio and storyboard

## Render and project inventory

| Track | Selected recording · length · tags | Exists | Linked set | Convention locators | Missing versions / unresolved set paths | Set saved after newest render |
| --- | --- | --- | --- | --- | --- | --- |
| Outhere | `Outhere_DN2.mp3` · 1:44 · dn2 | Yes | `Outhere_DN2.als` | none (7 Live) | 1 / 31 | No |
| Kohnut Charm | `kohnut charm (kohlanta) - end_dn.mp3` · 9:42 · dn | Yes | `kohnut charm (kohlanta) - end.als` | none (2 Live) | 0 / 147 | No |
| Cloud Again | `cloudagain_cm26_safe.mp3` · 5:07 · cm26, safe | Yes | `CLOUDAGAIN_CM26.als` | none (9 Live) | 0 / 279 | No |
| Sometimes Rain++ | `sometimes rain++_dn1_SAFE.mp3` · 4:32 · dn1, safe | Yes | `sometimes rain++_dn1_SAFE.als` | none (9 Live) | 0 / 31 | Yes |
| Roundy DN | `roundy123_dn1.mp3` · 3:57 · dn1 | Yes | `roundy123_dn1.als` | none (10 Live) | 0 / 5 | No |
| Eve | `eve (Seoul).mp3` · 6:00 · — | Yes | `eve (Seoul).als` | none (2 Live) | 0 / 220 | Yes |
| Atlya | `atlya2_dn_mycm.mp3` · 7:09 · dn, mycm | Yes | `atlya.als` | none (0 Live) | 0 / 62 | No |
| AiMB | `NIMAH GONE_dn_creep_dn3.mp3` · 4:11 · dn3 | Yes | `NIMAH GONE_dn_creep_dn3.als` | none (8 Live) | 0 / 256 | Yes |
| Sa Pa | `AMBO_X1s21_cm26_SAFE.mp3` · 7:33 · cm26, safe | Yes | `AMBO_X1s21_cm26_SAFE.als` | none (17 Live) | 0 / 12 | No |

The locator parser recognised zero convention markers in these sets. Atlya has no Live locators. The other counts include working labels ignored by the parser. Outhere has seven time-verified Plan E anchors in its private authoring. The file-ref count deduplicates paths and checks absolute and project-relative references on disk, omitting factory-library references. Ableton may resolve additional references through its media search. The timestamp comparison includes clips and alternate renders.

**Published** — Cloud Again → Roundy DN.

**Private draft (49:56)** — Outhere → Kohnut Charm → Cloud Again → Sometimes Rain++ → Roundy DN → Eve → Atlya → AiMB → Sa Pa.

Seven additions in draft order are Outhere, Kohnut Charm, Sometimes Rain++, Eve, Atlya, AiMB, Sa Pa. Cloud Again moves from 1 to 3 and Roundy DN from 2 to 5. Zero removals. The worksheet, studio master list, /albums studio draft panel and dev storyboard read the same private order.

**Brian's Cloud Again choice** — `cloudagain_cm26_safe.mp3` at 5:07 is selected. `CLOUDAGAIN_CM26.mp3` at 7:13 remains an alternative with its WAV master. The working project association now points to `CLOUDAGAIN_CM26.als` via device/inode and SHA-256. Compare both renders before release.

## Plan 17 refresh

- Outhere relinked to the imported copy by SHA-256. This is the same 1:44 selected recording; the 0:56 CM26 clip is an alternative. Malay and Flaming Monks remain flagged as missing.
- Sa Pa, AiMB, Roundy DN, Sometimes Rain++, Cloud Again, Sick in Bansko, Xmastechno, stay sharp, Zeroplusone and Reflecto selected the proposed newer versions. Eleven selected identities, including the Outhere relocation, were analysed successfully.
- Roundy CM26 at 2:24 exceeds both automatic clip thresholds and remains an unselected alternative. Atlya CM26 and Outhere SAFECM261 are clips. Chloe entered the inventory as an unreviewed clip with no album and no auto-selection. The Sick In Bansko `NOTGREAT` render stayed unselected.
- The dry run proposed an extra Electrocratloe selection outside Plan 17. It was held during apply. The dry run and apply output their decisions to the ignored studio match report.
- Zeroplusone measures 6:38 on this disk versus 5:19 in the plan. The file and match follow the proposed name. Projects with no unique exact-stem candidate kept their existing link.
- Plan 17's worksheet scan/apply panel, overrides, version picker and exact locator-change badges are pending. The worksheet shows selected length and tags, new render, clip, missing selection and set-save timing.

## Cards and runtime

- Outhere's seven reviewed sections were copied into private shot cards with `looks-right` status. Its relinked analysis rebuilt against the verified Plan E source hashes and retains the seven sections.
- The board shows the private running order, selected versions, locator counts, notes and reviewed Outhere cards. The remaining tracks show draft cards pending.
- Sa Pa moved from 16:53 to 7:33. Its new render got fresh score and moments. The synthetic re-anchoring test covers kept, moved, orphaned, new and manual re-anchor states. No previous Sa Pa shot cards were available to re-anchor in the library.
- Soft peaks use 0.5 through the runtime's common strength field for storm, rain, river and corona. Corona already maps to storm with a 0.6 multiplier. The album ladder input is available to the compiler.
- Plan 18's table and five rules were unavailable. Album seeding, rule warnings, draft generation, remaining cards, a still cache and PNG sheets are pending. The board remains read-only and lacks still rebuilding, an editable timeline and continuous album playback. Rain texture and paired M1 GPU measurements remain pending.

Decisions D-109 through D-111 are proposed pending studio review.

## Verification

- `MIX_PYTHON=/usr/local/bin/python3.11 npm test` passed all 248 tests. The phone integration test ran with loopback enabled.
- `npm run check` completed with zero errors and zero warnings. `npm run build` completed and verified 46 production pages. The output contained no storyboard route, worksheet visual notes field or selected Cloud Again filename.
- The album fixture, shot-card fixture and seven Outhere cards passed the JSON schemas. The local route smoke test found nine strips and seven reviewed cards, confirmed the worksheet order and Outhere visual stage, and checked the draft album panel and phone-gateway denial.
- Playback launch from a card, touch behaviour at 390 px, and access through an actual Tailscale device still need hands-on review.
- Rain can stay signature-only while the existing rain uniforms are evaluated for continuous texture. Enable a continuous motif only after interleaved M1 measurements meet the +0.3 ms GPU budget.
