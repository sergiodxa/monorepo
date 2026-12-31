/**
 * What a character wears, and the colors it gives them. A look with a drawing of its own brings its own palette, whose
 * colors get letters apart from those of the figure, so no piece can take the color of another.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Likeness } from "~/app/services/game/look";

import type { BodyLook, FeetLook, HandsLook, HeadLook } from "../attire/index";
import type { Palette } from "../sprite";
import type { WornTrophy } from "../trophies";

import { BODIES, FEET, HANDS, HEADS } from "../attire/index";
import { featureColors } from "../features";
import { IVORY, TROPHY_TONES } from "../trophies";

import type { Sides } from "./part";
import type { Material } from "./tones";

import { DYE_TONES, EYE_TONES, HAIR_TONES, HEADBANDS, MATERIALS, SKIN_TONES } from "./tones";

/** What the character is wearing, which changes as armor breaks. */
export interface Outfit {
	head: Material | "asterion" | HeadLook | null;
	body: Material | "mantle" | BodyLook | null;
	feet: Material | FeetLook | null;
	/** What a pair of cestuses is made of, or nothing for bare hands. */
	hands?: Material | "gleipnir" | HandsLook | null;
}

/** Whether a piece has a look of its own among some. */
export function hasLook<Look extends string>(
	looks: Readonly<Record<Look, unknown>>,
	worn: string | null | undefined,
): worn is Look {
	return typeof worn === "string" && Object.hasOwn(looks, worn);
}

/** Where the letters of what is worn on the head and on the body start, past any the figure has. */
const FIRST_LETTER = { head: 0xe000, body: 0xe100 } as const;

/** The letters of what boots and cestuses add to the shape of the feet and the hands. */
export const TRIM = {
	edge: "\u{e200}",
	wings: "\u{e201}",
	toes: "\u{e202}",
	cuff: "\u{e210}",
	claws: "\u{e211}",
} as const;

/** The colors of the figure a worn drawing can have: the outline, and the shadow on the hair under it. */
export const FIGURE_COLORS: ReadonlySet<string> = new Set(["o", "H"]);

/** The letter each color of something worn has in the drawing of the character. */
export function lettersOf(
	place: keyof typeof FIRST_LETTER,
	{ colors }: Pick<Bitmap, "colors">,
): Map<string, string> {
	return new Map(
		Object.keys(colors).map((name, index) => [
			name,
			FIGURE_COLORS.has(name) ? name : String.fromCodePoint(FIRST_LETTER[place] + index),
		]),
	);
}

/** The colors of something worn, by their letters in the drawing of the character. */
export function wornColors(place: keyof typeof FIRST_LETTER, sides: Sides): Palette {
	let { colors } = sides.frame("down");
	return Object.fromEntries(
		[...lettersOf(place, { colors })]
			.filter(([name]) => !FIGURE_COLORS.has(name))
			.map(([name, letter]) => [letter, colors[name]!]),
	);
}

/** The colors of the looks that are worn. */
function lookColors({ body, feet, hands, head }: Outfit): Palette {
	let boots = hasLook(FEET, feet) ? FEET[feet] : null;
	let pair = hasLook(HANDS, hands) ? HANDS[hands] : null;
	return {
		...(hasLook(HEADS, head) ? wornColors("head", HEADS[head].front) : {}),
		...(hasLook(BODIES, body) ? wornColors("body", BODIES[body].front) : {}),
		...(boots?.edge === undefined ? {} : { [TRIM.edge]: boots.edge }),
		...(boots?.claws === undefined ? {} : { [TRIM.toes]: boots.claws }),
		...(boots?.wings === undefined ? {} : { [TRIM.wings]: boots.wings }),
		...(pair === null ? {} : { [TRIM.cuff]: pair.cuff, [TRIM.claws]: pair.claws }),
	};
}

/** The tones of something worn: those of its own look, or those of its material. */
function tonesOf(
	worn: Material | WornTrophy | HeadLook | BodyLook | FeetLook | HandsLook,
	materials = MATERIALS,
): readonly [light: string, middle: string, dark: string, band?: string] {
	if (worn === "asterion" || worn === "mantle" || worn === "gleipnir") return TROPHY_TONES[worn];
	if (hasLook(HEADS, worn)) return materials.steel;
	if (hasLook(BODIES, worn)) return BODIES[worn].tones;
	if (hasLook(FEET, worn)) return FEET[worn].tones;
	return hasLook(HANDS, worn) ? HANDS[worn].tones : materials[worn];
}

/** The colors of a character. Armor covers the details of the clothes, except the belt. */
export function heroPalette(look: Likeness, outfit: Outfit): Palette {
	let [hairLight, hair, hairDark] = HAIR_TONES[look.hairColor];
	let [skin, skinDark] = SKIN_TONES[look.skin];
	let { detail, tones } = DYE_TONES[look.cloth];
	let body = outfit.body === null ? tones : tonesOf(outfit.body);
	let feet = outfit.feet === null ? undefined : tonesOf(outfit.feet);
	let hands = outfit.hands ? tonesOf(outfit.hands) : undefined;
	let band = tonesOf(outfit.head ?? "steel", HEADBANDS);
	let coat = DYE_TONES[look.paint ?? look.cloth];
	let trim = outfit.body === null ? detail : undefined;
	return {
		...IVORY,
		...lookColors(outfit),
		...featureColors([skin, skinDark], [hair, hairDark]),
		o: "#28222c",
		w: "#f8f8f8",
		l: hairLight,
		h: hair,
		H: hairDark,
		s: skin,
		S: skinDark,
		f: hands?.[1] ?? skin,
		F: hands?.[2] ?? skinDark,
		e: EYE_TONES[look.eyes],
		r: "#e04838",
		R: "#982838",
		b: tones[0],
		a: tones[1],
		A: tones[2],
		t: trim?.[0] ?? body[0],
		T: trim?.[1] ?? body[2],
		g: detail?.[1] ?? "#805030",
		y: detail?.[2] ?? "#f8d050",
		j: feet?.[0] ?? "#b87840",
		k: feet?.[1] ?? "#b87840",
		K: feet?.[2] ?? "#784828",
		u: body[0],
		v: body[1],
		V: body[2],
		z: MATERIALS.orichalcum[3],
		Z: "#702038",
		p: coat.tones[1],
		Q: coat.detail === undefined ? coat.tones[2] : coat.tones[1],
		P: coat.detail?.[0] ?? coat.tones[0],
		n: band[0],
		m: band[1],
		M: band[2],
		q: band[3] ?? band[2],
	};
}
