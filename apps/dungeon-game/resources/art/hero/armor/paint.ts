/**
 * The paint of an armor, from every side: the edge of each shoulder and a stripe in two colors. It only takes on the
 * plates, and the rest keeps its material.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { sidesOf } from "../part";

/** The painted edges and the stripe. */
export const PAINT = sidesOf({
	down: [14, ["................", ".......pP.......", ".pQQ...pP...QQQ.", ".......pP......."]],
	side: [14, ["................", "..........P.....", "..........P.....", ".....pppQ.P....."]],
	up: [14, ["................", ".......pP.......", ".pQQ...pP...QQQ.", ".......pP......."]],
});
