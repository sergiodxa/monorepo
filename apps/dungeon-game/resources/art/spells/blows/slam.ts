/**
 * A heavy blow that breaks the floor and opens a ring of dust. One of the marks a blow leaves on the floor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { animate } from "../effect";
import { STONE } from "../shots/stone";

import { BLOW } from "./blow";
import { pound } from "./pound";

/** A heavy blow that breaks the floor and opens a ring of dust. */
export const slam = animate(BLOW, STONE, (effect, frame) => pound(effect, frame, 9));
