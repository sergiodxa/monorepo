/**
 * The goblin that calls the others. Part of the goblins.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Biped } from "../biped";
import type { CreatureDrawing } from "../creature";

import { drawBiped } from "../biped";
import { coatsOf } from "../creature";
import { Figure, rod } from "../figure";

import { BODY, FRAME } from "./body";
import { drawBelt } from "./draw-belt";
import { drawHead } from "./draw-head";
import { GEAR } from "./gear";
import { GOBLINS } from "./goblins";

const CLUB: Biped = {
	...BODY,
	style: "swing",
	head: (figure, at, moment) => drawHead(figure, at, moment, false),
	clothes: drawBelt,
	held: (figure, hand, angle) => {
		figure.draw(rod(hand, angle, -2, 5, 0.9, "kK"), rod(hand, angle, 6, 10, 2.3, "kkK"));
		figure.mark(rod(hand, angle - 14, 7, 7.2, 0.6, "w"), rod(hand, angle + 8, 9.5, 9.7, 0.6, "w"));
	},
};

/** The goblin that calls the others. */
export const goblin: CreatureDrawing = {
	...GOBLINS,
	draw: (moment) => drawBiped(new Figure(FRAME.width, FRAME.height), CLUB, moment),
	palettes: coatsOf({
		...GEAR,
		a: "#b0dc58",
		b: "#68a038",
		c: "#386428",
		d: "#e09860",
		e: "#a85838",
		f: "#683028",
		x: "#ffe860",
	}),
};
