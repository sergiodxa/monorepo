/**
 * The call for help over somebody on one knee, in sight and out of it, and the attacks that the words on
 * the map stay away from.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import type { AllyAction } from "~/app/services/game/allies/state";
import type { Game } from "~/app/services/game/engine";

import { joinEscort, partWithEscort } from "~/app/services/game/companions/escorts";
import { createCompanion } from "~/app/services/game/companions/mate";
import { speak } from "~/app/services/game/companions/voice";
import { createFoe } from "~/app/services/game/foes/create";
import { startGame } from "~/app/test/game";

import { fellowsOf, helpableOf, isGone, spotOf } from "../company-view";
import { translatorFor } from "../language";
import { promptText } from "../prompts";
import { useOf } from "../touch-view";

import { clearOf, dangersOf, footOf, labelsOf, signOf } from "./company";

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

test("the foot of the window is left to the notices", () => {
	let foot = footOf({ size: { width: 640, height: 384, visible: 640, pixel: 1 } });
	expect(foot).toMatchObject({ left: 0, right: 640, bottom: 384 });
	expect(foot.top).toBe(318);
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

test("the sign of a request and the name of its foe stay in sight of whatever is said", () => {
	let game = startGame(7);
	let request = {
		id: "request-1",
		from: "neighbor-1",
		tale: 1,
		floor: 1,
		goal: { kind: "foe", species: "skeleton", name: "Kragh" },
		pay: 10,
	} as const;
	let done = { ...request, id: "request-2", spot: null, isDone: true };
	game.progress.requests.taken = [
		done,
		{ ...request, from: "neighbor-2", spot: null, isDone: false },
	];
	let still = { facing: "down", moving: false, walked: 0, talking: false, goal: null } as const;
	let person = { id: "neighbor-1", x: 60, y: 100, post: { x: 60, y: 100 }, pause: 1 } as const;
	game.people = [{ ...person, ...still }];
	let foe = createFoe(1, "skeleton", { x: 200, y: 120 }, { floor: 1 });
	game.room.foes = [Object.assign(foe, { request: "request-1", noticed: 1 })];
	Object.assign(game.hero, { x: 190, y: 120 });
	let [name, sign] = labelsOf(
		{ game, time: 0, titles: () => null },
		{ x: 10, y: 5 },
		{ isGiant: false, size: { width: 320, height: 180, visible: 320, pixel: 1 } },
	);
	expect(name!.left).toBeLessThan(210);
	expect(name!.right).toBeGreaterThan(210);
	expect(name!.bottom).toBeLessThan(120);
	expect(sign!.left).toBeLessThan(70);
	expect(sign!.right).toBeGreaterThan(70);
	expect(sign!.bottom).toBeLessThan(85);
});

/** A game with somebody hired beside the character, some way off. */
function withMaeve(action: AllyAction, far: number): Game {
	let game = startGame(7);
	game.place = "floor";
	game.hero.action = { kind: "free" };
	let at = { x: game.hero.x + far, y: game.hero.y };
	let maeve = createCompanion("adventurer-14", at, "7");
	game.allies = [Object.assign(maeve, { life: 0.5, action })];
	return game;
}

test("next to somebody on one knee the button and the prompt are about helping them", () => {
	let game = withMaeve({ kind: "kneel", time: 5 }, 20);
	expect(helpableOf(game)?.kneel).toEqual({ left: 15, lasts: 20, help: 0 });
	expect(useOf(game)).toBe("use");
	expect(promptText(translatorFor("es"), game)).toBe("Mantené para ayudar a Maeve");
});

test("the button is about helping only within reach of somebody who kneels", () => {
	for (let [kind, far] of [
		["kneel", 60],
		["free", 20],
	] as const) {
		let game = withMaeve({ kind, time: 0 }, far);
		expect(helpableOf(game)).toBeNull();
		expect(fellowsOf(game)).toHaveLength(1);
	}
});

test("the help shows as the character gives it", () => {
	let game = withMaeve({ kind: "kneel", time: 5 }, 20);
	game.helping = { who: "adventurer-14", time: 0.6, share: 0.4 };
	expect(fellowsOf(game)[0]?.kneel?.help).toBe(0.4);
});

test("a neighbor on the way is told apart from one who already says goodbye", () => {
	let game = withMaeve({ kind: "free", time: 0 }, 20);
	joinEscort(game, "neighbor-5");
	expect(fellowsOf(game).map(({ who }) => who)).toEqual(["adventurer-14", "neighbor-5"]);
	partWithEscort(game);
	expect(isGone(game, "neighbor-5")).toBe(false);
	expect(fellowsOf(game).map(({ who }) => who)).toEqual(["adventurer-14"]);
	expect(spotOf(game, "neighbor-5")).not.toBeNull();
});

test("whoever has just gone is still heard where they were", () => {
	let game = startGame(7);
	speak(game, "adventurer-14", "leaving");
	Object.assign(game.voices.now!, { at: { x: 40, y: 50 } });
	expect(spotOf(game, "adventurer-14")).toEqual({ x: 40, y: 50 });
	expect(spotOf(game, "adventurer-1")).toBeNull();
	expect(isGone(game, "adventurer-14")).toBe(true);
});
