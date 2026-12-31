/**
 * How `adventurer-20` is put together, in the town and in the dungeon: the look and the clothes of a character, and
 * the pieces over them in colors of their own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Costume } from "./costume";

import { CLOCKWORK_BIRD } from "./pieces/clockwork-bird";
import { GOGGLES } from "./pieces/goggles";
import { LEATHER_APRON } from "./pieces/leather-apron";

/** Their look and what they wear. */
export const ADVENTURER_20: Costume = {
	look: {
		hair: "bun",
		hairColor: "red",
		skin: "bronze",
		eyes: "hazel",
		cloth: "sky",
		paint: null,
	},
	pieces: [LEATHER_APRON, GOGGLES, CLOCKWORK_BIRD],
	colors: {
		c: "#a86c38",
		C: "#6c4020",
		g: "#d8a848",
		i: "#c8f0f8",
		I: "#68a8c8",
		j: "#f0c058",
		J: "#b07828",
		x: "#e8e0c8",
	},
};
