/**
 * Turns the solids of a look into triangles, each corner with the way it faces and its place on the
 * material. Round solids get as many sides as their size on the map asks for.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { color as parseColor } from "@sdxc/raster";

import type { Material, Point, Solid } from "./look";

import { hash } from "./material";

/** What a triangle is made of: its color as light adds up, and its material. */
export interface Surface {
	red: number;
	green: number;
	blue: number;
	material: Material;
}

/** Triangles ready to be painted, three corners after another. */
export interface Mesh {
	points: Float32Array;
	normals: Float32Array;
	/** Where each corner is on its material, in tiles. */
	places: Float32Array;
	/** The surface of each triangle. */
	owners: Uint16Array;
	surfaces: Surface[];
}

/** One ring of a round solid: how far along its axis, its radius, and how it leans. */
interface Ring {
	at: number;
	radius: number;
	/** The part of its normal that goes along the axis, and the part that goes out. */
	along: number;
	out: number;
}

/** A corner: its place, the way it faces, and where it is on its material. */
type Corner = [point: Point, normal: Point, u: number, v: number];

/** Adds two points, the second one times a number. */
function plus(one: Point, other: Point, times = 1): Point {
	return [one[0] + other[0] * times, one[1] + other[1] * times, one[2] + other[2] * times];
}

function cross(one: Point, other: Point): Point {
	return [
		one[1] * other[2] - one[2] * other[1],
		one[2] * other[0] - one[0] * other[2],
		one[0] * other[1] - one[1] * other[0],
	];
}

function dot(one: Point, other: Point): number {
	return one[0] * other[0] + one[1] * other[1] + one[2] * other[2];
}

function unit(point: Point): Point {
	let length = Math.hypot(...point) || 1;
	return [point[0] / length, point[1] / length, point[2] / length];
}

/** The two ways along a flat face: level with the ground, and up. */
export function waysOn(normal: Point): [across: Point, up: Point] {
	let across: Point =
		Math.hypot(normal[0], normal[1]) < 0.02 ? [1, 0, 0] : unit([-normal[1], normal[0], 0]);
	return [across, cross(normal, across)];
}

/** Gathers triangles. */
class Builder {
	points: number[] = [];
	normals: number[] = [];
	places: number[] = [];
	owners: number[] = [];
	surfaces: Surface[] = [];
	#known = new Map<string, number>();
	#owner = 0;

	constructor(private readonly team: string) {}

	/** Picks what the next triangles are made of. */
	use(paint: string, material: Material = "plain"): void {
		let key = `${paint}/${material}`;
		let known = this.#known.get(key);
		if (known === undefined) {
			let { b, g, r } = parseColor(paint === "team" ? this.team : paint);
			known = this.surfaces.push({ red: r * r, green: g * g, blue: b * b, material }) - 1;
			this.#known.set(key, known);
		}
		this.#owner = known;
	}

	triangle(...corners: [Corner, Corner, Corner]): void {
		for (let [point, normal, u, v] of corners) {
			this.points.push(...point);
			this.normals.push(...normal);
			this.places.push(u, v);
		}
		this.owners.push(this.#owner);
	}

	/** A flat face looking away from a point inside the solid. */
	face(points: Point[], inside: Point, isUpright = false): void {
		let [a, b, c] = points as [Point, Point, Point];
		let normal = unit(cross(plus(b, a, -1), plus(c, a, -1)));
		if (dot(normal, plus(a, inside, -1)) < 0) normal = [-normal[0], -normal[1], -normal[2]];
		let [across, up] = waysOn(normal);
		let corners = points.map((point): Corner => {
			let [u, v] = [dot(point, across), dot(point, up)];
			return isUpright ? [point, normal, v, u] : [point, normal, u, v];
		});
		for (let index = 2; index < corners.length; index++) {
			this.triangle(corners[0]!, corners[index - 1]!, corners[index]!);
		}
	}

	/** A solid of eight corners: four below and the four above them. */
	block(low: Point[], high: Point[], isGrained = false): void {
		let inside: Point = [0, 0, 0];
		for (let point of [...low, ...high]) inside = plus(inside, point, 1 / 8);
		let faces = [high, low];
		for (let index = 0; index < 4; index++) {
			let next = (index + 1) % 4;
			faces.push([low[index]!, low[next]!, high[next]!, high[index]!]);
		}
		for (let face of faces) {
			let isUpright = false;
			if (isGrained) {
				/** The grain of wood follows the longest side. */
				let one = plus(face[1]!, face[0]!, -1);
				let two = plus(face[2]!, face[1]!, -1);
				let long = Math.hypot(...one) > Math.hypot(...two) ? one : two;
				let [across, up] = waysOn(unit(cross(one, two)));
				isUpright = Math.abs(dot(long, up)) > Math.abs(dot(long, across));
			}
			this.face(face, inside, isUpright);
		}
	}

	/** A round solid around an axis, wider or narrower along each side of the map when stretched. */
	turned(from: Point, axis: Point, rings: Ring[], stretch: Point = [1, 1, 1]): void {
		let widest = Math.max(...rings.map(({ radius }) => radius)) * Math.max(...stretch);
		let sides = Math.max(5, Math.min(28, Math.ceil(5 + widest * 44)));
		let one: Point = Math.abs(axis[2]) > 0.95 ? [1, 0, 0] : unit(cross([0, 0, 1], axis));
		let two = cross(axis, one);
		let cornerAt = ({ along, at, out, radius }: Ring, side: number): Corner => {
			let angle = (side / sides) * Math.PI * 2;
			let way = plus(plus([0, 0, 0], one, Math.cos(angle)), two, Math.sin(angle));
			let offset = plus(plus([0, 0, 0], axis, at), way, radius);
			let normal = plus(plus([0, 0, 0], axis, along), way, out);
			return [
				[
					from[0] + offset[0] * stretch[0],
					from[1] + offset[1] * stretch[1],
					from[2] + offset[2] * stretch[2],
				],
				unit([normal[0] / stretch[0], normal[1] / stretch[1], normal[2] / stretch[2]]),
				/** Wood keeps its grain along the axis. */
				...(this.surfaces[this.#owner]!.material === "wood"
					? ([at, angle * widest] as const)
					: ([angle * widest, at] as const)),
			];
		};
		let corners = rings.map((ring) => {
			return Array.from({ length: sides + 1 }, (_, side) => cornerAt(ring, side));
		});
		for (let index = 1; index < rings.length; index++) {
			let [low, high] = [rings[index - 1]!, rings[index]!];
			let [below, above] = [corners[index - 1]!, corners[index]!];
			for (let side = 0; side < sides; side++) {
				let [a, b] = [below[side]!, below[side + 1]!];
				let [c, d] = [above[side + 1]!, above[side]!];
				if (low.radius > 0) this.triangle(a, b, c);
				if (high.radius > 0) this.triangle(a, c, d);
			}
		}
	}

	/** A ball broken into flat sides, no two alike. */
	rock(middle: Point, radius: number, stretch: Point = [1, 1, 1], seed = 0): void {
		let [rows, sides] = [5, 8];
		let placeAt = (row: number, side: number): Point => {
			let isEnd = row === 0 || row === rows;
			let salt = isEnd ? 0 : side % sides;
			let far = radius * (0.76 + hash(salt * 31 + seed * 7, row + seed) * 0.42);
			let height = (row / rows) * Math.PI;
			let angle = ((salt + (row % 2) * 0.5) / sides) * Math.PI * 2;
			return [
				middle[0] + Math.sin(height) * Math.cos(angle) * far * stretch[0],
				middle[1] + Math.sin(height) * Math.sin(angle) * far * stretch[1],
				middle[2] - Math.cos(height) * far * stretch[2],
			];
		};
		for (let row = 0; row < rows; row++) {
			for (let side = 0; side < sides; side++) {
				let [a, b] = [placeAt(row, side), placeAt(row, side + 1)];
				let [c, d] = [placeAt(row + 1, side + 1), placeAt(row + 1, side)];
				if (row > 0) this.face([a, b, c], middle);
				if (row < rows - 1) this.face([a, c, d], middle);
			}
		}
	}

	/** Cloth that hangs around an upright line, in folds that open toward its hem. */
	drape(solid: Extract<Solid, { drape: unknown }>): void {
		let { arc, drape, folds = 0, lean = 0, rings, stretch = [1, 1, 1] } = solid;
		let sides = arc === undefined ? 26 : 14;
		let [middle, half] =
			arc === undefined ? [0, Math.PI] : arc.map((part) => (part * Math.PI) / 180);
		let [low, high] = [rings[0]![0], rings.at(-1)![0]];
		let placeAt = (ring: number, side: number): Point => {
			let [height, radius] = rings[Math.max(0, Math.min(rings.length - 1, ring))]!;
			let angle = middle! + ((side / sides) * 2 - 1) * half!;
			let open = ((high - height) / (high - low)) ** 1.5;
			let wave = 1 + Math.cos(angle * folds + Math.sin(angle * 2) * 1.3) * 0.075 * open;
			return [
				drape[0] + Math.cos(angle) * radius * wave * stretch[0] + height * lean,
				drape[1] + Math.sin(angle) * radius * wave * stretch[1],
				drape[2] + height,
			];
		};
		let cornerAt = (ring: number, side: number): Corner => {
			let across = plus(placeAt(ring, side + 0.5), placeAt(ring, side - 0.5), -1);
			let [below, above] = [Math.max(0, ring - 1), Math.min(rings.length - 1, ring + 1)];
			let up = plus(placeAt(above, side), placeAt(below, side), -1);
			return [
				placeAt(ring, side),
				unit(cross(across, up)),
				(side / sides) * half! * 0.24,
				rings[ring]![0],
			];
		};
		let corners = rings.map((_, ring) => {
			return Array.from({ length: sides + 1 }, (__, side) => cornerAt(ring, side));
		});
		for (let ring = 1; ring < rings.length; ring++) {
			let [below, above] = [corners[ring - 1]!, corners[ring]!];
			for (let side = 0; side < sides; side++) {
				let [a, b] = [below[side]!, below[side + 1]!];
				let [c, d] = [above[side + 1]!, above[side]!];
				this.triangle(a, b, c);
				this.triangle(a, c, d);
			}
		}
	}

	/** The two sides of a ship, its edge, and its floor. */
	hull({ deck, flare = 0.7, hull: [x, y, z], ribs }: Extract<Solid, { hull: unknown }>): void {
		let steps = 4;
		/** A place on the skin: a rib, how far up it from 0 to 1, and a side of the ship. */
		let skin = (index: number, part: number, side: number): Point => {
			let [at, half, low, high] = ribs[Math.max(0, Math.min(ribs.length - 1, index))]!;
			let wide = half * (flare + (1 - flare) * Math.sin((part * Math.PI) / 2));
			return [x + at, y + side * wide, z + low + (high - low) * part];
		};
		for (let side of [1, -1]) {
			let cornerAt = (index: number, step: number): Corner => {
				let point = skin(index, step / steps, side);
				let along = plus(
					skin(index + 1, step / steps, side),
					skin(index - 1, step / steps, side),
					-1,
				);
				let up = plus(
					skin(index, Math.min(1, (step + 1) / steps), side),
					skin(index, Math.max(0, (step - 1) / steps), side),
					-1,
				);
				let normal = unit(cross(along, up));
				if (normal[1] * side < 0) normal = [-normal[0], -normal[1], -normal[2]];
				return [point, normal, point[2] * 1.7, point[0]];
			};
			for (let index = 1; index < ribs.length; index++) {
				for (let step = 0; step < steps; step++) {
					let [a, b] = [cornerAt(index - 1, step), cornerAt(index, step)];
					let [c, d] = [cornerAt(index, step + 1), cornerAt(index - 1, step + 1)];
					this.triangle(a, b, c);
					this.triangle(a, c, d);
				}
			}
			if (deck === undefined) continue;
			/** The edge, the inside of the skin, and half of the floor. */
			let inner = (index: number, down: number): Point => {
				let [px, py, pz] = skin(index, 1, side);
				return [px, y + (py - y) * 0.9, pz - down];
			};
			let flat = (points: Point[], normal: Point, isFloor: boolean) => {
				let corners = points.map((point): Corner => {
					return [point, normal, isFloor ? point[1] : point[2], point[0]];
				}) as [Corner, Corner, Corner, Corner];
				this.triangle(corners[0], corners[1], corners[2]);
				this.triangle(corners[0], corners[2], corners[3]);
			};
			for (let index = 1; index < ribs.length; index++) {
				let [one, two] = [index - 1, index];
				flat(
					[skin(one, 1, side), skin(two, 1, side), inner(two, 0), inner(one, 0)],
					[0, 0, 1],
					true,
				);
				flat(
					[inner(one, 0), inner(two, 0), inner(two, deck), inner(one, deck)],
					[0, -side, 0],
					false,
				);
				let [far, near] = [inner(two, deck), inner(one, deck)];
				flat([near, far, [far[0], y, far[2]], [near[0], y, near[2]]], [0, 0, 1], true);
			}
		}
		for (let [index, way] of [
			[0, 1],
			[ribs.length - 1, -1],
		] as const) {
			let parts = Array.from({ length: steps + 1 }, (_, step) => step / steps);
			let outline = [
				...parts.toReversed().map((part) => skin(index, part, 1)),
				...parts.map((part) => skin(index, part, -1)),
			];
			let [px, , pz] = outline[steps]!;
			this.face([...outline.slice(steps), ...outline.slice(0, steps)], [px + way, y, pz], true);
		}
	}

	/** Cloth between four corners, seen from both sides. */
	sail({ belly = 0, sail: [a, b, c, d] }: Extract<Solid, { sail: unknown }>): void {
		let steps = 6;
		let away = unit(cross(plus(c, a, -1), plus(d, b, -1)));
		let placeAt = (across: number, up: number): Point => {
			let low = plus(plus([0, 0, 0], a, 1 - across), b, across);
			let high = plus(plus([0, 0, 0], d, 1 - across), c, across);
			let blown = Math.sin(across * Math.PI) * Math.sin((0.12 + up * 0.88) * Math.PI) * belly;
			return plus(plus(plus([0, 0, 0], low, 1 - up), high, up), away, blown);
		};
		let [wide, tall] = [Math.hypot(...plus(b, a, -1)), Math.hypot(...plus(d, a, -1))];
		for (let face of [1, -1]) {
			let cornerAt = (column: number, row: number): Corner => {
				let [across, up] = [column / steps, row / steps];
				let step = 0.04;
				let normal = unit(
					cross(
						plus(placeAt(across + step, up), placeAt(across - step, up), -1),
						plus(placeAt(across, up + step), placeAt(across, up - step), -1),
					),
				);
				let turned: Point =
					dot(normal, away) * face < 0 ? [-normal[0], -normal[1], -normal[2]] : normal;
				return [plus(placeAt(across, up), away, face * 0.008), turned, across * wide, up * tall];
			};
			for (let row = 0; row < steps; row++) {
				for (let column = 0; column < steps; column++) {
					let [one, two] = [cornerAt(column, row), cornerAt(column + 1, row)];
					let [three, four] = [cornerAt(column + 1, row + 1), cornerAt(column, row + 1)];
					this.triangle(one, two, three);
					this.triangle(one, three, four);
				}
			}
		}
	}

	/** Leaves over a ball, each turned its own way but lit as part of the whole. */
	leaves([x, y, z, radius]: [number, number, number, number], size: number, seed: number): void {
		let count = Math.round(((radius * radius) / (size * size)) * 9);
		for (let index = 0; index < count; index++) {
			let salt = seed * 977 + index;
			let height = 1 - (2 * (index + 0.5)) / count;
			let angle = index * 2.39996 + hash(salt, 1);
			let flat = Math.sqrt(1 - height * height);
			let way: Point = [Math.cos(angle) * flat, Math.sin(angle) * flat, height];
			let far = radius * (0.72 + hash(salt, 2) * 0.36);
			let middle: Point = [x + way[0] * far, y + way[1] * far, z + way[2] * far * 0.86];
			let lean = unit([
				way[0] + hash(salt, 3) * 1.6 - 0.8,
				way[1] + hash(salt, 4) * 1.6 - 0.8,
				way[2] + hash(salt, 5) * 1.4 - 0.4,
			]);
			let [across, up] = waysOn(lean);
			let long = size * (0.75 + hash(salt, 6) * 0.6);
			let spin = hash(salt, 7) * 6.28;
			let along = plus(plus([0, 0, 0], across, Math.cos(spin)), up, Math.sin(spin));
			let side = cross(lean, along);
			let normal = unit(plus(way, lean, 0.55));
			let tone = hash(salt, 8);
			let corner = (a: number, b: number): Corner => [
				plus(plus(middle, along, a * long), side, b * long),
				normal,
				tone,
				a,
			];
			let [tail, left, tip, right] = [
				corner(-1, 0),
				corner(0.1, 0.55),
				corner(1, 0),
				corner(0.1, -0.55),
			];
			this.triangle(tail, left, tip);
			this.triangle(tail, tip, right);
		}
	}

	build(): Mesh {
		return {
			points: new Float32Array(this.points),
			normals: new Float32Array(this.normals),
			places: new Float32Array(this.places),
			owners: new Uint16Array(this.owners),
			surfaces: this.surfaces,
		};
	}
}

/** The rings of half a ball, its flat side at a place on the axis. */
function halfBall(at: number, radius: number, way: 1 | -1, steps: number): Ring[] {
	let rings = Array.from({ length: steps + 1 }, (_, step) => {
		let angle = (step / steps) * (Math.PI / 2);
		let [out, along] = [Math.cos(angle), Math.sin(angle) * way];
		return { at: at + along * radius, radius: step === steps ? 0 : out * radius, along, out };
	});
	return way === 1 ? rings : rings.toReversed();
}

/** The sides of a round solid that gets thinner, and the lids that close it. */
function frustum(low: number, high: number, height: number): Ring[] {
	let slope = Math.hypot(height, low - high) || 1;
	let lean = { along: (low - high) / slope, out: height / slope };
	return [
		{ at: 0, radius: 0, along: -1, out: 0 },
		{ at: 0, radius: low, along: -1, out: 0 },
		{ at: 0, radius: low, ...lean },
		{ at: height, radius: high, ...lean },
		{ at: height, radius: high, along: 1, out: 0 },
		{ at: height, radius: 0, along: 1, out: 0 },
	];
}

/** The four corners of a rectangle at a height, turned around its middle. */
function rectangle(
	[x, y, z]: Point,
	[width, depth]: [number, number],
	turn = 0,
): [Point, Point, Point, Point] {
	let [cos, sin] = [Math.cos(turn), Math.sin(turn)];
	let corner = (sx: number, sy: number): Point => {
		let [dx, dy] = [(sx * width) / 2, (sy * depth) / 2];
		return [x + dx * cos - dy * sin, y + dx * sin + dy * cos, z];
	};
	return [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)];
}

const UP: Point = [0, 0, 1];

/** How thick the cover of a roof is, and how far its end wall stands back from its edge. */
const COVER = 0.07;
const EAVE = 0.07;

/** A roof of two slopes: a cover with its own thickness over a wall that fills the ends. */
function addRoof(builder: Builder, solid: Extract<Solid, { roof: unknown }>): void {
	let [x, y, z, width, depth, height] = solid.roof;
	let isAlongX = solid.along === "x";
	let [long, wide] = isAlongX ? [width, depth] : [depth, width];
	let at = (along: number, across: number, up: number): Point =>
		isAlongX ? [x + along, y + across, z + up] : [x + across, y + along, z + up];
	let hip = Math.min(solid.hip ?? 0, long / 2);
	let half = long / 2;
	let ridge = half - hip;
	let peak = height;
	if (hip > 0) {
		let inside = at(0, 0, 0);
		let [a, b, c, d] = [
			at(-half, -wide / 2, 0),
			at(half, -wide / 2, 0),
			at(half, wide / 2, 0),
			at(-half, wide / 2, 0),
		];
		let [one, two] = [at(-ridge, 0, peak), at(ridge, 0, peak)];
		builder.face([a, b, two, one], inside);
		builder.face([c, d, one, two], inside);
		builder.face([b, c, two], inside);
		builder.face([d, a, one], inside);
		return;
	}
	for (let side of [-1, 1]) {
		let edge = (along: number, down: number): Point[] => [
			at(along, (side * wide) / 2, -down),
			at(along, 0, peak - down),
		];
		let [a, b] = edge(-half, 0) as [Point, Point];
		let [d, c] = edge(half, 0) as [Point, Point];
		let [e, f] = edge(-half, COVER) as [Point, Point];
		let [h, g] = edge(half, COVER) as [Point, Point];
		builder.block([e, f, g, h], [a, b, c, d]);
	}
	builder.use(solid.gable ?? solid.color, solid.gable === undefined ? solid.material : "plaster");
	let end = half - EAVE;
	let foot = wide / 2 - EAVE;
	let top = peak * (1 - EAVE / (wide / 2)) - COVER;
	for (let way of [-1, 1]) {
		builder.face(
			[at(way * end, -foot, 0), at(way * end, foot, 0), at(way * end, 0, top)],
			at(0, 0, 0),
		);
	}
}

/** The rings from the middle of a ball to its end, fewer the smaller it is on the page. */
function stepsOf(radius: number): number {
	if (radius > 0.12) return 6;
	return radius > 0.03 ? 3 : 2;
}

/** Adds one solid. */
function add(builder: Builder, solid: Solid, index: number): void {
	builder.use(solid.color, solid.material);
	if ("box" in solid) {
		let [x, y, z, width, depth, height] = solid.box;
		let turn = ((solid.turn ?? 0) * Math.PI) / 180;
		let isGrained = solid.material === "wood";
		let low = rectangle([x, y, z], [width, depth], turn);
		builder.block(low, rectangle([x, y, z + height], [width, depth], turn), isGrained);
	} else if ("ball" in solid) {
		let [x, y, z, radius] = solid.ball;
		if (solid.leaf !== undefined) {
			builder.leaves(solid.ball, solid.leaf, index + 1);
			/** Something dark inside, so no sky shows between the leaves. */
			radius *= 0.74;
		}
		if (solid.isJagged === true) {
			builder.rock([x, y, z], radius, solid.stretch, index);
			return;
		}
		let steps = stepsOf(radius);
		let rings = [...halfBall(0, radius, -1, steps), ...halfBall(0, radius, 1, steps)];
		builder.turned([x, y, z], UP, rings, solid.stretch);
	} else if ("limb" in solid) {
		let [x1, y1, z1, x2, y2, z2, radius] = solid.limb;
		let way: Point = [x2 - x1, y2 - y1, z2 - z1];
		let steps = radius > 0.12 ? 5 : 2;
		builder.turned([x1, y1, z1], unit(way), [
			...halfBall(0, radius, -1, steps),
			...halfBall(Math.hypot(...way), solid.end ?? radius, 1, steps),
		]);
	} else if ("dome" in solid) {
		let [x, y, z, radius] = solid.dome;
		builder.turned([x, y, z], UP, halfBall(0, radius, 1, 6), solid.stretch);
	} else if ("cone" in solid) {
		let [x, y, z, radius, height] = solid.cone;
		builder.turned([x, y, z], UP, frustum(radius, 0.001, height));
	} else if ("tube" in solid) {
		let [x, y, z, radius, height] = solid.tube;
		builder.turned([x, y, z], UP, frustum(radius, solid.end ?? radius, height), solid.stretch);
	} else if ("drape" in solid) {
		builder.drape(solid);
	} else if ("wheel" in solid) {
		addWheel(builder, solid);
	} else if ("hull" in solid) {
		builder.hull(solid);
	} else if ("sail" in solid) {
		builder.sail(solid);
	} else if ("roof" in solid) addRoof(builder, solid);
	else if ("pyramid" in solid) {
		let [x, y, z, width, depth, height] = solid.pyramid;
		let base = rectangle([x, y, z], [width, depth]);
		for (let side = 0; side < 4; side++) {
			builder.face([base[side]!, base[(side + 1) % 4]!, [x, y, z + height]], [x, y, z]);
		}
	}
}

/** A wheel standing along x: a rim, spokes and a hub, or a full disc. */
function addWheel(builder: Builder, solid: Extract<Solid, { wheel: unknown }>): void {
	let [x, y, z, radius] = solid.wheel;
	let thick = Math.min(0.05, radius * 0.3);
	let axis: Point = [0, 1, 0];
	let from: Point = [x, y - thick / 2, z];
	if (solid.spokes === undefined) {
		builder.turned(from, axis, frustum(radius, radius, thick));
		return;
	}
	let inner = radius * 0.78;
	builder.turned(from, axis, [
		{ at: 0, radius: inner, along: 0, out: -1 },
		{ at: 0, radius: inner, along: -1, out: 0 },
		{ at: 0, radius, along: -1, out: 0 },
		{ at: 0, radius, along: 0, out: 1 },
		{ at: thick, radius, along: 0, out: 1 },
		{ at: thick, radius, along: 1, out: 0 },
		{ at: thick, radius: inner, along: 1, out: 0 },
		{ at: thick, radius: inner, along: 0, out: -1 },
		{ at: 0, radius: inner, along: 0, out: -1 },
	]);
	builder.turned([x, y - thick, z], axis, frustum(radius * 0.2, radius * 0.2, thick * 2));
	for (let spoke = 0; spoke < solid.spokes; spoke++) {
		let angle = (spoke / solid.spokes) * Math.PI * 2;
		let way: Point = [Math.cos(angle), 0, Math.sin(angle)];
		builder.turned([x, y, z], way, frustum(thick * 0.4, thick * 0.4, inner));
	}
}

/** The triangles of a few solids. */
export function meshOf(solids: ReadonlyArray<Solid>, team: string): Mesh {
	let builder = new Builder(team);
	for (let [index, solid] of solids.entries()) add(builder, solid, index);
	return builder.build();
}
