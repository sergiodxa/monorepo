/**
 * The door of Tiamat, four tiles wide and three high: two dark leaves under an arch of the room's own stone, with the
 * seal of each of her heads and a neck from every seal to the lock. A seal lights with its dragon, the key lights the
 * lock, and past the leaves a stair of salt goes down.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Palette, Pixels } from "../sprite";

import { grain } from "../sketch";

import { HOLLOW, mix, OUTLINE, TONES } from "./colors";
import { Paper } from "./paper";
import { goldOf, sealAt, shadeAt } from "./seals";

/** The size of the door in pixels. */
export const DOOR_SIZE = { width: 128, height: 96 } as const;

/** Where each seal is, in pixels from the middle of the door and from its top. */
export const SEAL_SPOTS = [
	[-34, 67],
	[-23.5, 44],
	[0, 32],
	[23.5, 44],
	[34, 67],
] as const satisfies ReadonlyArray<readonly [across: number, down: number]>;

/** The arch, by how far from the middle of the door each part of it begins, and where its curve starts. */
export const ARCH = {
	spring: 58,
	across: 48,
	rise: 43,
	leaves: 46,
	gold: 47,
	stone: 49.6,
	outer: 60,
} as const;

/** How far down the lock is. */
const LOCK = 77;

/** The row of the threshold. */
const SILL = 91;

/** The keys of a room's palette the arch is built with, from its light to its outline. */
const STONE_KEYS = ["A", "B", "C", "D", "E", "0"] as const;

/** The stone of a room, by those keys. */
export type Stone = Readonly<Record<(typeof STONE_KEYS)[number], string>>;

/** The stone of a room, from the palette its walls are painted with. */
export function stoneOf(palette: Palette): Stone {
	return Object.fromEntries(
		STONE_KEYS.map((key) => [key, (palette[key] ?? OUTLINE).slice(0, 7)]),
	) as Stone;
}

/** How the door is now: which seals are lit, whether the key is in the lock, and whether the leaves are away. */
export interface DoorState {
	lit: ReadonlyArray<boolean>;
	hasKey: boolean;
	isOpen: boolean;
	stone: Stone;
}

/** A point of the door, from its middle and its top. */
type Spot = readonly [across: number, down: number];

/** The steps a neck is measured in. */
const LINKS = 8;

/** The neck of each seal, as the points of its curve down to the lock. */
const NECKS: ReadonlyArray<ReadonlyArray<Spot>> = SEAL_SPOTS.map(([x, y]) => {
	let bend: Spot = [x * 0.42, y + (LOCK - y) * 0.45];
	return Array.from({ length: LINKS + 1 }, (_, link) => {
		let share = link / LINKS;
		let [from, through, to] = [(1 - share) ** 2, 2 * share * (1 - share), share ** 2];
		return [from * x + through * bend[0], from * y + through * bend[1] + to * LOCK] as const;
	});
});

/** How far a point is from a stretch between two others. */
function awayFrom([x, y]: Spot, [ax, ay]: Spot, [bx, by]: Spot): number {
	let [across, down] = [bx - ax, by - ay];
	let share = ((x - ax) * across + (y - ay) * down) / (across ** 2 + down ** 2);
	let held = Math.max(0, Math.min(1, share));
	return Math.hypot(x - ax - across * held, y - ay - down * held);
}

/** The neck closest to a point, and how far it is. */
function neckNear(spot: Spot): { away: number; head: number } {
	let near = { away: Infinity, head: 0 };
	for (let [head, points] of NECKS.entries()) {
		for (let link = 0; link < LINKS; link++) {
			let away = awayFrom(spot, points[link]!, points[link + 1]!);
			if (away < near.away) near = { away, head };
		}
	}
	return near;
}

/** The lock, a ring of gold around its hole, or around the light of the key. */
function lockAt(
	[x, y]: Spot,
	{ hasKey, isLit }: { hasKey: boolean; isLit: boolean },
): string | null {
	let [across, down] = [Math.abs(x), y - LOCK];
	let away = Math.hypot(x, down);
	if (away >= 9) return null;
	if (away > 8) return OUTLINE;
	if (away > 5.6) return goldOf(shadeAt(x + down, [-3, 5]), isLit);
	if (hasKey) return away < 2.4 ? "#ffffff" : "#ffe894";
	let isHole =
		Math.hypot(x, down + 1.6) < 2.4 || (down > -2 && down < 5 && across < 1.6 + down * 0.25);
	if (isHole) return "#08060e";
	return isLit ? "#e0a83c" : "#6c5040";
}

/** The crown over the lock, with a horn to each side. */
function crownAt([x, y]: Spot, isLit: boolean): string | null {
	let up = 66 - y;
	if (up < 0 || up >= 9) return null;
	let across = Math.abs(x);
	let half = [8, 5, 3][Math.floor(up / 3)]!;
	let isHorn = Math.abs(across - (9 + Math.sin(up / 3) * 1.6)) < 1.5;
	if (isHorn || across < half) {
		if (up % 3 === 2) return goldOf(2, isLit);
		return goldOf(x < 0 ? 0 : 1, isLit);
	}
	return across < half + 1.2 ? OUTLINE : null;
}

/** The scales the leaves are covered with, dimmed with the stone of the room. */
function scalesAt([x, y]: Spot, { D: dark }: Stone): string {
	let [column, row] = [Math.round(x + 200), Math.round(y)];
	let within = [column % 10, (row + (Math.floor((x + 200) / 10) % 2) * 4) % 8] as const;
	let away = Math.hypot(within[0] - 4.5, within[1] - 1);
	let color = x < 0 ? "#3c345c" : "#342c50";
	if (away > 5 && away < 6 && within[1] > 2) color = "#1c1630";
	else if (grain(Math.round(x + 99) >> 1, y >> 1, 3) < 0.1) color = "#2c2644";
	return mix(color, dark, 0.45);
}

/** The leaves while they are shut. */
function leavesAt(spot: Spot, { hasKey, lit, stone }: DoorState): string {
	for (let [head, [x, y]] of SEAL_SPOTS.entries()) {
		let seal = sealAt(head, spot[0] - x, spot[1] - y, lit[head] === true);
		if (seal !== null) return seal;
	}
	let isLit = lit.every(Boolean);
	let middle = lockAt(spot, { hasKey, isLit }) ?? crownAt(spot, isLit);
	if (middle !== null) return middle;
	let { away, head } = neckNear(spot);
	if (away < 3.2) {
		if (away > 2.2) return OUTLINE;
		let isRidge = away < 0.9;
		if (lit[head] === true) return TONES[head]![isRidge ? 0 : 1];
		return isRidge ? "#120e1e" : "#241e3a";
	}
	return Math.abs(spot[0]) < 0.9 ? OUTLINE : scalesAt(spot, stone);
}

/** The steps past the door from the closest one down: how high each is, its front and its edge. */
const STEPS: ReadonlyArray<readonly [height: number, front: string, edge: string]> = [
	[12, "#a898c4", "#d8ccec"],
	[10, "#7c6ca4", "#a898c8"],
	[8, "#584a84", "#786aa4"],
	[7, "#3e3068", "#584888"],
	[5, "#2a1e50", "#3c2e6c"],
	[4, "#1c1238", "#2a1e50"],
	[3, "#120a28", "#1c1238"],
];

/** The glow at the end of the stair, by how far from its middle each of its colors reaches. */
const DEEP: ReadonlyArray<readonly [reach: number, color: string]> = [
	[6, "#5c2c8c"],
	[10, "#38205c"],
	[14, "#20123c"],
];

/** What shows past the open leaves: a stair of salt that goes down to a violet glow. */
function stairAt([x, y]: Spot): string {
	let foot = SILL + 1;
	for (let [height, front, edge] of STEPS) {
		let up = foot - y;
		if (up < height) {
			if (up >= height - 1) return OUTLINE;
			let isBright = up >= height - 2.4 || grain(Math.round(x + 70) >> 1, y, 9) < 0.06;
			return isBright ? edge : front;
		}
		foot -= height;
	}
	let speck = grain(Math.round(x + 70), y, 9);
	let away = Math.hypot(x / 1.5, y - 43);
	let glow = DEEP.find(([reach]) => away < reach);
	if (glow === undefined) return speck < 0.018 ? "#c890f0" : HOLLOW;
	return speck < 0.05 ? "#f0c0ff" : glow[1];
}

/** The keystone of the arch, of the blue stone of a crown. */
function keystoneAt(x: number, away: number, { A: light }: Stone): string {
	if (away < 51.5) return light;
	if (away > 57) return "#183058";
	return x < 1 ? "#4878b8" : "#2c5090";
}

/** The stones of the arch and of its two posts. */
function archAt([x, y]: Spot, away: number, stone: Stone): string {
	let isArch = y < ARCH.spring;
	let turn = Math.atan2((ARCH.spring - y) / ARCH.rise, x / ARCH.across) * 5.41;
	let post = (y - ARCH.spring) / 12;
	let along = isArch ? turn : post;
	let within = along - Math.floor(along);
	if (within < (isArch ? 0.09 : 0.08)) return stone[0];
	let which = isArch ? Math.floor(turn) : 20 + Math.floor(post) * 2 + (x > 0 ? 1 : 0);
	if (isArch && which === 8) return keystoneAt(x, away, stone);
	let isLeft = x < 0;
	if (isLeft && (away < 51 || away > 57.6 || (isArch && within > 0.86))) return stone.A;
	if (away > 57 || within > 0.84) return stone.D;
	if (grain((x + 63.5) >> 1, y >> 1, 40 + which) < 0.12) return stone.D;
	return x > 20 || which % 3 === 0 ? stone.C : stone.B;
}

/** The threshold the door stands on. */
function sillAt(y: number, away: number, stone: Stone): string | null {
	if (y > SILL + 3) return away > 58 ? null : stone[0];
	if (away > 59) return stone[0];
	return [stone.A, stone.B, stone.C][y - SILL - 1] ?? stone[0];
}

/** How far from the middle a point is, as the arch counts it. */
function awayOf([x, y]: Spot): number {
	if (y >= ARCH.spring) return Math.abs(x);
	return Math.hypot(x / ARCH.across, (ARCH.spring - y) / ARCH.rise) * ARCH.across;
}

/** The color of a point of the door, or null for the wall around it. */
function doorAt(spot: Spot, state: DoorState): string | null {
	let away = awayOf(spot);
	let { stone } = state;
	if (away > ARCH.outer) return null;
	if (spot[1] > SILL) return sillAt(spot[1], away, stone);
	if (away < ARCH.leaves) {
		if (state.isOpen) return stairAt(spot);
		let color = leavesAt(spot, state);
		return away > ARCH.leaves - 4 ? mix(color, HOLLOW, 0.35) : color;
	}
	if (away < ARCH.gold) return OUTLINE;
	if (away < ARCH.stone - 1) return goldOf(shadeAt(spot[0], [-10, 30]), false);
	if (away < ARCH.stone || away > ARCH.outer - 1) return stone[0];
	return archAt(spot, away, stone);
}

/** Paints the door as it is in one state. */
export function paintDoor(state: DoorState): Pixels {
	let { height, width } = DOOR_SIZE;
	let paper = new Paper(width, height);
	paper.each({ from: [0, 0], to: [width, height] }, (x, y) =>
		doorAt([x - (width - 1) / 2, y], state),
	);
	return paper.pixels;
}
