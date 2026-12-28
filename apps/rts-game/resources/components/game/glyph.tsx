/**
 * The signs of the buttons that stand for an order and have nothing of the pack to show, drawn in the color
 * of the text around them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { css } from "remix/component";

/** The strokes of each sign on a square of 24. */
const SIGNS = {
	march: "M5 19 17 7M13 5h6v6M5 13l6 6M4 20l3-3",
	stop: "M8 4h8l4 4v8l-4 4H8l-4-4V8zM9 12h6",
	unload: "M4 15h16l-2 5H6zM12 3v9M8.5 8.5 12 12l3.5-3.5",
	remove: "M5 7h14M10 4h4M7 7l1 13h8l1-13M10.5 11v5M13.5 11v5",
	back: "M10 6 4 12l6 6M4 12h16",
	menu: "M4 7h16M4 12h16M4 17h16",
	people:
		"M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM2.5 20c0-4 2.5-6.5 6.5-6.5s6.5 2.5 6.5 6.5M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14c2.300.8 3.5 3 3.5 6",
	play: "M8 5v14l11-7z",
} as const;

/** The name of a sign. */
export type Sign = keyof typeof SIGNS;

/** Whether something is the name of a sign. */
export function isSign(name: string): name is Sign {
	return name in SIGNS;
}

namespace Glyph {
	export interface Props {
		sign: Sign;
		size: number;
	}
}

/** Renders a sign, which whoever holds it has to name. */
export function Glyph(handle: Handle<Glyph.Props>) {
	return () => {
		let { sign, size } = handle.props;
		return (
			<svg
				width={size}
				height={size}
				viewBox="0 0 24 24"
				aria-hidden="true"
				fill="none"
				stroke="currentColor"
				strokeWidth="1.8"
				strokeLinecap="round"
				strokeLinejoin="round"
				mix={css({ display: "block", flex: "none" })}
			>
				<path d={SIGNS[sign]} />
			</svg>
		);
	};
}
