/**
 * A match: a world that advances one tick at a time and changes only through commands. The same pack,
 * seed and commands always give the same match, which `hash` lets two players compare.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RandomState } from "@sdxc/random";

import { createRandom, restoreRandom } from "@sdxc/random";
import * as s from "remix/data-schema";

import type { Pack, PackData } from "./pack";
import type { Command, Entity, PlayerSetup, PlayerState } from "./types";

import { place, spotAround } from "./extensions/build";
import { STRUCTURE } from "./extensions/structure";
import { ringOf } from "./grid";
import { basesFor, layGround, plant } from "./map";
import { middleOf } from "./math";
import { PHASES } from "./types";
import { World } from "./world";

/** What a new match needs. */
export interface MatchOptions {
	seed: string;
	/** The side of the map in tiles. */
	size: number;
	players: PlayerSetup[];
	/** The map and the way to play, by their ids in the pack; the plain ones when missing. */
	map?: string;
	mode?: string;
}

/** A whole match as plain data. */
export interface Snapshot {
	pack: string;
	tick: number;
	nextId: number;
	size: number;
	terrain: Uint8Array;
	players: PlayerState[];
	entities: Entity[];
	shared: Record<string, unknown>;
	random: RandomState;
}

/** How many grounds are tried before a base cut off from the others is accepted. */
const TRIES = 12;

/** A match being played. */
export class Match {
	#commands: Array<{ player: number; command: Command }> = [];

	private constructor(readonly world: World) {}

	/** Starts a match. */
	static create(
		pack: Pack,
		{ map: mapId = "", mode = "", players, seed, size }: MatchOptions,
	): Match {
		let map = pack.mapOf(mapId);
		let start = [...pack.data.start, ...(pack.data.modes[mode]?.start ?? [])];
		let random = createRandom(seed);
		let bases = basesFor(size, players.length);
		let world: World | null = null;
		for (let attempt = 0; attempt < TRIES; attempt++) {
			let stream = random.derive(`map-${attempt}`);
			world = new World({
				pack,
				width: size,
				height: size,
				terrain: layGround(pack.data.terrains, map, size, bases, stream),
				players: sidesOf(pack, players),
				random: random.derive("match"),
			});
			for (let extension of world.extensions) {
				world.shared[extension.id] = extension.rules.shared?.(world) ?? null;
			}
			plant(world, map, bases, stream);
			if (isConnected(world, bases)) break;
		}
		for (let [index, base] of bases.entries()) settle(world!, index + 1, base, start);
		let match = new Match(world!);
		match.#run("think");
		return match;
	}

	/** Goes on with a match from its data. */
	static restore(pack: Pack, snapshot: Snapshot): Match {
		let { entities, nextId, players, random, shared, size, terrain, tick } =
			structuredClone(snapshot);
		let world = new World({
			pack,
			width: size,
			height: size,
			terrain,
			players,
			random: restoreRandom(random),
		});
		world.shared = shared;
		world.tick = tick;
		world.nextId = nextId;
		for (let entity of entities) {
			world.entities.set(entity.id, entity);
			STRUCTURE.rules.hooks?.created?.(world, entity);
		}
		return new Match(world);
	}

	/** Has a command run at the start of the next tick. Anything malformed or unknown is left out. */
	give(player: number, command: Command): void {
		this.#commands.push({ player, command });
	}

	/** Advances one tick. */
	step(): void {
		let commands = this.#commands;
		this.#commands = [];
		this.world.tick += 1;
		this.world.index();
		for (let { command, player } of commands) this.#follow(player, command);
		for (let phase of PHASES) this.#run(phase);
	}

	/** The match as data another copy can go on from. */
	snapshot(): Snapshot {
		let { entities, grid, nextId, pack, players, random, shared, tick } = this.world;
		return structuredClone({
			pack: pack.data.id,
			tick,
			nextId,
			size: grid.width,
			terrain: grid.terrain,
			players: players.map(({ computer, faction, id, isDefeated, stock, technologies }) => {
				return { computer, faction, id, isDefeated, stock, technologies };
			}),
			entities: [...entities.values()],
			shared,
			random: random.state(),
		});
	}

	/** A number two copies of a match share as long as nothing sets them apart. */
	hash(): number {
		return digest(this.snapshot(), 0x811c9dc5);
	}

	#follow(player: number, command: Command): void {
		for (let { rules } of this.world.extensions) {
			let rule = rules.commands?.[command.kind];
			if (rule === undefined) continue;
			let checked = s.parseSafe(rule.schema, command);
			if (checked.success) rule.run(this.world, player, checked.value);
		}
	}

	#run(phase: (typeof PHASES)[number]): void {
		let { world } = this;
		for (let { rules } of world.extensions) {
			for (let system of rules.systems ?? []) {
				if (system.phase !== phase || world.tick % (system.every ?? 1) !== 0) continue;
				system.run(world);
			}
		}
	}
}

/** The sides of a new match, nature first. */
function sidesOf(pack: Pack, players: ReadonlyArray<PlayerSetup>): PlayerState[] {
	let start = Object.fromEntries(
		Object.entries(pack.data.resources).map(([id, resource]) => [id, resource.start]),
	);
	let nature = { faction: "", computer: null } satisfies PlayerSetup;
	return [nature, ...players].map((setup, id) => ({
		...setup,
		id,
		stock: { ...start },
		technologies: [],
		isDefeated: false,
	}));
}

/** Somebody on foot of no side. */
const ON_FOOT = { layer: "ground", side: 0 } as const;

/** Whether somebody on foot can go from any base to any other. */
function isConnected(world: World, bases: ReadonlyArray<{ x: number; y: number }>): boolean {
	let regions = bases.map(({ x, y }) => world.grid.regionAt(ON_FOOT, x, y));
	return regions.every((region) => region !== 0 && region === regions[0]);
}

/** Puts what a side starts with around its base: buildings in the middle, units around them. */
function settle(
	world: World,
	player: number,
	base: { x: number; y: number },
	given: PackData["start"],
): void {
	let types = world.players[player]!.types;
	let start = given.toSorted((one, two) => {
		let rank = (id: string) => Number(STRUCTURE.id in types.get(id)!.capabilities);
		return rank(two.type) - rank(one.type);
	});
	for (let { count, type } of start) {
		if (STRUCTURE.id in types.get(type)!.capabilities) {
			place(world, player, type, spotAround(world, player, type, base));
			continue;
		}
		let spots = [...ringOf(base.x, base.y, 4), ...ringOf(base.x, base.y, 5)].filter(([x, y]) => {
			return world.grid.isOpen(ON_FOOT, x, y);
		});
		/** Towards the lower corner, which the camera shows best, and spaced out. */
		let sorted = spots.toSorted((one, two) => two[0] + two[1] - one[0] - one[1]);
		for (let index = 0; index < count; index++) {
			let taken = [...world.entities.values()].filter((entity) => entity.owner === player).length;
			let [x, y] = sorted[(taken * 2) % sorted.length]!;
			world.create(type, player, middleOf(x), middleOf(y));
		}
	}
}

/** Folds plain data into a number, the keys of a record in alphabetical order. */
function digest(value: unknown, seed: number): number {
	if (typeof value === "number") return mix(mix(seed, value | 0), Math.floor(value / 0x100000000));
	if (typeof value === "string") {
		let hash = seed;
		for (let index = 0; index < value.length; index++) hash = mix(hash, value.charCodeAt(index));
		return hash;
	}
	if (value instanceof Uint8Array || Array.isArray(value)) {
		let hash = mix(seed, value.length);
		for (let item of value) hash = digest(item, hash);
		return hash;
	}
	if (typeof value !== "object" || value === null) return mix(seed, value ? 3 : 5);
	let hash = seed;
	for (let key of Object.keys(value).toSorted()) {
		hash = digest((value as Record<string, unknown>)[key], digest(key, hash));
	}
	return hash;
}

/** One round of the FNV hash. */
function mix(hash: number, value: number): number {
	return Math.imul(hash ^ value, 0x01000193) >>> 0;
}
