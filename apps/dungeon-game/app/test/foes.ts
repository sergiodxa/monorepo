/**
 * Fights for the tests of the foes: a room with four pillars on any floor, a character as strong as one
 * who reaches it, and the buttons held for some seconds.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { FoeOptions } from "../services/game/foes/create";
import type { GrowthEffects } from "../services/game/growth/effects";
import type { Controls, Foe, FoeSpecies, GameEvent, Vector } from "../services/game/types";

import { FIXED_STEP } from "../services/game/balance";
import { Game, NO_CONTROLS } from "../services/game/engine";
import { createFoe } from "../services/game/foes/create";
import { plainArmor, plainShield } from "../services/game/gear";

import { readyProgress } from "./game";

/** The room of every fight, as wide as the screen. */
const ROOM_TILES: ReadonlyArray<string> = [
	"####################",
	"####################",
	"####################",
	"#..................#",
	"#..................#",
	"#......o....o......#",
	"#..................#",
	"#..................#",
	"#......o....o......#",
	"#..................#",
	"#..................#",
	"####################",
];

/**
 * What a character who reaches a floor adds to a hit: a little each floor of the first level, and then
 * what each level's attributes, skills and weapons multiply together.
 */
function strengthAt(floor: number): number {
	return floor <= 15 ? 1 + (floor - 1) * 0.1 : 2.4 * 1.086 ** (floor - 15);
}

/** A game whose character is as strong as one who has reached the floor. */
class TrainedGame extends Game {
	/** The attributes and skills of the level a character has on this floor. */
	override get effects(): GrowthEffects {
		let level = Math.ceil(Math.max(1, this.floor) / 15);
		return {
			...super.effects,
			power: strengthAt(Math.max(1, this.floor)),
			stamina: 120 + 25 * level,
			cost: 0.85,
			recovery: 1.25 + 0.1 * level,
		};
	}
}

/** A foe of a fight: its species, or that and what makes it different. */
export type Fighter = FoeSpecies | ({ species: FoeSpecies; at?: Vector } & FoeOptions);

/** Where a fight happens. */
interface Setting {
	floor?: number;
	/** The god the character chose. */
	god?: string | null;
	/** Where the character stands, facing up. */
	at?: Vector;
	seed?: number;
	/** Whether the foes have already noticed the character. */
	awake?: boolean;
	/** The room, when it is another one than that of every fight. */
	tiles?: ReadonlyArray<string>;
}

/** A character of the level of a floor in front of some foes. */
export function createFight(
	fighters: ReadonlyArray<Fighter>,
	{
		at = { x: 160, y: 165 },
		awake = false,
		floor = 1,
		god = null,
		seed = 1,
		tiles = ROOM_TILES,
	}: Setting = {},
): Game {
	let progress = readyProgress();
	progress.god = god as typeof progress.god;
	let material = floor < 15 ? ("iron" as const) : ("steel" as const);
	progress.gear.body = plainArmor("body", material, "body");
	progress.gear.left = plainShield("shield", material);
	progress.belt.potions = 4;
	let game = new TrainedGame(seed, progress);
	Object.assign(game, { place: "floor", floor });
	game.rooms = [
		{
			id: 0,
			at: { x: 0, y: 0 },
			tiles: [...tiles],
			doors: {},
			depth: 1,
			foes: [],
			fixtures: [],
			crystals: [],
			visited: true,
		},
	];
	Object.assign(game.hero, at, { facing: "up", stamina: game.effects.stamina });
	game.room.foes = fighters.map((fighter, index) => {
		let {
			species,
			at: spot,
			...options
		} = typeof fighter === "string" ? { species: fighter } : fighter;
		let place = spot ?? { x: 60 + index * 100 + ((seed * 37) % 40), y: 66 + ((seed * 13) % 12) };
		let foe = createFoe(index + 1, species, place, { floor, ...options });
		if (awake) foe.action = { kind: "hunt", time: 0 };
		return foe;
	});
	game.takeEvents();
	return game;
}

/** Runs a fight for some seconds, or until something is true, and answers what happened. */
export function run(
	game: Game,
	seconds: number,
	{ controls = {}, until }: { controls?: Partial<Controls>; until?: () => boolean } = {},
): GameEvent["kind"][] {
	for (let time = 0; time < seconds && until?.() !== true; time += FIXED_STEP) {
		game.step({ ...NO_CONTROLS, ...controls });
	}
	return game.takeEvents().map(({ kind }) => kind);
}

/** The only foe of a fight, or the first. */
export function firstFoe(game: Game): Foe {
	return game.room.foes[0]!;
}

/** Lands a clean hit on a foe, strong enough to go through any armor. */
export function wound(game: Game, foe: Foe): void {
	game.strikeFoe(foe, { power: 1e9, direction: { x: 0, y: -1 } });
}
