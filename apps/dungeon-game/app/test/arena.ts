/**
 * A place to try a weapon: a character in an empty room of floor 1 with the gear a test asks for, foes
 * that stand still or fight, and the buttons pressed one at a time or held.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../services/game/engine";
import type {
	Controls,
	Foe,
	FoeSpecies,
	Gear,
	GameEvent,
	Vector,
	WeaponKind,
} from "../services/game/types";

import { FIXED_STEP } from "../services/game/balance";
import { NO_CONTROLS } from "../services/game/engine";
import { createFoe } from "../services/game/floor";
import { plainWeapon } from "../services/game/gear";

import { goDown, startGame } from "./game";

/** Where the character of an arena stands. */
export const CENTER: Vector = { x: 160, y: 120 };

/** A character in the middle of an empty room, facing right, with the given gear and foes. */
export function arena(gear: Partial<Gear>, foes: Foe[] = [], seed = 3): Game {
	let game = startGame(seed);
	goDown(game);
	Object.assign(game.progress.gear, { left: null }, gear);
	game.room.foes = foes;
	Object.assign(game.hero, CENTER, { facing: "right" });
	game.takeEvents();
	return game;
}

/** The starting version of a weapon. */
export function weapon(kind: WeaponKind, hand = "right"): ReturnType<typeof plainWeapon> {
	let material =
		({ bow: "wood", cestus: "leather", sling: "leather", scepter: "wood", staff: "wood" } as const)[
			kind as "bow"
		] ?? "iron";
	return plainWeapon(`${hand}-${kind}`, material, kind);
}

/** A foe left open for the whole test, at a distance from the character's middle. */
export function dummy(id: number, x: number, y = 0, species: FoeSpecies = "skeleton"): Foe {
	let foe = createFoe(id, species, { x: CENTER.x + x, y: CENTER.y + y });
	foe.action = { kind: "stagger", time: 0, length: 999, push: { x: 0, y: 0 } };
	return foe;
}

/** Makes a foe outlast any number of hits, and stand where it is through them. */
export function sturdy(foe: Foe): Foe {
	return Object.assign(foe, { life: 999 });
}

/** Runs the game for some seconds with the same buttons held, and answers everything that happened. */
export function hold(
	game: Game,
	controls: Partial<Controls>,
	seconds: number,
): GameEvent["kind"][] {
	for (let time = 0; time < seconds; time += FIXED_STEP) game.step({ ...NO_CONTROLS, ...controls });
	return game.takeEvents().map((event) => event.kind);
}

/** Presses a button, lets go of it and waits. */
export function press(
	game: Game,
	button: "right" | "left" | "dodge" | "item",
	after = 0,
): GameEvent["kind"][] {
	return [...hold(game, { [button]: true }, 0.03), ...hold(game, {}, after)];
}
