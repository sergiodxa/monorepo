/**
 * Measures a `::before` or `::after` box for the browser tests. A generated box has no
 * element to ask for its rectangle, so its place is read back from its used values, the
 * translation it draws with included.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/**
 * How far an absolutely positioned generated box sits from the horizontal middle of the
 * element that makes it, in pixels: positive to the right, 0 when centred.
 *
 * @param host The positioned element whose generated box is measured.
 * @param pseudo Which generated box.
 * @example expect(offCentre(pin, "::after")).toBeCloseTo(0, 1);
 */
export function offCentre(host: Element, pseudo: "::before" | "::after"): number {
	let style = getComputedStyle(host, pseudo);
	let width = Number.parseFloat(style.width);
	let [x = "0"] = style.translate === "none" ? [] : style.translate.split(" ");
	let shift = Number.parseFloat(x) * (x.endsWith("%") ? width / 100 : 1);
	if (style.transform !== "none") shift += new DOMMatrix(style.transform).e;
	return Number.parseFloat(style.left) + shift + width / 2 - host.clientWidth / 2;
}
