/**
 * Stubble, hair cut to the skin along the jaw, from the front and from the side, with another drawing for a face
 * with a square jaw.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { sidesOf } from "../hero/part";

import type { Whiskers } from "./whiskers";

/** Stubble. */
export const STUBBLE: Whiskers = {
	head: sidesOf({
		down: [11, ["..d..........d..", "...dddssssddd...", ".....dddddd....."]],
		side: [11, [".......d........", ".......dddddd...", ".......dddd....."]],
	}),
	wide: sidesOf({
		down: [11, ["..d..........d..", "..ddddssssdddd..", "...DDddddddDD..."]],
		side: [11, [".......d........", ".......ddddddd..", ".......DDdddD..."]],
	}),
};
