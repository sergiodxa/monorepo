/**
 * Draws every picture the game can ask for and packs them in sheets. It takes a few seconds, so it runs ahead
 * of time with `sdxc run art` and the browser only loads what it wrote. The same code always draws the same.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ClassId, Direction, FigureId, PieceId, Pose } from "~/app/services/game/types";

import type { Frame, Index, SheetId } from "./atlas";
import type { Drawing } from "./drawing";
import type { Poses } from "./figures/poses";

import { pack } from "./atlas";
import { cleric } from "./figures/cleric";
import { goblin } from "./figures/goblin";
import { mage } from "./figures/mage";
import { pose } from "./figures/rig";
import { skeleton } from "./figures/skeleton";
import { thief } from "./figures/thief";
import { troll } from "./figures/troll";
import { warrior } from "./figures/warrior";
import { ICONS, icon } from "./icons";
import { ANIMA_FRAMES, CORE_FRAMES, CORE_LEVELS, anima, core } from "./lights";
import { belongings, entrance, piece } from "./pieces";
import { render } from "./render";
import { stairs } from "./stairs";
import { PATTERN, floor, rock } from "./stone";

const FIGURES: Record<FigureId, Poses> = { goblin, skeleton, troll, warrior, mage, thief, cleric };
const PIECES: PieceId[] = ["chest", "nest", "spikes", "sticky"];
const CLASSES: ClassId[] = ["warrior", "mage", "thief", "cleric"];
const POSES: Pose[] = ["stand", "walk", "attack", "hurt", "work"];

/**
 * How a figure turns to look each way. Facing the camera it turns a little toward it, and its head a little
 * more, so the face is seen; from behind it follows the line of the floor exactly.
 */
const FACING: Record<Direction, { yaw: number; look: number }> = {
	"x+": { yaw: 0.25, look: 0.28 },
	"y+": { yaw: Math.PI / 2 - 0.25, look: -0.28 },
	"x-": { yaw: Math.PI, look: 0 },
	"y-": { yaw: -Math.PI / 2, look: 0 },
};

/** Builds a record with one value for each key. */
function record<Key extends string, Value>(
	keys: Key[],
	value: (key: Key) => Value,
): Record<Key, Value> {
	return Object.fromEntries(keys.map((key) => [key, value(key)])) as Record<Key, Value>;
}

/** Calls `make` with each number from zero, `count` times. */
function times<Value>(count: number, make: (index: number) => Value): Value[] {
	return Array.from({ length: count }, (_, index) => make(index));
}

/** Draws one pose of a figure looking one way. A figure that stands holds each breath for two frames. */
export function drawPose(id: FigureId, name: Pose, direction: Direction): Drawing[] {
	let figure = FIGURES[id];
	let { yaw, look } = FACING[direction];
	let drawings = figure[name].map((stance) =>
		render(pose(figure.body, stance, look), { yaw, seed: figure.seed }),
	);
	return name === "stand" ? drawings.flatMap((drawing) => [drawing, drawing]) : drawings;
}

/** Draws one tile of the pattern after another, row by row. */
function tiles(draw: (x: number, y: number) => Drawing): Drawing[] {
	return times(PATTERN * PATTERN, (index) => draw(index % PATTERN, Math.floor(index / PATTERN)));
}

/** Draws everything. */
export function drawAll(): Index<Drawing> {
	let directions = Object.keys(FACING) as Direction[];
	return {
		pattern: PATTERN,
		floor: tiles(floor),
		rock: record(["tall", "low", "buried"], (kind) => tiles((x, y) => rock(x, y, kind))),
		pieces: record(PIECES, (id) => record(["ready", "spent"], (state) => piece(id, state))),
		core: times(CORE_LEVELS, (level) => times(CORE_FRAMES, (frame) => core(level, frame))),
		entrance: entrance(),
		stairs: record(["down", "up"], stairs),
		animas: record(CLASSES, (id) => times(ANIMA_FRAMES, (frame) => anima(id, frame))),
		belongings: record(["gold", "gear"], belongings),
		icons: record(ICONS, icon),
		figures: record(Object.keys(FIGURES) as FigureId[], (id) =>
			record(POSES, (name) => record(directions, (to) => drawPose(id, name, to))),
		),
	};
}

/** Every drawing inside a part of the index. */
function drawingsIn(part: unknown): Drawing[] {
	if (typeof part !== "object" || part === null) return [];
	if ("data" in part) return [part as Drawing];
	return Object.values(part).flatMap(drawingsIn);
}

/** The same part of the index with each drawing replaced by its place. */
function placed(part: unknown, places: Map<Drawing, Frame>): unknown {
	if (typeof part !== "object" || part === null) return part;
	if ("data" in part) return places.get(part as Drawing);
	if (Array.isArray(part)) return part.map((item) => placed(item, places));
	return Object.fromEntries(Object.entries(part).map(([key, item]) => [key, placed(item, places)]));
}

/** Packs everything into sheets, with the index of where each picture went. */
export function packAll(all: Index<Drawing>): { sheets: Map<SheetId, Drawing>; index: Index } {
	let { figures, ...dungeon } = all;
	let sheets = new Map<SheetId, Drawing>();
	let everywhere = new Map<Drawing, Frame>();
	for (let [id, part] of Object.entries({ dungeon, ...figures })) {
		let { sheet, places } = pack(drawingsIn(part));
		sheets.set(id as SheetId, sheet);
		for (let [drawing, frame] of places) everywhere.set(drawing, frame);
	}
	return { sheets, index: placed(all, everywhere) as Index };
}
