/**
 * The inn of the adventurers at each of its stages: closed with boards, under repair behind a scaffold,
 * open, and full of light. The walls and the roof are the same ones all along, so it is always the same
 * house that gets better.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { InnStage } from "~/app/services/game/inn";
import type { Building, Vector } from "~/app/services/game/types";

import type { Tiles } from "../tileset";

import { cut, cutFrames, join, named } from "../tileset";

import type { Front, Stand, Style } from "./build";

import { Stack, layChimney, layGable, laySlope, layWall } from "./build";
import { INN_BOARD } from "./inn/board";
import { BOARDED_WINDOW } from "./inn/boarded-window";
import { INN_DOORS } from "./inn/door";
import { GARLAND, WALL_LANTERNS } from "./inn/lantern";
import { PLANKS } from "./inn/planks";
import { ROOF_HOLE, ROOF_PATCH } from "./inn/roof-hole";
import { SCAFFOLD } from "./inn/scaffold";
import { WEEDS } from "./inn/weeds";

/** What the inn is made of. */
const STYLE: Style = {
	wall: "stone",
	upper: "timber",
	roof: "red",
	front: "slope",
	height: 3,
};

/** The tiles only the inn uses. The ones that give light are named after what they are. */
export const INN_TILES: Tiles = join(
	{ "boarded-window": BOARDED_WINDOW },
	cutFrames("door", INN_DOORS),
	cut("roof-hole", ROOF_HOLE),
	cut("roof-patch", ROOF_PATCH),
	cut("scaffold", SCAFFOLD),
	cut("planks", PLANKS),
	{ weeds: WEEDS },
	named("lamp-wall", WALL_LANTERNS),
	{ "lamp-garland": GARLAND },
	cut("inn-board", INN_BOARD),
);

/** Where the windows of each floor go, from the left side of the front. */
const WINDOWS = { low: [0.8, 5.2], high: [0.55, 1.8, 4.2, 5.45] } as const;

/** Where the holes of the roof are, from the left side and from the foot. */
const HOLES = [
	{ x: 0.7, y: -4.3 },
	{ x: 3.9, y: -3.9 },
] as const;

/** What tells each stage from the rest, over the same walls and roof. */
const FRONTS: Readonly<Record<InnStage, (stack: Stack, front: Front, door: number) => void>> = {
	closed(stack, { column, columns, foot }, door) {
		for (let { x, y } of HOLES) stack.piece("roof-hole", column + x, foot + y, 2, 1);
		for (let x of WINDOWS.low) stack.put("boarded-window", column + x, foot - 0.8);
		for (let x of WINDOWS.high) stack.put("boarded-window", column + x, foot - 1.9);
		stack.piece("door-boarded", door, foot - 1, 1, 2);
		for (let y of [0, 1, 2]) stack.put("ivy", column + 0.1, foot - y);
		stack.put("ivy", column + columns - 1.4, foot);
		for (let x of [1.2, 2.1, 4, 4.9, 6]) stack.put("weeds", column + x, foot);
	},
	repairs(stack, { column, foot }, door) {
		for (let { x, y } of HOLES) stack.piece("roof-patch", column + x, foot + y, 2, 1);
		stack.put("window-plain", column + WINDOWS.low[0], foot - 0.8);
		stack.put("boarded-window", column + WINDOWS.low[1], foot - 0.8);
		for (let [index, x] of WINDOWS.high.entries()) {
			stack.put(index < 2 ? "window-plain" : "boarded-window", column + x, foot - 1.9);
		}
		stack.piece("door-stone", door, foot - 1, 1, 2);
		stack.piece("scaffold", column + 4, foot - 3, 3, 4);
		stack.piece("planks", column + 0.7, foot, 2, 1);
	},
	open(stack, { column, foot }, door) {
		for (let x of WINDOWS.low) stack.put("window-flowers", column + x, foot - 0.8);
		for (let x of WINDOWS.high) stack.put("window-shutters", column + x, foot - 1.9);
		stack.piece("door-stone", door, foot - 1, 1, 2);
		stack.put("sign-inn", door + 1, foot - 1).put("lamp-wall-w", door - 1, foot - 1);
	},
	lit(stack, { column, columns, foot }, door) {
		for (let at of [0.3, 4.7]) stack.piece("dormer-red", column + at, foot - 4.7, 2, 2);
		for (let x = 0; x < columns; x++) stack.put("lamp-garland", column + x, foot - 2);
		for (let x of WINDOWS.low) stack.put("window-flowers", column + x, foot - 0.8);
		for (let x of WINDOWS.high) stack.put("window-shutters", column + x, foot - 1.75);
		let porch: Front = { column: door - 1, columns: 3, foot, height: 2 };
		layGable(stack, porch, STYLE, 1);
		stack.piece("inn-board", door - 0.5, foot - 2.1, 2, 1);
		stack.piece("door-open", door, foot - 1, 1, 2);
		stack.put("lamp-wall-w", door - 1, foot - 1).put("lamp-wall-e", door + 1, foot - 1);
	},
};

/** Puts the inn together at one of its stages. Smoke comes out once somebody lives in it. */
export function layInn(
	stage: InnStage,
	{ column, columns, door, row, rows }: Building,
): { stand: Stand; chimneys: Vector[] } {
	let foot = row + rows - 1;
	let stack = new Stack(foot);
	let front: Front = { column, columns, foot, height: STYLE.height };
	layWall(stack, front, STYLE, true);
	laySlope(stack, front, STYLE.roof, 3);
	let chimney = layChimney(stack, column + 3, foot - 5);
	FRONTS[stage](stack, front, door);
	return { stand: stack.stand(), chimneys: stage === "closed" ? [] : [chimney] };
}
