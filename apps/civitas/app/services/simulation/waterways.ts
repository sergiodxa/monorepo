/**
 * Which water boats use, so a bridge over it leaves them room: the sea and the estuary. The map's
 * river is 20 to 30 m wide, enough for rowing boats only, so a bridge over it, or over a lake,
 * needs only clear the floods. A canal will count once it is `NAVIGABLE_WIDTH_METRES` wide and
 * joins the sea.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "./geometry";
import type { World } from "./world";

import { isSea } from "./elevation";

/** The narrowest channel, in metres, that boats needing a bridge's full clearance can use. */
export const NAVIGABLE_WIDTH_METRES = 50;

/** Whether boats needing a bridge's full clearance use the water at `tile`: the sea or the estuary. */
export function isNavigable(world: World, tile: Point): boolean {
	return isSea(world, tile);
}
