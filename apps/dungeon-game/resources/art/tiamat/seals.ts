/**
 * The five seals of Tiamat: the face of each of her heads inside a ring of gold, in stone while it sleeps and in its own
 * colors once its dragon has fallen. They are on her door and over the nest of each head.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { OUTLINE, TONES } from "./colors";

/** The left half of each face with its middle column. Dots show the back of the seal. */
const FACES: ReadonlyArray<ReadonlyArray<string>> = [
	[
		"hh.......",
		"0hh......",
		".0hh.....",
		".0hhh0000",
		"..0hh0mll",
		"...00mmml",
		"...0mmmml",
		"...0mdddm",
		"...0meemm",
		"....0mmmm",
		"....0mmml",
		"....0mmll",
		"...0mm0ml",
		"...0mmmmm",
		"...0wd0w0",
		"....00.0.",
	],
	[
		"..h......",
		".0hh.....",
		".0hmh0000",
		"hh0mh0mll",
		"0hm0h0mml",
		".0hm0mmml",
		"hhhm0mmml",
		"0mmm0dddm",
		".0h00eemm",
		"..0h0mmmm",
		"...000mml",
		"....0mmll",
		"...0mm0ml",
		"...0mmmmm",
		"...0wd0w0",
		"....00.0.",
	],
	[
		"........h",
		".....h..h",
		"..h..hh0h",
		"..hh0hh0h",
		"...hh0hhh",
		"h..0hmmll",
		"hh00mmmml",
		".hh0mmmml",
		"..00dddmm",
		"...0meemm",
		"....0mmmm",
		"....0mmll",
		"...0mm0ml",
		"...0mmmmm",
		"...0wd0w0",
		"....00.0.",
	],
	[
		"..0000...",
		".0hhhh000",
		"0hh00hh0m",
		"0h0..0h0m",
		"0h0.0hh0m",
		"0h0..000m",
		"0hh0.0mml",
		".0hh0mmmm",
		"..000dddm",
		"....0eemm",
		"....0mmmm",
		"....0mmml",
		"...0mm0ml",
		"...0mmmmm",
		"...0wd0w0",
		"....00.0.",
	],
	[
		"h..h.....",
		"0h.0h....",
		".0h0h.h..",
		"..0hh0h..",
		"h..0hh0..",
		"0hhhh0000",
		".000h0mll",
		"....0mmml",
		".h.0mmmml",
		".hh0mdddm",
		"..00meemm",
		"....0mmmm",
		"....0mmll",
		"...0mm0ml",
		"...0wd0w0",
		"....00.0.",
	],
];

/** The horns of each head once its seal is lit. */
const HORNS = ["#fff0d0", "#48dcd0", "#a0f0ff", "#d8c8e8", "#e0a860"] as const;

/** The stone of a sleeping seal: its colors as those of a head, its horns on each side and its teeth. */
const STONE = {
	tones: ["#8078a0", "#544c74", "#302a4c", "#1c1630"],
	horns: ["#9890b0", "#6c6488"],
	teeth: "#8880a4",
} as const;

/** How far the ring of a seal is from its middle: where its back ends, where its gold does, and its outline. */
export const RING = { back: 8.4, gold: 10.6, edge: 11.6 } as const;

/** The gold of the lair from its light to its shadow, shining and at rest. */
const GOLD = {
	lit: ["#e8c878", "#b08040", "#6c4830"],
	still: ["#8c7450", "#64503c", "#403230"],
} as const;

/** The gold of the lair at a share of its shadow: 0 for its light, 1 for its body and 2 for its dark side. */
export function goldOf(shade: 0 | 1 | 2, isLit: boolean): string {
	return GOLD[isLit ? "lit" : "still"][shade];
}

/** The shade of something round by how far toward the lower right a pixel of it is. */
export function shadeAt(slope: number, [light, dark]: readonly [number, number]): 0 | 1 | 2 {
	if (slope < light) return 0;
	return slope > dark ? 2 : 1;
}

/** The color of a pixel of a face, by its key and the side of the face it is on. */
function faceColor(key: string, head: number, isLit: boolean, isDark: boolean): string {
	let [light, body, shadow, eyes] = isLit ? TONES[head]! : STONE.tones;
	if (key === "0") return OUTLINE;
	if (key === "h") return isLit ? HORNS[head]! : STONE.horns[isDark ? 1 : 0];
	if (key === "w") return isLit ? "#ffffff" : STONE.teeth;
	if (key === "e") return eyes;
	if (key === "l") return light;
	return key === "m" && !isDark ? body : shadow;
}

/** The color of a seal some pixels away from its middle, or null past its edge. */
export function sealAt(head: number, across: number, down: number, isLit: boolean): string | null {
	let [column, row] = [Math.round(across), Math.round(down) + 8];
	let key = Math.abs(column) > 8 ? undefined : FACES[head]![row]?.[8 - Math.abs(column)];
	if (key !== undefined && key !== ".") return faceColor(key, head, isLit, column > 2);
	let far = Math.hypot(across, down);
	if (far >= RING.edge) return null;
	if (far > RING.gold) return OUTLINE;
	if (far > RING.back) return goldOf(shadeAt(across + down, [-4, 6]), isLit);
	return isLit ? TONES[head]![2] : STONE.tones[3];
}
