/**
 * The computer player. It follows the plan its pack gives it and gives the same commands a person would,
 * so a new game brings a rival without any code.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Footprint } from "../grid";
import type { Command, Entity } from "../types";
import type { Player, World } from "../world";

import { Extension } from "../extension";
import { ringOf } from "../grid";
import { ONE, TICKS, tileOf } from "../math";

import { ATTACK } from "./attack";
import { availabilityOf } from "./availability";
import { BUILD, canGetTo, canPlace, configFor, spotAround, tilesFor } from "./build";
import { DEPOSIT, GATHER, nearestDeposit, nearestStore, STORE } from "./economy";
import { EXCHANGE } from "./exchange";
import { gapTo, MOVE } from "./move";
import { populationOf } from "./population";
import { isPowerAt, POWER } from "./power";
import { costOf, isTaken, PRODUCE } from "./produce";
import { isStanding, middleOfTiles, STRUCTURE } from "./structure";
import { WONDER } from "./wonder";

/** Ticks between two thoughts of each level. */
const PACE = { easy: 3 * TICKS, normal: TICKS / 2 } as const;

/** How many times later and larger the attacks of each level are. */
const PATIENCE = { easy: 2, normal: 1 } as const;

/** Seconds a side answers an attack for. */
const ALARM = 6 * TICKS;

/** What a side can spare of a resource while its plan waits for another. */
const PLENTY = 600;

/** The tiles of water that make a dock worth it. */
const SEA = 150;

/** What a computer player remembers. */
interface Mind {
	/** How many attacks it sent. */
	waves: number;
	alarm: { x: number; y: number; tick: number } | null;
	/** The resource it was missing at its last thought. */
	short: string | null;
}

/** What a computer player looks at in one thought. */
interface Thought {
	world: World;
	player: Player;
	mind: Mind;
	own: Entity[];
	workers: Entity[];
	base: Entity;
}

export const COMPUTER = new Extension({
	id: "computer",
	shared: (world: World): Mind[] =>
		world.players.map(() => ({ waves: 0, alarm: null, short: null })),
	systems: [{ phase: "think", run: think }],
	hooks: {
		struck(world, { source, target }) {
			let mind = COMPUTER.sharedOf(world)[target.owner];
			if (mind === undefined || source === null || STRUCTURE.stateOf(source) !== undefined) return;
			let isHome = STRUCTURE.stateOf(target) !== undefined || GATHER.stateOf(target) !== undefined;
			if (isHome) mind.alarm = { x: source.x, y: source.y, tick: world.tick };
		},
	},
});

/** Lets each computer player think at its own pace. */
function think(world: World): void {
	for (let player of world.players.slice(1)) {
		if (player.computer === null || player.isDefeated) continue;
		let pace = PACE[player.computer];
		if ((world.tick + player.id * 3) % pace !== 0) continue;
		let own = [...world.entities.values()].filter((entity) => entity.owner === player.id);
		let workers = own.filter((entity) => entity.type === world.pack.data.computer.worker);
		let base = own.find((entity) => PRODUCE.stateOf(entity) !== undefined) ?? own[0];
		if (base === undefined) continue;
		let thought = {
			world,
			player,
			own,
			workers,
			base,
			mind: COMPUTER.sharedOf(world)[player.id]!,
		};
		thought.mind.short = null;
		employ(thought);
		sendGatherers(thought);
		if (!house(thought) && !finishSites(thought)) {
			advance(thought);
			if (thought.mind.short !== null) recruit(thought, PLENTY);
		}
		exchange(thought);
		command(thought);
	}
}

/** Gives a command as the player would. */
function give({ player, world }: Thought, order: Command): void {
	for (let { rules } of world.extensions) {
		let rule = rules.commands?.[order.kind];
		if (rule !== undefined) rule.run(world, player.id, { isQueued: false, target: 0, ...order });
	}
}

/** How many of a type a side has, the ones on their way included. */
function count({ own, player, world }: Thought, id: string): number {
	let type = world.currentOf(player.id, id);
	let made = own.filter((entity) => entity.type === type).length;
	let coming = own.flatMap((entity) => PRODUCE.stateOf(entity)?.queue ?? []);
	return made + coming.filter((one) => world.currentOf(player.id, one.id) === type).length;
}

/** What a worker is gathering. */
function tradeOf(world: World, worker: Entity): string | null {
	if (worker.order?.kind !== "gather") return null;
	let deposit = world.entities.get(worker.order.target);
	return deposit === undefined
		? GATHER.stateOf(worker)!.resource
		: (DEPOSIT.configOf(world, deposit)?.resource ?? null);
}

/** Puts idle workers on the resource with the fewest hands for its share, and moves one if something lacks. */
function employ(thought: Thought): void {
	let { player, workers, world } = thought;
	let shares = world.pack.data.computer.gather;
	let hands = new Map(Object.keys(shares).map((id) => [id, 0]));
	for (let worker of workers) {
		let trade = tradeOf(world, worker);
		if (trade !== null) hands.set(trade, (hands.get(trade) ?? 0) + 1);
	}
	for (let worker of workers) {
		if (worker.order !== null) continue;
		let wanted = [...hands.keys()].toSorted(
			(one, two) => hands.get(one)! / shares[one]! - hands.get(two)! / shares[two]!,
		);
		let resource = wanted.find((id) => sendTo(thought, worker, id));
		if (resource !== undefined) hands.set(resource, hands.get(resource)! + 1);
	}
	if (world.tick % (20 * TICKS) >= PACE[player.computer!]) return;
	let [rich, poor] = extremes(player, Object.keys(shares));
	if (player.stock[rich]! < 500 || player.stock[poor]! > 100) return;
	for (let worker of workers.filter((one) => tradeOf(world, one) === rich).slice(0, 2)) {
		sendTo(thought, worker, poor);
	}
}

/** Sends whoever gathers and is no worker, like a fishing ship, to the nearest thing it can take. */
function sendGatherers({ own, world }: Thought): void {
	for (let entity of own) {
		if (entity.order !== null || BUILD.id in entity.parts) continue;
		for (let resource of Object.keys(GATHER.configOf(world, entity)?.rates ?? {})) {
			let deposit = nearestDeposit(world, entity, resource, { from: entity, tiles: 30 });
			if (deposit === null) continue;
			let { id: target, x, y } = deposit;
			world.assign(entity, { kind: "gather", target, x, y });
			break;
		}
	}
}

/** The resource a side has most of and the one it has least of. */
function extremes(player: Player, resources: string[]): [string, string] {
	let sorted = resources.toSorted((one, two) => player.stock[two]! - player.stock[one]!);
	return [sorted[0]!, sorted.at(-1)!];
}

/** Sends a worker to gather, making the field or the store it takes. False when it cannot. */
function sendTo(thought: Thought, worker: Entity, resource: string): boolean {
	let { base, player, world } = thought;
	let from = nearestStore(world, worker, resource, player.id) ?? base;
	let deposit = nearestDeposit(world, worker, resource, { from, tiles: 24 });
	if (deposit === null) return makeField(thought, worker, resource);
	let store = nearestStore(world, deposit, resource, player.id);
	let isFar = store === null || gapTo(deposit, store) > 7 * ONE;
	if (isFar) makeStore(thought, worker, resource, deposit);
	if (worker.order === null || worker.order.kind === "gather") {
		give(thought, { kind: "target", units: [worker.id], target: deposit.id });
	}
	return true;
}

/** Builds something of one's own that gives a resource, like a field. */
function makeField(thought: Thought, worker: Entity, resource: string): boolean {
	let { base, player, world } = thought;
	let type = buildable(thought, worker).find((id) => {
		let { capabilities } = player.types.get(id)!;
		return (capabilities[DEPOSIT.id] as { resource: string } | undefined)?.resource === resource;
	});
	if (type === undefined) return false;
	let store = nearestStore(world, base, resource, player.id) ?? base;
	return raise(thought, type, [worker], store, 1);
}

/** Builds the cheapest store of a resource beside a deposit. */
function makeStore(thought: Thought, worker: Entity, resource: string, deposit: Entity): void {
	let { own, player, world } = thought;
	let isComing = own.some((entity) => {
		let isStore = STORE.configOf(world, entity)?.includes(resource) ?? false;
		return isStore && !isStanding(entity);
	});
	if (isComing) return;
	let options = buildable(thought, worker)
		.filter((id) => {
			let { capabilities } = player.types.get(id)!;
			return (capabilities[STORE.id] as string[] | undefined)?.includes(resource) ?? false;
		})
		.toSorted((one, two) => totalOf(player, one) - totalOf(player, two));
	if (options[0] !== undefined) raise(thought, options[0], [worker], deposit, 1);
}

/** What everything in a cost adds up to. */
function totalOf(player: Player, type: string): number {
	return Object.values(player.types.get(type)!.cost).reduce((sum, amount) => sum + amount, 0);
}

/** What a worker can build now. */
function buildable({ player, world }: Thought, worker: Entity): string[] {
	return (BUILD.configOf(world, worker) ?? []).filter(
		(id) => availabilityOf(world, player.id, id).state === "ready",
	);
}

/** Builds a house before the room runs out. True while it saves for one. */
function house(thought: Thought): boolean {
	let { own, player, workers, world } = thought;
	let { house: type } = world.pack.data.computer;
	let { room, used } = populationOf(world, player.id);
	let margin = 3 + Math.floor(room / 10);
	if (room - used > margin || room >= world.pack.data.rules.population) return false;
	if (own.some((entity) => entity.type === type && !isStanding(entity))) return false;
	return !raise(thought, type, pick(thought, workers, 1), thought.base, 4);
}

/** Sends somebody to every site nobody works on. True when it had to. */
function finishSites(thought: Thought): boolean {
	let { own, workers } = thought;
	let left = own.find((site) => {
		return !isStanding(site) && !own.some(({ order }) => order?.target === site.id);
	});
	if (left === undefined || workers.length === 0) return false;
	give(thought, {
		kind: "target",
		units: pick(thought, workers, 1).map(({ id }) => id),
		target: left.id,
	});
	return true;
}

/** The workers closest to the base that build nothing, the idle ones first. */
function pick({ base }: Thought, workers: Entity[], amount: number): Entity[] {
	return workers
		.filter(({ order }) => order?.kind !== "build")
		.toSorted((one, two) => {
			let idle = Number(two.order === null) - Number(one.order === null);
			return idle || gapTo(one, base) - gapTo(two, base);
		})
		.slice(0, amount);
}

/** Orders a building near a place, with room around it. False when it cannot pay for it or place it. */
function raise(
	thought: Thought,
	type: string,
	builders: Entity[],
	near: { x: number; y: number },
	margin: number,
): boolean {
	let { mind, player, world } = thought;
	let builder = builders[0];
	if (builder === undefined || availabilityOf(world, player.id, type).state !== "ready")
		return false;
	let missing = world.lacking(player, player.types.get(type)!.cost);
	if (missing !== null) {
		mind.short = missing;
		return false;
	}
	let place = findPlace(thought, type, builder, near, margin);
	if (place === null) return false;
	give(thought, { kind: "build", units: builders.map(({ id }) => id), type, ...place });
	return true;
}

/** The nearest square for a building that leaves a way around it. */
function findPlace(
	{ player, world }: Thought,
	type: string,
	builder: Entity,
	near: { x: number; y: number },
	margin: number,
): { left: number; top: number } | null {
	let { isWalkable, shore } = configFor(world, player.id, type)!;
	let needsPower = (
		player.types.get(type)!.capabilities[POWER.id] as { isNeeded: boolean } | undefined
	)?.isNeeded;
	let from = { x: tileOf(near.x), y: tileOf(near.y) };
	for (let ring = margin; ring < 18; ring++) {
		for (let [x, y] of ringOf(from.x, from.y, ring)) {
			let spot = spotAround(world, player.id, type, { x, y });
			if (!canPlace(world, player.id, type, spot)) continue;
			let square = tilesFor(world, player.id, type, spot);
			if (!isWalkable && !isRoomy(world, square)) continue;
			if (shore !== null && !isBySea(world, square, shore)) continue;
			if (needsPower && !isPowerAt(world, player.id, middleOfTiles(square))) continue;
			if (canGetTo(world, builder, square)) return spot;
		}
	}
	return null;
}

/** Whether a square stands on water large enough for ships to be of use. */
function isBySea(world: World, square: Footprint, layer: string): boolean {
	let { grid } = world;
	return grid.tilesOf(square).some((tile) => {
		let [x, y] = [tile % grid.width, Math.floor(tile / grid.width)];
		return grid.sizeAt({ layer, side: 0 }, x, y) >= SEA;
	});
}

/** Whether the tiles around a square are free, so a base never closes itself in. */
function isRoomy(world: World, square: Footprint): boolean {
	let { grid } = world;
	for (let y = square.top - 1; y <= square.top + square.height; y++) {
		for (let x = square.left - 1; x <= square.left + square.width; x++) {
			if (!grid.has(x, y) || grid.occupant[y * grid.width + x] !== 0) return false;
		}
	}
	return true;
}

/** Works on the first step of the plan that is not done, and on the army once all are. */
function advance(thought: Thought): void {
	let { player, world } = thought;
	let { plan, plans } = world.pack.data.computer;
	for (let step of plans[player.faction] ?? plan) {
		if (step.army !== undefined) {
			if (soldiersOf(thought).length >= step.army) continue;
			return recruit(thought);
		}
		let id = world.currentOf(player.id, step.make ?? step.research!);
		if (!world.pack.allows(player.faction, id)) continue;
		if (step.research !== undefined) {
			if (isTaken(world, player.id, id)) continue;
			/** One nobody can research yet waits, and the plan goes on. */
			if (!produce(thought, id)) continue;
			return;
		}
		if (count(thought, id) >= (step.count ?? 1)) continue;
		if (player.types.get(id)!.capabilities[STRUCTURE.id] === undefined) {
			if (!produce(thought, id)) continue;
			return;
		}
		if (availabilityOf(world, player.id, id).state !== "ready") continue;
		let { mind } = thought;
		mind.short = null;
		let isRaised = raise(thought, id, pick(thought, thought.workers, 3), thought.base, 4);
		/** A map may have no place for it, like a dock without a shore, and the plan goes on. */
		if (isRaised || mind.short !== null) return;
	}
	recruit(thought);
}

/** Orders something in a building with nothing else to do. False when no building can make it now. */
function produce(thought: Thought, id: string): boolean {
	let { mind, own, player, world } = thought;
	if (availabilityOf(world, player.id, id).state !== "ready") return false;
	let makers = own.filter((entity) => {
		return isStanding(entity) && (PRODUCE.configOf(world, entity)?.includes(id) ?? false);
	});
	if (makers.length === 0) return false;
	let free = makers.find((maker) => PRODUCE.stateOf(maker)!.queue.length === 0);
	if (free === undefined) return true;
	let missing = world.lacking(player, costOf(world, player.id, id));
	if (missing === null) give(thought, { kind: "produce", building: free.id, id });
	else mind.short = missing;
	return true;
}

/** Makes the soldiers its army is shortest of, with what it has over an amount of each resource. */
function recruit(thought: Thought, spare = 0): void {
	let { player, world } = thought;
	let { army } = world.pack.data.computer;
	let shares = new Map(
		Object.entries(army).map(([id, share]) => [world.currentOf(player.id, id), share]),
	);
	let types = [...shares.keys()].filter((id) => {
		return (
			world.pack.allows(player.faction, id) &&
			availabilityOf(world, player.id, id).state === "ready"
		);
	});
	let wanted = types.toSorted(
		(one, two) => count(thought, one) / shares.get(one)! - count(thought, two) / shares.get(two)!,
	);
	for (let type of wanted) {
		let cost = costOf(world, player.id, type);
		let isSpare = Object.keys(cost).every((id) => (player.stock[id] ?? 0) >= spare);
		if (isSpare && world.lacking(player, cost) === null) produce(thought, type);
	}
}

/** Sells what is plenty when there is little money, and buys what lacks when there is plenty of it. */
function exchange(thought: Thought): void {
	let { mind, own, player, world } = thought;
	let market = own.find((entity) => EXCHANGE.configOf(world, entity) && isStanding(entity));
	if (market === undefined) return;
	let { goods, lot, money } = EXCHANGE.configOf(world, market)!;
	let trade = { kind: "exchange", building: market.id };
	let has = (id: string) => player.stock[id] ?? 0;
	let spare = goods.toSorted((one, two) => has(two) - has(one))[0]!;
	if (has(money) < lot * 2 && has(spare) >= PLENTY) {
		give(thought, { ...trade, resource: spare, isBuying: false });
	} else if (mind.short !== null && goods.includes(mind.short) && has(money) >= PLENTY) {
		give(thought, { ...trade, resource: mind.short, isBuying: true });
	}
}

/** Everybody of a side who goes to war. */
function soldiersOf({ own }: Thought): Entity[] {
	return own.filter((entity) => {
		return ATTACK.stateOf(entity) && MOVE.stateOf(entity) && GATHER.stateOf(entity) === undefined;
	});
}

/** Moves the army: home when something is attacked there, or out once it is large enough. */
function command(thought: Thought): void {
	let { mind, player, world } = thought;
	let soldiers = soldiersOf(thought);
	let isAlarmed = mind.alarm !== null && world.tick - mind.alarm.tick < ALARM;
	let free = soldiers.filter(({ order }) => order === null);
	if (isAlarmed) {
		let { x, y } = mind.alarm!;
		if (free.length > 0) give(thought, { kind: "march", units: free.map(({ id }) => id), x, y });
		return;
	}
	let { after, first, grow } = world.pack.data.computer.wave;
	let patience = PATIENCE[player.computer!];
	let size = (first + grow * mind.waves) * patience;
	let isFull = populationOf(world, player.id).used >= world.pack.data.rules.population - 2;
	let isTime = world.tick >= after * patience * TICKS;
	/** A soldier far from home with nothing to do goes on with its attack. */
	let abroad = free.filter((unit) => gapTo(unit, thought.base) > 22 * ONE);
	let isWave = isTime && (free.length >= size || (isFull && free.length > 5));
	let sent = isWave ? free : abroad;
	if (isWave) mind.waves += 1;
	let goal = sent[0] === undefined ? null : enemyNear(thought, sent[0]);
	if (goal === null) return;
	give(thought, { kind: "march", units: sent.map(({ id }) => id), x: goal.x, y: goal.y });
}

/** What to attack: a wonder about to win, the nearest building of an enemy, or anything else it has. */
function enemyNear({ player, world }: Thought, from: Entity): Entity | null {
	let enemies = [...world.entities.values()].filter((other) =>
		world.areEnemies(player.id, other.owner),
	);
	/** Walls are what is in the way, so they are nobody's goal. */
	let buildings = enemies.filter((other) => STRUCTURE.configOf(world, other)?.joins === null);
	let wonders = buildings.filter((other) => WONDER.stateOf(other) !== undefined);
	let options = [wonders, buildings, enemies].find((group) => group.length > 0) ?? [];
	return (
		options.toSorted((one, two) => {
			return gapTo(from, one) - gapTo(from, two);
		})[0] ?? null
	);
}
