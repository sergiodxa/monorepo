/**
 * The face of everybody who talks: whole, cut from the drawing they have in the game, and theirs alone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { describe, expect, test } from "vitest";

import { DEFAULT_LOOK } from "~/app/services/game/look";

import { FACE_SIZE, faceOf, ownFace, stillFaceOf } from "./faces";
import { PERSON_IDS, personFrames } from "./people";

/** The names of the colors of a drawing, pixel by pixel. */
function namesOf(bitmap: Bitmap<any, any>): (string | null)[] {
	return Array.from({ length: bitmap.pixelCount }, (_, at) =>
		bitmap.get(at % bitmap.width, Math.floor(at / bitmap.width)),
	);
}

/** The colors of a drawing, pixel by pixel. */
function colorsOf({ bitmap }: { bitmap: Bitmap<any, any> }): string {
	return bitmap.toImage().data.join();
}

test.each(PERSON_IDS)("the face of %s is a full square with the eyes in it", (who) => {
	let { bitmap } = faceOf(who);
	let white = who === "noa" ? "key w" : "w";

	expect([bitmap.width, bitmap.height]).toEqual([FACE_SIZE, FACE_SIZE]);
	expect(namesOf(bitmap)).toContain(white);
});

test("everybody has a face of their own", () => {
	expect(new Set(PERSON_IDS.map((who) => colorsOf(faceOf(who)))).size).toBe(PERSON_IDS.length);
});

test("a face is a piece of the drawing somebody walks around with", () => {
	for (let who of PERSON_IDS.filter((id) => id !== "noa")) {
		let standing = personFrames(who).down[0]!;
		let column = { x: 3, y: 0, width: FACE_SIZE, height: standing.height };
		let face = faceOf(who).bitmap.crop({ x: 0, y: 1, width: FACE_SIZE, height: FACE_SIZE - 1 });
		expect(colorsOf({ bitmap: standing.crop(column) })).toContain(colorsOf({ bitmap: face }));
	}
});

test("whoever did not come back has the eyes shut and no color left", () => {
	let [alive, still] = [faceOf("adventurer-1"), stillFaceOf("adventurer-1")];

	expect(namesOf(still.bitmap)).not.toContain("w");
	expect(namesOf(still.bitmap)).not.toContain("e");
	expect(still.bitmap.height).toBe(FACE_SIZE);
	expect(still.bitmap.colors["h"]).not.toBe(alive.bitmap.colors["h"]);
});

describe("the face of the character", () => {
	test("wears what they have on their head", () => {
		let bare = ownFace(DEFAULT_LOOK, { head: null, body: null, feet: null });
		let armored = ownFace(DEFAULT_LOOK, { head: "steel", body: null, feet: null });

		expect(colorsOf(armored)).not.toBe(colorsOf(bare));
	});
});
