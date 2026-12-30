/**
 * The floodgate of the Sunken Temple in a room: the basin that marks how far its water reaches, the water as it
 * comes and goes, what warns of it, and how it sounds.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Basin } from "~/app/services/game/styles/temple/basin";
import type { Placement } from "~/resources/art/layout";

import { TILE } from "~/app/services/game/floor";
import { floodAt, mouthOf, wetTiles } from "~/app/services/game/styles/temple/basin";
import { snap } from "~/resources/art/sprite";
import { layTerrain } from "~/resources/art/strata/terrain";

import { nearness } from "../../event-sounds";
import { drawEffectAt } from "../studio";
import { warningPaint } from "../warning-paint";

import type { StyleStage } from "./stage";

import { cornerOf } from "./draw";

/** How many times the gate creaks before it opens, and the light that runs along the rim of the basin. */
const WARNING = { creaks: 3, paint: "#8ce8ff", late: "#ffffff" } as const;

/** How fast the water moves, in moments of its drawing each second. */
const FLOW = 5;

/** The sides of a tile, by where the next one is. */
const SIDES = [
	["n", 0, -1],
	["e", 1, 0],
	["s", 0, 1],
	["w", -1, 0],
] as const;

/** The tiles and rims of a basin. */
interface Edge {
	column: number;
	row: number;
	side: "n" | "e" | "s" | "w";
}

/** The water of each basin by how many of its tiles are wet, laid once and drawn every frame. */
const WATERS = new WeakMap<Basin, Map<number, ReadonlyArray<ReadonlyArray<Placement>>>>();

/** Where each basin ends. */
const EDGES = new WeakMap<Basin, Edge[]>();

/** The sides of the tiles of a basin that nothing of it is past. */
function edgesOf(basin: Basin): Edge[] {
	let known = EDGES.get(basin);
	if (known !== undefined) return known;
	let taken = new Set(basin.tiles.map(({ column, row }) => `${column},${row}`));
	let edges = basin.tiles.flatMap(({ column, row }) =>
		SIDES.filter(([, across, down]) => !taken.has(`${column + across},${row + down}`)).map(
			([side]): Edge => ({ column, row, side }),
		),
	);
	EDGES.set(basin, edges);
	return edges;
}

/** The tiles of the water over the first ones of a basin, at each of its moments. */
function watersOf(basin: Basin, wet: number): ReadonlyArray<ReadonlyArray<Placement>> {
	let kept = WATERS.get(basin) ?? new Map<number, ReadonlyArray<ReadonlyArray<Placement>>>();
	WATERS.set(basin, kept);
	let known = kept.get(wet);
	if (known !== undefined) return known;
	let rows = Array.from({ length: Math.max(...basin.tiles.map(({ row }) => row)) + 2 }, () =>
		Array.from({ length: Math.max(...basin.tiles.map(({ column }) => column)) + 2 }, () => "."),
	);
	for (let { column, row } of basin.tiles.slice(0, wet)) rows[row]![column] = "~";
	let laid = layTerrain(rows.map((row) => row.join(""))).flat.map((moment) =>
		moment.map((place) => ({ ...place, tile: place.tile.replace("water", "flood") })),
	);
	kept.set(wet, laid);
	return laid;
}

/** The detail in a room. */
export const TEMPLE_STAGE: StyleStage<Basin> = {
	sounds: ["temple-creak", "temple-flood", "temple-drain"],
	/** The gate, the basin and as much water as there is in it. */
	ground(brush, { clock, laid, put }) {
		let state = floodAt(laid, clock);
		let { column, row } = laid.gate;
		let gate = "reach" in state && state.kind !== "draining" ? "open" : "shut";
		for (let half of [0, 1]) {
			put(`gate-${gate}-${half}-upper`, cornerOf(column + half, row - 2));
			put(`gate-${gate}-${half}-lower`, cornerOf(column + half, row - 1));
		}
		for (let tile of laid.tiles) put("basin", cornerOf(tile.column, tile.row));
		for (let edge of edgesOf(laid)) put(`basin-${edge.side}`, cornerOf(edge.column, edge.row));
		let wet = wetTiles(laid, state);
		if (wet > 0)
			for (let { tile, x, y } of watersOf(laid, wet)[Math.floor(clock * FLOW) % 4]!)
				put(tile, { x, y });
		let mouth = mouthOf(laid);
		if (gate === "open") drawEffectAt(brush, "temple/pour", mouth, { time: clock });
		if (state.kind === "coming") drawEffectAt(brush, "temple/leak", mouth, { time: clock });
	},
	/** A light that runs along the rim of the basin, whole and white right before the water. */
	signs({ context, warnings }, { clock, laid }) {
		let state = floodAt(laid, clock);
		if (state.kind !== "coming") return;
		let { share } = state;
		context.save();
		let isLate = share > 0.7;
		context.fillStyle = warningPaint(warnings, isLate ? WARNING.late : WARNING.paint, isLate);
		for (let { column, row, side } of edgesOf(laid)) {
			let pulse = Math.sin(clock * (8 + share * 8) - (column + row) * 0.9);
			context.globalAlpha = Math.max(0.12, 0.3 + share * 0.45 + pulse * 0.25);
			let { x, y } = cornerOf(column, row);
			let isAcross = side === "n" || side === "s";
			let far = TILE - 1.5;
			let left = x + (side === "e" ? far : 0);
			let top = y + (side === "s" ? far : 0);
			context.fillRect(snap(left), snap(top), isAcross ? TILE : 1.5, isAcross ? 1.5 : TILE);
		}
		context.restore();
	},
	/** The light the water brings in with it. */
	lights({ clock, laid }) {
		let state = floodAt(laid, clock);
		if (state.kind === "dry") return [];
		let { x, y } = mouthOf(laid);
		let size = state.kind === "coming" ? 0.12 + state.share * 0.18 : 0.34;
		return [{ glow: "ice", x, y: y - 4, size }];
	},
	/** The gate as it gives way, the water as it breaks in and as it leaves. */
	hear({ hero }, { from, laid, to }) {
		let volume = nearness(hero, mouthOf(laid));
		let [before, now] = [floodAt(laid, from), floodAt(laid, to)];
		if (now.kind === "filling" && before.kind !== "filling")
			return [["temple-flood", 0.75 * volume]];
		if (now.kind === "draining" && before.kind !== "draining")
			return [["temple-drain", 0.5 * volume]];
		if (now.kind !== "coming") return [];
		let creaked = before.kind === "coming" ? Math.floor(before.share * WARNING.creaks) : -1;
		return Math.floor(now.share * WARNING.creaks) > creaked ? [["temple-creak", 0.6 * volume]] : [];
	},
};
