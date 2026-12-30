/**
 * What the last screen gathers of a life that ended, and how its scene takes each page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Gear } from "~/app/services/game/types";
import type { Arms } from "~/resources/art/artwork";

import { FRAME } from "~/resources/art/farewell/scene";

import type { Play } from "./play";

import { spanOf, stageOf } from "./farewell";
import { belongingsOf } from "./render/arms";

describe("the scene on a page", () => {
	let page = { left: 0, top: 0, width: 1440, height: 900 };
	let room = { left: 0, top: 0, width: 1440, height: 560 };

	test("is as large as whole pixels of the device let it be, over the whole page", () => {
		let { corner, pixel, size } = spanOf(page, room, 2);
		expect(pixel).toBe(3);
		expect(size).toEqual({ width: 480, height: 300 });
		expect(corner.x).toBe(240 - FRAME.width / 2);
		expect(corner.y + FRAME.height).toBe(Math.round(560 / 3));
	});

	test("never gets smaller than a pixel of the device", () => {
		expect(spanOf(page, { ...room, width: 20, height: 20 }, 1).pixel).toBe(1);
	});
});

describe("the stage of the end", () => {
	let sheet = {};
	let engine = {
		floor: 9,
		seed: 7,
		place: "floor",
		room: { world: {} },
		progress: { gear: {}, god: "thor" },
	};
	let playOf = (artwork: unknown) =>
		({ engine, playthrough: { artwork, look: {} } }) as unknown as Play;

	test("is the floor where they fell, in its own dark", () => {
		let artwork = { arms: {}, stratumOf: () => ({ sheet, night: { color: "#0c0416" } }) };
		expect(stageOf(playOf(artwork))).toMatchObject({ god: "thor", night: "#0c0416", floor: 9 });
		expect(stageOf(playOf(artwork))!.sheet).toBe(sheet);
	});

	test("takes the plain stone while the floor is not painted, and nothing without drawings", () => {
		let artwork = { arms: {}, stratumOf: () => null, roomOf: () => ({ sheet }) };
		expect(stageOf(playOf(artwork))!.sheet).toBe(sheet);
		expect(stageOf(playOf(null))).toBeNull();
	});
});

test("what the hands held is laid beside them: each weapon, the shield and nothing for bare hands", () => {
	let arms = {
		weapons: { "long-sword": { steel: "sword" } },
		shields: { wood: "wooden shield" },
		pieces: {},
	} as unknown as Arms;
	let bare = { right: null, left: null, head: null, body: null, feet: null, accessory: null };
	let sword = {
		type: "weapon",
		weapon: "long-sword",
		material: "steel",
		unique: null,
		condition: 1,
	};
	let shield = { type: "shield", material: "leather", unique: null, condition: 1 };
	let gear = { ...bare, right: sword, left: shield } as unknown as Gear;

	expect(belongingsOf(arms, bare)).toEqual({ weapons: [], others: [] });
	expect(belongingsOf(arms, gear)).toEqual({ weapons: ["sword"], others: ["wooden shield"] });
});
