/**
 * What tells a rival from any other foe: its name with a skull for each time it beat the character, and
 * the first thing it took, carried where it can be seen.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Foe } from "~/app/services/game/types";

import { isAwake } from "~/app/services/game/foes";
import { rivalOf } from "~/app/services/game/rivals/rivals";
import { place, sizeOf, snap } from "~/resources/art/sprite";

import type { Area } from "../bubbles";

import { grownBy } from "../foe-size";
import { iconFor } from "../items";
import { widthOf, write } from "../lettering";

import type { Brush, Scene } from "./scene";

import { scaleOf } from "./creatures";
import { nameOf } from "./loot";
import { isCreature } from "./studio";

/** A skull, one for each time the rival won. */
const SKULL = [".###.", "#.#.#", "#####", ".#.#."];

/** The color of the name by its rank, brighter as it grows, and the edge of everything here. */
const PAINT = {
	ranks: ["#ffd35a", "#ff9a4a", "#ff5a48"],
	skull: "#ece3cd",
	edge: "#1a1624",
} as const;

/** How far the character has to be to read the name of one that sleeps, in units: about their own light. */
const READS = 88;

/** Where what it carries goes from its feet, and how far to its side for its size. */
const LOAD = { lift: 13, side: 12 } as const;

/** The width of a skull with the gap after it, and how far its row goes under the name, in units. */
const ROW = { skull: 6, under: 2, letters: 10 } as const;

/** Where a name may go at the highest and closest to the walls, in units of the room. */
const EDGE = 10;

/** The dark around the letters, one unit to each side. */
const AROUND = [-1, 0, 1].flatMap((x) => [-1, 0, 1].map((y) => ({ x, y })));

/** Draws what a rival took at its shoulder, away from where it looks, so its attacks never cover it. */
export function drawHoldings({ context }: Brush, { artwork, game }: Scene, foe: Foe): void {
	let holds = rivalOf(game.progress, foe)?.holds;
	if (holds === undefined) return;
	let [item] = holds.items;
	let picture =
		item === undefined
			? (artwork.crystals[holds.count > 0 ? 1 : -1] ?? null)
			: artwork.dropped(nameOf(item), () => iconFor(item));
	if (picture === null) return;
	let side = foe.facing === "left" ? 1 : -1;
	let { height, width } = sizeOf(picture);
	let size = isCreature(foe.species) ? scaleOf(foe) : grownBy(foe);
	let x = snap(foe.x + side * LOAD.side * size - width / 2);
	place(context, picture, x, snap(foe.y - LOAD.lift * size - height / 2));
}

/** Whether the name of a rival shows: it is awake, or the character is near. */
function isNamed({ hero }: Pick<Scene["game"], "hero">, foe: Foe): boolean {
	return isAwake(foe) || Math.hypot(foe.x - hero.x, foe.y - hero.y) <= READS;
}

/** The room the name of a rival and its skulls take, or null while they do not show. */
export function nameArea({ game }: Pick<Scene, "game">, foe: Foe, top: number): Area | null {
	let rival = rivalOf(game.progress, foe);
	if (rival === null || !isNamed(game, foe)) return null;
	let baseline = Math.max(EDGE, Math.round(top) - SKULL.length - ROW.under * 2);
	let half = Math.max(widthOf(rival.name), rival.rank * ROW.skull) / 2;
	return {
		left: foe.x - half,
		top: baseline - ROW.letters,
		right: foe.x + half,
		bottom: baseline + ROW.under + SKULL.length,
	};
}

/** Writes the name of a rival over its head, with its skulls, once it is awake or the character is near. */
export function drawName({ context }: Brush, { game }: Scene, foe: Foe, top: number): void {
	let rival = rivalOf(game.progress, foe);
	if (rival === null || !isNamed(game, foe)) return;
	let { name, rank } = rival;
	let baseline = Math.max(EDGE, Math.round(top) - SKULL.length - ROW.under * 2);
	let left = Math.round(foe.x - widthOf(name) / 2);
	let skulls = Math.round(foe.x - (rank * ROW.skull - 1) / 2);
	let draw = (x: number, y: number) => {
		write(context, name, left + x, baseline + y);
	};
	let mark = (x: number, y: number) => {
		for (let one = 0; one < rank; one++) {
			for (let [row, keys] of SKULL.entries()) {
				for (let [column, key] of Array.from(keys).entries()) {
					if (key !== "#") continue;
					context.fillRect(
						skulls + one * ROW.skull + column + x,
						baseline + ROW.under + row + y,
						1,
						1,
					);
				}
			}
		}
	};
	context.fillStyle = PAINT.edge;
	for (let { x, y } of AROUND) {
		draw(x, y);
		mark(x, y);
	}
	context.fillStyle = PAINT.ranks[rank - 1]!;
	draw(0, 0);
	context.fillStyle = PAINT.skull;
	mark(0, 0);
}
