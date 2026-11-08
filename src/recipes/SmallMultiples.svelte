<script lang="ts">
	/**
	 * Recipe small_multiples: one panel per entity on a common scale, the panel's entity in the emphasis
	 * colour and every other entity faint behind it for context. The emphasised entity's panel comes first.
	 * Panel titles carry the names, so there is no legend (style/charts.md).
	 */
	import type { Row, Annotation } from '../types';
	import Line from './Line.svelte';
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
		fontScale = 1,
		annotations = [] as Annotation[]
	}: { rows: Row[]; emphasis: string; unit: string; name?: (id: string) => string; width?: number; columns?: number; panelHeight?: number; fontScale?: number; annotations?: Annotation[] } = $props();

	const entities = $derived.by(() => {
		const ids = [...new Set(rows.map((r) => r.entity))];
		return [emphasis, ...ids.filter((e) => e !== emphasis).sort((a, b) => name(a).localeCompare(name(b)))].filter((e) => ids.includes(e));
	});
	const domain = $derived.by((): [number, number] => {
		const [lo, hi] = extent(rows, (r) => r.value) as [number, number];
		return [Math.min(0, lo ?? 0), hi ?? 1];
	});
	const gap = $derived(16 * fontScale);
	const panelWidth = $derived((width - gap * (columns - 1)) / columns);
	const fs = $derived(12 * fontScale);
</script>

<div style="display:grid; grid-template-columns: repeat({columns}, {panelWidth}px); gap: {gap}px; width: {width}px; max-width:100%;">
	{#each entities as e (e)}
		<div>
			<div style="font-family: {LABEL}; font-size:{fs}px; color:{e === emphasis ? TEXT : MUTED}; font-weight:{e === emphasis ? 600 : 400}; margin-bottom:{2 * fontScale}px;">{name(e)}</div>
			<Line {rows} emphasis={e} {unit} {name} width={panelWidth} height={panelHeight} {fontScale} labelRight={34} {domain} faint={entities.filter((o) => o !== e)} endLabels="value" showAxis={true} annotations={annotations.filter((a) => (a.entity ?? emphasis) === e)} />
		</div>
	{/each}
</div>
