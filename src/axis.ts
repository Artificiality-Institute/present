/**
 * The value axis of a chart drawn over time (line, small multiples, waves), and its year labels.
 *
 * The rule (chart style guide, rule 5): a picture must not make a change look larger than it is.
 *  - A measure with a meaningful zero (a share, a count, a rate, money) starts at zero whenever the data would
 *    still fill at least a quarter of the chart's height (`LEAST_SHARE`).
 *  - Only when zero would press the data into less than that is the axis cut to the data.
 *  - A score has no meaningful zero: its chart names the whole scale it is measured on (`scale`, such as 1 to 5)
 *    and the axis runs from one end of it to the other.
 */

/** the least share of the chart's height the data may fill on an axis that starts at zero */
export const LEAST_SHARE = 0.25;

/** The axis for values from `lo` to `hi`. `scale` is the whole scale of a score; `zero` forces a start at zero. */
export function valueDomain(lo: number | undefined, hi: number | undefined, opts: { scale?: [number, number] | null; zero?: boolean } = {}): [number, number] {
	const { scale, zero = false } = opts;
	if (scale && scale[1] > scale[0]) return [Math.min(scale[0], lo ?? scale[0]), Math.max(scale[1], hi ?? scale[1])];
	if (lo === undefined || hi === undefined) return [0, 1];
	if (lo >= 0 && (zero || lo === 0 || (hi > 0 && (hi - lo) / hi >= LEAST_SHARE))) return [0, hi + hi * 0.06 || 1];
	if (zero) lo = Math.min(0, lo);
	if (lo === hi) hi = lo + 1;
	const pad = (hi - lo) * 0.06;
	return [lo - pad, hi + pad];
}

/**
 * Where to print years under a time axis that is labelled in years: the first day of each year in the domain,
 * so no year is printed twice. A domain that opens within a few weeks of a new year keeps that year, at its
 * left edge. More years than `max` are thinned evenly.
 */
export function yearTicks(domain: [Date, Date], max: number): Date[] {
	const [a, b] = domain;
	const out: Date[] = [];
	for (let yr = a.getUTCFullYear(); yr <= b.getUTCFullYear(); yr++) {
		const d = new Date(Date.UTC(yr, 0, 1));
		if (+d >= +a) { if (+d <= +b) out.push(d); }
		else if (+a - +d <= 45 * 86400000) out.push(a);
	}
	const step = Math.max(1, Math.ceil(out.length / Math.max(1, max)));
	return out.filter((_, i) => i % step === 0);
}
