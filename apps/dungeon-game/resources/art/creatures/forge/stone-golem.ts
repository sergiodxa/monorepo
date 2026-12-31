/**
 * The golem a spell calls: the same body in pale stone, moved by the green light of necromancy. Part of the
 * creatures of the forge.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CreatureDrawing } from "../creature";

import { coatsOf } from "../creature";

import { golem } from "./golem";

/** The golem a spell calls: the same body in pale stone, moved by the green light of necromancy. */
export const stoneGolem: CreatureDrawing = {
	...golem,
	palettes: coatsOf({
		w: "#f0fff8",
		y: "#a8ffe0",
		r: "#40d0a8",
		R: "#1c6c68",
		a: "#e0c898",
		b: "#a07c54",
		c: "#5c4434",
		x: "#7dffe0",
	}),
};
