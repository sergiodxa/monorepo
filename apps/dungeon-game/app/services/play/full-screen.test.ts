/**
 * Every device is offered the way to the whole screen that works on it, and none once it has it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { wayOf } from "./full-screen";

test.each([
	["a computer", { allows: true, installed: false, touch: false }, "switch"],
	["a tablet that allows it", { allows: true, installed: false, touch: true }, "switch"],
	["an iPhone in the browser", { allows: false, installed: false, touch: true }, "install"],
	["an iPhone from the home screen", { allows: false, installed: true, touch: true }, null],
	["a tablet from the home screen", { allows: true, installed: true, touch: true }, null],
	["a computer that forbids it", { allows: false, installed: false, touch: false }, null],
] as const)("%s", (_, device, way) => {
	expect(wayOf(device)).toBe(way);
});
