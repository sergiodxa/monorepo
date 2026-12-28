/**
 * The dungeon seen one floor at a time. A floor is shown as a world of its own whose first row is zero, so
 * whatever draws, lights or measures it finds nothing of the others.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Floor, Point, World } from "~/app/services/game/types";

import { floorAt } from "~/app/services/game/types";

/** One floor as a world. Its places are measured from its own first row; `sync` brings it up to date. */
export class FloorWorld implements World {
	tiles: World["tiles"] = [];
	monsters: World["monsters"] = [];
	adventurers: World["adventurers"] = [];
	animas: World["animas"] = [];
	belongings: World["belongings"] = [];
	/** Where people come in, which is the entrance of the dungeon only on the first floor. */
	entrance: Point = { x: 0, y: 0 };
	/** Where people go on, which is the core only on the last floor. */
	core: Point = { x: 0, y: 0 };

	/** The floor at this place of `world.floors`. */
	constructor(
		readonly whole: World,
		readonly index: number,
	) {
		this.sync();
	}

	get #floor(): Floor {
		return this.whole.floors[this.index]!;
	}

	/** The row of the whole dungeon this floor begins at. */
	get top(): number {
		return this.#floor.top;
	}

	get width(): number {
		return this.whole.width;
	}

	get height(): number {
		return this.#floor.size;
	}

	/** People come into the dungeon here. */
	get isFirst(): boolean {
		return this.index === 0;
	}

	/** The core is here. */
	get isLast(): boolean {
		return this.index === this.whole.floors.length - 1;
	}

	get step(): number {
		return this.whole.step;
	}

	get ether(): number {
		return this.whole.ether;
	}

	get capacity(): number {
		return this.whole.capacity;
	}

	get open(): boolean {
		return this.whole.open;
	}

	get floors(): readonly Floor[] {
		return this.whole.floors;
	}

	get groups(): World["groups"] {
		return this.whole.groups;
	}

	get tally(): World["tally"] {
		return this.whole.tally;
	}

	/** Takes everything on this floor as it is now. */
	sync(): void {
		let { height, top, whole, width } = this;
		this.entrance = this.toLocal(this.#floor.arrival);
		this.core = this.toLocal(this.#floor.exit);
		this.tiles = whole.tiles.slice(top * width, (top + height) * width);
		this.monsters = this.#here(whole.monsters);
		this.adventurers = this.#here(whole.adventurers);
		this.animas = this.#here(whole.animas);
		this.belongings = this.#here(whole.belongings);
	}

	/** Whether a place of the whole dungeon is on this floor. */
	has({ y }: Point): boolean {
		return y >= this.top && y < this.top + this.height;
	}

	/** Something of the whole dungeon, placed from the first row of this floor. */
	toLocal<Thing extends Point>(thing: Thing): Thing {
		return { ...thing, y: thing.y - this.top };
	}

	/** Something of this floor, placed in the whole dungeon. */
	toWhole<Thing extends Point>(thing: Thing): Thing {
		return { ...thing, y: thing.y + this.top };
	}

	#here<Thing extends Point>(things: readonly Thing[]): Thing[] {
		return things.filter((thing) => this.has(thing)).map((thing) => this.toLocal(thing));
	}
}

/** What goes on in a floor, for whoever is looking at another. */
export interface FloorNews {
	hasAdventurers: boolean;
	/** There is a fight, or somebody is draining the core. */
	isInDanger: boolean;
}

/** What goes on in each floor, the top one first. */
export function newsOf(world: World): FloorNews[] {
	let news = world.floors.map((): FloorNews => ({ hasAdventurers: false, isInDanger: false }));
	for (let one of world.adventurers) {
		let floor = news[floorAt(world, one)]!;
		floor.hasAdventurers = true;
		if (one.intent === "fight" || one.intent === "drain") floor.isInDanger = true;
	}
	for (let one of world.monsters) {
		if (one.intent === "fight") news[floorAt(world, one)]!.isInDanger = true;
	}
	return news;
}

/** The floor with the most of these people, the deepest one when they are split evenly. */
export function busiestFloor(world: World, people: readonly Point[]): number | null {
	if (people.length === 0) return null;
	let counts = world.floors.map(() => 0);
	for (let one of people) counts[floorAt(world, one)]! += 1;
	return counts.lastIndexOf(Math.max(...counts));
}
