/**
 * The call for help over somebody on one knee, in sight and out of it, and the attacks that the words on
 * the map stay away from.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import type { Game } from "~/app/services/game/engine";

import { speak } from "~/app/services/game/companions/voice";
import { startGame } from "~/app/test/game";

import type { Hired } from "../company-view";

import { fellowsOf, helpableOf, spotOf } from "../company-view";
import { translatorFor } from "../language";
import { promptText } from "../prompts";
import { useOf } from "../touch-view";

import { clearOf, dangersOf, signOf } from "./company";

const SCREEN = { left: 0, top: 0, right: 320, bottom: 180 };

test("the call goes over somebody in sight", () => {
	let sign = signOf({ x: 100, y: 120 }, SCREEN);
	expect(sign.away).toBeNull();
	expect(sign.y).toBeLessThan(120 - 28);
});

test.each([
	[600, 90, 1, 0],
	[-300, 90, -1, 0],
	[160, 700, 0, 1],
	[160, -500, 0, -1],
])("out of sight at %i, %i it waits at that edge and points there", (x, y, across, down) => {
	let sign = signOf({ x, y }, SCREEN);
	expect(sign.x).toBeGreaterThan(0);
	expect(sign.x).toBeLessThan(SCREEN.right);
	expect(sign.y).toBeGreaterThan(0);
	expect(sign.y).toBeLessThan(SCREEN.bottom);
	expect(Math.round(sign.away!.x)).toBe(across);
	expect(Math.round(sign.away!.y)).toBe(down);
});

test("on a phone held sideways nothing goes under the buttons", () => {
	let size = { width: 422, height: 195, visible: 422, pixel: 1 };
	expect(clearOf({ size }, { isTouch: false })).toMatchObject({ left: 0, right: 422 });
	let clear = clearOf({ size }, { isTouch: true });
	expect(clear.left).toBeGreaterThan(30);
	expect(clear.right).toBeLessThan(340);
});

test("a mark on the floor is an attack to stay away from, where the room is on the screen", () => {
	let game = startGame(7);
	game.room.foes = [];
	game.room.bursts = [
		{
			kind: "burst",
			x: 50,
			y: 60,
			radius: 20,
			time: 0,
			lands: 1,
			lasts: 0,
			power: 1,
			effects: null,
			tied: false,
			follows: false,
			by: { by: "foe", id: 1, species: "skeleton", strong: false, rare: false, isChampion: false },
		},
	];
	expect(dangersOf({ game }, { x: 10, y: 5 })).toEqual([
		{ left: 40, top: 45, right: 80, bottom: 85 },
	]);
});

/** A game with somebody hired beside the character, some way off. */
function withMaeve(action: Hired["action"], far: number) {
	let game = startGame(7);
	game.place = "floor";
	game.hero.action = { kind: "free" };
	let maeve: Hired = {
		x: game.hero.x + far,
		y: game.hero.y,
		life: 0.5,
		action,
		mate: { who: "adventurer-14" },
	};
	return Object.assign(game, { allies: [maeve], helping: null });
}

test("next to somebody on one knee the button and the prompt are about helping them", () => {
	let game = withMaeve({ kind: "kneel", time: 5 }, 20) as unknown as Game;
	expect(helpableOf(game)?.kneel).toEqual({ left: 15, lasts: 20, help: 0 });
	expect(useOf(game)).toBe("use");
	expect(promptText(translatorFor("es"), game)).toBe("Mantené para ayudar a Maeve");
});

test("the button is about helping only within reach of somebody who kneels", () => {
	for (let [kind, far] of [
		["kneel", 60],
		["free", 20],
	] as const) {
		let game = withMaeve({ kind, time: 0 }, far) as unknown as Game;
		expect(helpableOf(game)).toBeNull();
		expect(fellowsOf(game)).toHaveLength(1);
	}
});

test("the help shows as the character gives it", () => {
	let game = withMaeve({ kind: "kneel", time: 5 }, 20) as unknown as Game;
	Object.assign(game, { helping: { who: "adventurer-14", share: 0.4 } });
	expect(fellowsOf(game)[0]?.kneel?.help).toBe(0.4);
});

test("whoever has just gone is still heard where they were", () => {
	let game = startGame(7);
	speak(game, "adventurer-14", "leaving");
	expect(spotOf(game, "adventurer-14")).toBeNull();
	Object.assign(game.voices.now!, { at: { x: 40, y: 50 } });
	expect(spotOf(game, "adventurer-14")).toEqual({ x: 40, y: 50 });
});
