/**
 * The colors of a character by what they choose and wear: hair, skin, eyes, cloth, and the metals and leather of armor,
 * each in a few flat tones. The character screen shows them as swatches too.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Dye, EyeColor, HairColor, Skin } from "~/app/services/game/look";

/** What armor is made of. */
export type Material = "leather" | "iron" | "steel" | "orichalcum";

/** Three flat tones: light, middle and dark. */
type Tones = readonly [light: string, middle: string, dark: string];

/** The colors of hair. */
export const HAIR_TONES: Readonly<Record<HairColor, Tones>> = {
	black: ["#786878", "#403440", "#2c2430"],
	"dark-brown": ["#a06848", "#603828", "#3c2420"],
	chestnut: ["#e08858", "#883c28", "#582020"],
	brown: ["#f0a860", "#a85028", "#6c2c20"],
	"light-brown": ["#f0c890", "#b88050", "#7c5030"],
	red: ["#ffb070", "#e06028", "#983020"],
	copper: ["#ffc080", "#d88038", "#944820"],
	blond: ["#fff0a0", "#e8b040", "#a86c28"],
	ash: ["#f8f0d0", "#c8b488", "#8c7858"],
	platinum: ["#ffffff", "#f0e4c0", "#b8a480"],
	salt: ["#c8c8d0", "#74747f", "#484854"],
	gray: ["#f8f8f8", "#b8bcc8", "#787c90"],
	white: ["#ffffff", "#e4e8f0", "#a0a8c0"],
	crimson: ["#ff8080", "#c02038", "#741830"],
	pink: ["#ffd0e0", "#f078a8", "#a84078"],
	violet: ["#d8a8ff", "#8848c8", "#502880"],
	blue: ["#90c0ff", "#3868d8", "#243c88"],
	teal: ["#a0fff0", "#28b0a8", "#186870"],
	green: ["#c0f080", "#50a040", "#286038"],
};

/** The colors of skin. */
export const SKIN_TONES: Readonly<Record<Skin, readonly [light: string, dark: string]>> = {
	pale: ["#ffe8d8", "#e0a898"],
	rosy: ["#f8d0c0", "#d08c84"],
	ivory: ["#fcdcac", "#d8a064"],
	light: ["#f8c898", "#d08858"],
	peach: ["#eca888", "#bc6c58"],
	golden: ["#ecb468", "#b87c34"],
	tan: ["#e0a870", "#a87040"],
	olive: ["#c8a468", "#8c7040"],
	copper: ["#cc8458", "#904c34"],
	bronze: ["#b98a48", "#80592a"],
	brown: ["#b07848", "#784828"],
	umber: ["#98705c", "#684840"],
	mahogany: ["#94543c", "#603028"],
	dark: ["#805038", "#503028"],
	cocoa: ["#74544e", "#543c3a"],
	ebony: ["#643c2c", "#442820"],
};

/** The colors of eyes. */
export const EYE_TONES: Readonly<Record<EyeColor, string>> = {
	brown: "#784020",
	hazel: "#a07830",
	green: "#408048",
	blue: "#3868b8",
	gray: "#687888",
	black: "#18141c",
	amber: "#e09820",
	violet: "#9050d0",
	crimson: "#d02838",
};

/** A dye: its cloth, and for a pair of colors the light and dark of the details and the buckle. */
interface DyeTones {
	tones: Tones;
	detail?: readonly [light: string, dark: string, buckle: string];
}

/** The colors of cloth and paint, which the character screen also shows as swatches. */
export const DYE_TONES: Readonly<Record<Dye, DyeTones>> = {
	"scarlet-gold": {
		tones: ["#f07868", "#b02030", "#681828"],
		detail: ["#f8d060", "#d09028", "#fff090"],
	},
	"green-silver": {
		tones: ["#70c088", "#207048", "#104030"],
		detail: ["#f0f4f8", "#a8b4c0", "#ffffff"],
	},
	"blue-bronze": {
		tones: ["#7898e0", "#2c4898", "#1c2c60"],
		detail: ["#e8a868", "#a86830", "#f8d098"],
	},
	"yellow-black": {
		tones: ["#fff090", "#f0c028", "#b08018"],
		detail: ["#605c68", "#403c48", "#f8d050"],
	},
	blue: { tones: ["#90c8f8", "#4878d0", "#2c4488"] },
	green: { tones: ["#a0d880", "#489050", "#285840"] },
	red: { tones: ["#f8a088", "#c84840", "#802838"] },
	purple: { tones: ["#d0b0f0", "#8060b8", "#503878"] },
	cream: { tones: ["#fff8e0", "#d8c090", "#987850"] },
	black: { tones: ["#686878", "#444454", "#30303c"] },
	gray: { tones: ["#c0c4d0", "#888c9c", "#585c70"] },
	white: { tones: ["#ffffff", "#d8dce8", "#9098b0"] },
	brown: { tones: ["#c08858", "#885030", "#583020"] },
	orange: { tones: ["#ffb868", "#e07828", "#984418"] },
	yellow: { tones: ["#fff090", "#e8c030", "#a07820"] },
	sky: { tones: ["#c8f4ff", "#70c0e0", "#3880a8"] },
	pink: { tones: ["#ffc8d8", "#e080a0", "#a04870"] },
};

/** The swatch the character screen shows for each choice. */
export const SWATCHES = {
	hairColor: (color: HairColor) => HAIR_TONES[color][1],
	skin: (skin: Skin) => SKIN_TONES[skin][0],
	eyes: (eyes: EyeColor) => EYE_TONES[eyes],
	dye: (dye: Dye) => {
		let { detail, tones } = DYE_TONES[dye];
		if (detail === undefined) return tones[1];
		return `linear-gradient(135deg, ${tones[1]} 58%, ${detail[0]} 58%)`;
	},
};

/** Metal and leather in light, middle and dark, and the band across a headpiece. */
export const MATERIALS: Readonly<
	Record<Material, readonly [light: string, middle: string, dark: string, band: string]>
> = {
	leather: ["#e0a868", "#a86c38", "#6c4020", "#503018"],
	iron: ["#b4bcc8", "#788296", "#484f62", "#303848"],
	steel: ["#ffffff", "#b4c6e0", "#7084ac", "#384878"],
	orichalcum: ["#fff8a8", "#f0b838", "#b06c20", "#a03048"],
};

/** The tones of a headband. Its leather is pale, so it stands out on brown hair and on dark skin. */
export const HEADBANDS: typeof MATERIALS = {
	...MATERIALS,
	leather: ["#fff4d8", "#f0d0a0", "#b88850", "#7c5030"],
};
