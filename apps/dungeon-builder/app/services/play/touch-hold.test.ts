/**
 * A long touch reads a button and a short one presses it; the mouse and the keyboard always press.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { TouchHold } from "./touch-hold";

test.each([
	["a tap", "touch", 120, false],
	["a finger that rests", "touch", 900, true],
	["a slow click", "mouse", 900, false],
])("%s", (_, pointerType, after, expected) => {
	let hold = new TouchHold();
	hold.press({ pointerType, timeStamp: 1000 });
	expect(hold.isReading({ timeStamp: 1000 + after })).toBe(expected);
	expect(hold.isReading({ timeStamp: 9000 })).toBe(false);
});
