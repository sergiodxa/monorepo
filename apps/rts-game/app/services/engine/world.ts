/**
 * The state of a match and what every extension does with it: finding, creating, hurting nobody by
 * itself, only keeping entities, players and the ground consistent with each other.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import type { Blow, Hooks } from "./extension";
import type { EntityType, Pack } from "./pack";
import type { AnyExtension, Entity, Happening, Order, PlayerState, Stock } from "./types";

import { Grid } from "./grid";
import { ONE, tileOf } from "./math";

/** The side of the squares entities are looked up by, in tiles. */
const CELL = 4;

/** A side while the match runs: its state, and its entity types with their improvements. */
export interface Player extends PlayerState {
	types: Map<string, EntityType>;
}

/** What a world starts from, new or restored. */
export interface WorldParts {
	pack: Pack;
	width: number;
	height: number;
	terrain: Uint8Array;
	players: PlayerState[];
	random: SeededRandom;
}

/** The world of one match. */
export class World {
	readonly pack: Pack;
	readonly grid: Grid;
	readonly entities = new Map<number, Entity>();
	/** Every side by its id; the first one is nature. */
	readonly players: Player[];
	readonly random: SeededRandom;
	/** What each extension keeps for the match, by its id. */
	shared: Record<string, unknown> = {};
	tick = 0;
	nextId = 1;
	#happenings: Happening[] = [];
	#cells = new Map<number, Entity[]>();

	constructor({ height, pack, players, random, terrain, width }: WorldParts) {
		this.pack = pack;
		this.random = random;
		let kinds = Object.values(pack.data.terrains);
		let layers = new Set(kinds.flatMap(({ open }) => open));
		let open = new Map(
			[...layers].map((layer) => [layer, kinds.map((kind) => kind.open.includes(layer))] as const),
		);
		this.grid = new Grid(width, height, terrain, open);
		this.players = players.map((player) => ({
			...player,
			types: pack.typesFor(player.id === 0 ? null : player.faction, player.technologies),
		}));
	}

	/** The extensions of the match, in the order their hooks run. */
	get extensions(): ReadonlyArray<AnyExtension> {
		return this.pack.extensions;
	}

	/** The type of an entity as its owner has it. */
	typeOf(entity: Entity): EntityType {
		return this.players[entity.owner]!.types.get(entity.type)!;
	}

	/** Whether two sides fight each other. Nature fights nobody. */
	areEnemies(one: number, other: number): boolean {
		return one !== other && one !== 0 && other !== 0;
	}

	/** Works out a side's types again, after a technology. */
	refreshTypes(player: Player): void {
		player.types = this.pack.typesFor(player.faction, player.technologies);
	}

	/** Puts a new entity on the map. `parts` changes what the state of some extensions starts with. */
	create(
		type: string,
		owner: number,
		x: number,
		y: number,
		parts: Record<string, object> = {},
	): Entity {
		let entity: Entity = {
			id: this.nextId,
			type,
			owner,
			x,
			y,
			born: this.tick,
			order: null,
			queue: [],
			parts: {},
		};
		this.nextId += 1;
		let { capabilities } = this.typeOf(entity);
		for (let { id, rules } of this.extensions) {
			if (!(id in capabilities)) continue;
			entity.parts[id] = { ...rules.state?.(capabilities[id]), ...parts[id] };
		}
		this.entities.set(entity.id, entity);
		this.tell("created", (hooks) => hooks.created?.(this, entity));
		return entity;
	}

	/** Takes an entity off the map. */
	remove(entity: Entity): void {
		if (!this.entities.has(entity.id)) return;
		this.tell("removed", (hooks) => hooks.removed?.(this, entity));
		this.entities.delete(entity.id);
	}

	/** Runs a hook of every extension that has it. */
	tell(name: keyof Hooks, run: (hooks: Partial<Hooks>) => void): void {
		for (let { rules } of this.extensions) if (rules.hooks?.[name] !== undefined) run(rules.hooks);
	}

	/** How much of a blow is left for health once every extension softened it. */
	soften(blow: Blow): number {
		return this.extensions.reduce(
			(amount, { rules }) => rules.hooks?.soften?.(this, { ...blow, amount }) ?? amount,
			blow.amount,
		);
	}

	/** Whether an entity can do anything now. */
	works(entity: Entity): boolean {
		return this.extensions.every(({ rules }) => rules.hooks?.works?.(this, entity) ?? true);
	}

	/** Whether an entity can walk or strike now; while it cannot, asking has it get ready. */
	isReady(entity: Entity, need: "move" | "strike"): boolean {
		return this.extensions.every(({ rules }) => rules.hooks?.ready?.(this, entity, need) ?? true);
	}

	/** What a type became for a side, after the improvements that turn it into another. */
	currentOf(player: number, type: string): string {
		return this.pack.currentOf(type, this.players[player]!.technologies);
	}

	/** Turns an entity into another type. It keeps its wounds, its orders and whatever both types have. */
	retype(entity: Entity, type: string): void {
		if (entity.type === type) return;
		entity.type = type;
		let { capabilities } = this.typeOf(entity);
		for (let { id, rules } of this.extensions) {
			if (!(id in capabilities)) delete entity.parts[id];
			else entity.parts[id] ??= { ...rules.state?.(capabilities[id]) };
		}
	}

	/** Gives an entity an order, after the ones it has when `isQueued`. */
	assign(entity: Entity, order: Order, isQueued = false): void {
		if (isQueued && entity.order !== null) {
			entity.queue.push(order);
			return;
		}
		entity.order = order;
		entity.queue = [];
	}

	/** Ends the order of an entity and starts its next one. */
	finish(entity: Entity): void {
		entity.order = entity.queue.shift() ?? null;
	}

	/** Gathers entities by where they are, for `near`. Runs before every phase that searches. */
	index(): void {
		this.#cells.clear();
		for (let entity of this.entities.values()) {
			let key = this.#cellAt(entity.x, entity.y);
			let cell = this.#cells.get(key);
			if (cell === undefined) this.#cells.set(key, [entity]);
			else cell.push(entity);
		}
	}

	/** The entities whose middle is within a distance of a place, always in the same order. */
	near(x: number, y: number, radius: number): Entity[] {
		let found: Entity[] = [];
		let reach = radius + ONE;
		let side = CELL * ONE;
		let [left, right] = [Math.floor((x - reach) / side), Math.floor((x + reach) / side)];
		let [top, bottom] = [Math.floor((y - reach) / side), Math.floor((y + reach) / side)];
		for (let row = top; row <= bottom; row++) {
			for (let column = left; column <= right; column++) {
				for (let entity of this.#cells.get(row * 1000 + column) ?? []) {
					let isIn = (entity.x - x) ** 2 + (entity.y - y) ** 2 <= radius * radius;
					if (isIn && this.entities.has(entity.id)) found.push(entity);
				}
			}
		}
		return found;
	}

	/** What a player is missing to pay, or null when they can. */
	lacking(player: Player, cost: Stock): string | null {
		let missing = Object.entries(cost).find(([id, amount]) => (player.stock[id] ?? 0) < amount);
		return missing?.[0] ?? null;
	}

	/** Takes a cost from a player, or gives it back with `sign` at 1. */
	pay(player: Player, cost: Stock, sign: 1 | -1 = -1): void {
		for (let [id, amount] of Object.entries(cost)) {
			player.stock[id] = (player.stock[id] ?? 0) + sign * Math.round(amount);
		}
	}

	/** Notes something for the screen. */
	note(happening: Happening): void {
		this.#happenings.push(happening);
	}

	/** Notes something about an entity for the screen. */
	noteAt(kind: Happening["kind"], entity: Entity, detail?: string): void {
		let { owner, type, x, y } = entity;
		this.note({ kind, player: owner, x, y, subject: type, detail });
	}

	/** Tells a player why something was not done. */
	refuse(player: number, reason: string, detail?: string): void {
		this.note({ kind: "refused", player, x: 0, y: 0, subject: reason, detail });
	}

	/** Hands over what happened since the last time. */
	takeHappenings(): Happening[] {
		let taken = this.#happenings;
		this.#happenings = [];
		return taken;
	}

	#cellAt(x: number, y: number): number {
		return Math.floor(tileOf(y) / CELL) * 1000 + Math.floor(tileOf(x) / CELL);
	}
}
