/**
 * What wounded the character last, played with the game's own steps: every foe that fights by hand or
 * from afar, the champions, the bosses, whoever wanders, and both traps.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { growthAt, readyProgress, startGame } from "../../test/game";

import type { Game } from "./engine";
import type { Foe, FoeSpecies } from "./types";
import type { RoomWorld } from "./world/types";

import { FIXED_STEP, WOUNDS } from "./balance";
import { NO_CONTROLS } from "./engine";
import { createFoe } from "./floor";

/** Which kind of its species a foe is. */
type Kind = Parameters<typeof createFoe>[3];

/** A character without armor in an open room of floor 20, in front of the foes given, awake. */
function face(foes: Foe[], world: Partial<RoomWorld> = {}): Game {
	let game = startGame(3, { ...readyProgress(), coins: 1_000_000, growth: growthAt(9) });
	game.travelTo(20);
	game.progress.gear.body = null;
	let ground = Array.from({ length: 12 }, () => ".".repeat(20));
	Object.assign(game.room.world!, { ground, rules: [], shut: false, slits: [], ...world });
	game.room.tiles = game.room.tiles.map((row) => row.replaceAll("o", "."));
	Object.assign(game.hero, { x: 160, y: 120, wounds: 0 });
	for (let foe of foes) foe.action = { kind: "hunt", time: 0 };
	game.room.foes = foes;
	return game;
}

/** Stands still until something wounds the character. */
function waitForWound(game: Game): void {
	let before = game.hero.wounds;
	for (let time = 0; time < 30 && game.hero.wounds === before; time += FIXED_STEP)
		game.step(NO_CONTROLS);
	expect(game.hero.wounds, "a wound").toBeGreaterThan(before);
}

/** A foe beside the character. */
function foe(species: FoeSpecies, kind: Kind = {}): Foe {
	return createFoe(7, species, { x: 190, y: 120 }, { floor: 20, ...kind });
}

describe("the last blow", () => {
	test("is nobody's before any wound", () => {
		expect(face([]).lastBlow).toBeNull();
	});

	test.each<[string, FoeSpecies, Kind]>([
		["a foe that fights by hand", "skeleton", {}],
		["a strong one", "skeleton", { strong: true }],
		["a rare one", "skeleton", { rare: true }],
		["an archer, whose arrow lands", "archer", {}],
	])("is of %s", (_, species, kind) => {
		let game = face([foe(species, kind)]);
		waitForWound(game);
		expect(game.lastBlow).toEqual({
			by: "foe",
			id: 7,
			species,
			strong: false,
			rare: false,
			isChampion: false,
			...kind,
		});
	});

	test("is of the champion, and not of whoever stands with it", () => {
		let champion = face([foe("skeleton", { strong: true })], { kind: "champion" });
		waitForWound(champion);
		expect(champion.lastBlow).toMatchObject({ species: "skeleton", isChampion: true });

		let company = face([foe("skeleton")], { kind: "champion" });
		waitForWound(company);
		expect(company.lastBlow).toMatchObject({ species: "skeleton", isChampion: false });
	});

	test("is of the archer even when it has fallen before its arrow lands", () => {
		let game = face([foe("archer")]);
		for (let time = 0; time < 30 && game.arrows.length === 0; time += FIXED_STEP)
			game.step(NO_CONTROLS);
		game.room.foes = [];
		waitForWound(game);
		expect(game.lastBlow).toMatchObject({ by: "foe", id: 7, species: "archer" });
	});

	test("is of the spikes", () => {
		let ground = Array.from({ length: 12 }, () => "^".repeat(20));
		let game = face([], { kind: "hazard", ground });
		waitForWound(game);
		expect(game.lastBlow).toEqual({ by: "trap", trap: "spikes" });
	});

	test("is of the arrow of a slit", () => {
		let still = foe("skeleton");
		let slits = [{ x: 16, y: 116, towards: 1 as const, offset: 0 }];
		let game = face([still], { kind: "hazard", slits });
		Object.assign(still, { x: 280, y: 60 });
		still.action = { kind: "stagger", time: 0, length: 60, push: { x: 0, y: 0 } };
		waitForWound(game);
		expect(game.lastBlow).toEqual({ by: "trap", trap: "arrows" });
	});

	test("is already known when the character falls", () => {
		let game = face([foe("skeleton")]);
		game.hero.wounds = WOUNDS - 1;
		waitForWound(game);
		expect(game.hero.action.kind).toBe("fallen");
		expect(game.lastBlow).toMatchObject({ species: "skeleton" });
	});
});
