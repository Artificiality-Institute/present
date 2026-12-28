import assert from 'node:assert/strict';
import { nudgeLabels, valueDomain } from '../src/axis.ts';
import { DIV, SERIES } from '../src/palette.ts';
import { rowsFromTable } from '../src/table.ts';
import { buildSteps, positions } from '../src/deck.ts';
import type { ChartDefinition } from '../src/types.ts';

// 1. Low-percentage / small-magnitude zero-baseline accuracy rule
const [loLowPct, hiLowPct] = valueDomain(18, 21, { unit: 'percent' });
assert.equal(loLowPct, 0, '18% -> 21% share must start at zero so a 3pt change does not look like a cliff');
assert.ok(hiLowPct > 21);

// High-magnitude narrow band (> 25) still cuts when zero would compress data < 25% of height
const [loHighBand, hiHighBand] = valueDomain(88, 92, { unit: 'percent' });
assert.ok(loHighBand > 80, '88% -> 92% may cut axis above 0');
assert.ok(hiHighBand > 92);

// Explicit score scale runs end-to-end
assert.deepEqual(valueDomain(2.4, 3.8, { scale: [1, 5] }), [1, 5]);

// 2. Right-edge label clamping prevents bottom clipping
const nudged = nudgeLabels(
	[
		{ id: 'a', y: 272 },
		{ id: 'b', y: 274 },
		{ id: 'c', y: 276 }
	],
	14,
	20,
	280
);
assert.equal(nudged[2].y, 280, 'bottom label clamped to maxY');
assert.ok(nudged[1].y <= 266, 'middle label nudged upward to preserve spacing');
assert.ok(nudged[0].y <= 252, 'top label nudged upward to preserve spacing');

// 3. Palette exports SERIES (8) and DIV (7)
assert.equal(SERIES.length, 8);
assert.equal(SERIES[0], 'var(--series-1)');
assert.equal(DIV.length, 7);

// 4. Table conversion & deck step expansion
const rows = rowsFromTable([
	{ entity: 'US-OR', period: '2026', value: 21 },
	{ entity: 'US', period: '2026', value: 19 }
], 'percent');
assert.equal(rows.length, 2);
assert.equal(rows[0].unit, 'percent');

const sampleDef: ChartDefinition = {
	id: 'ai-use',
	recipe: 'ranked_bar',
	status: 'published',
	version: 1,
	data: { indicator: 'ai_use', geo_level: 'state', period: '2026' },
	claim: 'Oregon firms adopt AI at 21%.',
	subtitle: 'Share of businesses, 2026',
	emphasis: { entity: 'US-OR' },
	template: '{measure} in {period}',
	explore: { entities: 'all' },
	frames: ['page', 'email', 'social']
};
const steps = buildSteps(sampleDef, [{ entities: ['US-OR'] }, { entities: ['US-OR', 'US'] }]);
assert.equal(steps.length, 2);
assert.equal(positions([{ steps: 1 }, { steps: 2 }]).length, 3);

console.log('ok   present v2.0 unit tests passed');
