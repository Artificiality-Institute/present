/** Number formatting for data values: mono font, as few digits as the message needs. */
export function fmt(value: number, unit: string): string {
	if (unit === 'percent') return value.toFixed(1);
	if (unit === 'index') return value.toFixed(2);
	if (unit === 'USD') return '$' + Math.round(value).toLocaleString('en-US');
	if (Math.abs(value) >= 1000) return Math.round(value).toLocaleString('en-US');
	if (Math.abs(value) >= 100) return value.toFixed(0);
	return value.toFixed(2).replace(/\.?0+$/, '');
}

export function unitLabel(unit: string): string {
	return { percent: '%', index: '', USD: '', jobs: ' jobs', persons: '' }[unit] ?? ` ${unit}`;
}

export function ordinal(n: number): string {
	const s = ['th', 'st', 'nd', 'rd'];
	const v = n % 100;
	return n + (s[(v - 20) % 10] ?? s[v] ?? s[0]);
}

/** Axis ticks: integers when every tick is whole, else the unit's usual digits. */
export function fmtTick(value: number, unit: string, ticks: number[]): string {
	if (ticks.every((t) => Number.isInteger(t))) return Math.abs(value) >= 1000 ? value.toLocaleString('en-US') : String(value);
	return fmt(value, unit);
}

/** Money as the unit list writes it: a currency code, then a scale ("USD", "USD billion", "EUR million"). */
const MONEY = /^(USD|EUR|GBP)(?: (thousand|million|billion|trillion))?$/;
const SIGN: Record<string, string> = { USD: '$', EUR: '€', GBP: '£' };

/** A value for the big-number form: a prefix (currency), the numeral, and a unit word set smaller. */
export function bigParts(value: number, unit: string): { prefix: string; number: string; suffix: string } {
	const num = (v: number) => (Math.abs(v) >= 100 ? Math.round(v).toLocaleString('en-US') : Math.abs(v) >= 10 ? v.toFixed(1).replace(/\.0$/, '') : v.toFixed(2).replace(/\.?0+$/, ''));
	if (unit === 'percent') return { prefix: '', number: num(value), suffix: '%' };
	if (unit === 'rank') return { prefix: '', number: ordinal(Math.round(value)), suffix: '' };
	const m = unit.match(MONEY);
	if (m) return { prefix: SIGN[m[1]], number: num(value), suffix: m[2] ? ` ${m[2]}` : '' };
	if (unit === 'index' || unit.startsWith('index')) return { prefix: '', number: value.toFixed(2), suffix: '' };
	return { prefix: '', number: num(value), suffix: unit ? ` ${unit}` : '' };
}

/**
 * Several big numbers set side by side, each with the same number of digits after the point as the others in its
 * unit: the most any of them takes on its own ("6.7%" and "12.0%", not "6.7%" and "12%"). Two numbers shown together
 * are read against each other, and a missing ".0" reads as a different precision (Dave, 2026-11-27). A number of 100
 * or more is printed whole, as bigParts prints it, and is left as it is; so are ranks and indexes.
 */
export function bigPartsAlike(values: { value: number; unit: string }[]): { prefix: string; number: string; suffix: string }[] {
	const parts = values.map((v) => bigParts(v.value, v.unit));
	const places = (s: string) => s.split('.')[1]?.length ?? 0;
	const most = new Map<string, number>();
	values.forEach((v, i) => most.set(v.unit, Math.max(most.get(v.unit) ?? 0, places(parts[i].number))));
	return parts.map((p, i) => {
		const { value, unit } = values[i];
		const d = most.get(unit) ?? 0;
		if (unit === 'rank' || unit === 'index' || unit.startsWith('index') || Math.abs(value) >= 100 || places(p.number) >= d) return p;
		return { ...p, number: value.toFixed(d) };
	});
}

/**
 * A value as a cell of a table prints it (bar_table): a share with its sign, money with its sign and scale, anything
 * else as the number alone, since the column's heading or the subtitle names the unit. `whole` says every value in the
 * table is a whole number, and then shares are printed as the source printed them ("63%", not "63.0%").
 */
export function cellValue(value: number, unit: string, whole = false, headed = false): string {
	if (unit === 'percent') return (whole ? String(value) : value.toFixed(1)) + '%';
	// `headed`: the column's heading names the unit, so money keeps its sign and leaves the scale to the heading
	if (MONEY.test(unit)) { const b = bigParts(value, unit); return (value < 0 ? '−' : '') + b.prefix + b.number.replace(/^-/, '') + (headed ? '' : b.suffix); }
	return fmt(value, unit);
}

/** A period as a heading: "2026", "Mar 2026", "15 Mar 2026", "Q1 2026"; anything else as it is written. */
export function periodLabel(p: string): string {
	const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
	let m: RegExpMatchArray | null;
	if ((m = p.match(/^(\d{4})Q([1-4])$/))) return `Q${m[2]} ${m[1]}`;
	if ((m = p.match(/^(\d{4})-(\d{2})-(\d{2})$/)) && +m[2] >= 1 && +m[2] <= 12) return `${+m[3]} ${MONTHS[+m[2] - 1]} ${m[1]}`;
	if ((m = p.match(/^(\d{4})-(\d{2})$/)) && +m[2] >= 1 && +m[2] <= 12) return `${MONTHS[+m[2] - 1]} ${m[1]}`;
	return p;
}

/** Break a sentence into lines of at most `maxChars` characters (word boundaries), for SVG text. */
export function wrapText(text: string, maxChars: number, maxLines = 4): string[] {
	const out: string[] = [];
	let line = '';
	for (const w of text.split(/\s+/)) {
		if ((line + ' ' + w).trim().length > maxChars && line) { out.push(line); line = w; } else line = (line + ' ' + w).trim();
	}
	if (line) out.push(line);
	if (out.length > maxLines) { const kept = out.slice(0, maxLines); kept[maxLines - 1] = kept[maxLines - 1].replace(/\W*$/, '') + '…'; return kept; }
	return out;
}
