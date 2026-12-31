/**
 * Made-up company logos for the stories that show customers or sponsors, drawn as a glyph and a
 * name, so no story carries a real company's mark.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";

/** The glyph paths a wordmark leads with, drawn in a 24-unit box. */
const GLYPHS = {
	ring: "M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18Zm0 4a5 5 0 1 1 0 10a5 5 0 0 1 0-10Z",
	bolt: "M13 2 4 14h7l-1 8 9-12h-7l1-8Z",
	stack: "M12 2 2 7l10 5 10-5-10-5Zm-10 10 10 5 10-5M2 17l10 5 10-5",
	leaf: "M20 4C9 4 4 9 4 20c11 0 16-5 16-16Zm-14 14 10-10",
	grid: "M3 3h8v8H3zM13 3h8v8h-8zM3 13h8v8H3zM13 13h8v8h-8z",
};

/** A company's name, the glyph drawn before it, and how wide the two draw at 28 units tall. */
export interface WordmarkProps {
	name: string;
	glyph: keyof typeof GLYPHS;
	width: number;
}

/** A company's logo in `currentColor`, which the component around it sizes and tints. */
export function Wordmark(handle: Handle<WordmarkProps>) {
	return () => {
		let { glyph, name, width } = handle.props;
		let isStroke = glyph === "stack" || glyph === "leaf";

		return (
			<svg viewBox={`0 0 ${width} 28`} role="img" aria-label={name} fill="currentColor">
				<path
					d={GLYPHS[glyph]}
					transform="translate(0 2)"
					fill={isStroke ? "none" : "currentColor"}
					stroke={isStroke ? "currentColor" : "none"}
					stroke-width={isStroke ? "2" : undefined}
					stroke-linejoin="round"
				/>
				<text
					x="32"
					y="20.5"
					font-size="19"
					font-weight="650"
					letter-spacing="-0.4"
					font-family="ui-sans-serif, system-ui, sans-serif"
				>
					{name}
				</text>
			</svg>
		);
	};
}

/** The customers most walls show, in one order. */
export const WORDMARKS: readonly WordmarkProps[] = [
	{ name: "Northwind", glyph: "ring", width: 123 },
	{ name: "Voltage", glyph: "bolt", width: 98 },
	{ name: "Layerline", glyph: "stack", width: 110 },
	{ name: "Fernway", glyph: "leaf", width: 106 },
	{ name: "Quadrant", glyph: "grid", width: 114 },
];
