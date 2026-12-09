import type { Block, PostDesign, SiteSettings, TheoremKind } from './types';
import { MathCtx, makeMathCtx } from './math/katex';
import { Numbering, buildNumbering } from './math/numbering';

export interface RenderCtx { math: MathCtx; numbering: Numbering; kinds: TheoremKind[]; qed: string; snippets: Record<string, string>; preview?: boolean;
  /** Admin editor only: show LaTeX source instead of rendered maths. Never set by the public site or the /preview route. */
  rawMath?: boolean }
/** One place that turns settings + article into everything the renderers need (macros, numbering, theorem kinds). */
export function buildRenderCtx(s: SiteSettings, blocks: Block[], opts: { macros?: string; design?: PostDesign; snippets?: Record<string, string>; preview?: boolean } = {}): RenderCtx {
  const d = opts.design?.numberSections;
  const numberSections = d === 'yes' ? true : d === 'no' ? false : s.math.numberSections;
  return {
    math: makeMathCtx(s.math, opts.macros || ''),
    numbering: buildNumbering(blocks, { ms: s.math, numberSections }),
    kinds: s.math.theoremKinds, qed: s.theme.math.qed || '∎', snippets: opts.snippets || {}, preview: opts.preview,
  };
}
