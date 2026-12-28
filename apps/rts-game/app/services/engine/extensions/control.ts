/**
 * The commands every unit takes, whatever it is: go there, fight on the way, deal with that, stop. What
 * dealing with something means is for the extensions of the unit to say.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "remix/data-schema";

import type { Entity } from "../types";
import type { World } from "../world";

import { command, Extension } from "../extension";
import { ONE } from "../math";

import { ATTACK } from "./attack";
import { MOVE, reachable } from "./move";
import { orderFor } from "./produce";

/** The space between two units of a group that arrives together. */
const SPACING = Math.round(ONE * 0.72);

const UNITS = s.array(s.number());

const PLACE = {
	units: UNITS,
	x: s.number(),
	y: s.number(),
	isQueued: s.defaulted(s.boolean(), false),
};

export const CONTROL = new Extension({
	id: "control",
	commands: {
		move: command({
			schema: s.object({ kind: s.literal("move"), ...PLACE }),
			run: (world, player, input) => sendGroup(world, player, input, "move"),
		}),
		march: command({
			schema: s.object({ kind: s.literal("march"), ...PLACE }),
			run: (world, player, input) => sendGroup(world, player, input, "march"),
		}),
		target: command({
			schema: s.object({
				kind: s.literal("target"),
				units: UNITS,
				target: s.number(),
				isQueued: s.defaulted(s.boolean(), false),
			}),
			run(world, player, { isQueued, target: id, units }) {
				let target = world.entities.get(id);
				if (target === undefined) return;
				for (let unit of ownUnits(world, player, units)) {
					let aim = { x: target.x, y: target.y, target };
					world.assign(unit, orderFor(world, unit, aim), isQueued);
				}
			},
		}),
		stop: command({
			schema: s.object({ kind: s.literal("stop"), units: UNITS }),
			run(world, player, { units }) {
				for (let unit of ownUnits(world, player, units)) {
					unit.order = null;
					unit.queue = [];
				}
			},
		}),
		/** Takes down something of one's own. */
		remove: command({
			schema: s.object({ kind: s.literal("remove"), units: UNITS }),
			run(world, player, { units }) {
				for (let id of units) {
					let entity = world.entities.get(id);
					if (entity === undefined || entity.owner !== player) continue;
					world.noteAt("died", entity, "0");
					world.remove(entity);
				}
			},
		}),
	},
});

/** The units of a list that a side owns and can move, in the order they were made. */
function ownUnits(world: World, player: number, ids: ReadonlyArray<number>): Entity[] {
	return [...new Set(ids)]
		.toSorted((one, other) => one - other)
		.map((id) => world.entities.get(id))
		.filter((unit) => unit !== undefined)
		.filter((unit) => unit.owner === player && MOVE.stateOf(unit) !== undefined);
}

/** What a group is told about a place. */
interface GroupMove {
	units: number[];
	x: number;
	y: number;
	isQueued: boolean;
}

/** Sends a group to a place, each to a spot of its own in a square around it. */
function sendGroup(
	world: World,
	player: number,
	{ isQueued, units, x, y }: GroupMove,
	kind: "march" | "move",
): void {
	let group = ownUnits(world, player, units);
	let columns = Math.ceil(Math.sqrt(group.length));
	let rows = Math.ceil(group.length / Math.max(1, columns));
	for (let [index, unit] of group.entries()) {
		let column = index % columns;
		let row = Math.floor(index / columns);
		let spot = {
			x: Math.round(x + (column - (columns - 1) / 2) * SPACING),
			y: Math.round(y + (row - (rows - 1) / 2) * SPACING),
		};
		let middle = reachable(world, unit, { x, y });
		let place = group.length === 1 ? middle : reachable(world, unit, spot);
		let isFighter = ATTACK.stateOf(unit) !== undefined;
		world.assign(
			unit,
			{
				kind: isFighter ? kind : "move",
				target: 0,
				...place,
				groupX: middle.x,
				groupY: middle.y,
				wantedX: group.length === 1 ? x : spot.x,
				wantedY: group.length === 1 ? y : spot.y,
			},
			isQueued,
		);
	}
}
