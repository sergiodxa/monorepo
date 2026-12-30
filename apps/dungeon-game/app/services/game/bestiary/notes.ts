/**
 * What a fight writes in the bestiary: a foe the character sees awake, one that falls to them or to whoever
 * is on their side, and one with a name that beats them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";
import type { Foe } from "../types";

import { isAwake, isUnseen } from "../foes/state";
import { isWanderer, WANDERERS } from "../foes/wanderers";
import { requestOfFoe } from "../requests/placing";
import { rivalOf } from "../rivals/rivals";

import type { Bestiary, BestiaryPage, FallenFoe } from "./state";

import { BESTIARY } from "./balance";
import { rarityOf, spotsOf } from "./lore";
import { checkFloor, checkFoe } from "./rumors";
import { addFalls, depthOf, meetSpecies, noteFallen } from "./state";

/** The foes already written down on this trip, so each is looked up once. */
const SEEN = new WeakSet<Foe>();

/** Writes down every foe of the room that is awake and in sight, and checks what was said of this floor. */
export function stepBestiary(game: Game): void {
	let { floor, progress, room } = game;
	for (let foe of room.foes) {
		if (SEEN.has(foe) || foe.isDummy === true || !isAwake(foe) || isUnseen(foe)) continue;
		SEEN.add(foe);
		meetSpecies(progress.bestiary, foe.species, floor);
		if (foe.veteran !== undefined) noteSeen(progress, foe.veteran.floor);
		checkFoe(game, foe);
	}
	checkFloor(game);
}

/** Writes down that the veteran of a floor was seen, which puts its name in the list. */
function noteSeen({ veterans }: Game["progress"], floor: number): void {
	if (!veterans.seen.includes(floor)) veterans.seen.push(floor);
}

/** The id the wins of a foe with a name are kept under, or null for any other foe. */
function idOf({ request, rival, species, veteran }: Foe): string | null {
	return rival ?? request ?? veteran?.id ?? (isWanderer(species) ? species : null);
}

/** How many times a foe with a name has beaten the character. */
export function winsOf({ wins }: Bestiary, who: string): number {
	return wins.find((one) => one.who === who)?.times ?? 0;
}

/** Who a foe with a name is, as it is remembered, or null for any other foe. */
function namedFoe(
	game: Game,
	foe: Foe,
): Pick<FallenFoe, "kind" | "name" | "title" | "wins"> | null {
	let { progress } = game;
	let wins = winsOf(progress.bestiary, idOf(foe) ?? "");
	let rival = rivalOf(progress, foe);
	if (rival !== null) {
		let { name, rank, title } = rival;
		return { kind: "rival", name, title, wins: Math.max(wins, rank) };
	}
	let request = requestOfFoe(progress, foe);
	if (request !== null) {
		let { name, title } = request.goal;
		return { kind: "wanted", name, title, wins };
	}
	if (foe.veteran !== undefined) {
		let { name, title } = foe.veteran;
		return { kind: "veteran", name, title, wins };
	}
	return isWanderer(foe.species) ? { kind: "wanderer", name: null, wins } : null;
}

/** Counts a fall for the depth it was at, and tells the one that makes known where to hit a kind there. */
function learnSpots(game: Game, foe: Foe, page: BestiaryPage): void {
	let { species } = foe;
	let { before, now } = addFalls(page, game.floor, foe.strong ? BESTIARY.champion : 1);
	if (rarityOf(species) !== "common" || game.progress.bestiary.isWhole) return;
	let { falls } = BESTIARY.spots;
	if (before >= falls || now < falls) return;
	let floors = spotsOf(game.progress, species).find(
		(spots) => spots.floors.from === depthOf(game.floor),
	)!.floors;
	game.emit("spots-known", foe, { species, floors });
}

/** Counts a foe that fell, while its name can still be told. One of the yard is no foe. */
export function noteBeaten(game: Game, foe: Foe): void {
	if (foe.isDummy === true) return;
	let { floor, progress } = game;
	let { bestiary, day } = progress;
	let page = meetSpecies(bestiary, foe.species, floor);
	page.beaten++;
	if (foe.strong) page.champions++;
	learnSpots(game, foe, page);
	checkFoe(game, foe);
	let named = namedFoe(game, foe);
	if (named === null) return;
	noteFallen(bestiary, { ...named, species: foe.species, floor, day });
	bestiary.wins = bestiary.wins.filter(({ who }) => who !== idOf(foe));
}

/** Counts a fall of the character for the foe with a name that caused it, and forgets the ones that left. */
export function noteWin(game: Game): void {
	let { lastBlow: blow, progress, room } = game;
	if (blow?.by !== "foe") return;
	let foe = room.foes.find(({ id, species }) => id === blow.id && species === blow.species);
	let who = foe === undefined ? null : idOf(foe);
	if (foe === undefined || who === null) return;
	let { bestiary, requests, rivals, veterans } = progress;
	let times = Math.max(winsOf(bestiary, who), rivalOf(progress, foe)?.rank ?? 0) + 1;
	let here = new Set<string>([...requests.taken, ...rivals.waiting].map(({ id }) => id));
	for (let wanderer of WANDERERS) here.add(wanderer);
	for (let one of veterans.seen) if (!veterans.gone.includes(one)) here.add(`veteran-${one}`);
	let others = bestiary.wins.filter((one) => one.who !== who && here.has(one.who));
	bestiary.wins = [...others, { who, times }];
}
