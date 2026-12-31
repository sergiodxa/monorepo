/**
 * How `adventurer-2` is put together, in the town and in the dungeon: the look and the clothes of a character, and
 * the pieces over them in colors of their own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Costume } from "./costume";

import { ARCHERY } from "./pieces/archery";

/** Their look and what they wear. */
export const ADVENTURER_2: Costume = {
	look: {
		hair: "ponytail",
		hairColor: "blond",
		skin: "pale",
		eyes: "green",
		cloth: "green",
		paint: "green",
	},
	outfit: { head: null, body: "leather", feet: "leather" },
	pieces: [ARCHERY],
	colors: { f: "#ffffff", n: "#e0a868", m: "#a86c38" },
};
