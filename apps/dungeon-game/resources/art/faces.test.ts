/**
 * The face of everybody who talks: whole, cut from the drawing they have in the game, and theirs alone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { DEFAULT_LOOK } from "~/app/services/game/look";

import type { Drawing } from "./item";

import { FACE_SIZE, faceOf, ownFace, stillFaceOf } from "./faces";
import { PERSON_IDS, personFrames } from "./people";

/** The colors of a face, pixel by pixel. */
function colorsOf({ grid, palette }: Drawing): string {
	return Array.from(grid.join(""), (key) => palette[key] ?? "").join();
}

test.each(PERSON_IDS)("the face of %s is a full square with the eyes in it", (who) => {
	let { grid, palette } = faceOf(who);

	expect(grid).toHaveLength(FACE_SIZE);
	for (let row of grid) expect(row).toHaveLength(FACE_SIZE);
	expect([...new Set(grid.join(""))].filter((key) => key !== "." && !(key in palette))).toEqual([]);
	expect(grid.join("").match(/w/g)?.length ?? 0).toBeGreaterThanOrEqual(1);
});

test("everybody has a face of their own", () => {
	expect(new Set(PERSON_IDS.map((who) => colorsOf(faceOf(who)))).size).toBe(PERSON_IDS.length);
});

test("a face is a piece of the drawing somebody walks around with", () => {
	for (let who of PERSON_IDS.filter((id) => id !== "noa")) {
		let standing = personFrames(who)
			.down[0]!.map((row) => row.slice(3, 3 + FACE_SIZE))
			.join("\n");
		expect(standing).toContain(faceOf(who).grid.slice(1).join("\n"));
	}
});

test("whoever did not come back has the eyes shut and no color left", () => {
	let [alive, still] = [faceOf("adventurer-1"), stillFaceOf("adventurer-1")];

	expect(still.grid.join("")).not.toMatch(/[we]/);
	expect(still.grid).toHaveLength(FACE_SIZE);
	expect(still.palette.h).not.toBe(alive.palette.h);
});

describe("the face of the character", () => {
	test("wears what they have on their head", () => {
		let bare = ownFace(DEFAULT_LOOK, { head: null, body: null, feet: null });
		let armored = ownFace(DEFAULT_LOOK, { head: "steel", body: null, feet: null });

		expect(colorsOf(armored)).not.toBe(colorsOf(bare));
	});
});
