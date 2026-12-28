/**
 * What stands on tiles: buildings, walls, trees and mines. It takes its ground while it exists, a gate
 * lets its own side by, and a building does nothing until its work is done.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "remix/data-schema";

import type { Footprint } from "../grid";
import type { Entity } from "../types";
import type { World } from "../world";

import { Extension } from "../extension";
import { CLOSED } from "../grid";
import { ONE, tileOf } from "../math";

import { DEPLOY } from "./deploy";

/** The ways a piece joins the next one, in the order of the bits of the number after its look. */
const WAYS = [
	[1, 0],
	[0, 1],
	[-1, 0],
	[0, -1],
] as const;

/** How near one of its own opens a gate, in units. */
const GATE_REACH = 2 * ONE;

/** How much of its work is done, in ticks of one builder, and which way it stands. */
export interface StructureState {
	work: number;
	need: number;
	/** Whether its long side goes along y. */
	isTurned: boolean;
}

/** The ground a type takes and how it treats who walks. */
export interface StructureConfig {
	/** Its sides in tiles before any turn. */
	width: number;
	height: number;
	isWalkable: boolean;
	isGate: boolean;
	joins: string | null;
	replaces: string[];
	shore: string | null;
}

export const STRUCTURE = new Extension({
	id: "structure",
	schema: s.object(
		{
			/** Its side in tiles. */
			size: s.number(),
			/** Its other side when it is no square; the player chooses which way it stands. */
			depth: s.optional(s.number()),
			/** Whether units walk over it, like a field. */
			isWalkable: s.defaulted(s.boolean(), false),
			/** Whether its middle tile lets its own side by. */
			isGate: s.defaulted(s.boolean(), false),
			/** Pieces of a side with the same word here join each other. One tile of it is laid in lines. */
			joins: s.optional(s.string()),
			/** What it may be built over, one's own. */
			replaces: s.defaulted(s.array(s.string()), (): string[] => []),
			/** A layer whose tiles hold part of it; it needs some of them and some dry ground. */
			shore: s.optional(s.string()),
		},
		{ unknownKeys: "error" },
	),
	names: ({ replaces }) => replaces,
	looks: looksOf,
	compile,
	state: (): StructureState => ({ work: 0, need: 0, isTurned: false }),
	hooks: {
		created(world, entity) {
			mark(world, entity, entity.id);
		},
		removed(world, entity) {
			mark(world, entity, 0);
		},
		works: (_, entity) => isStanding(entity),
	},
});

function compile(raw: {
	size: number;
	depth?: number | undefined;
	isWalkable: boolean;
	isGate: boolean;
	joins?: string | undefined;
	replaces: string[];
	shore?: string | undefined;
}): StructureConfig {
	let { depth, isGate, isWalkable, joins, replaces, shore, size } = raw;
	return {
		width: size,
		height: depth ?? size,
		isWalkable,
		isGate,
		joins: joins ?? null,
		replaces,
		shore: shore ?? null,
	};
}

/** Takes or frees the ground of a structure. */
function mark(world: World, entity: Entity, id: number): void {
	let config = STRUCTURE.configOf(world, entity);
	if (config === undefined) return;
	let { grid } = world;
	let footprint = footprintOf(world, entity)!;
	grid.mark(id, footprint, id === 0 || config.isWalkable ? 0 : CLOSED);
	if (id === 0 || !config.isGate) return;
	let middle = { left: tileOf(entity.x), top: tileOf(entity.y), width: 1, height: 1 };
	grid.mark(id, middle, entity.owner);
}

/** Whether an entity is finished. What is no structure always is. */
export function isStanding(entity: Entity): boolean {
	let state = STRUCTURE.stateOf(entity);
	return state === undefined || state.work >= state.need;
}

/** Whether a type is no square, so the player may turn it. */
export function canTurn({ height, width }: StructureConfig): boolean {
	return width !== height;
}

/** Whether a type is laid in lines: the pieces of one tile that join each other. */
export function isLaid({ height, isGate, joins, width }: StructureConfig): boolean {
	return joins !== null && !isGate && width === 1 && height === 1;
}

/** The ground a structure takes, or null for what stands on no tile. */
export function footprintOf(world: World, entity: Entity): Footprint | null {
	let config = STRUCTURE.configOf(world, entity);
	if (config === undefined) return null;
	let { height, width, x, y } = areaOf(world, entity);
	return {
		left: tileOf(x - (width * ONE) / 2),
		top: tileOf(y - (height * ONE) / 2),
		width,
		height,
	};
}

/** The middle of an entity and the tiles it covers each way, 0 for what stands on no tile. */
export function areaOf(world: World, entity: Entity) {
	let { height, width } = STRUCTURE.configOf(world, entity) ?? { width: 0, height: 0 };
	let isTurned = STRUCTURE.stateOf(entity)?.isTurned ?? false;
	let [across, down] = isTurned ? [height, width] : [width, height];
	return { x: entity.x, y: entity.y, width: across, height: down };
}

/** What to walk up to: all of what stops who walks, or the middle of what is walked over. */
export function solidAreaOf(world: World, entity: Entity) {
	let isSolid = STRUCTURE.configOf(world, entity)?.isWalkable === false;
	return isSolid ? areaOf(world, entity) : { x: entity.x, y: entity.y };
}

/** The tiles of a structure, or the one under anything else. */
export function tilesUnder(world: World, entity: Entity): Footprint {
	return (
		footprintOf(world, entity) ?? {
			left: tileOf(entity.x),
			top: tileOf(entity.y),
			width: 1,
			height: 1,
		}
	);
}

/** The middle of a rectangle of tiles. */
export function middleOfTiles({ height, left, top, width }: Footprint): { x: number; y: number } {
	return { x: left * ONE + (width * ONE) / 2, y: top * ONE + (height * ONE) / 2 };
}

/** Every look a type may take, from the one its pack gives it. */
function looksOf(config: StructureConfig, look: string): string[] {
	if (isLaid(config)) {
		return [look, ...Array.from({ length: 15 }, (_, index) => `${look}-${index + 1}`)];
	}
	let sides = canTurn(config) ? [`${look}-x`, `${look}-y`] : [look];
	return config.isGate ? sides.flatMap((side) => [side, `${side}-open`]) : sides;
}

/** The look of a type before it stands anywhere. */
export function lookAlone(config: StructureConfig | undefined, look: string, isTurned = false) {
	if (config === undefined || !canTurn(config)) return look;
	return `${look}-${isTurned ? "y" : "x"}`;
}

/** The look an entity has now: a machine by whether it is set up, a wall by its neighbours, a gate by its way and who is near. */
export function lookOf(world: World, entity: Entity): string {
	let { look } = world.typeOf(entity);
	if (DEPLOY.stateOf(entity)?.isPacked === true) return `${look}-packed`;
	let config = STRUCTURE.configOf(world, entity);
	if (config === undefined) return look;
	if (isLaid(config)) {
		let ways = joinsAt(world, entity.owner, config.joins!, tileOf(entity.x), tileOf(entity.y));
		return ways === 0 ? look : `${look}-${ways}`;
	}
	let side = lookAlone(config, look, STRUCTURE.stateOf(entity)!.isTurned);
	return config.isGate && isAjar(world, entity) ? `${side}-open` : side;
}

/**
 * The ways a piece on a tile would join others of its side, 1, 2, 4 and 8 for each of `WAYS`. `extra`
 * holds tiles that count as having a piece.
 */
export function joinsAt(
	world: World,
	owner: number,
	joins: string,
	x: number,
	y: number,
	extra: ReadonlySet<number> = new Set(),
): number {
	let { entities, grid } = world;
	let ways = 0;
	for (let [bit, [dx, dy]] of WAYS.entries()) {
		if (!grid.has(x + dx, y + dy)) continue;
		let tile = (y + dy) * grid.width + x + dx;
		let other = entities.get(grid.occupant[tile]!);
		let isPiece =
			other !== undefined &&
			other.owner === owner &&
			STRUCTURE.configOf(world, other)?.joins === joins;
		if (isPiece || extra.has(tile)) ways |= 1 << bit;
	}
	return ways;
}

/** Whether one of its own is close enough to a gate to have it open. */
function isAjar(world: World, gate: Entity): boolean {
	if (!isStanding(gate)) return false;
	return world.near(gate.x, gate.y, GATE_REACH).some((other) => {
		return other.owner === gate.owner && STRUCTURE.stateOf(other) === undefined;
	});
}
