/**
 * How the pieces of legend that are worn look on the character: the mail of Beowulf, the boots of the cat and the
 * hands of Enkidu, beside the headdress of Moctezuma.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { BodyAttire, FeetAttire, HandsAttire, HeadAttire } from "./attire";

import { MOCTEZUMA } from "./moctezuma";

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
			"......offf....fffo......",
			".....offFf****fFFFo.....",
			"....oF**o*yyyy*o*MFo....",
			".....***..YyyY..*MM.....",
			".......kkkkyykkkk.......",
			".......******MMM........",
			".......*****MMM.........",
		]),
		side: linked(21, [
			".........ooffffo........",
			"........offffF**o.......",
			"........o*fF**yyo.......",
			"........o*****YYo.......",
			"........kkk..kyk........",
			"........***..*M*........",
			"........o*****Mo........",
		]),
		up: linked(21, [
			"......offffffffFFo......",
			".....offF*fFFf*FFFo.....",
			"....oF**o**FF**o*MFo....",
			".....***..****..*MM.....",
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

/** The looks of the hands, by the id of the pair they wear. */
export const HERO_HANDS = {
	enkidu: { tones: ["#c87848", "#8c4424", "#54281c"], cuff: "#50d070", claws: "#fff8e8" },
} as const satisfies Record<string, HandsAttire>;
