/**
 * What the powers of the slimes do. Every variant is put together from the same few, by what its declaration asks for.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Hit } from "../../combat";
import type { Game } from "../../engine";
import type { Foe, WeaponKind } from "../../types";
import type { MonsterCraft, StyleCraft } from "../craft";

import { WEAPON_DAMAGE_TYPES } from "../../damage";
import { growBack } from "../../foes/falls";
import { mindOf } from "../../foes/mind";
import { bring } from "../../foes/perform";
import { powerOf } from "../../foes/state";
import { blowOf } from "../../last-blow";
import { ATTRIBUTES } from "../../progress";
import { trapPower } from "../../world/traps";

import type { SlimePowers } from "./slime";

import { SLIMES } from "./kinds";
import { REGROWTH } from "./slime";

/** The most foes a room can have for something else to come out of a slime. */
const CROWD = 8;

/** The seconds after a splash is told before it lands. */
const SPLASH = 0.3;

/** The seconds each half of a slime has gone without being touched. */
const ALONE = new WeakMap<Foe, number>();

/** The blows the crystals of each slime have stopped. */
const STOPPED = new WeakMap<Foe, number>();

/** Whether each slime was running at the last step. */
const RUNNING = new WeakSet<Foe>();

/** The seconds each golden slime has left before it sinks. */
const LEFT = new WeakMap<Foe, number>();

/** What a slime can do. */
function powersOf({ species }: Foe): SlimePowers {
	let known: Partial<Record<string, { powers: SlimePowers }>> = SLIMES;
	return known[species]?.powers ?? {};
}

/** How many blows the crystals of a slime can still stop; a half has none. */
export function crystalsOn(foe: Foe): number {
	let { stops = 0 } = powersOf(foe);
	return foe.isSmall === true ? 0 : Math.max(0, stops - (STOPPED.get(foe) ?? 0));
}

/** The seconds a slime that flees has left before it sinks, or null for any other. */
export function secondsLeft(foe: Foe): number | null {
	let { flees } = powersOf(foe);
	return flees === undefined ? null : (LEFT.get(foe) ?? flees);
}

/** Grows a half back once nobody has touched it for long enough; what fell off a king never does. */
function regrow(game: Game, foe: Foe, seconds: number): void {
	if (foe.isSmall !== true || foe.serves === true) return;
	let alone = foe.action.kind === "stagger" ? 0 : (ALONE.get(foe) ?? 0) + seconds;
	ALONE.set(foe, alone);
	if (alone >= REGROWTH.after && foe.action.kind === "hunt") growBack(game, foe);
}

/** Splashes around a slime that has just run into a wall. */
function splash(game: Game, foe: Foe, { power, radius }: { radius: number; power: number }): void {
	let isRunning = foe.action.kind === "charge";
	let hasMet = RUNNING.has(foe) && foe.action.kind === "stagger" && foe.action.length > 1;
	if (isRunning) RUNNING.add(foe);
	else RUNNING.delete(foe);
	if (!hasMet) return;
	(game.room.bursts ??= []).push({
		x: foe.x,
		y: foe.y,
		kind: "wave",
		radius,
		time: 0,
		lands: SPLASH,
		lasts: 0,
		power: powerOf(foe) * power,
		effects: {},
		tied: false,
		follows: false,
		by: blowOf(game.room, foe),
		foes: 0,
		damage: "earth",
	});
}

/** What catching a slime that flees teaches each attribute: as much as a few dozen good blows. */
const TREASURE = 60;

/** The seconds of each fright of a slime that flees, one after another; it looks around between two of them. */
const SCARE = 0.5;

/** Keeps a slime running from the character, one fright after another, and takes it out once its time is over. */
function flee(
	game: Game,
	foe: Foe,
	{ flees, seconds }: { flees: number; seconds: number },
): boolean {
	let known = LEFT.get(foe);
	let left = known === undefined ? flees : known - SCARE - seconds;
	LEFT.set(foe, left);
	if (left > 0) {
		mindOf(foe).afraid = { left: SCARE, isBare: false, spreads: false };
		return false;
	}
	game.room.foes = game.room.foes.filter((other) => other !== foe);
	game.emit("hid", foe);
	return true;
}

/** The weapons that carry nothing back to the hand: wood, leather and cord. */
const DRY = new Set<WeaponKind>(["staff", "bow", "sling", "cestus"]);

/** How near the character has to be for a blow of theirs to be one of the hand and not a shot, in pixels. */
const AT_HAND = 44;

/** Whether a blow comes from a weapon of metal in the hand of the character. */
function isOfMetal(game: Game, foe: Foe, { damage, hand }: Hit): boolean {
	let isOfWeapon = WEAPON_DAMAGE_TYPES.some((type) => type === damage);
	if (hand === undefined || !isOfWeapon) return false;
	if (Math.hypot(game.hero.x - foe.x, game.hero.y - foe.y) > AT_HAND) return false;
	let held = game.progress.gear[hand];
	return held?.type === "weapon" && !DRY.has(held.weapon);
}

/** What a slime of any variant does on its own. */
const SLIME_CRAFT: MonsterCraft = {
	/** Grows back, splashes or flees, by what it can do. */
	step(game, foe, seconds) {
		let { flees, splashes } = powersOf(foe);
		if (flees !== undefined) return flee(game, foe, { flees, seconds });
		if (splashes !== undefined) splash(game, foe, splashes);
		regrow(game, foe, seconds);
		return false;
	},
	/** Stops a blow with a crystal, or gives its charge back through metal. */
	take(game, foe, hit) {
		let { shocks } = powersOf(foe);
		if (crystalsOn(foe) > 0) {
			let isBlunt = hit.damage === "blunt";
			STOPPED.set(foe, isBlunt ? Infinity : (STOPPED.get(foe) ?? 0) + 1);
			game.emit("shattered", foe);
			return isBlunt ? hit : null;
		}
		if (shocks !== undefined && foe.action.kind !== "rest" && isOfMetal(game, foe, hit)) {
			let direction = { x: -hit.direction.x, y: -hit.direction.y };
			game.strikeHero({
				power: trapPower(game.floor, shocks),
				direction,
				damage: "lightning",
				by: blowOf(game.room, foe),
			});
		}
		return hit;
	},
	/** Finds whole every half left behind in a room, and tells of a golden one. */
	meet(game, foe) {
		growBack(game, foe);
		if (powersOf(foe).flees !== undefined) game.emit("golden", foe);
	},
	/** Leaves its crystals, teaches what only a golden one can, and lets out whoever it had inside. */
	fall(game, foe) {
		if (foe.isSmall === true || foe.isSpawned === true) return;
		let { flees, raises, sheds = 0 } = powersOf(foe);
		if (flees !== undefined) for (let name of ATTRIBUTES) game.train(name, TREASURE, foe);
		for (let index = 0; index < sheds; index++) {
			let side = index % 2 === 0 ? 7 : -7;
			game.room.crystals.push({ x: foe.x + side, y: foe.y + 3, size: 0, time: 0 });
		}
		if (raises === undefined || game.room.foes.length >= CROWD) return;
		bring(game, [{ species: raises, at: { x: foe.x, y: foe.y } }]);
		let raised = game.room.foes.at(-1);
		if (raised !== undefined) raised.isSpawned = true;
	},
};

/** What the slimes do. */
export const SLIMES_CRAFT: StyleCraft = {
	monsters: Object.fromEntries(Object.keys(SLIMES).map((species) => [species, SLIME_CRAFT])),
};
