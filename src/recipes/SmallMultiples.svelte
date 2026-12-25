<script lang="ts">
	/**
	 * Recipe small_multiples: one panel per entity on a common scale, the panel's entity in the emphasis
	 * colour and every other entity faint behind it for context. The emphasised entity's panel comes first.
	 * Panel titles carry the names, so there is no legend (style/charts.md). On a page the grid grows with its
	 * panels. In a frame of a fixed height (`height`: the room the frame has left) every panel has to be in the
	 * picture: when the grid as given is too tall, the panels get shorter, then the grid takes more columns,
	 * then the type gets smaller, in that order and only as far as needed.
	 */
	import type { Row, Annotation } from '../types';
	import Line from './Line.svelte';
	import { valueDomain } from '../axis';
	import { extent } from 'd3-array';
	import { TEXT, MUTED, LABEL } from '../palette';

	let {
		rows,
		emphasis,
		unit,
		name = (id: string) => id,
		width = 720,
		columns = 3,
		panelHeight = 150,
		height = null,
		fontScale = 1,
		scale = null as [number, number] | null,
		annotations = [] as Annotation[]
	}: { rows: Row[]; emphasis: string; unit: string; name?: (id: string) => string; width?: number; columns?: number; panelHeight?: number; /** the height every panel has to fit in; leave out where the grid may grow */ height?: number | null; fontScale?: number; /** the whole scale of a score, such as [1, 5]: every panel's axis runs from one end to the other */ scale?: [number, number] | null; annotations?: Annotation[] } = $props();

	const entities = $derived.by(() => {
		const ids = [...new Set(rows.map((r) => r.entity))];
		return [emphasis, ...ids.filter((e) => e !== emphasis).sort((a, b) => name(a).localeCompare(name(b)))].filter((e) => ids.includes(e));
	});
	const domain = $derived.by((): [number, number] => {
		const [lo, hi] = extent(rows, (r) => r.value) as [number, number];
		return scale && scale[1] > scale[0] ? valueDomain(lo, hi, { scale }) : [Math.min(0, lo ?? 0), hi ?? 1];
	});
	// One panel at type scale 1: its title (12px type on the kit's body leading, and the gap under it), the gap
	// between panels, and the least a panel can be and still be read.
	const LEADING = 1.55;
	const TITLE = 12 * LEADING + 2, GAP = 16, LEAST_WIDTH = 130, LEAST_HEIGHT = 75;
	// The grid as it is drawn: columns, the height of each panel's chart, and the type scale.
	const grid = $derived.by(() => {
		const n = Math.max(entities.length, 1);
		const asGiven = { columns, panelHeight, scale: fontScale };
		if (!height) return asGiven;
		const rowsOf = (c: number) => Math.ceil(n / c);
		// the height of each panel's chart when c columns at type scale f fill the room exactly
		const panel = (c: number, f: number) => (height - (rowsOf(c) - 1) * GAP * f) / rowsOf(c) - TITLE * f;
		if (panel(columns, fontScale) >= panelHeight) return asGiven; // it fits as it is: drawn as on any other day
		// the largest type scale at which c columns of least-sized panels fit the width and the room
		const scaleAt = (c: number) => Math.min(fontScale, width / (c * LEAST_WIDTH + (c - 1) * GAP), height / (rowsOf(c) * (TITLE + LEAST_HEIGHT) + (rowsOf(c) - 1) * GAP));
		// keep the type as large as any number of columns allows; among those, the tallest panels; then the fewest columns
		const tall = (c: number) => Math.min(panelHeight, panel(c, scaleAt(c)));
		let best = columns;
		for (let c = columns + 1; c <= n; c++) {
			const d = scaleAt(c) - scaleAt(best);
			if (d > 1e-9 || (Math.abs(d) <= 1e-9 && tall(c) > tall(best) + 0.5)) best = c;
		}
		return { columns: best, panelHeight: tall(best), scale: scaleAt(best) };
	});
	const fitted = $derived(grid.columns !== columns || grid.panelHeight !== panelHeight || grid.scale !== fontScale);
	const gap = $derived(GAP * grid.scale);
	const panelWidth = $derived((width - gap * (grid.columns - 1)) / grid.columns);
	const fs = $derived(12 * grid.scale);
</script>

<div style="display:grid; grid-template-columns: repeat({grid.columns}, {panelWidth}px); gap: {gap}px; width: {width}px; max-width:100%;">
	{#each entities as e (e)}
		<div style={height ? 'min-width:0;' : undefined}>
			<div style="font-family: {LABEL}; font-size:{fs}px; color:{e === emphasis ? TEXT : MUTED}; font-weight:{e === emphasis ? 600 : 400}; margin-bottom:{2 * grid.scale}px;{height ? ` line-height:${LEADING};` : ''}{fitted ? ' white-space:nowrap; overflow:hidden; text-overflow:ellipsis;' : ''}">{name(e)}</div>
			<Line {rows} emphasis={e} {unit} {name} width={panelWidth} height={grid.panelHeight} fontScale={grid.scale} labelRight={34} {domain} faint={entities.filter((o) => o !== e)} endLabels="value" showAxis={true} annotations={annotations.filter((a) => (a.entity ?? emphasis) === e)} />
		</div>
	{/each}
</div>
