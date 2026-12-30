/**
 * The poisoned pools of the nest in a room: the pools themselves, the fumes over them, the green light they give and
 * how they bubble when somebody is close.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Pools } from "~/app/services/game/styles/reef/pools";
import type { Vector } from "~/app/services/game/types";
import type { Placement } from "~/resources/art/layout";

import { TILE } from "~/app/services/game/floor";
import { layTerrain } from "~/resources/art/strata/terrain";

import { nearness } from "../../event-sounds";
import { drawEffectAt } from "../studio";

import type { StyleStage } from "./stage";

/** How fast the pools move, in moments of their drawing each second, and the seconds between two bubbles heard. */
const FLOW = 3;
const BUBBLES = 2.4;

/** How far from each other the lights and the fumes of a pool are, in pixels. */
const APART = 30;

/** What a room needs to draw its pools. */
interface Laid {
	moments: ReadonlyArray<ReadonlyArray<Placement>>;
	/** The middle of some of their tiles, spread over all of them. */
	spots: ReadonlyArray<Vector>;
}

/** The pools of each room, laid once. */
const LAID = new WeakMap<Pools, Laid>();

/** The pools as tiles, and where their light and their fumes come from. */
function laidOf(pools: Pools): Laid {
	let known = LAID.get(pools);
	if (known !== undefined) return known;
	let rows = Array.from({ length: Math.max(...pools.tiles.map(({ row }) => row)) + 2 }, () =>
		Array.from({ length: Math.max(...pools.tiles.map(({ column }) => column)) + 2 }, () => "."),
	);
	for (let { column, row } of pools.tiles) rows[row]![column] = "%";
	let moments = layTerrain(rows.map((row) => row.join(""))).flat.map((moment) =>
		moment.map((place) => ({ ...place, tile: place.tile.replace("poison", "bane") })),
	);
	let spots: Vector[] = [];
	for (let { column, row } of pools.tiles) {
		let at = { x: (column + 0.5) * TILE, y: (row + 0.5) * TILE };
		if (spots.every(({ x, y }) => Math.hypot(x - at.x, y - at.y) > APART)) spots.push(at);
	}
	let laid = { moments, spots };
	LAID.set(pools, laid);
	return laid;
}

/** The detail in a room. */
export const REEF_STAGE: StyleStage<Pools> = {
	sounds: ["reef-bubbles"],
	/** The pools, over the sand. */
	ground(_brush, { laid, put, scene }) {
		let { moments } = laidOf(laid);
		for (let { tile, x, y } of moments[Math.floor(scene.time * FLOW) % moments.length]!)
			put(tile, { x, y });
	},
	/** The fumes, each at its turn. */
	standing(brush, { laid, scene }) {
		return laidOf(laid).spots.map((at, index) => ({
			y: at.y + TILE / 2,
			draw: () => drawEffectAt(brush, "reef/fumes", at, { time: scene.time + index * 0.7 }),
		}));
	},
	/** A green glow, which gives them away in the dark. */
	lights({ laid }) {
		return laidOf(laid).spots.map(({ x, y }) => ({ glow: "nature", x, y, size: 0.16 }));
	},
	/** A bubble now and then, louder the closer the pool is. */
	hear({ hero }, { from, laid, to }) {
		if (Math.floor(from / BUBBLES) === Math.floor(to / BUBBLES)) return [];
		let volume = Math.max(...laidOf(laid).spots.map((at) => nearness(hero, at)));
		return [["reef-bubbles", 0.35 * volume]];
	},
};
