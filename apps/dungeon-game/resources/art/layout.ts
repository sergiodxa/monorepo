/**
 * Decides which tile goes in each place of a room by looking at what is around it, with the variants
 * and the marks of age chosen by the seed. It only names tiles, so any room is laid out at once.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import { createRandom } from "@sdxc/random";

import type { Game } from "~/app/services/game/engine";
import type { Room, Vector } from "~/app/services/game/types";

import { ROOM, TILE } from "~/app/services/game/floor";

import type { Opening } from "./tiles";

import { cornerName, VARIANTS, wallName } from "./tiles/names";

/** A tile and the pixel of the room its upper left corner goes on. */
export interface Placement extends Vector {
	tile: string;
}

/** A room as tiles, in the order they are drawn. */
export interface Layout {
	ground: Placement[];
	/** The blocks figures walk behind, by the row of floor they stand on. */
	pillars: Placement[];
	/** The crystal in the walls, already in the ground, which also shines. */
	veins: Placement[];
}

/** What a room is laid out for. */
export interface Place {
	place: Game["place"];
	seed: number;
	floor: number;
	/** The building the room is inside of, when it is one of the town's. */
	building?: string | null;
	/** The columns of the far wall where a beam shows, in a home. */
	posts?: ReadonlyArray<number>;
}

/** Answers what is at a place of a room; past its edge, whatever is on the edge goes on. */
class Plan {
	#tiles: ReadonlyArray<string>;
	/** The last column and the last row of the room. */
	readonly last: { column: number; row: number };

	/** Reads a room's tiles. */
	constructor(room: Pick<Room, "tiles">) {
		this.#tiles = room.tiles;
		this.last = { column: room.tiles[0]!.length - 1, row: room.tiles.length - 1 };
	}

	/** The tile at a place. */
	at(column: number, row: number): string {
		let x = Math.min(this.last.column, Math.max(0, column));
		let y = Math.min(this.last.row, Math.max(0, row));
		return this.#tiles[y]![x]!;
	}

	/** Whether a place is part of a wall. */
	isWall(column: number, row: number): boolean {
		return this.at(column, row) === "#";
	}

	/** Whether a place is a doorway: floor on the edge of the room. */
	isDoorway(column: number, row: number): boolean {
		let isEdge = column <= 0 || row <= 0 || column >= this.last.column || row >= this.last.row;
		return isEdge && !this.isWall(column, row);
	}

	/** Which half of the far wall's face is at a place, or null when there is none. */
	faceAt(column: number, row: number): "upper" | "lower" | null {
		if (this.#isFoot(column, row)) return "lower";
		return this.isWall(column, row) && this.#isFoot(column, row + 1) ? "upper" : null;
	}

	/** Whether the far wall meets the floor right under a place, with room above for its face. */
	#isFoot(column: number, row: number): boolean {
		let inside = column > 0 && column < this.last.column && row > 0 && row < this.last.row;
		return (
			inside &&
			this.isWall(column, row) &&
			this.isWall(column, row - 1) &&
			!this.isWall(column, row + 1)
		);
	}

	/** Whether this place goes through the far wall: its face is on both sides, no further apart than a door is wide. */
	isPassage(column: number, row: number): boolean {
		let isFace = (step: number) => this.faceAt(column + step, row) !== null;
		return (isFace(-1) && (isFace(1) || isFace(2))) || (isFace(1) && isFace(-2));
	}

	/** Whether a wall beside this place shows itself to it: over floor, or over the far wall. */
	isOpen(column: number, row: number): boolean {
		return !this.isWall(column, row) || this.faceAt(column, row) !== null;
	}
}

/**
 * The tile of a wall that is not the far one. On the edge of the screen it shows the narrow frame of a doorway, and
 * at home the whole one, since the rooms beside it are in sight and their walls go on.
 */
function wallAt(
	plan: Plan,
	{ column, row }: { column: number; row: number },
	place: Place["place"],
	random: SeededRandom,
): string {
	for (let [side, step] of [
		["w", 1],
		["e", -1],
	] as const) {
		let half = plan.faceAt(column + step, row);
		if (half !== null) return `turn-${side}-${half}`;
	}
	let opening = (x: number, y: number, along: "x" | "y"): Opening => {
		if (!plan.isOpen(x, y)) return 0;
		if (place === "home") return 2;
		let isCorridor = along === "x" ? row === 0 || row === plan.last.row : false;
		let isPassage = along === "y" ? column === 0 || column === plan.last.column : false;
		return isCorridor || isPassage ? 1 : 2;
	};
	let sides = [
		opening(column, row - 1, "y"),
		opening(column + 1, row, "x"),
		plan.isOpen(column, row + 1) ? 1 : 0,
		opening(column - 1, row, "x"),
	] as const;
	if (sides.some((side) => side > 0)) return wallName(sides);
	let corners = [
		plan.isOpen(column + 1, row - 1),
		plan.isOpen(column - 1, row - 1),
		plan.isOpen(column + 1, row + 1),
		plan.isOpen(column - 1, row + 1),
	] as const;
	if (corners.some(Boolean)) return cornerName(corners);
	return `cap-${random.bool(0.3) ? random.int(1, VARIANTS.cap - 1) : 0}`;
}

/** The columns of the far wall where a passage can open, which have no crystal whose light would come from its dark. */
const MOUTHS: ReadonlyArray<number> = [2, 3, 4, 7, 15, 16, 17];

/** The columns of the far wall with a post, in each building. */
const POSTS: Readonly<Record<string, ReadonlyArray<number>>> = {
	guild: [8, 11],
	smith: [],
	shop: [],
	church: [],
};

/** The far wall of a column: a door's frame, a buttress, a niche, or plain, as all of it is past a screen. */
function styleFace(
	plan: Plan,
	{ building, place, posts = [] }: Pick<Place, "building" | "place" | "posts">,
	random: SeededRandom,
): (column: number, row: number) => string {
	let niche = random.pick([3, 7, 12, 16]);
	let length = place === "floor" ? plan.last.column + 1 : ROOM.columns;
	let styles = Array.from({ length }, (_, column) => {
		let plain = `face-${random.bool(0.45) ? random.int(1, VARIANTS.face - 1) : 0}`;
		if (place === "home") return posts.includes(column) ? "post" : "face-0";
		if (place !== "floor") return POSTS[building ?? ""]?.includes(column) ? "post" : "face-0";
		if (column % ROOM.columns === 5 || column % ROOM.columns === 14) return "post";
		return column === niche && random.bool(0.5) ? "niche" : plain;
	});
	return (column, row) => {
		if (!plan.isWall(column + 1, row)) return "jamb-e";
		if (!plan.isWall(column - 1, row)) return "jamb-w";
		return styles[column] ?? "face-0";
	};
}

/** The shapes a square of two by two tiles of floor is cut in, from its upper left quarter. */
const CUTS: ReadonlyArray<readonly [string, string, string, string]> = [
	["large-nw", "large-ne", "large-sw", "large-se"],
	["wide-w", "wide-e", "wide-w", "wide-e"],
	["tall-n", "tall-n", "tall-s", "tall-s"],
	["single", "single", "wide-w", "wide-e"],
	["wide-w", "wide-e", "single", "single"],
	["single", "single", "single", "single"],
];

/** The tone of each quarter of a cut, so every slab keeps one. */
function tonesOf(cut: readonly string[], random: SeededRandom): number[] {
	let tones = [0, 1, 2, 3].map(() => random.int(0, 1));
	if (cut[0] === "large-nw") tones = tones.map(() => tones[0]!);
	if (cut[0]!.startsWith("tall")) [tones[2], tones[3]] = [tones[0]!, tones[1]!];
	if (cut[0] === "wide-w") tones[1] = tones[0]!;
	if (cut[2] === "wide-w") tones[3] = tones[2]!;
	return tones;
}

/** The stone floor: a border of single slabs along the walls, and larger ones inside it. */
function stoneFloor(plan: Plan, random: SeededRandom): (column: number, row: number) => string {
	let squares = new Map<string, { cut: readonly string[]; tones: number[] }>();
	return (column, row) => {
		if (plan.isDoorway(column, row) || plan.isPassage(column, row)) {
			return column === 0 || column === plan.last.column ? "step-h" : "step-v";
		}
		let around = [-1, 0, 1].flatMap((x) => [-1, 0, 1].map((y) => [column + x, row + y] as const));
		if (around.some(([x, y]) => plan.isWall(x, y) || plan.isDoorway(x, y))) return "slab-single-1";
		let key = `${column >> 1},${row >> 1}`;
		let square = squares.get(key);
		if (square === undefined) {
			let cut = random.pick(CUTS);
			square = { cut, tones: tonesOf(cut, random) };
			squares.set(key, square);
		}
		let quarter = (column % 2) + (row % 2) * 2;
		return `slab-${square.cut[quarter]!}-${square.tones[quarter]!}`;
	};
}

/** The wooden floor: long boards whose ends never line up from one to the next. */
function woodenFloor(column: number, row: number, random: SeededRandom): string {
	if ((column + row * 2) % 5 === 0) return "planks-top";
	if ((column + row * 2) % 5 === 3) return "planks-bottom";
	return `planks-${random.bool(0.5) ? 0 : random.int(1, 2)}`;
}

/** The marks on a piece of floor: shadows of what stands beside it, then what time left. */
function marksOf(plan: Plan, column: number, row: number, random: SeededRandom): string[] {
	let marks: string[] = [];
	let byWall = plan.isWall(column, row - 1) || plan.isWall(column - 1, row);
	if (random.bool(byWall ? 0.2 : 0.05)) marks.push(`moss-${random.int(0, VARIANTS.moss - 1)}`);
	else if (random.bool(0.1)) marks.push(`crack-${random.int(0, VARIANTS.crack - 1)}`);
	else if (random.bool(0.2)) marks.push(`chips-${random.int(0, VARIANTS.chips - 1)}`);
	return marks;
}

/** Lays out a room. The same room of the same playthrough always looks the same. */
export function layRoom(
	room: Pick<Room, "id" | "tiles">,
	{ building, floor, place, posts, seed }: Place,
): Layout {
	let plan = new Plan(room);
	let random = createRandom(seed).derive(`tiles-${place}-${floor}-${room.id}`);
	let layout: Layout = { ground: [], pillars: [], veins: [] };
	let face = styleFace(plan, { building, place, posts }, random);
	let stone = stoneFloor(plan, random);
	let isWooden = place !== "floor" && building !== "smith" && building !== "church";
	for (let row = 0; row <= plan.last.row; row++) {
		for (let column = 0; column <= plan.last.column; column++) {
			let at = { x: column * TILE, y: row * TILE };
			let put = (tile: string) => layout.ground.push({ tile, ...at });
			let half = plan.faceAt(column, row);
			if (half !== null) {
				let style = face(column, row);
				put(`${style}-${half}`);
				if (place === "floor" && style.startsWith("face") && random.bool(0.11)) {
					let vein = { tile: `vein-${random.int(0, VARIANTS.vein - 1)}`, ...at };
					if (MOUTHS.includes(column)) continue;
					layout.ground.push(vein);
					layout.veins.push(vein);
				}
				continue;
			}
			if (plan.isWall(column, row)) {
				put(wallAt(plan, { column, row }, place, random));
				continue;
			}
			put(isWooden ? woodenFloor(column, row, random) : stone(column, row));
			if (place === "floor") for (let mark of marksOf(plan, column, row, random)) put(mark);
			if (plan.isWall(column, row - 1)) put("shade-n");
			if (plan.isWall(column - 1, row)) put("shade-w");
			if (plan.at(column, row - 1) === "o") put("shade-pillar");
			if (plan.at(column, row) !== "o") continue;
			layout.pillars.push({ tile: "pillar-upper", x: at.x, y: at.y - TILE });
			layout.pillars.push({ tile: "pillar-lower", ...at });
		}
	}
	return layout;
}

/** Lays out the stone past the rooms, over a whole number of tiles. */
export function laySurroundings(columns: number, rows: number, seed: number): Placement[] {
	let random = createRandom(seed).derive("surroundings");
	return Array.from({ length: columns * rows }, (_, index) => ({
		tile: `cap-${random.bool(0.3) ? random.int(1, VARIANTS.cap - 1) : 0}`,
		x: (index % columns) * TILE,
		y: Math.floor(index / columns) * TILE,
	}));
}
