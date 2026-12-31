/**
 * A statue on its plinth, by the middle of its base. One of the effects of the Labyrinth.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Animation } from "../../../spells/effect";

import { dress, only } from "../../../creatures/figure";
import { DETAIL } from "../../../sprite";
import { STONE, drawStatue } from "../gargoyle";

/** A statue on its plinth, by the middle of its base. */
export const statue: Animation = {
	width: 80,
	height: 66,
	anchor: [40, 52],
	frames: 1,
	rate: 1,
	loops: true,
	draw: () => dress(drawStatue().grid(), only(STONE), [40, 52]).scale(DETAIL),
};
