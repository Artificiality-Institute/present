/**
 * Every colour and font a recipe uses, named by role and pointing at the Index's chart tokens
 * (style/design-system/charts.css), whose values are the design kit's palette slots. Recipes never
 * carry a hex: a palette switch in the kit recolours every chart. The frame renderer resolves these
 * variables to literal values when it writes a standalone SVG (site/scripts/render-frames.mjs).
 */
export const EMPH = 'var(--chart-emphasis)';
export const SECOND = 'var(--chart-secondary)';
export const CONTEXT = 'var(--chart-context)';
export const CONTEXT_STRONG = 'var(--chart-context-strong)';
export const FAINT = 'var(--chart-context-faint)';
export const GRID = 'var(--chart-grid)';
export const ZERO = 'var(--chart-zero)';
export const TEXT = 'var(--chart-text)';
export const MUTED = 'var(--chart-text-muted)';
export const PAPER = 'var(--chart-dot-fill)';
export const ON_EMPH = 'var(--chart-on-emphasis)';
/** the parts of a stacked bar, strongest first */
export const PARTS = ['var(--chart-part-1)', 'var(--chart-part-2)', 'var(--chart-part-3)', 'var(--chart-part-4)'];

export const LABEL = 'var(--chart-font-label)';
export const NUM = 'var(--chart-font-number)';
export const SERIF = 'var(--chart-font-subtitle)';
export const DISPLAY = 'var(--chart-font-headline)';
