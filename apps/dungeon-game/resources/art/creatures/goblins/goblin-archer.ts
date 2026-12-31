/**
 * The goblin that shoots. Part of the goblins.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Biped } from "../biped";
import type { CreatureDrawing } from "../creature";

import { drawBiped, drawBow } from "../biped";
import { coatsOf } from "../creature";
import { Figure } from "../figure";

import { BODY, FRAME } from "./body";
import { drawBelt } from "./draw-belt";
import { drawHead } from "./draw-head";
import { GEAR } from "./gear";
import { GOBLINS } from "./goblins";

const BOW: Biped = {
	...BODY,
	style: "shoot",
	head: (figure, at, moment) => drawHead(figure, at, moment, true),
	clothes: drawBelt,
	held: (figure, hand, angle, { thrust }) =>
		drawBow(figure, hand, angle, Math.max(0, -thrust), 8, { wood: "kK", string: "w", arrow: "w" }),
};

/** The goblin that shoots. */
export const goblinArcher: CreatureDrawing = {
	...GOBLINS,
	draw: (moment) => drawBiped(new Figure(FRAME.width, FRAME.height), BOW, moment),
	palettes: coatsOf({
		...GEAR,
		a: "#b0dc58",
		b: "#68a038",
		c: "#386428",
		d: "#e87868",
		e: "#b03848",
		f: "#682038",
		x: "#ffe860",
	}),
};
