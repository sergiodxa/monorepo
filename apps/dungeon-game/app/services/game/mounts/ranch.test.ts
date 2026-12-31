/**
 * The ranch: when the town has it, who lives in it, how they move about, and how the character picks who comes
 * along.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { hold, press } from "../../../test/arena";
import { readyProgress } from "../../../test/game";
import { Game } from "../engine";
import { TILE } from "../floor";
import { fits } from "../movement";
import { FIELD, GATE } from "../ranch-map";
import { POSTS } from "../town";

import type { Grazer } from "./herd";
import type { MountId } from "./kinds";

import { GRAZING, TRAITS } from "./balance";
import { MOUNTS } from "./kinds";
import { mountOf } from "./riding";
import { noMounts } from "./state";

/** A character in the streets with some animals found. */
function inTown(...found: MountId[]): Game {
	let progress = readyProgress();
	progress.mounts = { ...noMounts(), found };
	let game = new Game(3, progress);
	game.travelTo(0);
	return game;
}

/** One of the animals in the field. */
function grazer(game: Game, kind: MountId): Grazer {
	return game.herd.grazers.find(({ mount }) => mount === kind)!;
}

/** Puts the character beside an animal, and lets it notice. */
function goBeside(game: Game, kind: MountId): void {
	let { x, y } = grazer(game, kind);
	let spots = [
		{ x: x - 12, y },
		{ x: x + 12, y },
	];
	Object.assign(
		game.hero,
		spots.find((spot) => fits(game.room, spot))!,
	);
	hold(game, {}, 1 / 60);
}

/** Whether an animal is inside of the fence. */
function isIn({ x, y }: Grazer): boolean {
	let [column, row] = [Math.floor(x / TILE), Math.floor(y / TILE)];
	let isAcross = column >= FIELD.column && column < FIELD.column + FIELD.columns;
	return isAcross && row >= FIELD.row && row < FIELD.row + FIELD.rows;
}

test("the town has it from the first animal on, and says so once", () => {
	let before = inTown();
	expect(before.room.isRanch).toBe(false);
	expect(before.room.fixtures.some(({ building }) => building === "workshop")).toBe(true);
	expect(before.herd.grazers).toEqual([]);

	let game = inTown("capybara");
	expect(game.room.isRanch).toBe(true);
	expect(game.room.fixtures.some(({ building }) => building === "workshop")).toBe(false);
	expect(game.takeEvents().map(({ kind }) => kind)).toContain("ranch-opened");
	game.travelTo(0);
	expect(game.takeEvents().map(({ kind }) => kind)).not.toContain("ranch-opened");
});

test("an animal found later joins the ones that were there, who stay where they were", () => {
	let game = inTown("capybara");
	let first = grazer(game, "capybara");
	game.progress.mounts.found.push("hare");
	game.travelTo(0);
	expect(game.herd.grazers.map(({ mount }) => mount)).toEqual(["capybara", "hare"]);
	expect(grazer(game, "capybara")).toBe(first);
});

test("the character walks in by the gate", () => {
	let game = inTown("capybara");
	let x = (GATE.column + GATE.columns / 2) * TILE;
	Object.assign(game.hero, { x, y: (GATE.row + 2) * TILE });
	hold(game, { move: { x: 0, y: -1 } }, 1.2);
	expect(game.hero.y).toBeLessThan(GATE.row * TILE);
});

describe("the animals in the field", () => {
	test("move about, each of them, and never leave it", () => {
		let game = inTown(...MOUNTS);
		let walked = new Map(game.herd.grazers.map(({ mount }) => [mount, 0]));
		for (let second = 0; second < 90; second++) {
			hold(game, {}, 1);
			for (let one of game.herd.grazers) {
				expect(isIn(one), `${one.mount} at ${one.x},${one.y}`).toBe(true);
				expect(fits(game.room, one)).toBe(true);
			}
		}
		for (let { mount, walked: far } of game.herd.grazers) walked.set(mount, far);
		for (let [mount, far] of walked) expect(far, mount).toBeGreaterThan(80);
	});

	test("go the same way in the same playthrough", () => {
		let [one, other] = [inTown(...MOUNTS), inTown(...MOUNTS)];
		for (let game of [one, other]) hold(game, {}, 20);
		expect(one.herd.grazers).toEqual(other.herd.grazers);
	});

	test.each(MOUNTS)("the %s stands still for whoever is beside it", (kind) => {
		let game = inTown(...MOUNTS);
		goBeside(game, kind);
		let { x, y } = grazer(game, kind);
		hold(game, {}, 15);
		expect(grazer(game, kind)).toMatchObject({ x, y, isMoving: false });
		expect(game.nearby()).toMatchObject({ kind: "grazer" });
	});

	test("the whole planned herd fits, each with a place of its own", () => {
		let game = inTown("capybara");
		let { grazers } = game.herd;
		let [first] = grazers;
		for (let index = grazers.length; index < 11; index++) {
			let column = FIELD.column + 1.5 + (index % 4) * 2;
			let row = FIELD.row + 2 + Math.floor(index / 4) * 2;
			grazers.push({ ...first!, x: column * TILE, y: row * TILE });
		}
		hold(game, {}, 60);
		let resting = grazers.filter(({ goal }) => goal === null);
		let { across, down } = GRAZING.space;
		let hidden = resting.flatMap((one, index) =>
			resting
				.slice(index + 1)
				.filter(
					(other) => Math.abs(one.x - other.x) < across / 2 && Math.abs(one.y - other.y) < down / 2,
				),
		);
		expect(resting.length).toBeGreaterThan(3);
		expect(hidden).toEqual([]);
	});

	test("the people of the town leave the field to them", () => {
		let game = inTown(...MOUNTS);
		for (let second = 0; second < 60; second++) {
			hold(game, {}, 1);
			for (let { id, x, y } of game.people) {
				expect(isIn({ x, y } as Grazer), `${id}, from ${POSTS[id as "neighbor-6"]?.column}`).toBe(
					false,
				);
			}
		}
	});
});

test("the one picked comes along on the next trip, with what is its own", () => {
	let game = inTown("capybara", "armadillo");
	expect(mountOf(game.progress)).toBe("armadillo");
	goBeside(game, "capybara");
	expect(game.nearby()).toMatchObject({ kind: "grazer", mount: "capybara" });
	expect(press(game, "dodge", 0.05)).toContain("mount-chosen");
	expect(press(game, "dodge", 0.05)).toContain("mount-same");
	game.travelTo(4);
	hold(game, {}, 0.05);
	expect(game.hero.mount).toMatchObject({ kind: "capybara", hearts: TRAITS.capybara.hearts });
});
