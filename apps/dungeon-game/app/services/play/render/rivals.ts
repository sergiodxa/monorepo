/**
 * What tells a rival from any other foe: its name with a skull for each time it beat the character, and
 * the first thing it took, carried where it can be seen.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Holding, Rival } from "~/app/services/game/rivals/state";
import type { Foe } from "~/app/services/game/types";

import { isAwake } from "~/app/services/game/foes";
import { rivalOf } from "~/app/services/game/rivals/rivals";
import { place, sizeOf, snap } from "~/resources/art/sprite";

import type { Area } from "../bubbles";

import { grownBy } from "../foe-size";
import { iconFor } from "../items";
import { widthOf, write } from "../lettering";

import type { Brush, Scene } from "./scene";
import type { Naming } from "./titles";

import { scaleOf } from "./creatures";
import { nameOf } from "./loot";
import { isCreature } from "./studio";
import { middleOf, TITLED, titleNow, writeTitle } from "./titles";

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

/** Where the things a slime king took float in it, by shares of the largest one: across, up, and how they bob. */
const AFLOAT = [
	{ x: -14, y: 20, turn: 0 },
	{ x: 13, y: 26, turn: 2.1 },
	{ x: 1, y: 13, turn: 4.2 },
] as const;

/** Draws all that a slime king took inside of it, floating in its jelly, which leaves them a little pale. */
function drawAfloat({ context }: Brush, { artwork, time }: Scene, foe: Foe, holds: Holding): void {
	if (foe.mind?.hidden === true) return;
	let pictures = holds.items.map((item) => artwork.dropped(nameOf(item), () => iconFor(item)));
	if (holds.count > 0) pictures.push(artwork.crystals[1] ?? null);
	let size = scaleOf(foe);
	context.save();
	context.globalAlpha = 0.82;
	for (let [index, { turn, x, y }] of AFLOAT.entries()) {
		let picture = pictures[index] ?? null;
		if (picture === null) continue;
		let { height, width } = sizeOf(picture);
		let bob = Math.sin(time * 1.7 + turn) * 1.6;
		place(
			context,
			picture,
			snap(foe.x + x * size - width / 2),
			snap(foe.y - y * size + bob - height / 2),
		);
	}
	context.restore();
}

/** Draws what a rival took at its shoulder, away from where it looks, so its attacks never cover it. */
export function drawHoldings(brush: Brush, scene: Scene, foe: Foe): void {
	let { context } = brush;
	let { artwork, game } = scene;
	let holds = rivalOf(game.progress, foe)?.holds;
	if (holds === undefined) return;
	if (foe.slime !== undefined) return drawAfloat(brush, scene, foe, holds);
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

/** The baseline of a name over a foe, higher when its title goes under it. */
function baselineFor(top: number, title: string | null): number {
	let over = SKULL.length + ROW.under * 2 + (title === null ? 0 : TITLED.row);
	return Math.max(EDGE, Math.round(top) - over);
}

/** Half of the width of all that is over a rival. */
function halfOf({ name, rank }: Rival, title: string | null): number {
	return Math.max(widthOf(name), rank * ROW.skull, title === null ? 0 : widthOf(title)) / 2;
}

/** The room the name of a rival, its title and its skulls take, or null while they do not show. */
export function nameArea(
	scene: Naming,
	{ size }: Pick<Brush, "size">,
	foe: Foe,
	top: number,
): Area | null {
	let { game } = scene;
	let rival = rivalOf(game.progress, foe);
	if (rival === null || !isNamed(game, foe)) return null;
	let title = titleNow(scene, foe, rival);
	let baseline = baselineFor(top, title);
	let half = halfOf(rival, title);
	let middle = middleOf(size, game, foe.x, half * 2);
	return {
		left: middle - half,
		top: baseline - ROW.letters,
		right: middle + half,
		bottom: baseline + (title === null ? 0 : TITLED.row) + ROW.under + SKULL.length,
	};
}

/** Writes the name of a rival over its head, with its title as they meet and its skulls, once it is awake or the character is near. */
export function drawName(brush: Brush, scene: Scene, foe: Foe, top: number): void {
	let { context, size } = brush;
	let { game } = scene;
	let rival = rivalOf(game.progress, foe);
	if (rival === null || !isNamed(game, foe)) return;
	let { name, rank } = rival;
	let title = titleNow(scene, foe, rival);
	let baseline = baselineFor(top, title);
	let middle = middleOf(size, game, foe.x, halfOf(rival, title) * 2);
	let left = Math.round(middle - widthOf(name) / 2);
	let skulls = Math.round(middle - (rank * ROW.skull - 1) / 2);
	let row = baseline + (title === null ? 0 : TITLED.row);
	if (title !== null) writeTitle(brush, title, middle, row);
	let draw = (x: number, y: number) => {
		write(context, name, left + x, baseline + y);
	};
	let mark = (x: number, y: number) => {
		for (let one = 0; one < rank; one++) {
			for (let [line, keys] of SKULL.entries()) {
				for (let [column, key] of Array.from(keys).entries()) {
					if (key !== "#") continue;
					context.fillRect(skulls + one * ROW.skull + column + x, row + ROW.under + line + y, 1, 1);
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
