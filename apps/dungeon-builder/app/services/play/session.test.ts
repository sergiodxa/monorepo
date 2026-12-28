/**
 * When going to a save gives something up, so the player is asked first and only then.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { goesBack } from "./session";

describe("goesBack", () => {
	test("asks before giving up what is new in the same dungeon, even if no time went by", () => {
		expect(goesBack({ kind: "hand", savedAt: 300 }, null, true)).toBe(true);
		expect(goesBack({ kind: "auto", savedAt: 300 }, 300, true)).toBe(true);
	});

	test("asks when the automatic save came after the one by hand", () => {
		expect(goesBack({ kind: "hand", savedAt: 300 }, 400, false)).toBe(true);
	});

	test("goes straight to a save nothing came after", () => {
		expect(goesBack({ kind: "hand", savedAt: 300 }, 200, false)).toBe(false);
		expect(goesBack({ kind: "hand", savedAt: 300 }, null, false)).toBe(false);
		expect(goesBack({ kind: "auto", savedAt: 200 }, 200, false)).toBe(false);
	});
});
