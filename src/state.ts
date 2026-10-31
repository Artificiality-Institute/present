import type { ChartDefinition, ChartState, Row } from './types';

/** The authored view is the default explore state. */
export function defaultState(def: ChartDefinition): ChartState {
	return { period: def.data.period, entities: def.explore.entities === 'all' ? null : [...def.explore.entities], view: 'chart' };
}

export function isAuthored(def: ChartDefinition, s: ChartState): boolean {
	const d = defaultState(def);
	return s.period === d.period && s.view === 'chart' && sameEntities(s.entities, d.entities);
}

function sameEntities(a: string[] | null, b: string[] | null) {
	if (a === null || b === null) return a === b;
	return a.length === b.length && a.every((x) => b.includes(x));
}

/** Headline: the claim on the authored view; the template filled in once the reader explores. */
export function headline(def: ChartDefinition, s: ChartState, indicatorName: string): string {
	if (isAuthored(def, s)) return def.claim;
	return def.template.replace('{measure}', indicatorName).replace('{period}', s.period);
}

/** State <-> URL query, so an explored view can be shared. Only non-default parts are written. */
export function stateToQuery(def: ChartDefinition, s: ChartState): string {
	const d = defaultState(def);
	const q = new URLSearchParams();
	if (s.period !== d.period) q.set('period', s.period);
	if (!sameEntities(s.entities, d.entities) && s.entities) q.set('entities', s.entities.map((e) => e.replace('US-', '')).join('.'));
	if (s.view !== 'chart') q.set('view', s.view);
	const str = q.toString();
	return str ? '?' + str : '';
}

export function stateFromQuery(def: ChartDefinition, query: string): ChartState {
	const s = defaultState(def);
	const q = new URLSearchParams(query);
	const p = q.get('period');
	if (p && def.explore.periods.includes(p)) s.period = p;
	const e = q.get('entities');
	if (e) s.entities = e.split('.').map((x) => (x === 'US' ? 'US' : 'US-' + x));
	if (q.get('view') === 'table') s.view = 'table';
	return s;
}

/** Rows for the current state: one period, the selected entities. */
export function selectRows(rows: Row[], s: ChartState): Row[] {
	return rows.filter((r) => r.period === s.period && (s.entities === null || s.entities.includes(r.geo_id)));
}
