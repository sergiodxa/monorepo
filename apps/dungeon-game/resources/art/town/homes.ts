/**
 * The home of the character from the street at each of its stages, with its yard, and the two buildings
 * the town is still missing: the bank and the workshop of the artisans.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { HomeStage } from "~/app/services/game/economy/state";
import type { Lot, Yard, YardPiece } from "~/app/services/game/town";
import type { Building, Vector } from "~/app/services/game/types";

import { isYardFence, yardCorner } from "~/app/services/game/town";

import type { Front, Stand, Style } from "./build";

import { layChimney, layDoor, layGable, laySlope, layWall, Stack } from "./build";

/** The buildings this module puts together. */
export type LotId = Exclude<HomeStage, "room"> | "bank" | "workshop";

/** The walls and the roof of each building. */
const STYLES: Readonly<Record<LotId, Style>> = {
	cottage: { wall: "timber", roof: "green", front: "slope", height: 2 },
	house: { wall: "stone", upper: "timber", roof: "red", front: "gable", height: 3 },
	"large-house": { wall: "stone", upper: "timber", roof: "blue", front: "slope", height: 3 },
	mansion: { wall: "white", roof: "slate", front: "slope", height: 3 },
	bank: { wall: "white", roof: "blue", front: "slope", height: 3 },
	workshop: { wall: "timber", roof: "red", front: "slope", height: 2 },
};

/** Puts windows on a floor of a front wall, by their columns from its left side. */
function openWindows(stack: Stack, style: string, column: number, row: number, at: number[]): void {
	for (let place of at) stack.put(`window-${style}`, column + place, row);
}

/** A porch over a door, with its own small roof. */
function layPorch(stack: Stack, door: number, foot: number, style: Style, height: number): void {
	let porch: Front = { column: door - 1, columns: 3, foot, height };
	let filling = `wall-${style.upper ?? style.wall}-middle-m`;
	for (let x = 0; x < 3; x++) stack.put(filling, porch.column + x, foot - height + 1);
	layGable(stack, porch, style, 2);
}

/** The walls, the roofs and the front of each building. */
const PLANS: Readonly<
	Record<LotId, (stack: Stack, front: Front, style: Style, door: number) => Vector[]>
> = {
	cottage(stack, front, style, door) {
		let { column, foot } = front;
		let wing: Front = { ...front, column: column + 4, columns: 3 };
		layWall(stack, front, style, true);
		laySlope(stack, front, style.roof, 4);
		let chimney = layChimney(stack, column + 0.6, foot - 5.6);
		stack.piece(`dormer-${style.roof}`, column + 1.5, foot - 4.4, 2, 2);
		layWall(stack, wing, style, false);
		layGable(stack, wing, style, 2);
		openWindows(stack, "flowers", column, foot - 0.8, [0.6, 5]);
		stack.put("window-plain", column + 5, foot - 2.4);
		stack.put("sign-home", door + 1, foot - 1).put("ivy", column + 6.1, foot);
		return [chimney];
	},
	house(stack, front, style, door) {
		let { column, columns, foot } = front;
		let hall: Front = { ...front, columns: 5 };
		layWall(stack, front, style, true);
		laySlope(stack, front, style.roof, 3);
		let chimney = layChimney(stack, column + columns - 2, foot - 5.6);
		layWall(stack, hall, style, false);
		layGable(stack, hall, style, 1);
		openWindows(stack, "flowers", column, foot - 0.8, [0.7, 5.4, 6.6]);
		openWindows(stack, "shutters", column, foot - 1.9, [0.5, 3.5, 5.4, 6.6]);
		stack.put("window-plain", door, foot - 3.4);
		stack.put("sign-home", door + 1, foot - 1);
		return [chimney];
	},
	"large-house"(stack, front, style, door) {
		let { column, foot } = front;
		layWall(stack, front, style, true);
		laySlope(stack, front, style.roof, 4);
		let chimneys = [1, 7].map((at) => layChimney(stack, column + at, foot - 6.4));
		for (let at of [1, 6]) stack.piece(`dormer-${style.roof}`, column + at, foot - 4.7, 2, 2);
		layPorch(stack, door, foot, style, 3);
		openWindows(stack, "flowers", column, foot - 0.8, [0.6, 1.8, 6.2, 7.4]);
		openWindows(stack, "shutters", column, foot - 1.9, [0.6, 1.8, 6.2, 7.4]);
		stack.put("window-plain", door, foot - 2.4);
		return chimneys;
	},
	mansion(stack, front, style, door) {
		let { column, columns, foot } = front;
		let wing = { ...front, columns: 3 };
		layWall(stack, front, style, true);
		laySlope(stack, front, style.roof, 4);
		let chimneys = [3.2, 8.8].map((at) => layChimney(stack, column + at, foot - 6.4));
		for (let left of [column, column + columns - 3]) {
			let tower = { ...wing, column: left, height: 4 };
			layWall(stack, tower, style, false);
			layGable(stack, tower, style, 2);
			openWindows(stack, "flowers", left, foot - 0.8, [0.45, 1.55]);
			openWindows(stack, "plain", left, foot - 2.2, [0.45, 1.55]);
			stack.put("window-plain", left + 1, foot - 3.7);
		}
		let hall: Front = { column: door - 2, columns: 5, foot, height: 3 };
		layWall(stack, hall, style, false);
		layGable(stack, hall, style, 2);
		openWindows(stack, "flowers", column, foot - 0.8, [3, 9]);
		openWindows(stack, "plain", column, foot - 2, [3, 9]);
		stack.piece("portal", door - 1, foot - 2, 3, 3);
		for (let side of [-2, 2]) stack.piece("banner", door + side, foot - 2.1, 1, 2);
		stack.put("rose", door, foot - 3.3);
		return chimneys;
	},
	bank(stack, front, style, door) {
		let { column, columns, foot } = front;
		layWall(stack, front, style, true);
		laySlope(stack, front, style.roof, 3);
		layPorch(stack, door, foot, style, 3);
		stack.piece("portal", door - 1, foot - 2, 3, 3);
		stack.put("sign-bank", door, foot - 3.2);
		for (let at of [0, columns - 1]) stack.piece("column-0", column + at, foot - 2, 1, 3);
		openWindows(stack, "plain", column, foot - 0.9, [1, 5]);
		openWindows(stack, "plain", column, foot - 1.9, [1, 5]);
		return [];
	},
	workshop(stack, front, style, door) {
		let { column, foot } = front;
		layWall(stack, front, style, true);
		laySlope(stack, front, style.roof, 3);
		let chimney = layChimney(stack, column + 6, foot - 4.6);
		stack.piece(`dormer-${style.roof}`, column + 2.6, foot - 3.7, 2, 2);
		stack.put("sign-workshop", door + 1, foot - 1);
		openWindows(stack, "plain", column, foot - 0.8, [0.6]);
		openWindows(stack, "plain", column, foot - 0.42, [4.2, 5, 5.8]);
		stack
			.piece("awning", column + 4, foot - 1.08, 2, 1)
			.piece("awning", column + 5, foot - 1.08, 2, 1);
		return [chimney];
	},
};

/** The tile of a fence at a place of a yard, by the sides it goes on to, or null inside of it. */
function fenceAt(yard: Yard, x: number, y: number): string | null {
	if (!isYardFence(yard, { x, y })) return null;
	let sides = [
		{ x: x - 1, y },
		{ x: x + 1, y },
		{ x, y: y - 1 },
		{ x, y: y + 1 },
	];
	let mask = sides.reduce((sum, at, index) => sum + (isYardFence(yard, at) ? 2 ** index : 0), 0);
	return `fence-${mask}`;
}

/** How many tiles wide and high the drawing of each thing of a yard is; it stands on its base. */
const PIECE_SIZES: Readonly<Record<YardPiece["kind"], readonly [columns: number, rows: number]>> = {
	dummy: [2, 3],
	barrel: [1, 2],
	rack: [2, 2],
};

/** The yard of a home: its fence, the dummy at one of its moments, and more to train with. */
export function layYard(lot: Lot, moment = 0): Stand[] {
	let { yard } = lot;
	if (yard === null) return [];
	let { column, row } = yardCorner(lot);
	let stands: Stand[] = [];
	for (let y = 0; y < yard.rows; y++) {
		for (let x = 0; x < yard.columns; x++) {
			let tile = fenceAt(yard, x, y);
			if (tile !== null) stands.push(new Stack(row + y).put(tile, column + x, row + y).stand());
		}
	}
	for (let { columns, kind, x, y } of yard.pieces) {
		let [wide, high] = PIECE_SIZES[kind];
		let name = kind === "dummy" ? `dummy-${moment}` : kind;
		let left = column + x + (columns - wide) / 2;
		stands.push(new Stack(row + y).piece(name, left, row + y - high + 1, wide, high).stand());
	}
	return stands;
}

/** Puts a building of the map together. */
export function layLot(id: LotId, building: Building): { stand: Stand; chimneys: Vector[] } {
	let { column, columns, door, row, rows } = building;
	let style = STYLES[id];
	let foot = row + rows - 1;
	let stack = new Stack(foot);
	let chimneys = PLANS[id](stack, { column, columns, foot, height: style.height }, style, door);
	let isGrand = id === "mansion" || id === "bank";
	if (!isGrand) layDoor(stack, building, foot, style.wall);
	return { stand: stack.stand(), chimneys };
}
