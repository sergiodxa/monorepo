/**
 * A web that stays on the floor, with a thread that shines now and then. One of the marks a blow leaves on the
 * floor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { animate } from "../effect";
import { SILK } from "../shots/web";

import { BLOW_RADIUS } from "./blow-radius";
import { drawWeb } from "./draw-web";
import { PATCH } from "./patch";

/** A web that stays on the floor, with a thread that shines now and then. */
export const net = animate(PATCH, SILK, (effect, frame) =>
	drawWeb(effect, BLOW_RADIUS, frame === 3 ? "s" : "w"),
);
