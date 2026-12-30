/**
 * The places somebody opens in a house of the town that stood empty, some days after the character helped them
 * below: Teo, once found, cooks, and Ulises, once taken to his floor, cuts hair. Each has one small use.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";

import type { Game } from "../engine";
import type { TakenRequest } from "../requests/state";
import type { BuildingId, HouseId, Progress } from "../types";

import { fundsOf, keep, spend } from "../economy/state";
import { itemPrice } from "../trade";

import type { PlaceId } from "./state";

import { KITCHEN, PLACES } from "./balance";
import { isFeast } from "./feast";
import { PLACE_IDS } from "./state";

/** The house each place opens in. */
export const HOUSES = {
	kitchen: "house-1",
	barber: "house-5",
} as const satisfies Record<PlaceId, HouseId>;

/** Who runs each place. */
export const OWNERS = { kitchen: "teo", barber: "neighbor-4" } as const satisfies Record<
	PlaceId,
	string
>;

/**
 * How a place is: nobody thought of it yet, somebody is getting it ready, they are somewhere else today, or they
 * are in.
 */
export type PlaceState = "none" | "ready-soon" | "away" | "open";

/** The place each house is for. */
const PLACE_OF = {
	"house-1": "kitchen",
	"house-5": "barber",
} as const satisfies Record<HouseId, PlaceId>;

/** Whether a building is one of the houses where somebody opens a place. */
export function isHouse(building: BuildingId | null | undefined): building is HouseId {
	return building === "house-1" || building === "house-5";
}

/** The place that opens in a building, or null for any other. */
export function placeIn(building: BuildingId | null | undefined): PlaceId | null {
	return isHouse(building) ? PLACE_OF[building] : null;
}

/** Whether whoever runs a place is where a request has them, on a floor or beside the entrance. */
function isElsewhere({ requests }: Pick<Progress, "requests">, id: PlaceId): boolean {
	return requests.taken.some(
		({ goal }) => (goal.kind === "meet" || goal.kind === "escort") && goal.who === OWNERS[id],
	);
}

/** How a place is today. On the day of a feast everybody is at the tables. */
export function placeState(progress: Progress, id: PlaceId): PlaceState {
	let place = progress.neighborhood.places.find((one) => one.id === id);
	if (place === undefined) return "none";
	if (progress.day < place.day) return "ready-soon";
	return isFeast(progress.day) || isElsewhere(progress, id) ? "away" : "open";
}

/** The places that have opened, whether or not somebody is in today, which is what the town shows. */
export function placesOpened({
	day,
	neighborhood,
}: Pick<Progress, "day" | "neighborhood">): PlaceId[] {
	return neighborhood.places.filter((one) => day >= one.day).map(({ id }) => id);
}

/** Whether somebody already decided to open a place, which they do once. */
export function hasPlace({ neighborhood }: Pick<Progress, "neighborhood">, id: PlaceId): boolean {
	return neighborhood.places.some((one) => one.id === id);
}

/** Has whoever the character has just helped below decide to open their place, when the request was about one of them. */
export function planPlace(game: Game, { goal }: Pick<TakenRequest, "goal">): void {
	if (goal.kind !== "meet" && goal.kind !== "escort") return;
	let { progress } = game;
	let id = PLACE_IDS.find((one) => OWNERS[one] === goal.who);
	if (id === undefined || hasPlace(progress, id)) return;
	progress.neighborhood.places.push({ id, day: progress.day + PLACES.after, isTold: false });
	game.emit("place-planned", game.hero, { opens: id });
}

/** Tells of a place that opened, the first time the character comes out to the streets since. */
export function tellPlaces(game: Game): void {
	let { progress } = game;
	let opened = progress.neighborhood.places.find(
		({ id, isTold }) => !isTold && placeState(progress, id) === "open",
	);
	if (opened === undefined) return;
	opened.isTold = true;
	game.emit("place-opened", game.hero, { opens: opened.id });
}

/** One of the dishes of the kitchen. */
export type DishId = (typeof KITCHEN.dishes)[number];

/** The dish of a day, the same all day. The next one is always another. */
export function dishOn(seed: number, day: number): DishId {
	let order = createRandom(seed).derive("dishes").shuffle(KITCHEN.dishes);
	return order[day % order.length]!;
}

/** The coins a dish costs, by what a healing potion does for this character. */
export function dishPrice(progress: Progress): number {
	return Math.ceil(itemPrice("potion", progress) * KITCHEN.price);
}

/** Why there is no dish for the character now, or null when there is one. */
export type NoDish = "whole" | "eaten" | "no-coins";

/** Why the character cannot eat now: they already did today, nothing hurts, or they cannot pay. */
export function dishRefusal({ hero, progress }: Pick<Game, "hero" | "progress">): NoDish | null {
	if (progress.neighborhood.dined === progress.day) return "eaten";
	if (hero.wounds === 0) return "whole";
	return fundsOf(progress) < dishPrice(progress) ? "no-coins" : null;
}

/** Sits the character down before the counter of a place. */
export function visitPlace(game: Game, house: HouseId): void {
	if (PLACE_OF[house] === "barber") {
		game.isGrooming = true;
		return;
	}
	let { progress, seed } = game;
	game.encounter = {
		kind: "kitchen",
		dish: dishOn(seed, progress.day),
		price: dishPrice(progress),
		refusal: dishRefusal(game),
	};
}

/** Eats the dish of the day, which treats one wound, once a day. */
export function dine(game: Game): void {
	let { hero, progress } = game;
	game.encounter = null;
	let paid = dishRefusal(game) === null ? spend(progress, dishPrice(progress)) : null;
	if (paid === null) return;
	keep(progress, paid);
	progress.neighborhood.dined = progress.day;
	hero.wounds = Math.max(0, hero.wounds - KITCHEN.wounds);
	game.emit("dined", hero);
}
