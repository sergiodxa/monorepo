/**
 * Renders evaluated segments as the string Liquid writes: every segment joined in
 * order, nothing escaped. Component elements stay as written, so a page that defines
 * them as custom elements renders them in the browser.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Liquid } from "../index.js";

/**
 * Joins segments into HTML.
 *
 * @param segments - What `Liquid.evaluate` returned
 * @returns The output, byte for byte what the template wrote
 * @example toHTML(unwrap(Liquid.evaluate(template, { variables })))
 */
export function toHTML(segments: Liquid.Segment[]): string {
	let html = "";
	for (let index = 0; index < segments.length; index++) html += segments[index]!.text;
	return html;
}
