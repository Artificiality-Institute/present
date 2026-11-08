/** Pointer position in an SVG's user space, so hover works whatever CSS scaling the SVG is under (a studio preview frame, a narrow screen). */
export function svgPoint(evt: PointerEvent | MouseEvent, svg: SVGSVGElement): { x: number; y: number } {
	const m = svg.getScreenCTM();
	if (!m) return { x: 0, y: 0 };
	const p = new DOMPoint(evt.clientX, evt.clientY).matrixTransform(m.inverse());
	return { x: p.x, y: p.y };
}
