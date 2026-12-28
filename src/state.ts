import type { ChartDefinition, ChartState, Row } from './types.ts';
import { geoName } from './geo.ts';

/** Recipes that show one period at a time (the period control); every other recipe takes a range. */
export function onePeriod(recipe: string): boolean {
	return recipe === 'ranked_bar' || recipe === 'stacked_bar' || recipe === 'scatter' || recipe === 'tile_map';
}

export function defaultState(def: ChartDefinition): ChartState {
	return {
		period: def.data.period ?? '',
		range: def.explore.range ? [...def.explore.range] : null,
		entities: def.explore.entities === 'all' ? null : [...def.explore.entities],
		view: 'chart'
	};
}

function sameList(a: string[] | null, b: string[] | null) {
	if (a === null || b === null) return a === b;
	return a.length === b.length && a.every((x, i) => x === b[i] || b.includes(x));
}

export function isAuthored(def: ChartDefinition, s: ChartState): boolean {
	const d = defaultState(def);
	return s.period === d.period && s.view === 'chart' && sameList(s.entities, d.entities) && sameList(s.range, d.range);
}

/** Headline: the claim on the authored view; the template filled in once the reader explores. */
export function headline(def: ChartDefinition, s: ChartState, indicatorName: string, periods: string[] = []): string {
	if (isAuthored(def, s)) return def.claim;
	const range = s.range ?? [periods[0] ?? '', periods[periods.length - 1] ?? ''];
	return def.template
		.replace('{measure}', indicatorName)
		.replace('{period}', s.period)
		.replace('{range}', range[0] === range[1] ? range[0] : `${range[0]} to ${range[1]}`);
}

/** The name of an entity: a geography from its id, a series from the definition's labels. */
export function entityName(def: ChartDefinition, entity: string): string {
	if (!def.data.entity || def.data.entity === 'geo') return geoName(entity);
	return def.data.entity_labels?.[entity] ?? entity;
}

/** State <-> URL query, so an explored view can be shared. Only non-default parts are written. */
export function stateToQuery(def: ChartDefinition, s: ChartState): string {
	const d = defaultState(def);
	const q = new URLSearchParams();
	if (s.period !== d.period) q.set('period', s.period);
	if (!sameList(s.range, d.range) && s.range) q.set('range', s.range.join('..'));
	if (!sameList(s.entities, d.entities) && s.entities) q.set('entities', s.entities.map((e) => e.replace('US-', '')).join('.'));
	if (s.view !== 'chart') q.set('view', s.view);
	const str = q.toString();
	return str ? '?' + str : '';
}

export function stateFromQuery(def: ChartDefinition, query: string, allEntities: string[], periods: string[]): ChartState {
	const s = defaultState(def);
	const q = new URLSearchParams(query);
	const p = q.get('period');
	if (p && periods.includes(p)) s.period = p;
	const r = q.get('range')?.split('..');
	if (r && r.length === 2 && periods.includes(r[0]) && periods.includes(r[1])) s.range = [r[0], r[1]];
	const e = q.get('entities');
	if (e) {
		const ids = e.split('.').map((x) => (allEntities.includes(x) ? x : allEntities.includes('US-' + x) ? 'US-' + x : x));
		s.entities = ids.filter((x) => allEntities.includes(x));
	}
	if (q.get('view') === 'table') s.view = 'table';
	return s;
}

/** Rows for the current state. One-period recipes take the period; time recipes take the range. */
export function selectRows(def: ChartDefinition, rows: Row[], s: ChartState): Row[] {
	const ent = (r: Row) => s.entities === null || s.entities.includes(r.entity);
	if (onePeriod(def.recipe)) return rows.filter((r) => r.period === s.period && ent(r));
	if (def.recipe === 'rank_strip' || def.recipe === 'big_number') {
		// each entity (a measure) at its own latest period within the range; every geo kept so ranks can be computed
		const latest = new Map<string, string>();
		for (const r of rows) if (!s.range || (r.period >= s.range[0] && r.period <= s.range[1])) latest.set(r.entity, [latest.get(r.entity) ?? '', r.period].sort().pop()!);
		return rows.filter((r) => latest.get(r.entity) === r.period && ent(r));
	}
	return rows.filter((r) => ent(r) && (!s.range || (r.period >= s.range[0] && r.period <= s.range[1])));
}

/** Period strings to dates for time axes: 2025, 2025-08, 2025-08-11, 2026Q1, FY2024-25. */
export function periodDate(p: string): Date {
	let m: RegExpMatchArray | null;
	if ((m = p.match(/^(\d{4})Q([1-4])$/))) return new Date(Date.UTC(+m[1], (+m[2] - 1) * 3 + 1, 15));
	if ((m = p.match(/^FY(\d{4})-\d{2}$/))) return new Date(Date.UTC(+m[1] + 1, 0, 1));
	if ((m = p.match(/^(\d{4})-(\d{2})-(\d{2})$/))) return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
	if ((m = p.match(/^(\d{4})-(\d{2})$/))) return new Date(Date.UTC(+m[1], +m[2] - 1, 15));
	if ((m = p.match(/^(\d{4})$/))) return new Date(Date.UTC(+m[1], 6, 1));
	return new Date(p);
}
