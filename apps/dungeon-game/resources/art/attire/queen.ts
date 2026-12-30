/**
 * The armor of Tiamat, as the character wears it: a crown of gold and horns with the ice of her white head standing on
 * it, a breastplate of her red scales over a golden belly, and boots of her green ones with claws.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { FeetAttire, HandsAttire } from "./attire";
import type { CoatShape } from "./coats";
import type { CrownShape } from "./crowns";

/** Her crown. */
export const QUEEN_CROWN: CrownShape = {
	colors: {
		g: "#ffe48c",
		G: "#e0a83c",
		W: "#ffffff",
		i: "#98e0ff",
		L: "#5c94f0",
		l: "#2c50b8",
		t: "#48c8c0",
	},
	front: [
		".......Wi.......",
		".......Wi.......",
		"...Wi.WWii.Wi...",
		"g..Wi..Wi..Wi..g",
		"gG.Wi..Wi..Wi.gG",
		".ggggggLlgggGGG.",
		"..GtGGgLlgGGtG..",
	],
	side: [
		".........Wi.....",
		".........Wi.....",
		"...Wi...WWi..Wi.",
		"g..Wi....Wi..Wi.",
		"gG.Wi....Wi..Wi.",
		".gggggggggggggLl",
		"..GtGGGtGGGGGGLl",
	],
	gems: { L: "g", l: "G" },
};

/** Her breastplate. */
export const QUEEN_COAT: CoatShape = {
	tones: ["#ff8060", "#d03844", "#7c1c34"],
	colors: {
		w: "#fff4dc",
		W: "#c8a888",
		a: "#ff8060",
		b: "#d03844",
		c: "#7c1c34",
		g: "#ffe48c",
		G: "#e0a83c",
		Y: "#94602c",
		t: "#ffd880",
		T: "#f0a040",
		L: "#48c8c0",
	},
	front: {
		left: [
			"...w........",
			"...ww.w.....",
			"..gaabww....",
			"..aabbbgabgt",
			"...bcbgbabgL",
			".......babTT",
			".......bbgtt",
			".......GGGGg",
			".......cbbTT",
		],
		shade: { a: "b", b: "c", g: "G", G: "Y", w: "W" },
	},
	side: [
		"........w...............",
		".......ww.w.............",
		".......gaaww............",
		".......gaabbbgt.........",
		"........bbcbbgL.........",
		"........babbbTT.........",
		"........cbabbtt.........",
		"........GGGGGGg.........",
		"........cbcbbTT.........",
	],
	gems: { t: "a", T: "b", L: "b" },
};

/** Her boots. */
export const QUEEN_BOOTS: FeetAttire = {
	tones: ["#a0e060", "#4ca044", "#205c38"],
	edge: "#dcd454",
	claws: "#fff4dc",
};

/** Her weapon as cestuses, over the fists. */
export const FANG_HANDS: HandsAttire = {
	tones: ["#c8b0e8", "#7c50b0", "#4c2454"],
	cuff: "#ffd870",
	claws: "#fff8e8",
};
