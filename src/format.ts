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

/** A value for the big-number form: a prefix (currency), the numeral, and a unit word set smaller. */
export function bigParts(value: number, unit: string): { prefix: string; number: string; suffix: string } {
	const num = (v: number) => (Math.abs(v) >= 100 ? Math.round(v).toLocaleString('en-US') : Math.abs(v) >= 10 ? v.toFixed(1).replace(/\.0$/, '') : v.toFixed(2).replace(/\.?0+$/, ''));
	if (unit === 'percent') return { prefix: '', number: num(value), suffix: '%' };
	if (unit === 'rank') return { prefix: '', number: ordinal(Math.round(value)), suffix: '' };
	if (unit === 'USD') return { prefix: '$', number: num(value), suffix: '' };
	const m = unit.match(/^USD (million|billion|thousand)$/);
	if (m) return { prefix: '$', number: num(value), suffix: ` ${m[1]}` };
	if (unit === 'index' || unit.startsWith('index')) return { prefix: '', number: value.toFixed(2), suffix: '' };
	return { prefix: '', number: num(value), suffix: unit ? ` ${unit}` : '' };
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
