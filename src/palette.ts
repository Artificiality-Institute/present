/**
 * Every colour and font a recipe uses, named by role and pointing at the design kit's chart roles
 * (@artificiality/design-kit, css/charts.css, version 1.1.0 or later), whose values are the kit's
 * palette slots. Recipes never carry a hex: a palette switch in the kit recolours every chart. An
 * app that writes a standalone SVG resolves these variables to literal values when it does so.
 */
export const EMPH = 'var(--chart-emphasis)';
export const SECOND = 'var(--chart-secondary)';
export const CONTEXT = 'var(--chart-context)';
export const CONTEXT_STRONG = 'var(--chart-context-strong)';
export const FAINT = 'var(--chart-context-faint)';
/** only where the sign is the message: a rise and a fall (diverging_range) */
export const POS = 'var(--chart-positive)';
export const NEG = 'var(--chart-negative)';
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
/** a sequential ramp, light to dark, for the classes of a map (the kit's chart roles from 1.4.0; its palette's ramp before that) */
export const SEQ = [1, 2, 3, 4, 5].map((i) => `var(--chart-seq-${i}, var(--seq-${i}))`);
