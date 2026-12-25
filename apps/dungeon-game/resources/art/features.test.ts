/**
 * What goes over a head leaves the first characters as they were drawn, and each thing stays in sight
 * with the others: a mouth under a moustache, a jaw under a beard, a streak in the hair.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Likeness } from "~/app/services/game/look";

import { PLAIN, showsStreak } from "~/app/services/game/look";

import type { View } from "./hero";

import { fightFrames, heroFrames } from "./hero";

const BARE = { head: null, body: "leather", feet: null } as const;

const PERSON: Likeness = {
	hair: "cropped",
	hairColor: "brown",
	skin: "light",
	eyes: "brown",
	cloth: "blue",
	paint: null,
};

/** The first frame of somebody with some changes, from a side. */
function drawn(change: Partial<Likeness>, view: View = "down"): string[] {
	return heroFrames({ ...PERSON, ...change }, BARE).walk[view][0]!;
}

describe("a face", () => {
	test("nobody chose anything about is the one from before there were others", () => {
		for (let hair of ["tousled", "cropped", "curly", "long", "ponytail"] as const) {
			let person = { ...PERSON, hair };
			expect(heroFrames({ ...person, ...PLAIN }, BARE)).toEqual(heroFrames(person, BARE));
			expect(fightFrames({ ...person, ...PLAIN }, BARE)).toEqual(fightFrames(person, BARE));
		}
		expect(drawn({}).slice(6, 14)).toEqual([
			".ohHssssssssHHo.",
			".oHssssssssssHo.",
			".oHssoossoossHo.",
			".oossssssssssoo.",
			".ooswossssowsoo.",
			".osssessssessso.",
			"..oSssssssssSo..",
			"...ooSssssSoo...",
		]);
	});

	test("with brows of its own has one pair of them", () => {
		expect(drawn({ face: "brows" })[8]).toBe(".oHssssssssssHo.");
		expect(drawn({ face: "brows" })[9]).toBe(".ooooossssooooo.");
	});

	test("stays behind the hair that falls on it", () => {
		let hair = drawn({ hair: "locs" });
		let closed = drawn({ hair: "locs", face: "closed" });

		hair.forEach((row, y) => {
			for (let [x, key] of Array.from(row).entries()) {
				if ("lhH".includes(key)) expect(closed[y]![x]).toBe(key);
			}
		});
	});
});

describe("facial hair", () => {
	test("leaves the mouth in sight, under a moustache and over a beard", () => {
		expect(drawn({ face: "smile", beard: "moustache" })[13]).toContain("oiio");
		expect(drawn({ face: "smile", beard: "beard" })[12]).toContain("oiio");
		expect(drawn({ mark: "lips", beard: "moustache" })[13]).toContain("CC");
	});

	test("reaches the edges of a wide jaw", () => {
		expect(drawn({ beard: "beard" })[12]).toBe("..ohhhHHHHhhho..");
		expect(drawn({ beard: "beard", face: "square" })[12]).toBe(".ohhhhHHHHhhhHo.");
	});

	test("hangs over the body and leaves the hands in front", () => {
		expect(drawn({ beard: "long-beard" })[16]).toContain("oHhhhHHo");
		let look = { ...PERSON, beard: "long-beard" } as const;
		let hands = (frame: string[]) => frame.join("").replaceAll(/[^fF]/g, "").length;
		let [shaven, bearded] = [PERSON, look].map((one) => fightFrames(one, BARE).draw.down[0]!);

		expect(hands(bearded!)).toBe(hands(shaven!));
	});
});

describe("a white streak", () => {
	test("shows in the hair from every side, and never on the skin", () => {
		for (let view of ["down", "side", "up"] as const) {
			let [plain, streaked] = [drawn({}, view), drawn({ streak: true }, view)];
			expect(streaked.join("")).toContain("WW");
			streaked.forEach((row, y) => {
				for (let [x, key] of Array.from(row).entries()) {
					if (key !== plain[y]![x]) expect("lhH").toContain(plain[y]![x]);
				}
			});
		}
	});

	test("needs hair of a darker color", () => {
		expect(showsStreak(PERSON)).toBe(true);
		expect(showsStreak({ ...PERSON, hair: "bald" })).toBe(false);
		expect(showsStreak({ ...PERSON, hairColor: "white" })).toBe(false);
		expect(drawn({ hair: "bald", streak: true })).toEqual(drawn({ hair: "bald" }));
	});
});
