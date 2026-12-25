/**
 * What goes over a head: the eyes, brows, mouth and jaw of each face, facial hair, what a face carries,
 * the ears and a white streak. They are painted in one order, so any of them goes with any hairstyle
 * and with each other: the hair of the haircut stays in front of a face, and a frame or a strap over it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Beard, Face, Hairstyle, Mark, Likeness } from "~/app/services/game/look";

import { PLAIN } from "~/app/services/game/look";

import type { Layer, View } from "./hero";
import type { Grid, Palette } from "./sprite";

import { ink } from "./sprite";
import { mixPaint } from "./strata/kit";

/** A layer over the head for each side that shows it. */
type Overlay = Partial<Record<View, Layer>>;

/** Facial hair: what covers the face and what hangs from it over the body. */
interface Whiskers {
	head: Overlay;
	/** What covers a wide jaw, for the ones that reach its edge. */
	wide?: Overlay;
	below?: Overlay;
}

/** The eyes, the brows and the jaw of each face. A face whose mouth tells it apart has the usual ones. */
const EXPRESSIONS: Readonly<Partial<Record<Face, Overlay>>> = {
	big: {
		down: [10, ["....wo....ow....", "....we....ew...."]],
		side: [10, ["...........ow...", "...........ew..."]],
	},
	calm: {
		down: [10, ["...soo....oos...", "....we....ew...."]],
		side: [10, ["...........oo...", "...........ew..."]],
	},
	almond: {
		down: [10, ["...oss....sso...", "....oe....eo...."]],
		side: [10, ["...........sos..", "...........eos.."]],
	},
	dots: {
		down: [10, ["....so....os....", "....so....os...."]],
		side: [10, ["...........os...", "...........os..."]],
	},
	fierce: {
		down: [9, ["...ooo....ooo...", "...ssoo..ooss...", "....we....ew...."]],
		side: [9, ["............oo..", "..........ooos..", "...........ew..."]],
	},
	brows: {
		down: [9, ["...ooo....ooo..."]],
		side: [9, ["...........ooo.."]],
	},
	closed: {
		down: [10, ["...sos....sos...", "...oso....oso..."]],
		side: [10, ["...........sos..", "..........osos.."]],
	},
	square: {
		down: [11, [".osssessssessso.", ".osssssssssssso.", "..oSSssssssSSo.."]],
		side: [12, ["...oooSssssssso.", ".....ooSSsssSo.."]],
	},
};

/** The mouth of the faces that show one. */
const MOUTHS: Readonly<Partial<Record<Face | Mark, Overlay>>> = {
	smile: { down: [12, ["......oiio......"]], side: [12, ["..........ooi..."]] },
	serious: { down: [12, [".......oo......."]], side: [12, ["...........oo..."]] },
	lips: { down: [12, [".......CC......."]], side: [12, ["...........CC..."]] },
};

const WHISKERS: Readonly<Partial<Record<Beard, Whiskers>>> = {
	stubble: {
		head: {
			down: [11, ["..d..........d..", "...dddssssddd...", ".....dddddd....."]],
			side: [11, [".......d........", ".......dddddd...", ".......dddd....."]],
		},
		wide: {
			down: [11, ["..d..........d..", "..ddddssssdddd..", "...DDddddddDD..."]],
			side: [11, [".......d........", ".......ddddddd..", ".......DDdddD..."]],
		},
	},
	moustache: {
		head: {
			down: [11, ["......hHHh......", "....HhhHHhhH...."]],
			side: [11, ["...........hh...", ".........HhhhH.."]],
		},
	},
	goatee: {
		head: {
			down: [12, [".....HhhhhH.....", ".....ohhhHo....."]],
			side: [12, ["..........hhhH..", ".........ohhHo.."]],
		},
		below: { down: [14, ["......oooo......"]], side: [14, ["..........oo...."]] },
	},
	beard: {
		head: {
			down: [10, ["..h..........h..", "..hh........hH..", "..ohhhHHHHhhho..", "...ohhhhhhhHo..."]],
			side: [10, [".......h........", ".......hh.......", "......ohhhhHHH..", ".......ohhhhHo.."]],
		},
		wide: {
			down: [10, ["..h..........h..", "..hh........hH..", ".ohhhhHHHHhhhHo.", "..ohhhhhhhhhHo.."]],
			side: [10, [".......h........", ".......hh.......", "......ohhhhHHHo.", ".......ohhhhHo.."]],
		},
		below: {
			down: [14, ["....oHhhhHHo....", ".....oooooo....."]],
			side: [14, ["........oHHHo...", ".........ooo...."]],
		},
	},
	"long-beard": {
		head: {
			down: [10, ["..h..........h..", "..hh........hH..", "..ohhhHHHHhhho..", "...ohlhhhhhHo..."]],
			side: [10, [".......h........", ".......hh.......", "......ohhhhHHH..", ".......ohlhhHo.."]],
		},
		wide: {
			down: [10, ["..h..........h..", "..hh........hH..", ".ohhhhHHHHhhhHo.", "..ohhlhhhhhhHo.."]],
			side: [10, [".......h........", ".......hh.......", "......ohhhhHHHo.", ".......ohlhhHo.."]],
		},
		below: {
			down: [
				14,
				[
					"...ohlhhhhhHo...",
					"....ohhhhhHo....",
					"....oHhhhHHo....",
					".....oHhHHo.....",
					"......ooHo......",
					"........o.......",
				],
			],
			side: [
				14,
				[
					".......ohlhhHo..",
					"........ohhhHo..",
					"........oHhHo...",
					".........oHHo...",
					"..........oo....",
				],
			],
		},
	},
};

/** What a face carries over the skin, behind the hair that falls on it. */
const BLUSH: Overlay = {
	down: [12, ["...JJ......JJ..."]],
	side: [12, [".........JJ....."]],
};

/** The blush of a face whose cheeks are covered: what shows of it above the beard. */
const HIGH_BLUSH: Overlay = {
	down: [11, ["...J........J..."]],
	side: [11, [".........J......"]],
};

/** What goes over the hair too: a scar that crosses it, and frames and straps. */
const WORN: Readonly<Partial<Record<Mark, Overlay>>> = {
	"scar-eye": {
		down: [
			8,
			[
				"............E...",
				"............E...",
				"...........E....",
				"...........E....",
				"..........E.....",
			],
		],
		side: [
			8,
			[
				"............E...",
				"............E...",
				"...........E....",
				"...........E....",
				"..........E.....",
			],
		],
	},
	glasses: {
		down: [9, ["...GGG....GGG...", "..G...GGGG...G..", "..G...G..G...G..", "...GGG....GGG..."]],
		side: [9, ["..........GGG...", "......GGGG...G..", ".........G...G..", "..........GGG..."]],
	},
	patch: {
		down: [
			8,
			[
				"...oo...........",
				".....oooo.......",
				".........oooo...",
				".........oooo...",
				"..........oo....",
			],
		],
		side: [
			8,
			[
				"....oo..........",
				"......ooo.......",
				".........oooo...",
				"..........ooo...",
				"...........o....",
			],
		],
		up: [
			7,
			[
				"............oo..",
				".........ooo....",
				"......ooo.......",
				"...ooo..........",
				".oo.............",
			],
		],
	},
};

const POINTED_EARS: Overlay = {
	down: [8, ["o..............o", "so............os", "oss..........sso", ".oS..........So."]],
	side: [
		7,
		[
			"...o............",
			"...oso..........",
			"....osso........",
			".....osS........",
			"......oS........",
		],
	],
	up: [8, ["o..............o", "so............os", "oss..........sso", ".oS..........So."]],
};

const EARRINGS: Overlay = {
	down: [11, [".G............G.", ".G............G."]],
	side: [11, ["......G.........", "......G........."]],
};

/** The first column of the white streak, two pixels wide, on each row of the head. */
const STREAK: Readonly<Record<View, ReadonlyArray<number>>> = {
	down: [8, 8, 8, 9, 9, 10, 10, 11, 11, 12],
	side: [8, 8, 9, 9, 10, 11, 11, 12],
	up: [6, 6, 5, 5, 4, 4, 3, 3, 3],
};

/** The key a streak has in place of each one of the hair, and of the hair cut to the skin. */
const STREAK_KEYS: Readonly<Record<string, string>> = { l: "W", h: "W", H: "Y" };
const SHORT_STREAK_KEYS: Readonly<Record<string, string>> = { d: "Y", D: "Y" };

/** Hairstyles that leave the brows in sight, which a face with brows of its own draws again. */
const SHOWS_BROWS: ReadonlySet<Hairstyle> = new Set<Hairstyle>([
	"cropped",
	"bald",
	"buzz",
	"mohawk",
	"swept",
	"cornrows",
]);

/** The keys of the hair of a haircut, ribbon included, which a face stays behind of. */
const HAIR_KEYS = "lhHdDrR";

/** Whether the jaw of a face is wide. */
function isWide(face: Face): boolean {
	return face === "square";
}

/** Clears the brows of a haircut, which are two dark pixels between two of skin. */
function clearBrows(grid: Grid): Grid {
	return grid.map((row, y) => (y === 7 || y === 8 ? row.replaceAll(/(?<=s)oo(?=s)/g, "ss") : row));
}

/** Moves a layer some rows down. */
function lower([row, grid]: Layer, by: number): Layer {
	return [row + by, grid];
}

/** The mouth of a face. A moustache covers it from the side, and from the front it shows under it. */
function mouthOf(face: Face, beard: Beard, mark: Mark, view: View): Layer | undefined {
	let mouth = (mark === "lips" ? MOUTHS.lips : MOUTHS[face])?.[view];
	if (mouth === undefined || beard !== "moustache") return mouth;
	return view === "down" ? lower(mouth, 1) : undefined;
}

/** Draws everything a look has over the head of its haircut. A look without any of it gets the same head. */
export function faceOf(look: Likeness, haircut: Grid, view: View): Grid {
	let { beard, earrings, face, hair, mark, pointedEars, streak } = { ...PLAIN, ...look };
	let whiskers = WHISKERS[beard];
	let blush = beard === "beard" || beard === "long-beard" ? HIGH_BLUSH : BLUSH;
	let isBrowed = face === "fierce" || face === "brows";
	let head = isBrowed && SHOWS_BROWS.has(hair) && view !== "up" ? clearBrows(haircut) : haircut;

	/** Paints a layer behind the hair of the haircut. */
	function behind(layer: Layer | undefined): void {
		if (layer === undefined) return;
		head = ink(head, ...layer).map((row, y) =>
			Array.from(row, (key, x) =>
				HAIR_KEYS.includes(haircut[y]![x]!) ? haircut[y]![x]! : key,
			).join(""),
		);
	}

	/** Paints a layer over everything. */
	function over(layer: Layer | undefined): void {
		if (layer !== undefined) head = ink(head, ...layer);
	}

	behind(EXPRESSIONS[face]?.[view]);
	behind((isWide(face) ? whiskers?.wide : undefined)?.[view] ?? whiskers?.head[view]);
	behind(mouthOf(face, beard, mark, view));
	if (mark === "blush") behind(blush[view]);
	over(WORN[mark]?.[view]);
	if (pointedEars) over(POINTED_EARS[view]);
	if (earrings) over(EARRINGS[view]);
	if (!streak) return head;
	return streaked(head, haircut, view, hair === "buzz" ? SHORT_STREAK_KEYS : STREAK_KEYS);
}

/** Colors a streak in the hair of the haircut, wherever nothing covers it. */
function streaked(
	head: Grid,
	haircut: Grid,
	view: View,
	keys: Readonly<Record<string, string>>,
): Grid {
	return head.map((row, y) => {
		let from = STREAK[view][y];
		if (from === undefined) return row;
		return Array.from(row, (key, x) => {
			if (x < from || x > from + 1 || key !== haircut[y]![x]) return key;
			return keys[key] ?? key;
		}).join("");
	});
}

/** What hangs from the face over the body. */
export function beardBelow({ beard }: Likeness, view: View): Layer | undefined {
	return beard === undefined ? undefined : WHISKERS[beard]?.below?.[view];
}

/** The colors of everything here, from the light and dark of the skin and of the hair. */
export function featureColors(
	[skin, skinDark]: readonly [light: string, dark: string],
	[hair, hairDark]: readonly [middle: string, dark: string],
): Palette {
	return {
		d: mixPaint(hair, skin, 0.38),
		D: mixPaint(hairDark, skinDark, 0.35),
		c: mixPaint(skin, "#ffffff", 0.45),
		E: mixPaint(skin, "#c03040", 0.62),
		J: mixPaint(skin, "#f05868", 0.5),
		i: "#a83848",
		C: "#c02848",
		G: "#f8d050",
		W: "#f4f4f8",
		Y: "#b0b4c8",
	};
}
