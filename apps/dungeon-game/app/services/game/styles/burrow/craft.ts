/**
 * What the burrow does: ground that gives way under whoever stays on it, rats that run when one falls and the snares
 * of the kobolds.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Foe } from "../../types";
import type { StyleCraft } from "../craft";
import type { Patches } from "../crypt/patches";

import { mindOf } from "../../foes/mind";
import { isUnseen } from "../../foes/state";
import { isGreat } from "../../foes/stray";
import { trapBlow } from "../../last-blow";
import { trapPower } from "../../world/traps";
import { isOnPatch } from "../crypt/patches";
import { figuresOn } from "../detail";

import { SNARE } from "./kobold";
import { PANIC } from "./rat";
import { middleOf, SOFT_GROUND, tileUnder } from "./soft-ground";

/** The seconds each tile of a room has had somebody on it. */
const PRESSED = new WeakMap<Patches, Map<number, number>>();

/** How near a tile is to giving way, from 0 to 1, for the cracks that warn about it. */
export function strainOn(laid: Patches, tile: number): number {
	return Math.min(1, (PRESSED.get(laid)?.get(tile) ?? 0) / SOFT_GROUND.holds);
}

/** What the style does. */
export const BURROW_CRAFT: StyleCraft<Patches> = {
	/** Counts how long each tile holds somebody, and opens the ones that held for too long. */
	step(game, { laid, seconds, spent }) {
		let before = PRESSED.get(laid) ?? new Map<number, number>();
		let pressed = new Map<number, number>();
		for (let one of figuresOn(game)) {
			let tile = tileUnder(laid, one);
			if (!isOnPatch(laid, one) || spent.includes(tile)) continue;
			pressed.set(tile, (before.get(tile) ?? 0) + seconds);
		}
		PRESSED.set(laid, pressed);
		for (let [tile, held] of pressed) {
			if (held < SOFT_GROUND.holds) continue;
			pressed.delete(tile);
			spent.push(tile);
			(game.room.bursts ??= []).push({
				...middleOf(laid, tile),
				kind: "rubble",
				radius: SOFT_GROUND.radius,
				time: 0,
				lands: SOFT_GROUND.falls,
				lasts: 0,
				power: trapPower(game.floor, SOFT_GROUND.power),
				effects: { slow: SOFT_GROUND.slows },
				tied: false,
				follows: false,
				by: trapBlow("burrow"),
				foes: SOFT_GROUND.foes,
				damage: "earth",
			});
		}
	},
	monsters: {
		rat: {
			/** Scares off the rats that saw it fall, unless a giant one or their king is there to keep them. */
			fall(game, fallen) {
				let isNear = ({ x, y }: Pick<Foe, "x" | "y">) =>
					Math.hypot(x - fallen.x, y - fallen.y) <= PANIC.near;
				let isLed = game.room.foes.some(
					({ species, ...at }) => species === "rat-king" || (species === "giant-rat" && isNear(at)),
				);
				if (isLed) return;
				for (let other of game.room.foes) {
					if (other.species !== fallen.species || isUnseen(other) || isGreat(other)) continue;
					if (!isNear(other)) continue;
					mindOf(other).afraid = { left: PANIC.lasts, isBare: false, spreads: false };
				}
			},
		},
		kobold: {
			/** Has its snares hold back any other foe that steps on them. */
			step(game, foe) {
				let snares = mindOf(foe).marks.filter(
					({ kind, lands, time }) => kind === "snare" && time >= lands,
				);
				for (let { radius, x, y } of snares) {
					for (let other of game.room.foes) {
						if (other === foe || Math.hypot(other.x - x, other.y - y) > radius) continue;
						other.slowed = Math.max(other.slowed, SNARE.slows);
					}
				}
				return false;
			},
		},
	},
};
