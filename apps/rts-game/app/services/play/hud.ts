/**
 * What the panels around the map say, read from the match a few times each second. The components only
 * put it on the page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Entity, Stock, Text } from "~/app/services/engine/types";
import type { World } from "~/app/services/engine/world";
import type { Words } from "~/resources/locales/en";

import { ATTACK } from "~/app/services/engine/extensions/attack";
import { availabilityOf } from "~/app/services/engine/extensions/availability";
import { BUILD, configFor } from "~/app/services/engine/extensions/build";
import { CARRY } from "~/app/services/engine/extensions/carry";
import { CONQUEST } from "~/app/services/engine/extensions/conquest";
import { DEPOSIT, GATHER } from "~/app/services/engine/extensions/economy";
import { EXCHANGE, priceOf } from "~/app/services/engine/extensions/exchange";
import { HEALTH, lifeOf } from "~/app/services/engine/extensions/health";
import { populationOf } from "~/app/services/engine/extensions/population";
import { costOf, isTaken, PRODUCE } from "~/app/services/engine/extensions/produce";
import { SHIELD } from "~/app/services/engine/extensions/shield";
import { isStanding, lookAlone, STRUCTURE } from "~/app/services/engine/extensions/structure";
import { TRADE } from "~/app/services/engine/extensions/trade";
import { WONDER } from "~/app/services/engine/extensions/wonder";
import { ONE, TICKS } from "~/app/services/engine/math";

import type { Selection } from "./selection";
import type { Sprites } from "./sprites";

import { SIDES } from "./scene";

/** The keys of the buttons, where they are on the keyboard. */
export const KEYS = "QWERTASDFGZXCVB".split("");

/** A price, with what is short marked. */
export interface Price {
	id: string;
	name: string;
	color: string;
	amount: number;
	icon: string | null;
	isShort: boolean;
}

/** A button of the panel. */
export interface Choice {
	/** What it asks for: `build:house`, `produce:villager`, `march`… */
	intent: string;
	name: string;
	about: string;
	icon: string | null;
	price: Price[];
	/** What is missing before it can be asked for. */
	needs: string | null;
	isOn: boolean;
	/** A mark for a picture that another button has too: an improvement, a purchase or a sale. */
	badge?: string;
}

/** Something in a row of pictures. */
export interface Portrait {
	id: number;
	name: string;
	icon: string | null;
	/** How much life it has, or how far along it is, from 0 to 1. */
	share: number;
}

/** The one thing that is picked. */
export interface Subject extends Portrait {
	owner: string | null;
	color: string;
	about: string;
	gauges: Array<{ name: string; now: number; most: number; kind: "life" | "shield" | "work" }>;
	facts: Array<{ name: string; value: string }>;
	warning: string | null;
}

/** Everything the panels say. */
export interface Hud {
	stock: Array<{
		id: string;
		name: string;
		color: string;
		icon: string | null;
		amount: number;
		workers: number;
	}>;
	population: { used: number; room: number; isFull: boolean };
	idle: number;
	/** The picture of a worker. */
	idleIcon: string | null;
	time: string;
	subject: Subject | null;
	group: Portrait[];
	queue: Portrait[];
	choices: Array<Choice | null>;
	result: "won" | "lost" | "over" | null;
}

/** What the panels are read from. */
export interface HudParts {
	world: World;
	player: number;
	selection: Selection;
	sprites: Sprites;
	page: number | "main";
	pending: string | null;
	isWatching: boolean;
	words: Words;
	say: (text: Text) => string;
}

/** Reads the panels. */
export function hudOf(parts: HudParts): Hud {
	let { player, selection, world } = parts;
	let entities = selection.entities;
	let { room, used } = populationOf(world, player);
	let first = entities[0];
	let isOwn = first?.owner === player && !parts.isWatching;
	return {
		stock: stockOf(parts),
		population: { used, room, isFull: used >= room },
		idle: selection.idle().length,
		idleIcon: iconOf(parts, world.pack.data.computer.worker),
		time: clockOf(world.tick),
		subject: entities.length === 1 ? subjectOf(parts, first!) : null,
		group: entities.length > 1 ? entities.map((entity) => portraitOf(parts, entity)) : [],
		queue: entities.length === 1 && isOwn ? queueOf(parts, first!) : [],
		choices: isOwn ? choicesOf(parts, entities) : [],
		result: resultOf(parts),
	};
}

function resultOf({ isWatching, player, world }: HudParts): Hud["result"] {
	let { winner } = CONQUEST.sharedOf(world);
	if (isWatching) return winner === 0 ? null : "over";
	if (winner === player) return "won";
	return world.players[player]!.isDefeated || winner !== 0 ? "lost" : null;
}

/** What the side has, and how many gather each resource. */
function stockOf(parts: HudParts): Hud["stock"] {
	let { player, say, world } = parts;
	let workers: Stock = {};
	for (let entity of world.entities.values()) {
		if (entity.owner !== player || GATHER.stateOf(entity) === undefined) continue;
		let { kind } = entity.order ?? { kind: "" };
		if (kind !== "gather" && kind !== "deliver") continue;
		let target = world.entities.get(entity.order!.target);
		let wanted = target === undefined ? undefined : DEPOSIT.configOf(world, target)?.resource;
		let resource = wanted ?? GATHER.stateOf(entity)!.resource;
		workers[resource] = (workers[resource] ?? 0) + 1;
	}
	return Object.entries(world.pack.data.resources).map(([id, { color, name }]) => ({
		id,
		name: say(name),
		color,
		icon: resourceIcon(parts, id),
		amount: Math.floor(world.players[player]!.stock[id] ?? 0),
		workers: workers[id] ?? 0,
	}));
}

function portraitOf({ say, sprites, world }: HudParts, entity: Entity): Portrait {
	let { look, name } = world.typeOf(entity);
	let { max } = HEALTH.configOf(world, entity) ?? { max: 0 };
	return {
		id: entity.id,
		name: say(name),
		icon: sprites.icon(
			lookAlone(STRUCTURE.configOf(world, entity), look, STRUCTURE.stateOf(entity)?.isTurned),
			SIDES[entity.owner]!,
		),
		share: max === 0 ? 1 : lifeOf(world, entity) / max,
	};
}

/** One decimal at most. */
function round(value: number): string {
	return String(Math.round(value * 10) / 10);
}

function subjectOf(parts: HudParts, entity: Entity): Subject {
	let { player, say, words, world } = parts;
	let { about } = world.typeOf(entity);
	let side = world.players[entity.owner]!;
	let faction = world.pack.data.factions[side.faction];
	return {
		...portraitOf(parts, entity),
		owner: faction === undefined ? null : say(faction.name),
		color: SIDES[entity.owner]!,
		about: about === undefined ? "" : say(about),
		gauges: gaugesOf(parts, entity),
		facts: factsOf(parts, entity),
		warning: entity.owner === player ? warningOf(parts, entity) : null,
		name: isStanding(entity)
			? say(world.typeOf(entity).name)
			: `${say(world.typeOf(entity).name)} · ${words.building}`,
	};
}

function gaugesOf({ words, world }: HudParts, entity: Entity): Subject["gauges"] {
	let gauges: Subject["gauges"] = [];
	let health = HEALTH.configOf(world, entity);
	if (health !== undefined) {
		gauges.push({
			name: words.life,
			now: lifeOf(world, entity),
			most: health.max,
			kind: "life",
		});
	}
	let shield = SHIELD.configOf(world, entity);
	if (shield !== undefined && shield.max > 0) {
		let now = Math.max(0, shield.max - SHIELD.stateOf(entity)!.spent);
		gauges.push({ name: words.shield, now, most: shield.max, kind: "shield" });
	}
	let state = STRUCTURE.stateOf(entity);
	if (state !== undefined && !isStanding(entity)) {
		let now = Math.floor((state.work / state.need) * 100);
		gauges.push({ name: words.building, now, most: 100, kind: "work" });
	}
	let wonder = WONDER.configOf(world, entity);
	if (wonder !== undefined && isStanding(entity)) {
		let left = Math.max(0, wonder.time - WONDER.stateOf(entity)!.stood);
		let name = `${words.wonder} ${clockOf(left)}`;
		gauges.push({ name, now: wonder.time - left, most: wonder.time, kind: "work" });
	}
	return gauges;
}

/** Ticks as minutes and seconds. */
function clockOf(ticks: number): string {
	let seconds = Math.floor(ticks / TICKS);
	return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

function factsOf({ say, words, world }: HudParts, entity: Entity): Subject["facts"] {
	let { resources, terms } = world.pack.data;
	let term = (id: string) => (terms[id] === undefined ? id : say(terms[id]));
	let list = (values: Record<string, number>) => {
		return Object.entries(values)
			.filter(([, value]) => value !== 0)
			.map(([id, value]) => `${round(value)} ${term(id)}`)
			.join(", ");
	};
	let facts: Subject["facts"] = [];
	let attack = ATTACK.configOf(world, entity);
	if (attack !== undefined) {
		facts.push({ name: words.damage, value: list(attack.damage) });
		if (attack.flight > 0) facts.push({ name: words.range, value: round(attack.range / ONE) });
	}
	let armor = list(HEALTH.configOf(world, entity)?.armor ?? {});
	if (armor !== "") facts.push({ name: words.armor, value: armor });
	let cargo = GATHER.stateOf(entity);
	if (cargo !== undefined && cargo.load > 0) {
		let resource = resources[cargo.resource]!;
		facts.push({ name: words.carries, value: `${cargo.load} ${say(resource.name)}` });
	}
	let hold = CARRY.configOf(world, entity);
	if (hold !== undefined) {
		facts.push({
			name: words.aboard,
			value: `${CARRY.stateOf(entity)!.held.length}/${hold.room}`,
		});
	}
	let load = TRADE.stateOf(entity)?.load ?? 0;
	if (load > 0) {
		let { name } = resources[TRADE.configOf(world, entity)!.gives]!;
		facts.push({ name: words.carries, value: `${load} ${say(name)}` });
	}
	let deposit = DEPOSIT.configOf(world, entity);
	if (deposit !== undefined) {
		let left = DEPOSIT.stateOf(entity)?.left ?? null;
		let name = say(resources[deposit.resource]!.name);
		facts.push({ name: words.left, value: `${left ?? "∞"} ${name}` });
	}
	return facts;
}

function warningOf({ words, world }: HudParts, entity: Entity): string | null {
	if (!isStanding(entity)) return null;
	if (PRODUCE.stateOf(entity)?.isFull === true) return words.noRoom;
	return world.works(entity) ? null : words.noPower;
}

function queueOf(parts: HudParts, entity: Entity): Portrait[] {
	let { player, say, world } = parts;
	let { queue } = PRODUCE.stateOf(entity) ?? { queue: [] };
	return queue.map(({ id, left, total }, index) => {
		let type = world.players[player]!.types.get(id);
		return {
			id: index,
			name: say(type?.name ?? world.pack.data.technologies[id]!.name),
			icon: iconOf(parts, id),
			share: total === 0 ? 1 : 1 - left / total,
		};
	});
}

/** The buttons of what is picked, each in its place; the ones of the first type count for all. */
function choicesOf(parts: HudParts, entities: Entity[]): Hud["choices"] {
	let { page, pending, words, world } = parts;
	let choices: Hud["choices"] = Array.from({ length: KEYS.length }, () => null);
	let plain = (intent: string, name: string, about: string): Choice => {
		let isOn = pending === intent;
		return { intent, name, about, icon: null, price: [], needs: null, isOn };
	};
	let first = entities[0]!;
	let pages = pagesOf(parts, first);
	if (page !== "main" && pages[page] !== undefined) {
		for (let [index, id] of pages[page].entities.slice(0, KEYS.length - 1).entries()) {
			choices[index] = offerOf(parts, "build", id);
		}
		choices[KEYS.length - 1] = plain("back", words.back, "");
		return choices;
	}
	let isUnit = !(STRUCTURE.id in first.parts);
	if (isUnit) {
		for (let [index, { about, entities: made, name }] of pages.slice(0, 5).entries()) {
			let icon = iconOf(parts, made[0]!);
			choices[index] = { ...plain(`page:${index}`, name, about), icon };
		}
		if (entities.some((entity) => ATTACK.id in entity.parts)) {
			choices[5] = plain("march", words.march, words.marchAbout);
		}
		choices[6] = plain("stop", words.stop, words.stopAbout);
		if (entities.some((entity) => (CARRY.stateOf(entity)?.held.length ?? 0) > 0)) {
			choices[7] = plain("unload", words.unload, words.unloadAbout);
		}
	} else if (isStanding(first)) {
		let made = (PRODUCE.configOf(world, first) ?? []).filter((id) => isOffered(parts, id));
		let trades = tradesOf(parts, first);
		for (let [index, trade] of trades.entries()) choices[index] = trade;
		/** What a market makes goes under its trades. */
		let from = trades.size > 0 ? 10 : 0;
		for (let [index, id] of made.slice(0, KEYS.length - 1 - from).entries()) {
			choices[from + index] = offerOf(parts, "produce", id);
		}
	}
	choices[KEYS.length - 1] = plain("remove", words.remove, words.removeAbout);
	return choices;
}

/** The pages of what a worker builds: the ones of the pack, or one with everything. */
function pagesOf(parts: HudParts, worker: Entity) {
	let { say, words, world } = parts;
	let buildable = BUILD.configOf(world, worker)?.filter((id) => isOffered(parts, id)) ?? [];
	let { buildPages } = world.pack.data;
	let pages = buildPages.map(({ about, entities, name }) => ({
		name: say(name),
		about: say(about),
		entities: entities.filter((id) => buildable.includes(id)),
	}));
	if (pages.length === 0) {
		pages.push({ name: words.build, about: words.buildAbout, entities: buildable });
	}
	return pages.filter(({ entities }) => entities.length > 0);
}

/** The buttons of a market: a row to buy each resource, and one to sell it under each. */
function tradesOf(parts: HudParts, market: Entity): Map<number, Choice> {
	let { say, words, world } = parts;
	let trades = new Map<number, Choice>();
	let config = EXCHANGE.configOf(world, market);
	if (config === undefined) return trades;
	let { resources } = world.pack.data;
	for (let [column, good] of config.goods.slice(0, 5).entries()) {
		for (let isBuying of [true, false]) {
			let money = priceOf(world, config, good, isBuying);
			let [given, taken] = [
				{ id: config.money, amount: money },
				{ id: good, amount: config.lot },
			];
			if (!isBuying) [given, taken] = [taken, given];
			trades.set(isBuying ? column : column + 5, {
				intent: `${isBuying ? "buy" : "sell"}:${good}`,
				name: `${isBuying ? words.buy : words.sell} ${say(resources[good]!.name).toLowerCase()}`,
				about: `${words.receives}: ${taken.amount} ${say(resources[taken.id]!.name).toLowerCase()}`,
				icon: resourceIcon(parts, good),
				badge: isBuying ? "+" : "−",
				price: [priceTag(parts, given.id, given.amount)],
				needs: null,
				isOn: false,
			});
		}
	}
	return trades;
}

/** An amount of a resource, with whether the side has it. */
function priceTag(parts: HudParts, id: string, amount: number): Price {
	let { player, say, world } = parts;
	let { color, name } = world.pack.data.resources[id]!;
	let isShort = (world.players[player]!.stock[id] ?? 0) < amount;
	return { id, name: say(name), color, icon: resourceIcon(parts, id), amount, isShort };
}

/** The picture of a resource: the first thing of the ground that gives it and runs out. */
function resourceIcon({ sprites, world }: HudParts, resource: string): string | null {
	for (let { capabilities, look } of world.players[0]!.types.values()) {
		let deposit = capabilities[DEPOSIT.id] as { resource: string; amount: number } | undefined;
		if (deposit?.resource !== resource || !(deposit.amount > 0)) continue;
		return sprites.icon(look, SIDES[0]);
	}
	return null;
}

/** The picture of a type, or of what a technology turns others into; null when none or not painted yet. */
function iconOf({ player, sprites, world }: HudParts, id: string): string | null {
	let [became] = Object.values(world.pack.data.technologies[id]?.upgrades ?? {});
	let type = world.players[player]!.types.get(became ?? id);
	return type === undefined
		? null
		: sprites.icon(lookAlone(configFor(world, player, type.id), type.look), SIDES[player]!);
}

/** Whether a side may ever ask for something, and has not learned it yet. */
function isOffered({ player, world }: HudParts, id: string): boolean {
	if (availabilityOf(world, player, id).state === "never") return false;
	return !(id in world.pack.data.technologies) || !isTaken(world, player, id);
}

function offerOf(parts: HudParts, kind: "build" | "produce", id: string): Choice {
	let { pending, player, say, words, world } = parts;
	let { entities, technologies } = world.pack.data;
	let type = world.players[player]!.types.get(id);
	let { about, name } = type ?? technologies[id]!;
	let asked = availabilityOf(world, player, id);
	let intent = `${kind}:${id}`;
	return {
		intent,
		name: say(name),
		about: about === undefined ? "" : say(about),
		icon: iconOf(parts, id),
		price: Object.entries(costOf(world, player, id)).map(([resource, amount]) => {
			return priceTag(parts, resource, Math.round(amount));
		}),
		needs:
			asked.state === "needs"
				? `${words.needs}: ${say((entities[asked.what] ?? technologies[asked.what]!).name)}`
				: null,
		isOn: pending === intent,
		...(Object.keys(technologies[id]?.upgrades ?? {}).length > 0 ? { badge: "↑" } : {}),
	};
}
