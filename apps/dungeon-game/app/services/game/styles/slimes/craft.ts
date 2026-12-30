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

import { FACINGS } from "../../combat";
import { WEAPON_DAMAGE_TYPES } from "../../damage";
import { blowUp, isBlown, wholeHit } from "../../foes/blasts";
import { growBack } from "../../foes/falls";
import { flies } from "../../foes/flight";
import { hold, isHolding, stepHold } from "../../foes/grip";
import { mindOf } from "../../foes/mind";
import { bring } from "../../foes/perform";
import { fullLifeOf, powerOf } from "../../foes/state";
import { weaponIn } from "../../gear";
import { blowOf } from "../../last-blow";
import { ATTRIBUTES } from "../../progress";
import { groundAt } from "../../world/conditions";
import { leave } from "../../world/leavings";
import { trapPower } from "../../world/traps";
import { aimBlow, hasBitten } from "../castle/drain";

import type { Quake, SlimePowers } from "./slime";

import { SLIMES } from "./kinds";
import { REGROWTH } from "./slime";

/** The most foes a room can have for something else to come out of a slime. */
const CROWD = 8;

/** The seconds after a splash is told before it lands. */
const SPLASH = 0.3;

/** The seconds the floor cracks for around a slime that has landed before it shakes. */
const QUAKE = 0.45;

/** The seconds each half of a slime has gone without being touched. */
const ALONE = new WeakMap<Foe, number>();

/** The blows the crystals of each slime have stopped. */
const STOPPED = new WeakMap<Foe, number>();

/** Whether each slime was running at the last step. */
const RUNNING = new WeakSet<Foe>();

/** The seconds each slime of lava has been out of it. */
const COOLED = new WeakMap<Foe, number>();

/** The seconds each slime that changes color has been fighting. */
const AGES = new WeakMap<Foe, number>();

/** How straight a blow has to come from the front to meet a plate: the cosine between the two. */
const PLATE = -0.4;

/** The seconds each golden slime has left before it sinks. */
const LEFT = new WeakMap<Foe, number>();

/** What a slime can do now. */
function powersOf({ mind, species }: Foe): SlimePowers {
	let known: Partial<Record<string, { powers: SlimePowers }>> = SLIMES;
	let powers = known[species]?.powers ?? {};
	let coat = powers.turns?.coats[mind?.phase ?? 0];
	return coat === undefined ? powers : { ...powers, ...coat };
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
	let { soaks = 1 } = powersOf(foe);
	let grown = groundAt(game.room, foe) === "~" ? seconds * soaks : seconds;
	let alone = foe.action.kind === "stagger" ? 0 : (ALONE.get(foe) ?? 0) + grown;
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

/**
 * How much of its reach the pollen around a slime has, from 0 to 1, or null when there is none: it opens where the slime
 * lands from its hop and hangs there for a moment.
 */
export function pollenOn(foe: Foe): number | null {
	let { pollen } = powersOf(foe);
	let { action } = foe;
	if (pollen === undefined || action.kind !== "rest") return null;
	if (action.time > pollen.opens + pollen.lasts) return null;
	return Math.min(1, action.time / pollen.opens);
}

/** Slows whoever breathes the pollen of a slime, but the slimes themselves. */
function pollinate(game: Game, foe: Foe, pollen: { radius: number; slows: number }): void {
	let share = pollenOn(foe);
	if (share === null) return;
	let others = game.room.foes.filter(({ species }) => !(species in SLIMES) && !flies(species));
	for (let one of [game.hero, ...others]) {
		if (Math.hypot(one.x - foe.x, one.y - foe.y) > pollen.radius * share) continue;
		one.slowed = Math.max(one.slowed, pollen.slows);
	}
}

/** Whether a slime has come down from a hop in this step. */
function hasLanded(foe: Foe): boolean {
	let isDown = RUNNING.has(foe) && foe.action.kind === "rest";
	if (foe.action.kind === "charge") RUNNING.add(foe);
	else RUNNING.delete(foe);
	return isDown;
}

/** Shakes the floor around a slime that has just come down, after a moment of warning. */
function quake(
	game: Game,
	foe: Foe,
	{ damage = "earth", effects = {}, kind = "rubble", power, radius }: Quake,
): void {
	(game.room.bursts ??= []).push({
		x: foe.x,
		y: foe.y,
		kind,
		radius: foe.isSmall === true ? radius * 0.7 : radius,
		time: 0,
		lands: QUAKE,
		lasts: 0,
		power: powerOf(foe) * power,
		effects,
		tied: false,
		follows: false,
		by: blowOf(game.room, foe),
		foes: 0,
		damage,
	});
}

/** Does what a slime does where it lands: shakes the floor, and leaves something on it. */
function touchDown(game: Game, foe: Foe): void {
	let { leaves, quakes } = powersOf(foe);
	if ((leaves ?? quakes) === undefined || !hasLanded(foe)) return;
	if (quakes !== undefined) quake(game, foe, quakes);
	if (leaves !== undefined) leave(game.room, { ...leaves, x: foe.x, y: foe.y });
}

/** Bursts the spores of a slime where it splits, after a moment of warning. */
function scatter(game: Game, foe: Foe, spores: NonNullable<SlimePowers["spores"]>): void {
	let { poison, ...rest } = spores;
	quake(game, foe, { ...rest, kind: "venom", damage: "darkness", effects: { poison } });
}

/** Keeps a slime on whoever it has just reached, and answers whether it is stuck to them. */
function cling(
	game: Game,
	foe: Foe,
	{ clings, seconds }: { clings: NonNullable<SlimePowers["clings"]>; seconds: number },
): boolean {
	if (!isHolding(foe) && hasBitten(game, foe)) hold(foe, clings.holds);
	return stepHold(game, foe, { rests: clings.rests, seconds });
}

/** Counts how long a slime has been out of the lava, which starts again each time it comes up. */
function cool(foe: Foe, seconds: number): void {
	COOLED.set(foe, mindOf(foe).hidden ? 0 : (COOLED.get(foe) ?? 0) + seconds);
}

/** Whether a slime has been out of the lava for long enough to be hard. */
export function isCold(foe: Foe): boolean {
	let { cools } = powersOf(foe);
	return cools !== undefined && (COOLED.get(foe) ?? 0) >= cools.after;
}

/** Whether a blow cuts or thrusts, as most weapons do. */
function isEdge({ damage }: Hit): boolean {
	return damage === undefined || damage === "slash" || damage === "pierce";
}

/** Whether a blow of a weapon meets the metal in front of a slime. */
function meetsPlate(foe: Foe, hit: Hit): boolean {
	if (foe.action.kind === "rest" || foe.action.kind === "stagger") return false;
	let { direction } = hit;
	let front = FACINGS[foe.facing];
	return isEdge(hit) && front.x * direction.x + front.y * direction.y < PLATE;
}

/** Speeds a slime up by how many others of its own are in the room. */
function pack(game: Game, foe: Foe, { each, most }: { each: number; most: number }): void {
	let others = game.room.foes.filter((one) => one !== foe && one.species === foe.species).length;
	mindOf(foe).haste = 1 + Math.min(most, others * each);
}

/** Moves a slime on to its next color, while it is not in the middle of a hop. */
function turn(foe: Foe, turns: NonNullable<SlimePowers["turns"]>, seconds: number): void {
	let age = (AGES.get(foe) ?? 0) + seconds;
	AGES.set(foe, age);
	if (foe.action.kind !== "hunt" && foe.action.kind !== "idle") return;
	mindOf(foe).phase = (Math.floor(age / turns.each) + foe.id) % turns.coats.length;
}

/** Swells a half nobody touches until it bursts, and answers whether it is swelling. A blow puts it back to the start. */
function swell(
	game: Game,
	foe: Foe,
	{ bursts, seconds }: { bursts: NonNullable<SlimePowers["bursts"]>; seconds: number },
): boolean {
	if (foe.isSmall !== true || isBlown(foe)) return isBlown(foe);
	let alone = foe.action.kind === "stagger" ? 0 : (ALONE.get(foe) ?? 0) + seconds;
	ALONE.set(foe, alone);
	let mind = mindOf(foe);
	let isSwelling = alone >= bursts.after && foe.action.kind !== "charge";
	mind.marks = mind.marks.filter(({ kind }) => isSwelling || kind !== "burst");
	if (!isSwelling) return false;
	let mark = mind.marks.find(({ kind }) => kind === "burst");
	if (mark === undefined) {
		foe.action = { kind: "windup", time: 0, aim: { x: 0, y: 1 }, move: "hop" };
		mind.marks.push({
			kind: "burst",
			x: foe.x,
			y: foe.y,
			radius: bursts.radius,
			time: 0,
			lands: bursts.swells,
			lasts: 0,
			power: 0,
			effects: null,
			tied: false,
			follows: false,
		});
	} else if (mark.time + seconds >= mark.lands) blowUp(game, foe, bursts);
	return true;
}

/** Gives a slime life for a blow that got through, and makes a half of one whole again. */
function drink(game: Game, foe: Foe, drinks: number): void {
	if (!hasBitten(game, foe)) return;
	if (foe.isSmall === true) growBack(game, foe);
	else foe.life = Math.min(fullLifeOf(foe) + drinks, foe.life + drinks);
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
	let held = weaponIn(game.progress.gear, hand);
	return held !== null && !DRY.has(held.weapon);
}

/** What a slime of any variant does on its own. */
const SLIME_CRAFT: MonsterCraft = {
	/** Shows its crystals whole until they have stopped all they can, and the lava in it until it cools. */
	isBare: (foe) => (powersOf(foe).cools === undefined ? crystalsOn(foe) === 0 : isCold(foe)),
	/** Grows back, splashes or flees, by what it can do. */
	step(game, foe, seconds) {
		let { bursts, clings, cools, drinks, flees, packs, pollen, splashes, turns } = powersOf(foe);
		if (flees !== undefined) return flee(game, foe, { flees, seconds });
		if (splashes !== undefined) splash(game, foe, splashes);
		if (turns !== undefined) turn(foe, turns, seconds);
		if (packs !== undefined) pack(game, foe, packs);
		if (cools !== undefined) cool(foe, seconds);
		touchDown(game, foe);
		if (drinks !== undefined) drink(game, foe, drinks);
		if (pollen !== undefined) pollinate(game, foe, pollen);
		if (bursts !== undefined && foe.isSmall === true) return swell(game, foe, { bursts, seconds });
		regrow(game, foe, seconds);
		return clings !== undefined && cling(game, foe, { clings, seconds });
	},
	/** Stops a blow with a crystal, or gives its charge back through metal. */
	take(game, foe, hit) {
		let { cools, plated, shocks } = powersOf(foe);
		if (isBlown(foe)) return wholeHit(hit);
		if (crystalsOn(foe) > 0) {
			let isBlunt = hit.damage === "blunt";
			STOPPED.set(foe, isBlunt ? Infinity : (STOPPED.get(foe) ?? 0) + 1);
			game.emit("shattered", foe);
			return isBlunt ? hit : null;
		}
		let isHard = cools !== undefined && isCold(foe) && isEdge(hit);
		if (isHard || (plated === true && meetsPlate(foe, hit))) {
			game.emit("stopped", foe);
			return null;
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
	/** Watches how the character takes a blow of one that drinks or sticks. */
	land(game, foe, hit) {
		let { clings, drinks } = powersOf(foe);
		if (drinks !== undefined || clings !== undefined) aimBlow(game, foe);
		return hit;
	},
	/** Finds whole every half left behind in a room, and tells of a golden one. */
	meet(game, foe) {
		growBack(game, foe);
		if (powersOf(foe).flees !== undefined) game.emit("golden", foe);
	},
	/** Bursts its spores, leaves its crystals, teaches what only a golden one can, and lets out whoever it had inside. */
	fall(game, foe) {
		let { spores } = powersOf(foe);
		if (foe.isSmall !== true && spores !== undefined) scatter(game, foe, spores);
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
