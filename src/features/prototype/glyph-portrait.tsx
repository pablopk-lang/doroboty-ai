import { useEffect, useRef } from "react";
import { startGlyphPortrait } from "./glyph-portrait-engine";

/** Decorative face made of code glyphs; lives inside `.ct-hero--portrait` and uses it as its stage. */
export function GlyphPortrait() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!ref.current) return;
    return startGlyphPortrait(ref.current);
  }, []);

  return <canvas ref={ref} className="ct-hero__art" aria-hidden="true" />;
}
