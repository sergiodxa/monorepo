/**
 * Who asks for something today, and what. Every morning at least one person of the town does, sometimes two
 * or three, each with a request that fits them and a floor the character can reach.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import { createRandom } from "@sdxc/random";

import type { FoeSpecies, Townsperson, Progress } from "../types";

import { expeditions } from "../economy/expedition";
import { gateAt } from "../growth/prayer";
import { isGuildmate } from "../guildmates/cast";
import { fateOf } from "../guildmates/lost";
import { calendarOf, whereabouts } from "../guildmates/whereabouts";
import { partOf } from "../loot";
import { hasPlace } from "../neighborhood/places";
import { nameFor } from "../rivals/names";
import { canBeRival } from "../rivals/state";
import { settleTitles } from "../rivals/titles";
import { speciesIn } from "../stirring";
import { hasBoss, hasSafeZone, isCity, isThreshold } from "../world/strata";

import type { Request, RequestGoal } from "./state";
import type { Tale } from "./tales";

import { ESCORTS, REQUESTS } from "./balance";
import { ASKERS, TALES, TRAVELERS } from "./tales";

/** What decides what can be asked today. */
interface Morning {
	random: SeededRandom;
	/** The floors a request may send the character to, the deepest last. */
	floors: ReadonlyArray<number>;
	/** The safe zones and cities among those within reach. */
	havens: ReadonlyArray<number>;
	speciesAt: (floor: number) => FoeSpecies[];
	/** Whether Teo has a kitchen to look after, so nobody has to look for him. */
	isTeoHome: boolean;
	/** The names somebody already has. */
	names: string[];
}

/** Whether the Guild lets the character go down to a floor, and no boss they have yet to beat is on the way. */
function isWithinReach(progress: Progress, floor: number): boolean {
	let { deepest, growth } = progress;
	if (gateAt(floor, growth, deepest) !== null) return false;
	for (let above = Math.max(1, deepest); above < floor; above++) {
		if (hasBoss(above) || isThreshold(above)) return false;
	}
	return true;
}

/** The floors with foes a request may be about today; the first one when there is no other. */
function floorsFor(progress: Progress): number[] {
	let { deepest } = progress;
	let from = Math.max(1, deepest - REQUESTS.above);
	let floors = Array.from(
		{ length: deepest + REQUESTS.ahead - from + 1 },
		(_, step) => from + step,
	).filter((floor) => !isCity(floor) && !isThreshold(floor) && isWithinReach(progress, floor));
	return floors.length > 0 ? floors : [1];
}

/** The closest places without foes to the deepest floor, above it or right below. */
function havensFor(progress: Progress): number[] {
	let { deepest } = progress;
	let floors = Array.from({ length: deepest + REQUESTS.ahead }, (_, step) => step + 1);
	return floors
		.filter((floor) => (hasSafeZone(floor) || isCity(floor)) && isWithinReach(progress, floor))
		.slice(-2);
}

/** What a request of a kind is about today, and its floor, or null when no floor within reach has it. */
function goalFor(
	tale: Tale,
	morning: Morning,
): { floor: number; goal: Exclude<RequestGoal, { kind: "escort" }> } | null {
	let { floors, havens, names, random, speciesAt } = morning;
	switch (tale.kind) {
		case "foe": {
			let floor = random.pick(floors);
			let species = random.pick(speciesAt(floor).filter(canBeRival));
			return { floor, goal: { kind: "foe", species, name: nameFor(random, species, names) } };
		}
		case "bring": {
			let leaving = (floor: number) =>
				speciesAt(floor).filter((species) => partOf(species) === tale.part);
			let found = floors.filter((floor) => leaving(floor).length > 0);
			if (found.length === 0) return null;
			let floor = random.pick(found);
			let species = random.pick(leaving(floor));
			let { count, moreEvery, most } = REQUESTS.hunt;
			let foes = Math.min(most, count + Math.floor(floor / moreEvery));
			return { floor, goal: { ...tale, species, count: foes } };
		}
		case "deliver":
			return havens.length === 0 ? null : { floor: random.pick(havens), goal: { ...tale } };
		case "meet":
			return morning.isTeoHome ? null : { floor: random.pick(floors), goal: { ...tale } };
		default:
			return { floor: random.pick(floors), goal: { ...tale } };
	}
}

/**
 * The request of a neighbor who wants to be taken to a floor today, or null on a day nobody does. One goes at
 * a time, never past what the Guild allows, and the way there is one the character can take.
 */
export function escortToday(
	seed: number,
	progress: Progress,
	people: ReadonlyArray<Townsperson>,
): Omit<Request, "id"> | null {
	let { day, deepest, requests } = progress;
	if (deepest < ESCORTS.since) return null;
	if (requests.taken.some(({ goal }) => goal.kind === "escort")) return null;
	let random = createRandom(seed).derive(`escort-${day}`);
	if (!random.bool(ESCORTS.chance)) return null;
	let floors = Array.from({ length: ESCORTS.ahead + 1 }, (_, step) => deepest + step).filter(
		(floor) => !isThreshold(floor) && isWithinReach(progress, floor),
	);
	let who = random
		.shuffle([...TRAVELERS])
		.find((id) => people.includes(id) && !requests.lately.includes(`${id}/escort`));
	if (who === undefined || floors.length === 0) return null;
	let floor = random.pick(floors);
	return {
		from: who,
		tale: 1,
		floor,
		goal: { kind: "escort", who },
		pay: expeditions(ESCORTS.pay, floor),
	};
}

/** Who can ask today, by whether the character meets them in the town. Whoever prays or waits for an answer does not. */
function askersToday(
	seed: number,
	progress: Progress,
): { town: Townsperson[]; below: Townsperson[] } {
	let places = whereabouts(calendarOf(seed, progress));
	let { taken } = progress.requests;
	let town: Townsperson[] = [];
	let below: Townsperson[] = [];
	for (let id of ASKERS) {
		if (taken.some(({ from }) => from === id)) continue;
		let place = isGuildmate(id) ? places.get(id) : ({ kind: "street" } as const);
		if (place?.kind === "street" || place?.kind === "guild") town.push(id);
		else if (place?.kind === "below" && place.floor <= progress.deepest) below.push(id);
	}
	return { town, below };
}

/** The request of a person today, or null when all of theirs were told lately or cannot be done. */
function requestOf(
	from: Townsperson,
	morning: Morning,
	lately: ReadonlyArray<string>,
): Omit<Request, "id"> | null {
	let { random } = morning;
	for (let [index, tale] of random.shuffle([...TALES[from].entries()])) {
		if (lately.includes(`${from}/${index + 1}`)) continue;
		let found = goalFor(tale, morning);
		if (found === null) continue;
		let { floor, goal } = found;
		return {
			from,
			tale: index + 1,
			floor,
			goal,
			pay: expeditions(REQUESTS.pay[goal.kind], floor),
		};
	}
	return null;
}

/** What a request is remembered by, so it is not told again soon. */
function nameOf({ from, goal, tale }: Request): string {
	return `${from}/${goal.kind === "escort" ? goal.kind : tale}`;
}

/** How many people ask on a day, from one. */
function countOn(random: SeededRandom): number {
	let count = 1;
	for (let chance of REQUESTS.another) {
		if (!random.bool(chance)) break;
		count++;
	}
	return count;
}

/**
 * Opens a day of requests: yesterday's that nobody took are gone, and at least one person asks for something
 * new, always somebody who is in the town. What was asked by somebody who died is over.
 */
export function askToday(seed: number, progress: Progress): void {
	let { day, requests, rivals } = progress;
	let who = fateOf(progress) === "gone" ? progress.guildmates.lost?.who : undefined;
	requests.taken = requests.taken.filter(({ from }) => from !== who);
	let random = createRandom(seed).derive(`requests-${day}`);
	let names = [
		...rivals.waiting.map(({ name }) => name),
		...requests.taken.flatMap(({ goal }) => (goal.kind === "foe" ? goal.name : [])),
	];
	let morning: Morning = {
		random,
		floors: floorsFor(progress),
		havens: havensFor(progress),
		speciesAt: speciesIn(seed, progress),
		isTeoHome: hasPlace(progress, "kitchen"),
		names,
	};
	let { below, town } = askersToday(seed, progress);
	let count = countOn(random);
	let [first, ...others] = random.shuffle(town);
	let asked: Request[] = [];
	let ask = (people: ReadonlyArray<Townsperson>, most: number, lately: ReadonlyArray<string>) => {
		for (let from of people) {
			if (asked.length >= most) return;
			let request = requestOf(from, morning, lately);
			if (request === null) continue;
			asked.push({ id: `request-${++requests.made}`, ...request });
			if (request.goal.kind === "foe") names.push(request.goal.name);
		}
	};
	let escort = escortToday(seed, progress, town);
	if (escort !== null) asked.push({ id: `request-${++requests.made}`, ...escort });
	ask([first!, ...others], 1, requests.lately);
	if (asked.length === 0) ask([first!, ...others], 1, []);
	let left = [first!, ...others, ...below].filter((id) => asked.every(({ from }) => from !== id));
	ask(random.shuffle(left), count, requests.lately);
	requests.day = day;
	requests.asked = asked;
	settleTitles(seed, progress);
	requests.lately = [...requests.lately, ...asked.map(nameOf)].slice(-REQUESTS.lately);
}

/** Has the people ask for something in a playthrough whose day began before it had requests, and gives titles to whoever has none yet. */
export function settleRequests(seed: number, progress: Progress): void {
	if (progress.requests.day !== progress.day) askToday(seed, progress);
	settleTitles(seed, progress);
}
