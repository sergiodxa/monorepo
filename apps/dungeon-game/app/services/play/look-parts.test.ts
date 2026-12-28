/**
 * Choosing one thing of a look changes only that, and two looks are the same when nothing drawn differs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { DEFAULT_LOOK } from "~/app/services/game/look";

import { isSameLook, partNamed, pickLook } from "./look-parts";

describe("pickLook", () => {
	test("changes one thing and leaves the rest", () => {
		expect(pickLook(DEFAULT_LOOK, "beard", "goatee")).toEqual({ ...DEFAULT_LOOK, beard: "goatee" });
		expect(pickLook(DEFAULT_LOOK, "earrings", true)).toEqual({ ...DEFAULT_LOOK, earrings: true });
	});

	test("paints the first armor in the color of the clothes, and ignores what is no part of a look", () => {
		expect(pickLook(DEFAULT_LOOK, "cloth", "red")).toEqual({
			...DEFAULT_LOOK,
			cloth: "red",
			paint: "red",
		});
		expect(pickLook(DEFAULT_LOOK, "section", "face")).toBe(DEFAULT_LOOK);
	});
});

test("two looks are the same until one thing differs", () => {
	expect(isSameLook(DEFAULT_LOOK, { ...DEFAULT_LOOK })).toBe(true);
	expect(isSameLook(DEFAULT_LOOK, pickLook(DEFAULT_LOOK, "streak", true))).toBe(false);
});

test("only the parts of the list have a name", () => {
	expect(partNamed("mark")).toBe("mark");
	expect(partNamed("earrings")).toBeNull();
	expect(partNamed(undefined)).toBeNull();
});
