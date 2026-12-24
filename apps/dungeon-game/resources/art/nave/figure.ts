/**
 * The chisel of the great statues of the church: it carves any outline in relief, with the light always
 * from the same side whatever way the figure looks, and cuts folds and shadows in what is already carved.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Tongue } from "../fire";
import type { Drawing } from "../item";
import type { Grid } from "../sprite";

import { STATUE_COLORS } from "../carving";
import { burn } from "../fire";
import { grain, Sketch } from "../sketch";

/** The size of a great statue with its pedestal, in pixels of the drawing. */
export const GREAT = { width: 88, height: 132 } as const;

/** The row the feet of a figure stand on, over its pedestal. */
export const GROUND = 98;

/** The side a statue looks to. */
export type Look = "left" | "right";

/** A place of a figure, across as if it looked right, and down from the top. */
export type Point = readonly [x: number, y: number];

/** Places as text, each one `x,y` with a space between them, so an outline reads at a glance. */
export type Path = string;

/** Joints as text, each one `x,y,radius`. */
export type Bones = string;

/** Reads the numbers of each place of a text. */
function read(text: string): number[][] {
	return text.split(" ").map((place) => place.split(",").map(Number));
}

/** The places of a path, moved some pixels. */
function placesOf(path: Path, [across, down]: Point = [0, 0]): Point[] {
	return read(path).map(([x, y]): Point => [x! + across, y! + down]);
}

/** What a part is made of. */
export type Stuff = "stone" | "shade" | "gold" | "ice";

/** The keys of each stuff from its darkest to its lightest. */
const RAMPS: Readonly<Record<Stuff, ReadonlyArray<string>>> = {
	stone: ["D", "A", "a", "b", "c"],
	shade: ["D", "D", "A", "a", "b"],
	gold: ["Y", "Y", "y", "y", "z"],
	ice: ["I", "I", "i", "i", "c"],
};

/** The key each one turns into a step darker, and a step lighter. */
const DARKER: Readonly<Record<string, string>> = {
	c: "b",
	b: "a",
	a: "A",
	A: "D",
	z: "y",
	y: "Y",
	i: "I",
};
const LIGHTER: Readonly<Record<string, string>> = {
	D: "A",
	A: "a",
	a: "b",
	b: "c",
	Y: "y",
	y: "z",
	I: "i",
	i: "c",
};

/** Where the light comes from: over the left shoulder of whoever looks at the statue. */
const LIGHT = { x: -0.72, y: -0.69 } as const;

/** How a part is carved. */
export interface Cut {
	/** What it is made of, stone by default. */
	stuff?: Stuff;
	/** How many pixels its edge takes to turn flat: a low one is a plate, and a high one a round body. */
	round?: number;
	/** How light its flat middle is, from -1 to 1. */
	flat?: number;
	/** Whether its outline is a curve through its points instead of straight lines. */
	isSmooth?: boolean;
	/** Whether it has no dark edge, for what grows out of the part under it. */
	isBare?: boolean;
	/** How far it is moved from where its path says, as a part shared by many figures. */
	at?: Point;
}

/** The key of a stuff for how much it faces the light, from -1 to 1. */
function toneOf(stuff: Stuff, light: number): string {
	let limits = [-0.6, -0.16, 0.34, 0.74];
	let step = limits.findIndex((limit) => light < limit);
	return RAMPS[stuff][step === -1 ? 4 : step]!;
}

/** The closest place of a segment to a pixel, and how far along it is, from 0 to 1. */
function closestOn([x, y]: Point, from: Point, to: Point): { at: Point; along: number } {
	let [dx, dy] = [to[0] - from[0], to[1] - from[1]];
	let long = dx * dx + dy * dy;
	let along = long === 0 ? 0 : ((x - from[0]) * dx + (y - from[1]) * dy) / long;
	along = Math.min(1, Math.max(0, along));
	return { at: [from[0] + dx * along, from[1] + dy * along], along };
}

/** The pairs of points a line goes through, closing it when it is an outline. */
function segmentsOf(points: ReadonlyArray<Point>, isClosed: boolean): [Point, Point][] {
	let ends = isClosed ? [...points.slice(1), points[0]!] : points.slice(1);
	return ends.map((end, index) => [points[index]!, end]);
}

/** More points between the ones of an outline, along a curve that goes through all of them. */
function curve(points: ReadonlyArray<Point>, isClosed: boolean): Point[] {
	let count = points.length;
	let at = (index: number): Point =>
		isClosed ? points[(index + count) % count]! : points[Math.min(count - 1, Math.max(0, index))]!;
	let last = isClosed ? count : count - 1;
	let curved = Array.from({ length: last }, (_, index) => {
		let [a, b, c, d] = [at(index - 1), at(index), at(index + 1), at(index + 2)];
		return [0, 0.25, 0.5, 0.75].map((share): Point => {
			let axis = (way: 0 | 1) => {
				let [p, q, r, s] = [a[way], b[way], c[way], d[way]];
				let bend = 2 * p - 5 * q + 4 * r - s + (3 * q - p - 3 * r + s) * share;
				return q + (share / 2) * (r - p + share * bend);
			};
			return [axis(0), axis(1)];
		});
	}).flat();
	return isClosed ? curved : [...curved, points[count - 1]!];
}

/** Whether a pixel is inside of an outline. */
function isInside([x, y]: Point, edges: ReadonlyArray<readonly [Point, Point]>): boolean {
	let crossings = edges.filter(
		([[ax, ay], [bx, by]]) => ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax,
	);
	return crossings.length % 2 === 1;
}

/** How far the closest edge is from a pixel, and which way. */
function awayFrom(
	at: Point,
	edges: ReadonlyArray<readonly [Point, Point]>,
): { far: number; x: number; y: number } {
	let closest = { far: Infinity, x: 0, y: 0 };
	for (let [from, to] of edges) {
		let { at: spot } = closestOn(at, from, to);
		let [x, y] = [spot[0] - at[0], spot[1] - at[1]];
		let far = Math.hypot(x, y);
		if (far < closest.far) closest = { far, x, y };
	}
	return closest;
}

/** A figure in progress, carved as if it looked right and turned to its side as each part is cut. */
export class Figure {
	readonly #keys: string[][];
	readonly #look: Look;

	/** Starts from an empty block of air, for a figure that looks to a side. */
	constructor(look: Look) {
		this.#look = look;
		this.#keys = Array.from({ length: GREAT.height }, () =>
			Array.from({ length: GREAT.width }, () => "."),
		);
	}

	/** Turns places to the side the figure looks to. */
	#turn(points: ReadonlyArray<Point>): Point[] {
		if (this.#look === "right") return [...points];
		return points.map(([x, y]) => [GREAT.width - 1 - x, y]);
	}

	/** Goes over the pixels around some points, asking for the key of each; null keeps the one there. */
	#paint(
		points: ReadonlyArray<Point>,
		margin: number,
		pick: (at: Point, key: string) => string | null,
	): this {
		let [across, down] = [points.map(([x]) => x), points.map(([, y]) => y)];
		let from = [Math.min(...across), Math.min(...down)].map((edge) => Math.floor(edge - margin));
		let to = [Math.max(...across), Math.max(...down)].map((edge) => Math.ceil(edge + margin));
		for (let y = Math.max(0, from[1]!); y <= Math.min(GREAT.height - 1, to[1]!); y++) {
			for (let x = Math.max(0, from[0]!); x <= Math.min(GREAT.width - 1, to[0]!); x++) {
				let row = this.#keys[y]!;
				row[x] = pick([x, y], row[x]!) ?? row[x]!;
			}
		}
		return this;
	}

	/** Carves a part by its outline, whose edges turn away from the front as a round body does. */
	block(path: Path, cut: Cut = {}): this {
		return this.#carve(placesOf(path, cut.at), cut);
	}

	/** Carves an outline in relief; its lowest edge stays lit, since there the stone goes on into its base. */
	#carve(points: ReadonlyArray<Point>, cut: Cut): this {
		let { flat = 0.28, isBare = false, isSmooth = false, round = 6, stuff = "stone" } = cut;
		let outline = this.#turn(isSmooth ? curve(points, true) : points);
		let edges = segmentsOf(outline, true);
		let hem = Math.max(...outline.map(([, y]) => y));
		let lit = round < 7 ? edges : edges.filter(([from, to]) => from[1] < hem || to[1] < hem);
		return this.#paint(outline, 1, (at) => {
			let closest = awayFrom(at, edges);
			if (!isInside(at, edges)) return closest.far < 0.45 && !isBare ? "o" : null;
			if (closest.far < 0.6 && !isBare) return "o";
			closest = awayFrom(at, lit);
			let share = Math.min(1, closest.far / round);
			let facing = (closest.x * LIGHT.x + closest.y * LIGHT.y) / Math.max(0.01, closest.far);
			return toneOf(stuff, facing * Math.sqrt(1 - share * share) + flat * share);
		});
	}

	/** Carves a limb through its joints, all in one piece. */
	limb(bones: Bones, { isBare = false, stuff = "stone" }: Cut = {}): this {
		let joints = read(bones) as [number, number, number][];
		let places = this.#turn(joints.map(([x, y]): Point => [x, y]));
		let thick = joints.map(([, , radius]) => radius);
		let parts =
			places.length === 1 ? [[places[0]!, places[0]!] as const] : segmentsOf(places, false);
		return this.#paint(places, Math.max(...thick) + 2, (at) => {
			let closest = { far: Infinity, light: 0 };
			for (let [index, [from, to]] of parts.entries()) {
				let { along, at: spot } = closestOn(at, from, to);
				let end = thick[index + 1] ?? thick[index]!;
				let radius = thick[index]! + (end - thick[index]!) * along;
				let [across, down] = [at[0] - spot[0], at[1] - spot[1]];
				let far = Math.hypot(across, down) - radius;
				if (far >= closest.far) continue;
				closest = { far, light: ((across * LIGHT.x + down * LIGHT.y) / radius) * 1.05 + 0.1 };
			}
			if (closest.far > (isBare ? 0 : 0.95)) return null;
			return closest.far > 0 ? "o" : toneOf(stuff, closest.light);
		});
	}

	/** Cuts a groove along a line: dark where the light misses it, with its far lip lit. */
	fold(path: Path, width = 0.75): this {
		let line = this.#turn(curve(placesOf(path), false));
		let parts = segmentsOf(line, false);
		let farFrom = (at: Point) =>
			Math.min(
				...parts.map(([from, to]) => {
					let { at: spot } = closestOn(at, from, to);
					return Math.hypot(spot[0] - at[0], spot[1] - at[1]);
				}),
			);
		return this.#paint(line, width + 2, (at, key) => {
			if (farFrom(at) <= width) {
				let once = DARKER[key] ?? key;
				return DARKER[once] ?? once;
			}
			return farFrom([at[0] - 1.1, at[1] - 0.6]) <= width ? (LIGHTER[key] ?? null) : null;
		});
	}

	/** Darkens what is inside of an outline, as the shadow of a part over another. */
	shade(path: Path, steps = 1, at?: Point): this {
		return this.#step(placesOf(path, at), steps, DARKER);
	}

	/** Lightens what is inside of an outline, as a part that comes forward. */
	lift(path: Path, steps = 1, at?: Point): this {
		return this.#step(placesOf(path, at), steps, LIGHTER);
	}

	/** Moves every key inside of an outline along its stuff. */
	#step(points: ReadonlyArray<Point>, steps: number, next: Readonly<Record<string, string>>): this {
		let outline = this.#turn(points);
		let edges = segmentsOf(outline, true);
		return this.#paint(outline, 0, (at, key) => {
			if (!isInside(at, edges)) return null;
			return Array.from({ length: steps }).reduce<string>((now) => next[now] ?? now, key);
		});
	}

	/** Draws a line of one key. */
	line(path: Path, key: string, width = 0.5, at?: Point): this {
		let line = this.#turn(placesOf(path, at));
		let parts = segmentsOf(line, false);
		return this.#paint(line, width + 1, (at) => {
			let isOn = parts.some(([from, to]) => {
				let { at: spot } = closestOn(at, from, to);
				return Math.hypot(spot[0] - at[0], spot[1] - at[1]) <= width;
			});
			return isOn ? key : null;
		});
	}

	/** Gilds or paints a line over what is already carved, inside of its dark edges. */
	band(path: Path, key: string, width = 0.5): this {
		let line = this.#turn(placesOf(path));
		let parts = segmentsOf(line, false);
		return this.#paint(line, width + 1, (at, now) => {
			if (now === "." || now === "o") return null;
			let isOn = parts.some(([from, to]) => {
				let { at: spot } = closestOn(at, from, to);
				return Math.hypot(spot[0] - at[0], spot[1] - at[1]) <= width;
			});
			return isOn ? key : null;
		});
	}

	/** Carves something round seen from its front, as a shield, a coin or a wheel. */
	disc([x, y]: Point, radius: number, cut: Cut = {}): this {
		let around = Array.from({ length: 28 }, (_, index): Point => {
			let turn = (index / 28) * Math.PI * 2;
			return [x + Math.cos(turn) * radius, y + Math.sin(turn) * radius];
		});
		return this.#carve(around, { round: radius, ...cut });
	}

	/** Writes a small grid by its upper left corner, turned with the figure. */
	stamp(grid: Grid, x: number, y: number): this {
		grid.forEach((row, line) => {
			Array.from(row).forEach((key, column) => {
				let [[at]] = this.#turn([[x + column, y + line]]) as [Point];
				let into = this.#keys[y + line];
				if (key !== "." && into?.[at] !== undefined) into[at] = key;
			});
		});
		return this;
	}

	/** Scatters small lights and shadows over the stone inside of an outline, as fur, curls or rough rock. */
	grain(path: Path, share: number, salt: number, size = 1): this {
		let outline = this.#turn(placesOf(path));
		let edges = segmentsOf(outline, true);
		return this.#paint(outline, 0, (at, key) => {
			if (!isInside(at, edges)) return null;
			let chance = grain(Math.floor(at[0] / size), Math.floor(at[1] / size), salt);
			if (chance < share) return DARKER[key] ?? null;
			return chance > 1 - share ? (LIGHTER[key] ?? null) : null;
		});
	}

	/** Lights a flame. */
	burn(tongues: ReadonlyArray<Tongue>): this {
		let sign = this.#look === "right" ? 1 : -1;
		let turned = tongues.map(([x, foot, height, width, lean]): Tongue => {
			let [[at]] = this.#turn([[x, foot]]) as [Point];
			return [at, foot, height, width, lean * sign];
		});
		let flame = burn(new Sketch(GREAT.height, GREAT.width), turned).grid();
		flame.forEach((row, y) => {
			Array.from(row).forEach((key, x) => {
				if (key !== ".") this.#keys[y]![x] = key;
			});
		});
		return this;
	}

	/** The whole statue. */
	drawing(): Drawing {
		return { detail: 2, grid: this.#keys.map((row) => row.join("")), palette: STATUE_COLORS };
	}
}
