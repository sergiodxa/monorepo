/**
 * The seal every emblem is struck on: a round one with a dark edge, a rim lit from the upper left and a field in the
 * color of its branch, with a sign of ten by ten in its middle.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** The side of a seal, and where the ten by ten of its sign begins. */
const SEAL = { side: 16, sign: 3 } as const;

/** The letter each color of a sign is written with. */
const KEYS = { x: "main", y: "light", z: "bright", k: "accent" } as const;

/** The colors of a seal: its rim, its field from light to dark, and the main, the light and the brightest of its sign. */
interface Colors {
	rim: string;
	field: string;
	shade: string;
	main: string;
	light: string;
	bright: string;
	/** A second color for its sign, when it is not the one of its shade. */
	accent?: string;
}

/** A part of a seal, which names its color. */
type Part = keyof Colors | "edge" | "dark rim";

/** The color of a pixel of the seal under its sign: a dark edge, a rim lit from the upper left, and the field. */
function sealAt(x: number, y: number): Part | null {
	let [across, down] = [x - 7.5, y - 7.5];
	let far = Math.hypot(across, down);
	if (far > 8) return null;
	if (far > 7) return "edge";
	if (far > 6) return across + down < -1 ? "rim" : "dark rim";
	return across + down > 5 ? "shade" : "field";
}

/** The color between two, as `#rrggbb`. */
function between(one: string, other: string): string {
	let parts = [1, 3, 5].map((at) => {
		let [from, to] = [one, other].map((color) => Number.parseInt(color.slice(at, at + 2), 16));
		return Math.round((from! + to!) / 2)
			.toString(16)
			.padStart(2, "0");
	});
	return `#${parts.join("")}`;
}

/** Strikes a seal with a sign of ten by ten. */
export function strike({ accent, ...colors }: Colors, sign: ReadonlyArray<string>): Bitmap<Part> {
	let own = { ...colors, accent: accent ?? colors.shade };
	let struck = Bitmap.parse(sign, { palettes: { default: own }, keys: KEYS });
	let all = { edge: "#120e24", "dark rim": between(colors.rim, colors.shade), ...own };
	return new Bitmap<Part>({ width: SEAL.side, height: SEAL.side, palettes: { default: all } })
		.paint(sealAt)
		.stamp(struck, SEAL.sign, SEAL.sign);
}
