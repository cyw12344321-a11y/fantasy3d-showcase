# Natural island materials — 11 December 2026

All six source assets are published by Poly Haven under **CC0 1.0 Universal**.
Official license: https://polyhaven.com/license
CC0 legal text: https://creativecommons.org/publicdomain/zero/1.0/legalcode

| Source | Artist | Applied in this game |
|---|---|---|
| [Bark Brown 01](https://polyhaven.com/a/bark_brown_01) | Rob Tuytel | Trunks and branches of the 48 coastal trees |
| [Shrub 03](https://polyhaven.com/a/shrub_03) | Rico Cilliers | One leaf extracted from the photographic diffuse and opacity atlas |
| [Sparse Grass](https://polyhaven.com/a/sparse_grass) | Amal Kumar | Soil, grass and roots beneath the existing three-dimensional meadow |
| [Rock 01](https://polyhaven.com/a/rock_01) | Rob Tuytel | Stone chess table and stools |
| [Grass Medium 01](https://polyhaven.com/a/grass_medium_01) | Rico Cilliers / Rob Tuytel | Near 139-triangle grass tufts; far 18-triangle curved tuft cards |
| [Tree Small 02](https://polyhaven.com/a/tree_small_02) | Rico Cilliers | Source-authored tree structure and leaf placement; near/far static game model |

## Preparation

Colour maps were resized to 1024 square and OpenGL normal maps to 512 square, then encoded as WebP. The leaf uses a 256 square RGBA crop of atlas rectangle (25,308)–(335,674); the largest alpha component retains its soft edge and removes neighboring atlas fragments. The source model is not included.

`source-manifest.json` records the original download URLs and checksums, transformations, shipped bytes and SHA-256 values. The game serves every shipped file from its own assets directory and content-versioned cache. Source websites are not contacted during play.

Maps load as an optional visual enhancement. Existing coloured materials remain if a download fails. The leaf geometry switches from rounded opaque leaves to the curved photograph only after successful texture loading; there is no transparent rectangle fallback. Tree and grass batching, navigation, collision and chess rules are preserved. The chessboard and piece glyph textures retain their original materials.

## Rainforest geometry and placement

The tree asset retains all 2,437 source leaf-cluster placements at near detail while simplifying wood separately. Four photographic source clusters are packed into a transparent 1K atlas. Near geometry has 17,046 triangles; distant geometry has 1,989 triangles. The single GLB embeds both texture atlases.

The existing 48 trees remain; 204 deterministic grove trees form 18 irregular groves. Temple access, a central trail, the chess area and all three rest pavilions retain clear approaches. The shared navigation tree list uses an 8-metre spatial grid for collision queries. Broadleaf understory and grass are drawn in camera-local batches with stable world positions.
