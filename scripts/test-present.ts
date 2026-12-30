import assert from 'node:assert/strict';
import { nudgeLabels, valueDomain } from '../src/axis.ts';
import { DIV, SERIES } from '../src/palette.ts';
import { rowsFromTable } from '../src/table.ts';
import { buildSteps, positions } from '../src/deck.ts';
import {
	carouselImageNames,
	isCarouselNumber,
	parseCarouselInline,
	parseCarouselPost
} from '../src/carousels/parse.ts';
import { CAROUSEL_FRAMES } from '../src/carousels/frames.ts';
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
	footnote: 'Excludes non-employer sole proprietorships.',
	emphasis: { entity: 'US-OR' },
	template: '{measure} in {period}',
	explore: { entities: 'all' },
	frames: ['page', 'email', 'social']
};
const steps = buildSteps(sampleDef, [{ entities: ['US-OR'] }, { entities: ['US-OR', 'US'] }]);
assert.equal(steps.length, 2);
assert.equal(steps[0].def.footnote, 'Excludes non-employer sole proprietorships.');
assert.equal(positions([{ steps: 1 }, { steps: 2 }]).length, 3);

// 5. Unified Carousel parser & XSS-safe inline span tokenizer (v2.1)
const parsedCarousel = parseCarouselPost(`---
title: Irreducible Work
date: 2026-12-28
mood: ink
derived_from: read/irx
---
# Irreducible *Work*
Why **judgment** stays human.
---
## 42%
Share of firms reorganizing roles.
---
- First **core** step
- Second *calm* step

Closing paragraph after list.
---
![Diagram](chart-1.png)
`);
assert.equal(parsedCarousel.slides.length, 4);
assert.equal(parsedCarousel.derivedFrom, 'read/irx');
assert.equal(parsedCarousel.slides[0].type, 'title');
assert.equal(parsedCarousel.slides[1].type, 'number');
assert.equal(parsedCarousel.slides[2].type, 'list');
assert.deepEqual(parsedCarousel.slides[2].after, ['Closing paragraph after list.']);
assert.equal(parsedCarousel.slides[3].type, 'image');
assert.deepEqual(carouselImageNames(parsedCarousel), ['chart-1.png']);
assert.ok(isCarouselNumber('42%'));
assert.equal(CAROUSEL_FRAMES.portrait.w, 1080);

const inlineSpans = parseCarouselInline('Hello **bold** and *italic* world');
assert.deepEqual(inlineSpans, [
	{ kind: 'text', text: 'Hello ' },
	{ kind: 'bold', text: 'bold' },
	{ kind: 'text', text: ' and ' },
	{ kind: 'italic', text: 'italic' },
	{ kind: 'text', text: ' world' }
]);

console.log('ok   present v2.1 unit tests passed');
