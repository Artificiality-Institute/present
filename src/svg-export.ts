/**
 * Resolves `var(--...)` CSS custom properties inside a rendered chart `<svg>` (or the `<svg>` inside
 * a `<ChartFrame>`) into literal computed colours and font stacks so the serialized `.svg` string
 * renders identically in standalone viewers, downloads, and server-side rasterizers.
 */
const VAR_RE = /var\(\s*(--[a-zA-Z0-9_-]+)(?:\s*,\s*([^)]+))?\)/g;

function resolveCssVars(value: string, style: CSSStyleDeclaration, depth = 0): string {
	if (depth > 8 || !value.includes('var(')) return value;
	return value.replace(VAR_RE, (_, varName: string, fallback?: string) => {
		const resolved = style.getPropertyValue(varName).trim();
		if (resolved) return resolveCssVars(resolved, style, depth + 1);
		if (fallback) return resolveCssVars(fallback.trim(), style, depth + 1);
		return '';
	});
}

export function serializeChartSvg(target: Element, scopeElement?: Element): string {
	const svg = target.tagName.toLowerCase() === 'svg' ? target : target.querySelector('svg');
	if (!svg) throw new Error('serializeChartSvg: no <svg> element found');
	if (typeof window === 'undefined' || typeof XMLSerializer === 'undefined') {
		return svg.outerHTML;
	}
	const clone = svg.cloneNode(true) as SVGSVGElement;
	clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
	const computed = window.getComputedStyle(scopeElement ?? svg);

	const walk = (el: Element) => {
		for (const attr of Array.from(el.attributes)) {
			if (attr.value.includes('var(')) {
				el.setAttribute(attr.name, resolveCssVars(attr.value, computed));
			}
		}
		for (const child of Array.from(el.children)) walk(child);
	};
	walk(clone);

	return new XMLSerializer().serializeToString(clone);
}
