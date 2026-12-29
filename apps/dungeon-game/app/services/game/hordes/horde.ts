/**
 * The hordes of the halls: a great many weak foes, about thirty at a time, that come out of the floor where a
 * sign says so until there are none left. One waits in each hall, and it comes back a day after it falls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";

import type { Game } from "../engine";
import type { Foe, FoeSpecies, Progress, Room, Vector } from "../types";

import { FIXED_STEP } from "../balance";
import { directionTo, facingOf } from "../combat";
import { isDoorway, isHall, TILE } from "../floor";
import { createFoe } from "../foes/create";
import { between } from "../foes/depth";
import { mindOf } from "../foes/mind";
import { habitatOf, speciesOn } from "../foes/parties";
import { statsOf } from "../foes/state";
import { maskOf, SAFE_GROUND } from "../world/groups";
import { stratumOf } from "../world/strata";

import { CROWD, HOARD, HORDE, PRESSING } from "./balance";

/** A foe about to come out of the floor, and the seconds its sign has shown. */
export interface Arrival extends Vector {
	species: FoeSpecies;
	time: number;
}

/** What is left of the horde of a hall. */
export interface Horde {
	/** How many it has in all, and how many of them have not come out yet. */
	total: number;
	left: number;
	/** The species of its front, and those who shoot from behind it. */
	front: ReadonlyArray<FoeSpecies>;
	back: ReadonlyArray<FoeSpecies>;
	arrivals: Arrival[];
	/** Whether the character has already woken it, and the seconds until the next group. */
	hasBegun: boolean;
	wait: number;
	/** Seconds until another of its foes may begin an attack. */
	rests: number;
	/** How many have come out, which names each of them. */
	raised: number;
}

/** Where the ids of a horde begin, over those of anybody else who may walk into its hall. */
const FIRST_ID = 1000;

/** The roles that make a crowd: quick, bare and content to run at the character. */
const FRONT: ReadonlySet<string> = new Set(["rusher", "swarm"]);

/** What names the horde of a floor among what was opened today, which every morning forgets. */
function nameOn(floor: number): string {
	return `${floor}/horde`;
}

/** Whether a species can come by the dozen: one that walks, shows itself, falls once and fights without ceremony. */
function isOfCrowds(species: FoeSpecies): boolean {
	let { falls, hides, manner, shield, speed } = statsOf(species);
	if (falls !== undefined || hides === true || shield !== undefined) return false;
	return speed > 1 && manner !== "duel" && habitatOf(species) === ".";
}

/** Who comes in the horde of a floor: two species of its front at most, and one that shoots. */
export function crowdOn(
	seed: number,
	{ day, world }: Pick<Progress, "day" | "world">,
	floor: number,
): Pick<Horde, "back" | "front"> {
	let random = createRandom(seed).derive(`horde-${floor}-${day}`);
	let all = speciesOn(stratumOf(seed, floor, world), floor).filter(isOfCrowds);
	let front = random.shuffle(all.filter((species) => FRONT.has(statsOf(species).role)));
	let back = random.shuffle(all.filter((species) => statsOf(species).role === "shooter"));
	return {
		front: front.length > 0 ? front.slice(0, 2) : ["skeleton"],
		back: back.slice(0, 1),
	};
}

/** Leaves the horde of today waiting in the hall of a floor, unless it already fell. */
export function placeHorde(
	seed: number,
	progress: Progress,
	{ floor, rooms }: { floor: number; rooms: Room[] },
): void {
	let hall = rooms.find(isHall);
	if (hall === undefined || progress.opened.includes(nameOn(floor))) return;
	let { index } = stratumOf(seed, floor, progress.world);
	let { least, most, stratum } = HORDE.total;
	let total = Math.min(most, least + index * stratum);
	hall.horde = {
		...crowdOn(seed, progress, floor),
		total,
		left: total,
		arrivals: [],
		hasBegun: false,
		wait: HORDE.begins,
		rests: 0,
		raised: 0,
	};
}

/** The foes of a horde standing in a room. */
function standing({ foes }: Room): Foe[] {
	return foes.filter(({ isHorde }) => isHorde === true);
}

/** Whether more of a horde are still to come out in a room, so its last foe standing is not the last. */
export function isComing({ horde }: Room): boolean {
	return horde !== undefined && horde.left + horde.arrivals.length > 0;
}

/** How many of a horde are left, standing or to come; 0 without one. */
export function leftOf(room: Room): number {
	let { horde } = room;
	return horde === undefined ? 0 : horde.left + horde.arrivals.length + standing(room).length;
}

/** The horde that fights the character now with the share of it that is left, or null. */
export function hordeShare(room: Room): number | null {
	if (room.horde?.hasBegun !== true) return null;
	return leftOf(room) / room.horde.total;
}

/** Sends the ones standing in a room back under the floor, once the character is no longer in it. */
export function regroup(room: Room): void {
	let { horde } = room;
	if (horde === undefined) return;
	horde.left = leftOf(room);
	horde.arrivals = [];
	horde.wait = HORDE.begins;
	room.foes = room.foes.filter(({ isHorde }) => isHorde !== true);
}

/** Leaves in a room so many of its horde, as a save kept it; none ends it. */
export function resumeHorde(room: Room, left: number): void {
	if (room.horde === undefined) return;
	if (left === 0) {
		delete room.horde;
		return;
	}
	room.horde.left = Math.min(left, room.horde.total);
	room.horde.hasBegun = true;
}

/** The middle of every free tile where one can come out: in sight of the character, away from them and from the door. */
function spotsIn(room: Room, hero: Vector): Vector[] {
	let ground = room.world?.ground ?? room.tiles.map((row) => ".".repeat(row.length));
	let free = maskOf(room.tiles, ground, SAFE_GROUND);
	return free.flatMap((line, row) =>
		Array.from(line).flatMap((sign, column) => {
			let spot = { x: column * TILE + 8, y: row * TILE + 12 };
			let distance = Math.hypot(spot.x - hero.x, spot.y - hero.y);
			let isApart = distance >= HORDE.near && distance <= HORDE.far;
			return sign === "." && isApart && row > 4 && !isDoorway(room, spot.x, spot.y) ? [spot] : [];
		}),
	);
}

/** Shows the signs of the next group, where nobody stands and no other sign is. */
function announce({ floor, hero, progress, room, seed }: Game, horde: Horde): Arrival[] {
	let random = createRandom(seed).derive(`horde-${floor}-${progress.day}-${horde.left}`);
	let count = Math.min(
		HORDE.group,
		horde.left,
		HORDE.most - horde.arrivals.length - standing(room).length,
	);
	let taken: Vector[] = [...room.foes, ...horde.arrivals];
	let coming: Arrival[] = [];
	for (let spot of random.shuffle(count > 0 ? spotsIn(room, hero) : [])) {
		if (coming.length >= count) break;
		if (taken.some(({ x, y }) => Math.hypot(x - spot.x, y - spot.y) < HORDE.apart)) continue;
		let isBack = horde.back.length > 0 && random.bool(CROWD.shooters);
		coming.push({ ...spot, species: random.pick(isBack ? horde.back : horde.front), time: 0 });
		taken.push(spot);
	}
	return coming;
}

/** How hard the horde of a floor presses: the share of the power of its species, and the seconds between two attacks. */
export function pressingOn(floor: number): { might: number; turns: number } {
	let { floors, might, turns } = PRESSING;
	return { might: between(floors, might, floor), turns: between(floors, turns, floor) };
}

/** Brings one out of the floor: bare and weak, but one of every so many, which is a strong one of its species. */
function comeOut(game: Game, horde: Horde, { species, ...at }: Arrival): void {
	horde.raised++;
	let strong = horde.raised % CROWD.strong === 0;
	let foe = createFoe(FIRST_ID + horde.raised, species, at, { floor: game.floor, strong });
	let mind = mindOf(foe);
	Object.assign(foe, { isHorde: true, isSpawned: true });
	foe.might *= pressingOn(game.floor).might;
	if (!strong) {
		foe.life = CROWD.life;
		foe.armor.protection = 0;
		Object.assign(mind, { life: CROWD.life, whole: CROWD.life, protection: 0 });
	}
	mind.calls = Infinity;
	foe.facing = facingOf(directionTo(foe, game.hero));
	foe.action = { kind: "rest", time: 0, length: HORDE.stands };
	game.room.foes.push(foe);
}

/** Runs the horde of the room: it wakes with the character inside, and goes on coming while there is room for more. */
export function stepHorde(game: Game): void {
	let { hero, room } = game;
	let { horde } = room;
	if (horde === undefined) return;
	if (!horde.hasBegun) {
		horde.hasBegun = true;
		game.alert();
		game.emit("horde", hero);
	}
	for (let arrival of horde.arrivals) arrival.time += FIXED_STEP;
	for (let arrival of horde.arrivals) if (arrival.time >= HORDE.sign) comeOut(game, horde, arrival);
	horde.arrivals = horde.arrivals.filter(({ time }) => time < HORDE.sign);
	horde.wait -= FIXED_STEP;
	let hasAttacked = standing(room).some(
		({ action }) => action.kind === "windup" && action.time <= FIXED_STEP * 2,
	);
	horde.rests = hasAttacked ? pressingOn(game.floor).turns : Math.max(0, horde.rests - FIXED_STEP);
	if (horde.wait <= 0 && horde.left > 0) {
		horde.wait = HORDE.every;
		let coming = announce(game, horde);
		horde.arrivals.push(...coming);
		horde.left -= coming.length;
		if (coming[0] !== undefined) game.emit("horde-came", coming[0]);
	}
	if (leftOf(room) === 0) end(game, hero);
}

/** Whether a foe of a horde leaves a crystal, since a hundred of them would be worth several floors. */
export function hasCrystal({ id, isHorde }: Foe): boolean {
	return isHorde !== true || id % HOARD.every === 0;
}

/** Ends the horde of the room for the day, with a large crystal where its last foe fell. */
function end(game: Game, { x, y }: Vector): void {
	let { floor, progress, room } = game;
	delete room.horde;
	progress.opened.push(nameOn(floor));
	room.crystals.push({ x, y, size: HOARD.last, time: 0 });
	game.emit("horde-gone", { x, y });
}

/** Notes the fall of a foe, which ends the horde when it was the last of it. */
export function noteHorde(game: Game, foe: Foe): void {
	if (foe.isHorde === true && game.room.horde !== undefined && leftOf(game.room) === 0)
		end(game, foe);
}
