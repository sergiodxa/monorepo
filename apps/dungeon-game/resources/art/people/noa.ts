/**
 * How Noa is put together, in the town and in the dungeon: the look and the clothes of a character.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Costume } from "./costume";

/** Their look and what they wear. */
export const NOA: Costume = {
	look: {
		hair: "long",
		hairColor: "blond",
		eyes: "gray",
		skin: "pale",
		cloth: "green-silver",
		paint: null,
	},
	outfit: { head: null, body: "orichalcum", feet: "orichalcum" },
	colors: {
		l: "#fff8e4",
		h: "#f0dcb0",
		H: "#c8a078",
		b: "#3c9c74",
		a: "#24785a",
		A: "#17503e",
		u: "#5c5468",
		v: "#3a3444",
		V: "#25202e",
		t: "#3cb484",
		T: "#17503e",
	},
};
