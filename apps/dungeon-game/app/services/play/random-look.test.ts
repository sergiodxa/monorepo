/**
 * A random look is always one the player could have picked, and reaches both ends of every list.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";
import { isSuccess } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { expect, test } from "vitest";

import { DYES, HAIRSTYLES, PLAIN, showsStreak, SKINS } from "~/app/services/game/look";
import { LOOK } from "~/app/services/game/save";

import { randomLook } from "./random-look";

test("draws looks the save can keep, painted to match the clothes", async () => {
	let random = createRandom(7);
	let looks = Array.from({ length: 300 }, () => randomLook(() => random.next()));

	for (let look of looks) {
		let read = await validate({ ...look }, LOOK);
		expect(isSuccess(read) && read.data).toEqual(look);
		expect(look.paint).toBe(look.cloth);
		if (look.streak) expect(showsStreak(look)).toBe(true);
	}
	expect(new Set(looks.map(({ hair }) => hair)).size).toBe(HAIRSTYLES.length);
	expect(new Set(looks.map(({ skin }) => skin)).size).toBe(SKINS.length);
});

test("stays inside the lists at both ends of the dice", () => {
	expect(randomLook(() => 0.999999)).toMatchObject({
		...PLAIN,
		face: "square",
		cloth: DYES.at(-1),
	});
	expect(randomLook(() => 0)).toMatchObject({ hair: HAIRSTYLES[0], beard: "none", earrings: true });
});
