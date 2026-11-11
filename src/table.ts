/**
 * A plain table → rows a recipe can draw. For charts that do not come from an indicator with lineage:
 * a slide in a talk, a social post, a workbook page. The Index builds its rows from its long tables and
 * does not need this.
 *
 *   rowsFromTable([
 *     { entity: 'Oregon', period: '2024', value: 18 },
 *     { entity: 'Oregon', period: '2026', value: 23 },
 *     { entity: 'Washington', period: '2026', value: 31 }
 *   ], 'percent')
 *
 * `entity` is what a bar, a line or a number is; it is also its label unless the recipe is given a
 * `name` function. `part` names a segment of a stacked bar (pass `parts="part"` to StackedBar).
 */
import type { Row } from './types';

export interface TableRow {
	entity: string;
	/** 2025, 2025-08, 2025-08-11, 2026Q1; omit for a single reading */
	period?: string | number;
	value: number;
	/** overrides the table's unit for this row */
	unit?: string;
	/** stacked bar: which part of the bar this row is */
	part?: string;
}

export function rowsFromTable(table: TableRow[], unit = ''): Row[] {
	return table.map((t): Row => ({
		entity: t.entity,
		geo_id: t.entity,
		period: String(t.period ?? ''),
		value: t.value,
		unit: t.unit ?? unit,
		dims: t.part ? { part: t.part } : {},
		source_ids: '',
		snapshot_ids: '',
		step_id: '',
		method_version: '',
		extraction_id: '',
		flags: ''
	}));
}
