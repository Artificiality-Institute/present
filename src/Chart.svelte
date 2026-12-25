<script lang="ts">
	/**
	 * Draws a chart definition at a frame: picks the recipe and gives it the geometry of that frame, so
	 * pages, share frames, slides and print all draw the same chart at their own size. Wrap it in a
	 * ChartFrame for the headline, subtitle and source line.
	 */
	import type { ChartDefinition, Row, Frame, RangeMark } from './types';
	import { entityName } from './state';
	import RankedBar from './recipes/RankedBar.svelte';
	import Line from './recipes/Line.svelte';
	import SmallMultiples from './recipes/SmallMultiples.svelte';
	import RankStrip from './recipes/RankStrip.svelte';
	import BigNumber from './recipes/BigNumber.svelte';
	import StackedBar from './recipes/StackedBar.svelte';
	import Slope from './recipes/Slope.svelte';
	import Waves from './recipes/Waves.svelte';
	import BarTable from './recipes/BarTable.svelte';
	import PairedDots from './recipes/PairedDots.svelte';
	import Scatter from './recipes/Scatter.svelte';
	import TileMap from './recipes/TileMap.svelte';
	import { periodLabel } from './format';
	import { getPublication } from './publication';
	import { getRoom } from './frames/room';
	const publication = getPublication();
	// the height the frame's words leave for the chart (ChartFrame measures it); null where there is no limit
	const room = getRoom();
	let { def, rows: given, frame = 'page' }: { def: ChartDefinition; rows: Row[]; frame?: Frame } = $props();
	// a range around a value: rows the definition's `range` dim marks `low` or `high` are its ends, not values to draw
	const end = (r: Row) => (def.data.range ? r.dims[def.data.range] : '');
	const rows = $derived(def.data.range ? given.filter((r) => end(r) !== 'low' && end(r) !== 'high') : given);
	const ranges = $derived.by((): RangeMark[] => {
		if (!def.data.range) return [];
		const m = new Map<string, Partial<RangeMark>>();
		for (const r of given) if (end(r) === 'low' || end(r) === 'high') { const k = `${r.entity}|${r.period}`; m.set(k, { ...m.get(k), entity: r.entity, period: r.period, [end(r)]: r.value }); }
		return [...m.values()].filter((g): g is RangeMark => g.low !== undefined && g.high !== undefined);
	});
	// scatter: the measure along the bottom is the first value of the `parts` dim, or the rows the app marked `axis: x`
	const axis = (r: Row): 'x' | 'y' => (def.data.parts ? (r.dims[def.data.parts] === partOrder[0] ? 'x' : 'y') : r.dims.axis === 'x' ? 'x' : 'y');
	const name = (id: string) => entityName(def, id);
	const unit = $derived(rows[0]?.unit ?? '');
	const annotations = $derived(def.annotations ?? []);
	// stacked_bar: the parts in the order the query lists them
	const partOrder = $derived.by(() => { const v = def.data.parts ? def.data.dims?.[def.data.parts] : undefined; return Array.isArray(v) ? v : v ? [v] : []; });
	// bar_table: which column a row of data sits in (the definition's own list for a table of single readings, else
	// the `parts` dim, else the period), the columns in order, and the rows in the order the definition names them
	const byPeriod = $derived(!def.data.columns && !def.data.parts);
	const column = (r: Row) => def.data.columns?.[r.entity] ?? (def.data.parts ? r.dims[def.data.parts] : r.period);
	const columnOrder = $derived(def.data.columns ? [...new Set(Object.values(def.data.columns))] : def.data.parts ? partOrder : [...new Set(rows.map((r) => r.period))].sort());
	const rowOrder = $derived(def.data.entity_labels ? [...new Set(Object.values(def.data.entity_labels))] : null);
	const GEOMETRY = $derived({
		page: { width: 720, height: 300, fontScale: 1, labelWidth: 150, barHeight: null, columns: 3, panelHeight: 150, bigScale: 1 },
		social: { width: 1104, height: 340, fontScale: 1.2, labelWidth: 200, barHeight: 370, columns: 4, panelHeight: 150, bigScale: 1.7 },
		card: { width: 1104, height: 380, fontScale: 1.2, labelWidth: 200, barHeight: 380, columns: 4, panelHeight: 160, bigScale: 1.7 },
		portrait: { width: 968, height: 960, fontScale: 1.35, labelWidth: 220, barHeight: 1040, columns: 2, panelHeight: 210, bigScale: 2.2 },
		square: { width: 968, height: 680, fontScale: 1.3, labelWidth: 210, barHeight: 720, columns: 3, panelHeight: 195, bigScale: 2 },
		slide: { width: 1760, height: 620, fontScale: 1.9, labelWidth: 320, barHeight: 620, columns: 4, panelHeight: 250, bigScale: 2.8 },
		print: { width: 680, height: 300, fontScale: 0.9, labelWidth: 140, barHeight: null, columns: 3, panelHeight: 140, bigScale: 0.9 },
		tile: { width: 528, height: 288, fontScale: 1, labelWidth: 176, barHeight: 288, columns: 3, panelHeight: 130, bigScale: 1.25 }
	}[frame]);
	// A frame's own heights are what a chart is given when the words above it are short. When the words leave
	// less room than that, the chart is drawn in the room there is, so its foot is never cut off; it is never
	// drawn taller than before. Below a height no recipe can be read at, the frame shrinks the drawing instead.
	const fit = (h: number) => (room.height === null ? h : Math.min(h, Math.max(room.height, 60 * GEOMETRY.fontScale)));
	const G = $derived({ ...GEOMETRY, height: fit(GEOMETRY.height), barHeight: GEOMETRY.barHeight === null ? null : fit(GEOMETRY.barHeight) });
</script>

{#if def.recipe === 'ranked_bar'}
	<RankedBar {rows} {ranges} {annotations} emphasis={def.emphasis.entity} rank={def.emphasis.rank} {unit} {name} width={G.width} height={G.barHeight} labelWidth={G.labelWidth} fontScale={G.fontScale} />
{:else if def.recipe === 'line'}
	<Line {rows} {ranges} {annotations} scale={def.data.scale ?? null} emphasis={def.emphasis.entity} {unit} {name} width={G.width} height={G.height} fontScale={G.fontScale} />
{:else if def.recipe === 'small_multiples'}
	<SmallMultiples {rows} {annotations} scale={def.data.scale ?? null} emphasis={def.emphasis.entity} {unit} {name} width={G.width} columns={G.columns} panelHeight={G.panelHeight} height={room.height} fontScale={G.fontScale} />
{:else if def.recipe === 'rank_strip'}
	<RankStrip {rows} {annotations} emphasis={def.emphasis.entity} geo={def.emphasis.geo || publication.subject || undefined} {name} width={G.width} fontScale={G.fontScale} />
{:else if def.recipe === 'stacked_bar'}
	<StackedBar {rows} {annotations} emphasis={def.emphasis.entity} parts={def.data.parts ?? ''} order={partOrder} share={def.data.share ?? false} {unit} {name} width={G.width} height={G.barHeight} labelWidth={G.labelWidth} fontScale={G.fontScale} />
{:else if def.recipe === 'slope'}
	<Slope {rows} {annotations} emphasis={def.emphasis.entity} {unit} {name} width={G.width} height={G.height} fontScale={G.fontScale} />
{:else if def.recipe === 'waves'}
	<Waves {rows} {annotations} scale={def.data.scale ?? null} emphasis={def.emphasis.entity} {unit} {name} width={G.width} height={G.height} fontScale={G.fontScale} />
{:else if def.recipe === 'bar_table'}
	<BarTable {rows} {annotations} emphasis={def.emphasis.entity} {name} {column} columnName={(c) => (byPeriod ? periodLabel(c) : c)} columns={columnOrder} order={rowOrder} width={G.width} height={G.barHeight} labelWidth={G.labelWidth} fontScale={G.fontScale} />
{:else if def.recipe === 'paired_dots'}
	<PairedDots {rows} {annotations} emphasis={def.emphasis.entity} {name} {column} columnName={(c) => (byPeriod ? periodLabel(c) : c)} columns={byPeriod ? null : columnOrder} order={rowOrder} width={G.width} height={G.barHeight} labelWidth={G.labelWidth} fontScale={G.fontScale} />
{:else if def.recipe === 'scatter'}
	<Scatter {rows} {annotations} emphasis={def.emphasis.entity} {name} {axis} xName={def.data.axes?.x ?? ''} yName={def.data.axes?.y ?? ''} width={G.width} height={fit(Math.max(GEOMETRY.height, GEOMETRY.barHeight ?? 0))} fontScale={G.fontScale} />
{:else if def.recipe === 'tile_map'}
	<TileMap {rows} {annotations} emphasis={def.emphasis.entity} {unit} {name} width={G.width} height={G.barHeight} fontScale={G.fontScale} />
{:else if def.recipe === 'big_number'}
	<BigNumber {rows} {annotations} emphasis={def.emphasis.entity} {name} width={G.width} fontScale={G.bigScale} />
{/if}
