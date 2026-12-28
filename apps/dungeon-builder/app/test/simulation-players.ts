/**
 * Players written as a script, from one who builds nothing to one with a whole lair, and the summary of
 * how a long game went for them. They only give orders, as a person does, so they pay for everything.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Random } from "@sdxc/random";

import type {
	Floor,
	GameEvent,
	Order,
	PieceId,
	Refusal,
	SpeciesId,
	World,
} from "~/app/services/game/types";

import { layOut } from "~/app/services/game/depth";
import { Simulation } from "~/app/services/game/simulation";
import { floorAt, STEPS_PER_SECOND } from "~/app/services/game/types";

/** Somebody who builds in order, and then looks after what they built. */
export interface Player {
	/** Built once each, in order, as éter allows. */
	plan: readonly Order[];
	/** How many of each monster they want around, and where they summon them. */
	keeps: ReadonlyArray<{ species: SpeciesId; count: number; at: readonly [number, number] }>;
	/** Éter they never go below for a monster. */
	saves: number;
	/** What they do with what the dead leave. */
	belongings: "leave" | "store" | "melt";
	/** Keeps the way to the core closed until every nest is full, which nobody can interrupt. */
	waits?: boolean;
	/** The floors they go down to, each from some minute on, and what they build and keep there. */
	descents?: ReadonlyArray<Pick<Player, "plan" | "keeps"> & { minute: number }>;
}

/** Digs a rectangle, from the side that touches what is already dug. */
function dig(x: number, y: number, width: number, height: number): Order[] {
	return Array.from({ length: width * height }, (_, index) => ({
		do: "dig",
		x: x + (index % width),
		y: y + Math.floor(index / width),
	}));
}

/** The straight way to the core. */
const WAY = dig(1, 12, 17, 1);

/** The first part of it, to build beside while nobody can come. */
const HALF_WAY = dig(1, 12, 13, 1);

/** A chest and a lair of five by five side by side, with the way to the core still closed. */
const LAIR_ONLY: readonly Order[] = [
	...dig(1, 12, 16, 1),
	...dig(8, 13, 3, 3),
	{ do: "place", piece: "chest", x: 9, y: 15 },
	...dig(11, 13, 5, 5),
	{ do: "place", piece: "nest", x: 13, y: 15 },
];

/** What a good floor has. */
const LAIR: Pick<Player, "plan" | "keeps"> = {
	plan: [
		...dig(1, 12, 16, 1),
		...dig(8, 13, 4, 3),
		{ do: "place", piece: "chest", x: 9, y: 15 },
		...dig(12, 13, 4, 4),
		{ do: "place", piece: "nest", x: 14, y: 15 },
		{ do: "summon", species: "skeleton", x: 13, y: 14 },
		...WAY,
		{ do: "place", piece: "spikes", x: 9, y: 13 },
		{ do: "place", piece: "sticky", x: 12, y: 12 },
		{ do: "place", piece: "spikes", x: 13, y: 12 },
		{ do: "place", piece: "spikes", x: 5, y: 12 },
	],
	keeps: [
		{ species: "skeleton", count: 2, at: [13, 14] },
		{ species: "goblin", count: 3, at: [12, 14] },
		{ species: "troll", count: 1, at: [15, 14] },
		{ species: "skeleton", count: 4, at: [13, 14] },
		{ species: "troll", count: 3, at: [15, 14] },
	],
};

/** The same floor deeper down, turned round when people cross it the other way. */
export function lairBelow(floor: number, minute: number): NonNullable<Player["descents"]>[number] {
	let { arrival } = layOut(floor);
	let across = (x: number) => (floor % 2 === 0 ? arrival.x + x : arrival.x - x);
	let along = (y: number) => arrival.y - 12 + y;
	let plan = LAIR.plan.map((order) =>
		"x" in order ? { ...order, x: across(order.x), y: along(order.y) } : order,
	);
	let keeps = LAIR.keeps.map(({ at: [x, y], ...keep }) => ({
		...keep,
		at: [across(x), along(y)] as const,
	}));
	return { minute, plan: [{ do: "deepen" }, ...plan], keeps };
}

export const PLAYERS = {
	/** Digs the way and does nothing else. */
	nothing: { plan: WAY, keeps: [], saves: 0, belongings: "leave" },
	/** A corridor with four traps and nobody in it. */
	corridor: {
		plan: [
			...WAY,
			{ do: "place", piece: "sticky", x: 6, y: 12 },
			{ do: "place", piece: "spikes", x: 7, y: 12 },
			{ do: "place", piece: "spikes", x: 11, y: 12 },
			{ do: "place", piece: "sticky", x: 14, y: 12 },
		],
		keeps: [],
		saves: 0,
		belongings: "melt",
	},
	/** The corridor with a chest, three traps and four monsters, without a nest. */
	modest: {
		plan: [
			...HALF_WAY,
			...dig(7, 13, 3, 3),
			{ do: "place", piece: "chest", x: 8, y: 15 },
			...WAY,
			{ do: "place", piece: "spikes", x: 8, y: 13 },
			{ do: "place", piece: "sticky", x: 7, y: 12 },
			{ do: "place", piece: "spikes", x: 13, y: 12 },
		],
		keeps: [
			{ species: "goblin", count: 3, at: [9, 14] },
			{ species: "skeleton", count: 1, at: [8, 14] },
		],
		saves: 20,
		belongings: "store",
	},
	/** A treasure room far from the door with a lair behind it, traps on the way, and more of all with time. */
	lair: { ...LAIR, saves: 20, belongings: "store" },
	/** The same lair, and another like it on a second floor. */
	two: { ...LAIR, saves: 20, belongings: "store", descents: [lairBelow(1, 6)] },
	/** One more floor, once the second is running. */
	three: { ...LAIR, saves: 20, belongings: "store", descents: [lairBelow(1, 6), lairBelow(2, 11)] },
	/** The lair with a second floor that nobody ever joins, so nobody reaches the core again. */
	sealed: {
		...LAIR,
		saves: 20,
		belongings: "store",
		descents: [{ minute: 6, plan: [{ do: "deepen" }], keeps: [] }],
	},
	/** One lair as large as a nest makes use of beside a chest, nobody summoned, and open from the start. */
	brood: { plan: [...LAIR_ONLY, ...WAY], keeps: [], saves: 0, belongings: "store" },
	/** The same lair, with the way closed until it is full: what waiting alone can win. */
	patient: { plan: [...LAIR_ONLY, ...WAY], keeps: [], saves: 0, belongings: "store", waits: true },
} satisfies Record<string, Player>;

/** Refusals that pass by themselves, so the player tries again. */
const LATER: ReadonlySet<Refusal> = new Set<Refusal>(["too-dear", "occupied", "core-in-danger"]);

/** Gives the orders a player wants to give now. They look at the dungeon twice each
 * second, and wait for a fight to end before sending anybody else to it. */
export class Script {
	readonly #simulation: Simulation;
	readonly #player: Player;
	/** Everything to build by now, which grows when it is time to go down. */
	#plan: Order[];
	#keeps: Array<Player["keeps"][number]>;
	#descents = 0;
	#next = 0;

	constructor(simulation: Simulation, player: Player) {
		this.#simulation = simulation;
		this.#player = player;
		this.#plan = [...player.plan];
		this.#keeps = [...player.keeps];
	}

	/** The same player at the same point of their plan, in front of another game. */
	for(simulation: Simulation): Script {
		let twin = new Script(simulation, this.#player);
		twin.#next = this.#next;
		twin.#plan = [...this.#plan];
		twin.#keeps = [...this.#keeps];
		twin.#descents = this.#descents;
		return twin;
	}

	/** Passes one step for the player. */
	step(): void {
		let { world } = this.#simulation;
		if (world.step % (STEPS_PER_SECOND / 2) !== 0) return;
		this.#descend();
		while (this.#build());
		for (let left of world.belongings) {
			if (this.#player.belongings === "leave") break;
			this.#simulation.order({ do: this.#player.belongings, belongings: left.id });
		}
		let next = this.#plan[this.#next];
		if (next && next.do !== "deepen") return;
		for (let { species, count, at } of this.#keeps) {
			let floor = floorAt(world, { x: at[0], y: at[1] });
			let have = world.monsters.filter(
				(monster) => monster.species === species && floorAt(world, monster) === floor,
			).length;
			let order: Order = { do: "summon", species, x: at[0], y: at[1] };
			let isBusy = world.adventurers.some((one) => Math.hypot(one.x - at[0], one.y - at[1]) < 6);
			if (isBusy) continue;
			if (have >= count || world.ether - this.#simulation.cost(order) < this.#player.saves)
				continue;
			this.#simulation.order(order);
		}
	}

	/** Whether an order opens the way to the core before the nests of somebody patient are full. */
	#isWaiting(order: Order): boolean {
		if (!this.#player.waits || order.do !== "dig" || order.x < 17) return false;
		return this.#simulation.world.tiles.some(({ piece }) => piece?.brood?.next != null);
	}

	/** Adds the next floor to the plan when its minute has come and all before it is built. */
	#descend(): void {
		let next = this.#player.descents?.[this.#descents];
		let minute = this.#simulation.world.step / STEPS_PER_SECOND / 60;
		if (!next || minute < next.minute || this.#next < this.#plan.length) return;
		this.#plan.push(...next.plan);
		this.#keeps.push(...next.keeps);
		this.#descents += 1;
	}

	/** Builds the next thing of the plan, and answers whether there may be another now. */
	#build(): boolean {
		let order = this.#plan[this.#next];
		if (!order || this.#isWaiting(order)) return false;
		let refusal = this.#simulation.order(order);
		if (refusal && LATER.has(refusal)) return false;
		if (refusal && refusal !== "not-rock") throw new Error(`${JSON.stringify(order)}: ${refusal}`);
		this.#next += 1;
		return true;
	}
}

/** How a game went. */
export interface Outcome {
	groups: number;
	people: number;
	killed: number;
	escaped: number;
	stolen: number;
	drained: number;
	lost: number;
	/** Éter at the end, and the least and most it was after the dungeon opened. */
	ether: number;
	/** Éter at the end plus what the monsters standing cost. */
	worth: number;
	emptied: number;
	/** Seconds each finished visit lasted, in order. */
	visits: number[];
	/** Floors joined, and the share of the time the core was full. */
	floors: number;
	full: number;
}

/** Plays a game for some minutes, calling back after each step. */
export function playGame(
	seed: string,
	player: Player,
	minutes: number,
	watch?: (world: World, events: readonly GameEvent[]) => void,
): Outcome {
	let simulation = new Simulation(seed);
	let script = new Script(simulation, player);
	let { world } = simulation;
	let entered = new Map<string, number>();
	let visits: number[] = [];
	let people = 0;
	let emptied = 0;
	let full = 0;
	for (let step = 0; step < minutes * 60 * STEPS_PER_SECOND; step++) {
		script.step();
		simulation.step();
		let events = simulation.takeEvents();
		for (let event of events) {
			if (event.type === "emptied") emptied += 1;
			if (event.type === "entered") {
				entered.set(event.group, world.step);
				people += event.classes.length;
			}
			if (event.type === "ended") {
				visits.push((world.step - (entered.get(event.group) ?? 0)) / STEPS_PER_SECOND);
			}
		}
		if (world.ether >= world.capacity - 10) full += 1;
		watch?.(world, events);
	}
	let { groups, killed, escaped, stolen, drained, lost } = world.tally;
	let worth = world.ether;
	for (let monster of world.monsters) {
		worth += simulation.cost({ do: "summon", species: monster.species, x: 0, y: 0 });
	}
	return {
		groups,
		people,
		killed,
		escaped,
		stolen,
		drained,
		lost,
		ether: world.ether,
		worth,
		emptied,
		visits,
		floors: world.floors.filter((floor) => floor.joined).length,
		full: full / world.step,
	};
}

/** An order anywhere near the way of one of the floors, sensible or not. */
export function drawOrder(random: Random, floors: readonly Floor[]): Order {
	let { top } = random.pick(floors);
	let place = { x: random.int(0, 23), y: top + random.int(8, 17) };
	return random.pick<Order>([
		{ do: "dig", ...place },
		{ do: "dig", ...place },
		{ do: "fill", ...place },
		{ do: "fill", ...place },
		{ do: "remove", ...place },
		{ do: "place", piece: random.pick<PieceId>(["chest", "nest", "spikes", "sticky"]), ...place },
		{ do: "summon", species: random.pick<SpeciesId>(["goblin", "skeleton", "troll"]), ...place },
		{ do: "deepen" },
	]);
}
