/**
 * What foes have beside them while nobody bothers them: their food, a little fire, and the signs over the head of one that
 * sleeps, rests or talks.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { LARGE_LETTER } from "./pastimes/large-letter";
import { SMALL_FIRE } from "./pastimes/small-fire";
import { SMALL_LETTER } from "./pastimes/small-letter";
import { TALK as TALK_SPRITE } from "./pastimes/talk";

export { GREENS } from "./pastimes/greens";
export { REST_LIGHT } from "./pastimes/rest-light";
export { ROAST } from "./pastimes/roast";

/** Three moments of a fire small enough to put out with a foot. */
export const FIRES: ReadonlyArray<Bitmap<any, any>> = (["tall", "low", "split"] as const).map(
	(frame) => SMALL_FIRE.frame(frame),
);

/** The letters of somebody asleep, small and large. */
export const LETTERS: ReadonlyArray<Bitmap<any, any>> = [SMALL_LETTER, LARGE_LETTER];

/** What is said without words that anybody else would understand, one point more each time. */
export const TALK: ReadonlyArray<Bitmap<any, any>> = (["one", "two", "three"] as const).map(
	(frame) => TALK_SPRITE.frame(frame),
);
