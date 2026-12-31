/**
 * Takes the comments out of a stylesheet, so the checks that look for variables and colors read only what a
 * browser applies. A long stylesheet takes time in proportion to its length, whatever it holds.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/**
 * @param stylesheet - CSS as it was written
 * @returns The CSS outside comments; one left open runs to the end, as browsers read it
 */
export function withoutComments(stylesheet: string): string {
	let kept = "";
	let from = 0;
	while (true) {
		let open = stylesheet.indexOf("/*", from);
		if (open === -1) return kept + stylesheet.slice(from);
		kept += stylesheet.slice(from, open);
		let close = stylesheet.indexOf("*/", open + 2);
		if (close === -1) return kept;
		from = close + 2;
	}
}
