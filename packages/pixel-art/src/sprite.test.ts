/**
 * What a game can count on from a sprite: the right frame for each moment, frames that keep their
 * identity between calls, and files that play as the sprite they were made from.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, unwrap } from "@sdxc/result";
import { describe, expect, expectTypeOf, test } from "vitest";

import { Bitmap } from "./bitmap.js";
import { Sprite } from "./sprite.js";

const PALETTES = { default: { a: "#102030", b: "#ff8000" }, red: { b: "#ff0000" } };

/** A frame with its pixel at a place. */
function frame(x: number) {
	return new Bitmap({ width: 3, height: 1, palettes: PALETTES }).set(x, 0, "a");
}

const SPRITE = new Sprite({
	frames: { stand: frame(0), low: frame(1), jump: frame(2) },
	animations: {
		idle: { frames: ["stand", "low"], duration: 100 },
		attack: { frames: ["low", "jump", "stand"], duration: 50, loop: false },
	},
});

/** Goes through text, as a file does. */
function stored(value: unknown): Record<string, unknown> {
	return JSON.parse(JSON.stringify(value)) as Record<string, unknown>;
}

describe("frames", () => {
	test.each([
		["idle", 0, "stand"],
		["idle", 99, "stand"],
		["idle", 100, "low"],
		["idle", 200, "stand"],
		["idle", -50, "stand"],
		["idle", Number.NaN, "stand"],
		["attack", 50, "jump"],
		["attack", 100, "stand"],
		["attack", 9000, "stand"],
		["attack", Infinity, "stand"],
	] as const)("%s after %d ms shows %s", (animation, elapsed, name) => {
		expect(SPRITE.frameAt(animation, elapsed)).toBe(SPRITE.frame(name));
	});

	test("are copies, so drawing on the original changes nothing", () => {
		let original = frame(0);
		let sprite = new Sprite({ frames: { only: original } });
		original.set(0, 0, null);
		expect(sprite.frame("only").get(0, 0)).toBe("a");
	});

	test("are read-only, and map gives copies to draw on", () => {
		expect(() => SPRITE.frame("stand").set(2, 0, "b")).toThrow("read-only");
		expect(SPRITE.frame("stand").clone().set(2, 0, "b").get(2, 0)).toBe("b");
		let changed = SPRITE.map((bitmap) => bitmap.outline("b"));
		expect(changed.frame("stand").get(1, 0)).toBe("b");
		expect(SPRITE.frame("stand").get(1, 0)).toBeNull();
	});

	test("come with their names in a loop, as often as asked", () => {
		for (let _ of [1, 2]) {
			let seen = [...SPRITE];
			expect(seen.map(([name]) => name)).toEqual(SPRITE.frames);
			for (let [name, bitmap] of seen) expect(bitmap).toBe(SPRITE.frame(name));
		}
		expect(new Map(SPRITE).get("low")).toBe(SPRITE.frame("low"));
		expectTypeOf([...SPRITE][0]![0]).toEqualTypeOf<"stand" | "low" | "jump">();
	});

	test("are known by their types", () => {
		expectTypeOf(SPRITE.frames).toEqualTypeOf<("stand" | "low" | "jump")[]>();
		// @ts-expect-error -- there is no such animation
		expect(() => SPRITE.frameAt("fly", 0)).toThrow(RangeError);
		// @ts-expect-error -- there is no such frame
		expect(() => SPRITE.frame("fly")).toThrow(RangeError);
	});

	test("have to be alike", () => {
		let first = frame(0);
		expect(() => new Sprite({ frames: { first, second: frame(0).scale(2) } })).toThrow("second");
		expect(() => new Sprite({ frames: { first, second: frame(0).recolor("red") } })).toThrow(
			"second",
		);
		expect(() => new Sprite({ frames: {} })).toThrow("needs a frame");
	});

	test.each([
		[{ frames: [], duration: 1 }, "needs a frame"],
		[{ frames: ["nope"], duration: 1 }, "no frame nope"],
		[{ frames: ["only"], duration: 0 }, "duration"],
	])("refuse the animation %j", (animation, message) => {
		let frames = { only: frame(0) } as Record<string, Bitmap<"a" | "b", "default" | "red">>;
		expect(() => new Sprite({ frames, animations: { broken: animation } })).toThrow(message);
	});
});

test("recolors and transforms every frame with the same animations", () => {
	let red = SPRITE.recolor("red").map((bitmap) => bitmap.flipX());
	expect(red.frameAt("attack", 0).colors.b).toBe("#ff0000");
	expect(red.frame("stand").get(2, 0)).toBe("a");
	expect(red.animations).toEqual(SPRITE.animations);
	expect(SPRITE.frame("stand").colors.b).toBe("#ff8000");
});

describe("JSON", () => {
	test("stores the palettes once and reads back the same sprite", () => {
		let file = stored(SPRITE);
		expect(file).toEqual({
			version: 1,
			width: 3,
			height: 1,
			anchor: { x: 0, y: 0 },
			colors: ["a", "b"],
			palettes: PALETTES,
			frames: { stand: "AQAA", low: "AAEA", jump: "AAAB" },
			animations: {
				idle: { frames: ["stand", "low"], duration: 100, loop: true },
				attack: { frames: ["low", "jump", "stand"], duration: 50, loop: false },
			},
		});
		let read = unwrap(
			Sprite.fromJSON(file, { frames: ["stand"], animations: ["idle"], palettes: ["red"] }),
		);
		expectTypeOf(read).toEqualTypeOf<Sprite<"stand", "idle", string, "default" | "red">>();
		expect(read.toJSON()).toEqual(SPRITE.toJSON());
	});

	test.each<[string, Record<string, unknown>, string]>([
		["no frames", { frames: {} }, "needs a frame"],
		["frames that are not pixels", { frames: { stand: 1 } }, "Animation idle has no frame low"],
		["a frame of another size", { frames: { stand: "AQAAAQAA" }, animations: {} }, "frames.stand"],
		["no animations", { animations: undefined }, "animations"],
		["an animation without fields", { animations: { idle: {} } }, "Animation idle"],
		[
			"a loop that is not one",
			{ animations: { idle: { frames: ["low"], duration: 1, loop: 1 } } },
			"loop",
		],
	])("refuses %s", (_, change, message) => {
		let result = Sprite.fromJSON({ ...stored(SPRITE), ...change });
		expect(isFailure(result) && result.error.message).toContain(message);
	});

	test("counts the pixels of every frame", () => {
		expect(isFailure(Sprite.fromJSON(stored(SPRITE), { maxPixels: 8 }))).toBe(true);
		expect(isFailure(Sprite.fromJSON(stored(SPRITE), { maxPixels: 9 }))).toBe(false);
	});

	test("reads a collection", () => {
		let art = unwrap(Sprite.fromCollection(stored({ slime: SPRITE }), { names: ["slime"] }));
		expect(art.slime.toJSON()).toEqual(SPRITE.toJSON());
	});
});
