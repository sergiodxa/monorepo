/**
 * Computers and iPads have room for the game in any position, and phones in none.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { hasRoom } from "./screen";

test.each([
	["a small laptop", 1280, 600, true],
	["an iPad mini", 744, 1053, true],
	["an iPad mini on its side, under the bars", 1133, 664, true],
	["a phone", 440, 956, false],
	["the largest phone on its side", 956, 440, false],
	["half of an iPad", 507, 1180, false],
])("%s", (_, width, height, expected) => {
	expect(hasRoom(width, height)).toBe(expected);
});
