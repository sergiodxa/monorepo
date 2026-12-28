/**
 * What the player is looking at closely, and what its panel says: name, health, what it is doing in plain
 * words, and what can be done with it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Brood, Order, Piece, Point, Refusal, World } from "~/app/services/game/types";
import type { IconId } from "~/resources/art/types";
import type { Words } from "~/resources/locales/en";

import { BROOD, LARGEST_ROOM } from "~/app/services/game/balance";
import { STEPS_PER_SECOND } from "~/app/services/game/types";

import type { Region } from "./camera";
import type { Rules } from "./tools";

import { centerOf } from "./iso";

/** Something that was clicked. */
export type Selected =
	| { kind: "monster" | "adventurer" | "belongings"; id: string }
	| { kind: "piece"; x: number; y: number }
	| { kind: "core" }
	/** The stairs of a floor, by its place in `floors`. */
	| { kind: "stairs"; to: "down" | "up"; floor: number }
	| { kind: "entrance" };

/** A button of the panel. */
export interface Action {
	id: "store" | "melt" | "remove";
	name: string;
	order: Order;
	/** Éter it gives back. */
	gives: number;
	refusal: Refusal | null;
}

/** What the panel says. */
export interface Card {
	sign: IconId;
	title: string;
	kind: string | null;
	doing: string | null;
	/** How far along what it is raising is, from 0 to 1. */
	progress: number | null;
	about: string | null;
	health: { now: number; most: number } | null;
	facts: { name: string; value: string }[];
	actions: Action[];
	/** Where the stairs come out, and the number of that floor for the player. */
	leads: { at: Point; number: number } | null;
	at: Point;
}

/** Where something that can be clicked was drawn, in art pixels. */
export interface Target extends Region {
	selected: Selected;
}

/** What is under an art pixel. The targets come from the back to the front, and the front one wins. */
export function targetAt(targets: readonly Target[], { x, y }: Point): Selected | null {
	let found = targets.findLast(
		({ bottom, left, right, top }) => x >= left && x < right && y >= top && y < bottom,
	);
	return found?.selected ?? null;
}

/** Whether two selections are of the same thing. */
export function isSame(one: Selected | null, other: Selected | null): boolean {
	if (one === null || other === null || one.kind !== other.kind) return one === other;
	if (one.kind === "piece" && other.kind === "piece") return one.x === other.x && one.y === other.y;
	if (one.kind === "stairs" && other.kind === "stairs") {
		return one.to === other.to && one.floor === other.floor;
	}
	if ("id" in one && "id" in other) return one.id === other.id;
	return true;
}

/**
 * The panel of what is selected, or null once it is gone. `isStalled` tells that the count of a nest stood
 * still in the last step.
 */
export function cardOf(
	rules: Rules & { readonly world: World },
	selected: Selected,
	words: Words,
	isStalled = false,
): Card | null {
	let { world } = rules;
	let { doing, facts } = words;
	switch (selected.kind) {
		case "core":
			return {
				...blank("ether", centerOf(world.core)),
				title: words.core.name,
				about: words.core.about,
				facts: [{ name: words.ether, value: `${Math.floor(world.ether)} / ${world.capacity}` }],
			};
		case "stairs": {
			let isDown = selected.to === "down";
			let here = world.floors[selected.floor];
			let place = selected.floor + (isDown ? 1 : -1);
			let there = world.floors[place];
			if (here === undefined || there === undefined) return null;
			let { stairs } = words;
			return {
				...blank("floors", centerOf(isDown ? here.exit : here.arrival)),
				title: stairs[selected.to],
				about: stairs.leads(place + 1),
				doing: isDown && !there.joined ? stairs.closed : null,
				leads: { at: centerOf(isDown ? there.arrival : there.exit), number: place + 1 },
			};
		}
		case "entrance":
			return {
				...blank("entrance", centerOf(world.entrance)),
				title: words.entrance.name,
				about: words.entrance.about,
			};
		case "monster": {
			let monster = world.monsters.find(({ id }) => id === selected.id);
			if (monster === undefined) return null;
			return {
				...blank(monster.species, monster),
				title: words.tools[monster.species].name,
				doing: monster.held > 0 ? doing.held : doing[monster.intent],
				about: monster.raised ? words.nest.raised : null,
				health: { now: monster.health, most: monster.maxHealth },
				facts: [
					{ name: facts.level, value: String(monster.level) },
					{ name: facts.kills, value: String(monster.kills) },
				],
			};
		}
		case "adventurer": {
			let one = world.adventurers.find(({ id }) => id === selected.id);
			if (one === undefined) return null;
			let group = world.groups.find(({ id }) => id === one.group);
			return {
				...blank(one.class, one),
				title: one.name,
				kind: words.classes[one.class],
				doing: one.held > 0 ? doing.held : doing[one.intent],
				health: { now: one.health, most: one.maxHealth },
				facts: [
					{ name: facts.level, value: String(one.level) },
					{ name: facts.gold, value: String(Math.round(one.gold)) },
					...(one.drained > 0
						? [{ name: facts.drained, value: String(Math.round(one.drained)) }]
						: []),
					...(one.escapes > 0 ? [{ name: facts.escapes, value: String(one.escapes) }] : []),
					...(group === undefined
						? []
						: [{ name: facts.courage, value: `${Math.round(group.courage * 100)} %` }]),
				],
			};
		}
		case "belongings": {
			let left = world.belongings.find(({ id }) => id === selected.id);
			if (left === undefined) return null;
			return {
				...blank(left.kind, left),
				title: words.belongings[left.kind].name,
				about: words.belongings[left.kind].about,
				facts: [
					{ name: facts.worth, value: `${Math.round(left.worth)} ${facts.gold.toLowerCase()}` },
				],
				actions: [
					actionOf(rules, "store", words.store, { do: "store", belongings: left.id }),
					actionOf(rules, "melt", words.melt, { do: "melt", belongings: left.id }),
				],
			};
		}
		case "piece": {
			let { x, y } = selected;
			let piece = world.tiles[y * world.width + x]?.piece ?? null;
			if (piece === null) return null;
			return {
				...blank(piece.id, centerOf(selected)),
				title: words.tools[piece.id].name,
				about: piece.brood === null ? words.tools[piece.id].about : words.nest.lair,
				doing: stateOf(piece, words, isStalled),
				progress: progressOf(piece.brood),
				facts: [
					...(piece.id === "chest"
						? [{ name: facts.gold, value: String(Math.round(piece.gold)) }]
						: []),
					...(piece.brood === null || piece.brood.most === 0
						? []
						: [
								{
									name: words.nest.goblins,
									value: words.nest.living(piece.brood.living, piece.brood.most),
								},
							]),
					...(piece.space > 0
						? [{ name: facts.space, value: facts.tiles(roomOf(piece.space)) }]
						: []),
				],
				actions: [actionOf(rules, "remove", words.tools.remove.name, { do: "remove", x, y })],
			};
		}
	}
}

function blank(sign: IconId, { x, y }: Point): Card {
	return {
		sign,
		title: "",
		kind: null,
		doing: null,
		progress: null,
		about: null,
		health: null,
		facts: [],
		actions: [],
		leads: null,
		at: { x, y },
	};
}

function actionOf(rules: Rules, id: Action["id"], name: string, order: Order): Action {
	let gives = Math.max(0, -Math.round(rules.cost(order)));
	return { id, name, order, gives, refusal: rules.check(order) };
}

/** The tiles of a room with the one its piece stands on, which a piece in a corridor has alone. */
function roomOf(joined: number): number {
	return joined === 1 ? 1 : Math.min(LARGEST_ROOM, joined + 1);
}

/** How far along the next goblin is, or null when none is on its way. */
function progressOf(brood: Brood | null): number | null {
	if (brood === null || brood.next === null) return null;
	return 1 - Math.min(1, brood.next / (BROOD.every * STEPS_PER_SECOND));
}

/** How a piece is, in words. */
function stateOf(
	{ brood, gold, id, rearm }: Piece,
	words: Words,
	isStalled: boolean,
): string | null {
	let { nest, trap } = words;
	if (brood !== null) {
		if (brood.most === 0) return nest.small;
		if (brood.next === null) return nest.full;
		if (brood.next === 0) return nest.crowded;
		if (isStalled) return nest.waiting;
		return nest.next(Math.ceil(brood.next / STEPS_PER_SECOND));
	}
	if (id === "chest" || id === "nest") return id === "chest" && gold <= 0 ? trap.empty : null;
	return rearm > 0 ? trap.rearming(Math.ceil(rearm / STEPS_PER_SECOND)) : trap.ready;
}
