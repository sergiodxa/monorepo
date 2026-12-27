/**
 * What the floor itself is about to do to whoever stands on it: the cart whose bell rings, the crack that swells,
 * the gate about to open, and whatever lies there with its fuse lit. Everything is read from what the page shows.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../services/game/engine";
import type { Vector } from "../services/game/types";

import { clockOf } from "../services/game/below";
import { directionTo } from "../services/game/combat";
import { CART, cartAt } from "../services/game/styles/mine/rails";
import { MINE } from "../services/game/styles/mine/style";
import { crackAt, JET } from "../services/game/styles/rivers/jets";
import { RIVERS } from "../services/game/styles/rivers/style";
import { laidIn } from "../services/game/styles/style";
import { floodAt, FLOOD, mouthOf } from "../services/game/styles/temple/basin";
import { TEMPLE } from "../services/game/styles/temple/style";
import { TILE } from "../services/game/world/geometry";

/** A place of the room that will hurt whoever is on it. */
export interface Hazard {
	/** What it comes from, which stays the same until it is over, so a player notices it once or never. */
	source: object | string;
	/** Seconds until it hurts whoever stands on a point, zero while it does, and infinity where it never will. */
	left: (at: Vector) => number;
	/** The way out from a point it covers. */
	wayOut: (at: Vector) => Vector;
}

/** The space somebody leaves between their feet and what hurts, in pixels. */
const MARGIN = 5;

/** A round hazard. */
function around(source: object | string, middle: Vector, radius: number, left: number): Hazard {
	return {
		source,
		left: ({ x, y }) =>
			Math.hypot(x - middle.x, y - middle.y) <= radius + MARGIN ? Math.max(0, left) : Infinity,
		wayOut: (at) =>
			Math.hypot(at.x - middle.x, at.y - middle.y) < 2 ? { x: 0, y: 1 } : directionTo(middle, at),
	};
}

/** The cart, from the first bell until it leaves the room. */
function cartIn({ floor, room }: Game): Hazard[] {
	let rails = laidIn(room, MINE);
	if (rails === null) return [];
	let clock = clockOf(room);
	let cart = cartAt(rails, clock);
	if (cart.kind === "away") return [];
	let { along, from, line, to } = rails;
	let { way } = cart;
	let begins = way === 1 ? from * TILE - CART.half : (to + 1) * TILE + CART.half;
	let front = cart.kind === "running" ? cart.at[along] : begins;
	let waits = cart.kind === "coming" ? (1 - cart.share) * CART.warning : 0;
	let middle = (line + 0.5) * TILE + (along === "x" ? 3 : 0);
	let across: "x" | "y" = along === "x" ? "y" : "x";
	let pass = Math.floor((clock - CART.first + CART.warning) / CART.every);
	return [
		{
			source: `cart/${floor}/${room.id}/${pass}`,
			left(at) {
				let ahead = (at[along] - front) * way + CART.half;
				if (Math.abs(at[across] - middle) > CART.half + MARGIN || ahead < 0) return Infinity;
				return waits + Math.max(0, ahead - CART.half * 2) / CART.speed;
			},
			wayOut(at) {
				let side = at[across] >= middle ? 1 : -1;
				return along === "x" ? { x: 0, y: side } : { x: side, y: 0 };
			},
		},
	];
}

/** The cracks that swell or spit. */
function jetsIn({ floor, room }: Game): Hazard[] {
	let cracks = laidIn(room, RIVERS);
	if (cracks === null) return [];
	let clock = clockOf(room);
	return cracks.at.flatMap((at, index) => {
		let crack = crackAt(cracks, index, clock);
		if (crack.kind === "quiet") return [];
		let left = crack.kind === "swelling" ? (1 - crack.share) * JET.warning : 0;
		let spits = clock + (crack.kind === "swelling" ? left : -crack.share * JET.lasts);
		let pass = Math.round((spits - JET.first) * 10);
		return [around(`jet/${floor}/${room.id}/${index}/${pass}`, at, JET.radius, left)];
	});
}

/** The first gush of the floodgate, while its warning lasts. */
function gushIn({ floor, room }: Game): Hazard[] {
	let basin = laidIn(room, TEMPLE);
	if (basin === null) return [];
	let clock = clockOf(room);
	let state = floodAt(basin, clock);
	if (state.kind !== "coming") return [];
	let gate = mouthOf(basin);
	let left = (1 - state.share) * FLOOD.warning;
	return [
		{
			source: `gush/${floor}/${room.id}/${Math.round((clock + left) / FLOOD.every)}`,
			left: ({ x, y }) => (Math.abs(x - gate.x) <= 24 && y <= gate.y + 44 ? left : Infinity),
			wayOut: ({ x }) => ({ x: x >= gate.x ? 1 : -1, y: 0 }),
		},
	];
}

/** What lies on the floor or flies to it, and bursts: spores, silk on fire, the charge of a Muki. */
function burstsIn({ room }: Game): Hazard[] {
	let bursts = (room.bursts ?? []).map((burst) =>
		around(burst, burst, burst.radius, burst.lands - burst.time),
	);
	let throws = (room.throws ?? [])
		.filter(({ comes, turned }) => !comes && !turned)
		.map((thing) => around(thing, thing.to, thing.radius, thing.flies + thing.fuse - thing.time));
	return [...bursts, ...throws];
}

/** Everything the floor of the room is about to do. */
export function hazardsOf(game: Game): Hazard[] {
	if (game.room.world === undefined) return burstsIn(game);
	return [...cartIn(game), ...jetsIn(game), ...gushIn(game), ...burstsIn(game)];
}
