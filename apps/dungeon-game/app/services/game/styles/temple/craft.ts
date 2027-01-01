/**
 * What the Sunken Temple does step by step: the water that comes and goes, and the hymn of the Tide Priest, which
 * reaches only those who stand in it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleCraft } from "../craft";

import { mindOf } from "../../foes/mind";
import { companyOf } from "../../foes/state";
import { groundAt } from "../../world/conditions";
import { TILE } from "../../world/geometry";
import { strikeWithDetail } from "../detail";

import type { Basin } from "./basin";

import { FLOOD, floodAt, mouthOf, wetTiles } from "./basin";
import { HYMN } from "./tide-priest";

/** How far from the gate its first gush hits, to each side and down, in pixels. */
const GUSH = { half: 20, deep: 40, lasts: 0.35 } as const;

/** Whom the gush of each flood has already hit, by its basin. */
const SOAKED = new WeakMap<Basin, { pass: number; struck: Set<object> }>();

/** What the style does. */
export const TEMPLE_CRAFT: StyleCraft<Basin> = {
	/** Covers the basin with water that slows and carries lightning as any other, and gives its floor back. */
	step(game, { laid, to }) {
		let { world } = game.room;
		if (world === undefined) return;
		let state = floodAt(laid, to);
		let wet = wetTiles(laid, state);
		if (wet > 0) world.bed ??= world.ground;
		if (world.bed !== undefined) {
			let rows = world.bed.map((row) => Array.from(row));
			for (let { column, row } of laid.tiles.slice(0, wet)) rows[row]![column] = "~";
			world.ground = rows.map((row) => row.join(""));
			if (wet === 0) delete world.bed;
		}
		if (state.kind !== "filling" || state.reach / FLOOD.runs > GUSH.lasts) return;
		let soaked = SOAKED.get(laid);
		if (soaked?.pass !== state.pass) soaked = { pass: state.pass, struck: new Set() };
		SOAKED.set(laid, soaked);
		let { struck } = soaked;
		let gate = mouthOf(laid);
		let reached = strikeWithDetail(
			game,
			{
				damage: "blunt",
				look: "wave",
				direction: { x: 0, y: 1 },
				power: FLOOD.power,
				strong: false,
				effects: { drag: -FLOOD.push, push: 1 },
			},
			(one) =>
				!struck.has(one) &&
				Math.abs(one.x - gate.x) <= GUSH.half &&
				one.y >= gate.y - TILE / 2 &&
				one.y <= gate.y + GUSH.deep,
		);
		for (let one of reached) struck.add(one);
	},
	monsters: {
		"tide-priest": {
			/** Sings only while somebody of theirs stands in water, and strengthens nobody else. */
			step(game, foe, seconds) {
				let mind = mindOf(foe);
				let soaked = companyOf(game, foe).filter((other) => groundAt(game.room, other) === "~");
				let { action } = foe;
				if (action.kind !== "act" || action.move !== HYMN.id) {
					let left = mind.cooldowns.get(HYMN.id) ?? 0;
					if (soaked.length === 0) mind.cooldowns.set(HYMN.id, Math.max(left, HYMN.waits));
					return false;
				}
				if (action.time + seconds < action.length) return false;
				for (let other of soaked) mindOf(other).roused = HYMN.rouses;
				game.emit("called", foe);
				foe.action = { kind: "rest", time: 0, length: HYMN.rest };
				return true;
			},
		},
	},
};
