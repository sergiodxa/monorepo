/**
 * An inspector of long games: it looks at the world after every step and fails at the first thing that the
 * rules should never leave, from éter that is not whole to somebody stuck, piled up or lost between floors.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point, World } from "~/app/services/game/types";

import { floorAt, STEPS_PER_SECOND } from "~/app/services/game/types";

/** Seconds a figure may spend in one place without fighting or working before it counts as stuck. */
const STUCK = 30;

/** Seconds the longest visit may last with one floor, and more for each one below. */
const LONGEST = 170;
const LONGER = 90;

/** Whether somebody went from one side of some stairs to the other. */
function isClimb(world: World, from: Point, to: Point): boolean {
	let isAt = (place: Point | undefined, point: Point) =>
		place !== undefined && place.x === Math.floor(point.x) && place.y === Math.floor(point.y);
	return world.floors.some((floor, index) => {
		let down = floor.exit;
		let up = world.floors[index + 1]?.arrival;
		return (isAt(down, from) && isAt(up, to)) || (isAt(up, from) && isAt(down, to));
	});
}

/** Checks a world after a step, and remembers where everybody was to notice who stopped for too long. */
export function createInspector(): (world: World) => void {
	let since = new Map<string, { x: number; y: number; step: number }>();
	let entered = new Map<string, number>();
	let together = new Map<string, { step: number; steps: number }>();
	let places = new Map<string, { x: number; y: number; step: number }>();
	return (world) => {
		let faults: string[] = [];
		if (world.ether < 0 || world.ether > world.capacity || !Number.isInteger(world.ether)) {
			faults.push(`éter is ${world.ether}`);
		}
		let figures = [...world.monsters, ...world.adventurers];
		for (let one of [...figures, ...world.belongings, ...world.animas]) {
			let tile = world.tiles[Math.floor(one.y) * world.width + Math.floor(one.x)];
			let isSolid = tile?.piece?.id === "chest" || tile?.piece?.id === "nest";
			if (tile?.ground !== "floor" || isSolid) faults.push(`${one.id} is at ${one.x}, ${one.y}`);
		}
		let working = new Set(
			world.adventurers.filter((one) => one.pose === "work").map((one) => one.group),
		);
		for (let one of figures) {
			let next = (one as { toX?: number; toY?: number }).toY ?? one.y;
			let floor = world.floors[floorAt(world, one)];
			if (!floor || Math.floor(one.y) >= floor.top + floor.size)
				faults.push(`${one.id} is between floors`);
			if (floorAt(world, { x: 0, y: next }) !== floorAt(world, one))
				faults.push(`${one.id} walks through the rock`);
			let last = places.get(one.id);
			if (
				last &&
				Math.hypot(last.x - one.x, last.y - one.y) > 0.5 &&
				!isClimb(world, last, one) &&
				last.step === world.step - 1
			)
				faults.push(`${one.id} jumped from ${last.x}, ${last.y}`);
			places.set(one.id, { x: one.x, y: one.y, step: world.step });
			if (one.health <= 0 || one.health > one.maxHealth)
				faults.push(`${one.id} has ${one.health} health`);
			let before = since.get(one.id);
			if (before && Math.hypot(before.x - one.x, before.y - one.y) > 1) before = undefined;
			let isBusy = "species" in one || working.has(one.group) || one.intent === "fight";
			if (!before || isBusy) since.set(one.id, { x: one.x, y: one.y, step: world.step });
			else if (world.step - before.step > STUCK * STEPS_PER_SECOND)
				faults.push(`${one.id} is stuck`);
		}
		for (let [index, one] of figures.entries()) {
			for (let other of figures.slice(index + 1)) {
				if (Math.hypot(one.x - other.x, one.y - other.y) >= 0.2) continue;
				if (one.pose === "walk" || other.pose === "walk") continue;
				let pair = `${one.id} ${other.id}`;
				let last = together.get(pair);
				let steps = last?.step === world.step - 1 ? last.steps + 1 : 1;
				together.set(pair, { step: world.step, steps });
				if (steps > 2 * STEPS_PER_SECOND) faults.push(`${pair} stand on each other`);
			}
		}
		for (let [index, { piece }] of world.tiles.entries()) {
			if (!piece?.brood) continue;
			let { living, most, next } = piece.brood;
			let raised = world.monsters.filter(
				({ nest }) => nest && nest.y * world.width + nest.x === index,
			).length;
			if (raised > living || (next === null) !== living >= most)
				faults.push(`nest ${index} is wrong`);
		}
		for (let { arrival, exit } of world.floors) {
			for (let place of [arrival, exit]) {
				let tile = world.tiles[place.y * world.width + place.x];
				if (tile?.ground !== "floor" || tile.piece)
					faults.push(`${place.x}, ${place.y} is covered`);
			}
		}
		for (let group of world.groups) {
			let start = entered.get(group.id) ?? world.step;
			entered.set(group.id, start);
			if (world.step - start > (LONGEST + LONGER * (world.floors.length - 1)) * STEPS_PER_SECOND)
				faults.push(`${group.id} never leaves`);
			if (group.members.some((id) => !world.adventurers.some((one) => one.id === id))) {
				faults.push(`${group.id} counts somebody who is not inside`);
			}
		}
		if (faults.length > 0) throw new Error(`At step ${world.step}: ${faults.join("; ")}`);
	};
}
