/**
 * How the pieces of legend that are worn look on the character: the headdress of Moctezuma, the mail of Beowulf, the
 * boots of the cat and the hands of Enkidu.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { BodyAttire, FeetAttire, HeadAttire, Tones } from "./attire";

import { shaped } from "./attire";

/** How a fan of feathers opens: where they start, how far each way they turn, and how long they are. */
interface Fan {
	x: number;
	y: number;
	/** The angles it goes between, in radians from straight up. */
	from: number;
	to: number;
	feathers: number;
	length: number;
}

/** The key of a fan of feathers: green ones with room between their tips, over a ring of blue and one of red. */
function feathered({ feathers, from, length, to, x, y }: Fan): string[] {
	return shaped((column, row) => {
		let [across, up] = [column - x, y - row];
		let turn = (Math.atan2(across, up) - from) / (to - from);
		let away = Math.hypot(across, up);
		if (turn < 0 || turn > 1 || away > length) return null;
		let within = (turn * feathers) % 1;
		if (away > length - 2.4 && Math.abs(within - 0.5) > 0.3) return null;
		if (away > length - 3.8) return within < 0.5 ? "g" : "G";
		if (away > length - 4.8) return "t";
		if (away > length - 5.8) return "b";
		if (away < 3) return "y";
		return within < 0.5 ? "r" : "R";
	});
}

/** The headdress of Moctezuma: a fan of long green feathers behind a band of gold. */
const MOCTEZUMA: HeadAttire = {
	colors: {
		g: "#48d078",
		G: "#1c7c4c",
		t: "#50e8d8",
		b: "#3478e0",
		r: "#e84850",
		R: "#a82840",
		y: "#ffe070",
		Y: "#d08c24",
	},
	front: {
		down: [
			13,
			[
				"....oooooooobooooooo....",
				"....oyyryyybtbyyryYo....",
				"....oYYYYYYYbYYYYYYo....",
				".....HHHHHHHHHHHHHH.....",
			],
		],
		side: [
			13,
			[
				"....oooooooooooooooo....",
				"....oyyryyyyryyyyrbo....",
				"....oYYYYYYYYYYYYYYo....",
				".....HHHHHHHHHHHHH......",
			],
		],
		up: [
			0,
			feathered({ x: 11.5, y: 15, from: -1.75, to: 1.75, feathers: 13, length: 11.6 }).slice(0, 17),
		],
	},
	behind: {
		down: [0, feathered({ x: 11.5, y: 15, from: -1.75, to: 1.75, feathers: 13, length: 11.6 })],
		side: [0, feathered({ x: 10, y: 15, from: -1.5, to: 0.2, feathers: 7, length: 12.4 })],
	},
};

/** The key of a coat of mail at a pixel: rings that shine one by one. */
function mail(x: number, y: number): string {
	return (x + y * 2) % 3 === 0 ? "n" : "m";
}

/** Changes the marks of a grid into mail. */
function linked(from: number, rows: ReadonlyArray<string>): readonly [number, string[]] {
	return [
		from,
		rows.map((row, y) => Array.from(row, (key, x) => (key === "*" ? mail(x, y) : key)).join("")),
	];
}

/** The mail of Beowulf: rings down to the thighs, a boar of gold on the chest and fur on the shoulders. */
const BEOWULF: BodyAttire = {
	tones: ["#dce4f0", "#94a4bc", "#54627c"],
	colors: {
		n: "#e8f0fc",
		m: "#90a0b8",
		M: "#5c6c88",
		y: "#ffd860",
		Y: "#c08020",
		f: "#a87850",
		F: "#684430",
		k: "#6c3c28",
	},
	front: {
		down: linked(21, [
			"....ooo..........ooo....",
			"...offfo.*oooo*.offFo...",
			"...ofFff*yYyYy*ffFFFo...",
			"....oFo**yyYyY**MoFo....",
			"......o**Y**Y***Mo......",
			".......kkkkyykkkk.......",
			".......******MMM........",
			".......*****MMM.........",
		]),
		side: linked(21, [
			"........................",
			".........ooooooo........",
			"........offfffFo........",
			"........offfFFyYo.......",
			"........o*FF**YMo.......",
			"........kkk..kyk........",
			"........***..*M*........",
			"........o*****Mo........",
		]),
		up: linked(21, [
			"....ooo..........ooo....",
			"...offfoffffffffoffFo...",
			"...ofFfffffffffFffFFo...",
			"....oFo*FfFfFfF*MoFo....",
			"......o*********Mo......",
			".......kkkkkkkkkk.......",
			".......******MMM........",
			".......*****MMM.........",
		]),
	},
};

/** The looks of the head, by the id of the piece. */
export const HERO_HEADS = { moctezuma: MOCTEZUMA } as const satisfies Record<string, HeadAttire>;

/** The looks of the body, by the id of the piece. */
export const HERO_BODIES = { beowulf: BEOWULF } as const satisfies Record<string, BodyAttire>;

/** The looks of the feet, by the id of the piece. */
export const HERO_FEET = {
	puss: { tones: ["#f07858", "#d03c38", "#842030"], edge: "#fff0d8" },
} as const satisfies Record<string, FeetAttire>;

/** The tones of the hands, by the id of the pair they wear. */
export const HERO_HANDS = {
	enkidu: ["#d88850", "#a45830", "#5c2c18"],
} as const satisfies Record<string, Tones>;
