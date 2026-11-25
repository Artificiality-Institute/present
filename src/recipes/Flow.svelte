<script lang="ts">
	/**
	 * Flow: money moving between named parties. Those who pay stand on the left, those who are paid on the
	 * right, and a band joins each payer to each payee, as thick as the amount. A party that both pays and is
	 * paid stands on both sides, which is how money that goes round shows: the same name twice. Each party is
	 * named beside its bar with its total. The party the chart is about carries the colour: what it pays out in
	 * the emphasis colour, what it is paid in the secondary; every other band is context gray. It takes its own
	 * rows (`FlowRow`), not indicator rows.
	 */
	import type { FlowRow } from '../types';
	import { cellValue } from '../format';
	import { svgPoint } from '../pointer';
	import { EMPH, SECOND, CONTEXT, CONTEXT_STRONG, TEXT, MUTED, LABEL, NUM } from '../palette';
	import Tooltip from '../frames/Tooltip.svelte';

	let {
		rows,
		emphasis = '',
		unit = '',
		fromName = 'Pays',
		toName = 'Is paid',
		width = 720,
		height = 360,
		labelWidth = 190,
		fontScale = 1
	}: {
		rows: FlowRow[];
		/** the party the chart is about */
		emphasis?: string;
		/** the unit every amount is in, as the unit list writes it ("USD billion") */
		unit?: string;
		/** the few words above each side */
		fromName?: string; toName?: string;
		width?: number; height?: number; labelWidth?: number; fontScale?: number;
	} = $props();

	let svgEl = $state<SVGSVGElement | null>(null);
	let hovered = $state<number | null>(null);
	let pointer = $state<{ x: number; y: number } | null>(null);

	const fs = $derived(11 * fontScale);
	const fsHead = $derived(9 * fontScale);
	const flows = $derived(rows.filter((r) => r.value > 0));
	const whole = $derived(flows.every((r) => Number.isInteger(r.value)));
	const amount = (v: number) => cellValue(Math.round(v * 100) / 100, unit, whole);
	const total = $derived(flows.reduce((s, r) => s + r.value, 0));
	const top = $derived(fsHead * 2.4), bottom = $derived(4 * fontScale);
	const labelW = $derived(Math.min(labelWidth, width * 0.32));
	const bar = $derived(5 * fontScale);

	// one side of the chart: its parties, largest first, stacked with a gap, each as tall as its total
	function side(key: 'from' | 'to') {
		const totals = new Map<string, number>();
		for (const r of flows) totals.set(r[key], (totals.get(r[key]) ?? 0) + r.value);
		const names = [...totals.entries()].sort((a, b) => b[1] - a[1]).map(([nm]) => nm);
		const gap = Math.min(10 * fontScale, (height - top - bottom) * 0.35 / Math.max(1, names.length - 1));
		const k = total ? (height - top - bottom - gap * (names.length - 1)) / total : 0;
		let y = top;
		const at = new Map<string, { y: number; h: number; total: number }>();
		for (const nm of names) { const h = totals.get(nm)! * k; at.set(nm, { y, h, total: totals.get(nm)! }); y += h + gap; }
		return { names, at, k };
	}
	const left = $derived(side('from')), right = $derived(side('to'));
	// bands leave a payer in the order of their payees down the right side, and arrive in the order of their payers
	const bands = $derived.by(() => {
		const out = new Map<string, number>(), inn = new Map<string, number>();
		const order = flows.map((r, i) => ({ r, i }));
		const bySource = [...order].sort((a, b) => left.names.indexOf(a.r.from) - left.names.indexOf(b.r.from) || right.names.indexOf(a.r.to) - right.names.indexOf(b.r.to));
		const y0 = new Map<number, number>();
		for (const { r, i } of bySource) { const o = out.get(r.from) ?? 0; y0.set(i, left.at.get(r.from)!.y + o); out.set(r.from, o + r.value * left.k); }
		const byTarget = [...order].sort((a, b) => right.names.indexOf(a.r.to) - right.names.indexOf(b.r.to) || left.names.indexOf(a.r.from) - left.names.indexOf(b.r.from));
		const xa = labelW + bar, xb = width - labelW - bar, mx = (xa + xb) / 2;
		return byTarget.map(({ r, i }) => {
			const t = inn.get(r.to) ?? 0; inn.set(r.to, t + r.value * right.k);
			const a = y0.get(i)!, b = right.at.get(r.to)!.y + t, ha = r.value * left.k, hb = r.value * right.k;
			const role = emphasis && r.from === emphasis ? 'out' : emphasis && r.to === emphasis ? 'in' : 'rest';
			return { r, i, role, mid: [(xa + xb) / 2, (a + ha / 2 + b + hb / 2) / 2] as [number, number],
				d: `M${xa},${a.toFixed(1)} C${mx},${a.toFixed(1)} ${mx},${b.toFixed(1)} ${xb},${b.toFixed(1)} L${xb},${(b + hb).toFixed(1)} C${mx},${(b + hb).toFixed(1)} ${mx},${(a + ha).toFixed(1)} ${xa},${(a + ha).toFixed(1)} Z` };
		}).sort((p, q) => (p.role === 'rest' ? 0 : 1) - (q.role === 'rest' ? 0 : 1));
	});
	const fill = (role: string) => (role === 'out' ? EMPH : role === 'in' ? SECOND : CONTEXT);
	// names beside the bars, nudged apart so they never overlap
	function labels(s: ReturnType<typeof side>) {
		const items = s.names.map((nm) => ({ nm, y: s.at.get(nm)!.y + s.at.get(nm)!.h / 2, total: s.at.get(nm)!.total }));
		let last = -Infinity;
		for (const it of items) { it.y = Math.max(it.y, last + fs * 1.2); last = it.y; }
		return items;
	}
	const maxChars = $derived(Math.max(6, Math.floor((labelW - 8 * fontScale) / (fs * 0.54)) - 7));
	const short = (s: string) => (s.length > maxChars ? s.slice(0, maxChars - 1).trimEnd() + '…' : s);
	const hb = $derived(hovered === null ? null : bands.find((b) => b.i === hovered) ?? null);
</script>

<div style="position:relative; width:{width}px; max-width:100%;">
<svg bind:this={svgEl} viewBox="0 0 {width} {height}" {width} {height} role="img" aria-label="Flows between {left.names.length} payers and {right.names.length} payees" font-family={LABEL} font-size={fs} style="display:block; max-width:100%; height:auto;"
	onpointermove={(e) => svgEl && (pointer = svgPoint(e, svgEl))} onpointerleave={() => { hovered = null; pointer = null; }}>
	<text x={labelW} y={fsHead * 1.2} text-anchor="end" fill={MUTED} font-family={NUM} font-size={fsHead} letter-spacing="0.08em">{fromName.toUpperCase()}</text>
	<text x={width - labelW} y={fsHead * 1.2} fill={MUTED} font-family={NUM} font-size={fsHead} letter-spacing="0.08em">{toName.toUpperCase()}</text>
	{#each bands as b (b.i)}
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<path d={b.d} fill={fill(b.role)} fill-opacity={hovered === b.i ? 0.95 : b.role === 'rest' ? 0.45 : 0.8} onpointerenter={() => (hovered = b.i)} onpointerleave={() => (hovered = null)} />
	{/each}
	{#each left.names as nm (nm)}
		<rect x={labelW} y={left.at.get(nm)!.y} width={bar} height={Math.max(0.75, left.at.get(nm)!.h)} fill={nm === emphasis ? EMPH : CONTEXT_STRONG} />
	{/each}
	{#each right.names as nm (nm)}
		<rect x={width - labelW - bar} y={right.at.get(nm)!.y} width={bar} height={Math.max(0.75, right.at.get(nm)!.h)} fill={nm === emphasis ? SECOND : CONTEXT_STRONG} />
	{/each}
	{#each labels(left) as l (l.nm)}
		<text x={labelW - 7 * fontScale} y={l.y + fs * 0.35} text-anchor="end" fill={l.nm === emphasis ? TEXT : MUTED} font-weight={l.nm === emphasis ? 600 : 400}>{short(l.nm)} <tspan font-family={NUM} font-weight="400" font-size={fs * 0.9} fill={MUTED}>{amount(l.total)}</tspan></text>
	{/each}
	{#each labels(right) as l (l.nm)}
		<text x={width - labelW + 7 * fontScale} y={l.y + fs * 0.35} fill={l.nm === emphasis ? TEXT : MUTED} font-weight={l.nm === emphasis ? 600 : 400}>{short(l.nm)} <tspan font-family={NUM} font-weight="400" font-size={fs * 0.9} fill={MUTED}>{amount(l.total)}</tspan></text>
	{/each}
</svg>
{#if hb && pointer}
	<Tooltip x={pointer.x / width} y={pointer.y / height} title="{hb.r.from} pays {hb.r.to}" rows={[{ label: 'amount', value: amount(hb.r.value), strong: true }]} />
{/if}
</div>
