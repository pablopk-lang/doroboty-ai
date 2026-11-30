# Runtime typography

Since 2026-11-30 the application uses the Ciepły terminal typography: `geist-variable.woff2` (Geist) and `geist-mono-variable.woff2` (Geist Mono), variable weight 100–900, copied from the npm package `geist` 1.9.2 (`dist/fonts/geist-sans/Geist-Variable.woff2`, `dist/fonts/geist-mono/GeistMono-Variable.woff2`). License: SIL OFL 1.1, `GEIST-LICENSE.txt` beside the fonts. Loaded through Vite from `src/app/globals.css`; no remote font requests. Geist Serif is no longer loaded.

## Retained historical assets

# Timeless Sans Variable

`timeless-sans-variable.woff2` is the free Timeless Sans variable font served by the official
[Timeless Type](https://timeless.co/type) website. The vendor describes the Timeless family as
free for personal and commercial use.

The previous runtime used the Grotesk cut with `STYL` and `ital` pinned to `0`. These are existing implementation assets, not the target for new headings. Follow the accepted [design-system integration guide](../../../docs/design-system/README.md), which supplies local Geist Serif Regular and its license.

## Web-optimized Grotesk

`timeless-grotesk-web-variable.woff2` is generated from the original asset by
pinning `STYL=0` and `ital=0`, matching the existing global theme settings. It keeps
all 417 mapped Unicode characters, glyph coverage and the weight axis (300–800),
while discarding unused stylistic/italic interpolation. The original is retained.

Generate with FontTools `varLib.instancer` using those axis values and WOFF2 output;
preserve timestamps for repeatability. FontTools is asset tooling, not a runtime dependency.
These retained Timeless assets are no longer loaded by the application.
