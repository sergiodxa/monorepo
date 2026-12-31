/**
 * What foes throw besides arrows: a ball of web, a spit of venom and a stone. All fly to the right, by
 * their middle.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Animation } from "./effect";

import { stone } from "./shots/stone";
import { venom } from "./shots/venom";
import { web } from "./shots/web";

/** Every shot by its look. */
export const SHOTS = {
	web,
	venom,
	stone,
} as const satisfies Readonly<Record<string, Animation>>;
