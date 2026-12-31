/**
 * The colors of what goes in a hand in each metal, by the keys every weapon and its icon share. The bitmaps are
 * drawn in iron, and wear the others by the name of the metal.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Palette } from "../sprite";

/** What a weapon is made of. */
export const METALS = ["iron", "steel", "orichalcum"] as const;

/** One of the metals. */
export type Metal = (typeof METALS)[number];

/** The palettes of a drawing by the metal each one shows. The first metal is the one it is drawn in. */
export interface MetalPalettes {
	default: Palette;
	steel: Palette;
	orichalcum: Palette;
}

/** The colors of a weapon in each metal: blade in three tones, guard, gem, and handle in two. */
export const METAL_COLORS: Readonly<Record<Metal, Palette>> = {
	iron: {
		o: "#1d1626",
		b: "#ccd2dc",
		a: "#98a0b0",
		A: "#646c80",
		g: "#5c6274",
		G: "#3e4456",
		r: "#8890a4",
		k: "#8c5034",
		K: "#5e3324",
	},
	steel: {
		o: "#1d1626",
		b: "#ffffff",
		a: "#b4d0f4",
		A: "#7c9cd0",
		g: "#4878d0",
		G: "#2c4c98",
		r: "#ffd048",
		k: "#5a6ca4",
		K: "#36447c",
	},
	orichalcum: {
		o: "#40202c",
		b: "#fffbc8",
		a: "#ffd048",
		A: "#e08828",
		g: "#d86820",
		G: "#9c4420",
		r: "#58f0e0",
		k: "#a83850",
		K: "#701f38",
	},
};

/** The crystal of a staff in each metal: its light, its color and its shade. */
export const FOCUS_COLORS: Readonly<Record<Metal, Palette>> = {
	iron: { x: "#f0d8ff", y: "#b078f0", z: "#7040b8" },
	steel: { x: "#e8ffff", y: "#58d0f8", z: "#2878c8" },
	orichalcum: { x: "#fff0d8", y: "#ff7860", z: "#c02850" },
};

/** The covers of a book in each metal, light and dark: brown leather, blue cloth and red cloth. */
export const COVERS: Readonly<Record<Metal, Palette>> = {
	iron: { c: "#b87848", C: "#885030", D: "#583020" },
	steel: { c: "#6890e0", C: "#3858a8", D: "#243870" },
	orichalcum: { c: "#e05868", C: "#a02848", D: "#681838" },
};

/** The colors of bone and paper, which are the same in every metal. */
export const PALE: Palette = { w: "#f8f0dc", d: "#c8b898" };

/** The gray stone of a runestone, which is the same in every metal: its light, its color and its shade. */
const BOULDER: Palette = { e: "#a8a8b4", r: "#7c7c8c", R: "#545464" };

/** The colors of an object for spells: its metal, its crystal, its covers, its bone and its stone. */
export function objectColors(metal: Metal): Palette {
	return { ...METAL_COLORS[metal], ...COVERS[metal], ...FOCUS_COLORS[metal], ...PALE, ...BOULDER };
}

/** The palettes of a drawing from its colors in each metal. */
export function palettesOf(colorsIn: (metal: Metal) => Palette): MetalPalettes {
	return {
		default: colorsIn("iron"),
		steel: colorsIn("steel"),
		orichalcum: colorsIn("orichalcum"),
	};
}

/** The palettes of a weapon with the handle of its metal. */
export const METAL_PALETTES = palettesOf((metal) => METAL_COLORS[metal]);

/** The palettes of a long shaft, of the same wood in every metal. */
export const SHAFT_PALETTES = palettesOf((metal) => ({
	...METAL_COLORS[metal],
	k: "#b07840",
	K: "#784828",
}));

/** The palettes of what is held by a piece of leather, the same in every metal. */
export const LEATHER_PALETTES = palettesOf((metal) => ({
	...METAL_COLORS[metal],
	k: "#c08850",
	K: "#805030",
}));

/** The palettes of what channels spells: the wood is the same, and the crystal and its rings change. */
export const CRYSTAL_PALETTES = palettesOf((metal) => ({
	...METAL_COLORS[metal],
	k: "#a06c40",
	K: "#6c4428",
	...FOCUS_COLORS[metal],
}));

/** The palettes of the objects for spells. */
export const OBJECT_PALETTES = palettesOf(objectColors);
