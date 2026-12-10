# Rainforest island verification — 11 December 2026

Target: the existing mainland Quiet Temple game, `cyw12344321-a11y/fantasy3d-showcase`. This release upgrades vegetation and stone furniture with downloaded CC0 source assets and preserves the existing interactive game.

## Delivered

- 252 trees: 48 existing records retained exactly, plus 204 trees in 18 deterministic groves.
- Real source tree structure, photographed foliage and bark, instanced near/far detail (17,046 / 1,989 triangles per tree).
- Photographic grass: 139-triangle near tufts and 18-triangle distant curved cards, shared 1K RGBA atlas, stable world-space placement, camera-local staging and compact-device settings.
- Broadleaf ground cover, softly blended soil/grass material and a central cleared trail.
- Weathered stone finish on the chess table and stools, with the original board, glyphs, geometry and chess interaction retained.
- Same-origin files and revision cache. Ten added runtime assets total 3,826,659 bytes (3.83 MB decimal; 3.65 MiB). No source-site calls during play.

## Executed checks

- Actual GLB accessors, attributes, images, indices, geometry scale and tree trunk collision fit; failure paths restore visible fallback trees.
- Near/far tree hysteresis, distance culling, grounded roots, shared map ownership, and malformed/load-failure paths.
- Grass JSON/image failure fallback, valid UV/index data, stationary cache, stable transforms across cache moves, long jumps and snow/clear restoration.
- 57 exact Three.js r186 material/depth shader programs compile and link on EGL/OpenGL ES, including fog, shadows, lighting and texture arrival variants. The report records the final scene hash.
- 7,756 spatial-hash/full-scan navigation comparisons; all new trunk centres and 816 edge samples block movement; 156 central corridor segments, landmark detours and six pavilion seat paths remain traversable.
- Stone material lifecycle checks and the existing 16 chess rules/collision plus 16 DOM/UI interaction checks pass.
- Blender re-import renders inspect actual tree/stone assets, and runtime geometry/UV/map exports provide the vegetation scene comparison. These are material/model checks rather than live game screenshots.

## Practical limits

No controllable physical phone was available. Phone frame rate, clothing/sitting appearance and full real-device WebGL interaction have not been certified by these checks. EGL shader compilation and Blender rendering are not a replacement for a phone playtest. The update is a substantial realistic-vegetation pass; it is not a claim of photographic identity with a real island or identical quality to a large native game.

## Evidence

See the adjacent JSON reports. Source URLs, artists, CC0 terms, download hashes and shipped hashes are recorded in `assets/nature/source-manifest.json` and `assets/nature/SOURCES.md`.
