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
