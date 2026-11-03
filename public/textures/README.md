earth-land.png is a 512 × 256 equirectangular land mask derived from Natural Earth 1:110m land polygons (public domain).
Source: https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_110m_land.geojson
License: https://www.naturalearthdata.com/about/terms-of-use/

Surface-world revision (2026-11-03): R retains land coverage; G stores a short
land-side coast-distance falloff for sparse settlement grains, B is reserved,
and A is opaque. Rebuild with `node scripts/bake-earth-coast.mjs` (idempotent).
The PNG decodes to 512 × 256 × 4 = 524,288 bytes (0.5 MiB); mipmaps are disabled.
Fetch/upload are lazy and gated by an Earth passage or explicit lab preview.
Literal blue/green is a development flag pending D-090 approval; normal Earth
uses the coolest/warmest cover tones. Phone/low-quality paths omit body sampling.
