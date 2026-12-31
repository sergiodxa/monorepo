/**
 * What lies over the floor and the far wall of the lair: the nest of each head, with what is left of its egg under its
 * seal, and the flat scales of stone that go from every nest to the circle.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { CIRCLE, LAIR_SIZE } from "~/app/services/game/tiamat/balance";

import type { Pixels } from "../sprite";

import { grain, TILE } from "../sketch";
import { DETAIL } from "../sprite";

import { HOLLOW, mix, TONES } from "./colors";
import { LAIR_PALETTE } from "./lair-palette";
import { Paper } from "./paper";
import { sealAt } from "./seals";
import { saltKey } from "./stone";

/** The middle of each nest across the lair, in pixels. */
const NESTS = [200, 420, 640, 860, 1080] as const;

/** The middle of each nest in units, by where its light is. */
export const NEST_LIGHTS = NESTS.map((x) => ({ x: x / DETAIL, y: 35 }));

/** What of the lair the carpet covers: its size in pixels, from the upper left corner. */
const CARPET = { width: LAIR_SIZE.columns * TILE, height: 452 } as const;

/** The curves of scales: the points each one is measured in, and half its width at both ends. */
const PATH = { links: 40, from: 9, to: 17 } as const;

/** A point of the lair in pixels. */
type Spot = readonly [x: number, y: number];

/** The way from a nest to the edge of the circle. */
const PATHS: ReadonlyArray<ReadonlyArray<Spot>> = NESTS.map((x, head) => {
	let side = head - 2;
	let [hub, floor] = [CIRCLE.x * DETAIL, CIRCLE.y * DETAIL];
	let end: Spot = [hub + side * 100, floor - 36 + Math.abs(side) * 14];
	let bends: ReadonlyArray<Spot> = [
		[x, 100],
		[x, 230],
		[end[0] + side * 34, 290 + Math.abs(side) * 16],
		end,
	];
	return Array.from({ length: PATH.links + 1 }, (_, link) => {
		let share = link / PATH.links;
		let rest = 1 - share;
		let weights = [rest ** 3, 3 * rest ** 2 * share, 3 * rest * share ** 2, share ** 3];
		let at = (axis: 0 | 1) =>
			bends.reduce((sum, bend, index) => sum + bend[axis] * weights[index]!, 0);
		return [at(0), at(1)] as const;
	});
});

/** Where a pixel is on a way: how far from its middle, with its side, how far along it, and at what share of it. */
interface Along {
	off: number;
	run: number;
	share: number;
}

/** The pixels a way covers, by their place in the picture. */
function coveredBy(points: ReadonlyArray<Spot>): Map<number, Along> {
	let covered = new Map<number, Along>();
	let walked = 0;
	for (let link = 0; link < PATH.links; link++) {
		let [from, to] = [points[link]!, points[link + 1]!];
		let [across, down] = [to[0] - from[0], to[1] - from[1]];
		let length = Math.hypot(across, down);
		for (let y = Math.floor(from[1]) - 20; y < to[1] + 20; y++) {
			for (
				let x = Math.floor(Math.min(from[0], to[0])) - 20;
				x < Math.max(from[0], to[0]) + 20;
				x++
			) {
				let share = ((x - from[0]) * across + (y - from[1]) * down) / length ** 2;
				let held = Math.max(0, Math.min(1, share));
				let [dx, dy] = [x - from[0] - across * held, y - from[1] - down * held];
				let away = Math.hypot(dx, dy);
				let id = y * CARPET.width + x;
				if (away > PATH.to || away >= Math.abs(covered.get(id)?.off ?? Infinity)) continue;
				let side = dx * down - dy * across < 0 ? -1 : 1;
				covered.set(id, {
					off: away * side,
					run: walked + held * length,
					share: (link + held) / PATH.links,
				});
			}
		}
		walked += length;
	}
	return covered;
}

/** Lays the scales of a way, flat on the floor and with some of them lost. */
function layScales(paper: Paper, head: number): void {
	let [light, body, shadow] = TONES[head]!;
	for (let [id, { off, run, share }] of coveredBy(PATHS[head]!)) {
		let [x, y] = [id % CARPET.width, Math.floor(id / CARPET.width)];
		if (y < 97 || Math.abs(off) > PATH.from + share * (PATH.to - PATH.from)) continue;
		let row = Math.floor(run / 9);
		let across = off + 45 + (row % 2 === 0 ? 0 : 4.5);
		let which = grain(Math.floor(across / 9), row, 90 + head);
		if (which < 0.13) continue;
		let isGap = Math.hypot((across % 9) - 4.5, (run % 9) - 3.4) > 5 || run % 9 > 8;
		if (isGap) paper.put(x, y, HOLLOW, 0.42);
		else if (which > 0.72) paper.put(x, y, light, 0.4);
		else paper.put(x, y, which > 0.34 ? body : shadow, 0.46);
	}
}

/** The hollow of a nest: where its arch starts, and how far its opening and its stones reach. */
const HOLLOWS = { spring: 72, inner: 36, outer: 45, rise: 32 } as const;

/** The color of the stones around a nest, or of the dark inside, lit by its head. */
function hollowAt(across: number, y: number, body: string): string | null {
	let { inner, outer, rise, spring } = HOLLOWS;
	let isArch = y < spring;
	let away = isArch ? Math.hypot(across / inner, (spring - y) / rise) * inner : Math.abs(across);
	if (away > outer + 1 || y > 95) return null;
	if (away <= inner) {
		let glow = Math.max(0, 1 - Math.hypot(across / 40, (y - 78) / 34));
		return mix(HOLLOW, body, (Math.floor(glow * 5) / 5) * 0.62);
	}
	let turn = isArch ? Math.atan2((spring - y) / rise, across / inner) * 3.2 : (y - spring) / 12;
	let within = turn - Math.floor(turn);
	let key = across > 14 ? "C" : "B";
	if (away > outer || away < inner + 1 || within < 0.1) key = "0";
	else if ((away > 43.4 && across < 0) || within > 0.86) key = "A";
	else if (away < 39) key = "D";
	return LAIR_PALETTE[key]!;
}

/** Heaps the bed of salt of a nest, which spills out of it. */
function heapSalt(paper: Paper, middle: number): void {
	for (let x = middle - 44; x < middle + 44; x++) {
		let across = Math.abs(x - middle);
		let top = 87 + Math.round((across / 44) ** 2 * 9 + Math.sin(x * 0.4));
		for (let y = across > HOLLOWS.inner ? Math.max(95, top) : top; y < 101; y++) {
			let key: string = saltKey(x, y);
			if (y === top) key = "0";
			else if (y < top + 3) key = "g";
			paper.put(x, y, LAIR_PALETTE[key]!);
		}
	}
}

/** The broken edge of a shell, as pixels up or down. */
const EDGE = [0, -3, -6, -2, 1, -2, -5, -1, 2, -3] as const;

/** A piece of shell: its middle, its size, and how wide and how deep the teeth of its edge are. */
interface Shell {
	at: Spot;
	size: Spot;
	teeth: { width: number; depth: number };
}

/** The two pieces of an egg, from the middle of its nest. */
const SHELLS: ReadonlyArray<Shell> = [
	{ at: [0, 79], size: [17, 15], teeth: { width: 3.2, depth: 1 } },
	{ at: [27, 90], size: [6, 5], teeth: { width: 2, depth: 0.5 } },
];

/** The color of the outside of a shell, with its spots. */
function shellColor(head: number, [across, down]: Spot, isSpot: boolean): string {
	let [light, body, shadow] = TONES[head]!;
	if (isSpot || across > 0.42) return shadow;
	return across + down < -0.55 ? light : mix(body, light, 0.25);
}

/** Leaves a piece of shell in a nest, open from its broken edge up. */
function leaveShell(paper: Paper, head: number, { at, size, teeth }: Shell): void {
	let middle = NESTS[head]! + at[0];
	let [half, tall] = size;
	for (let x = middle - half - 1; x <= middle + half + 1; x++) {
		let tooth = EDGE[Math.floor((x - middle + 40) / teeth.width) % EDGE.length]!;
		let edge = Math.ceil(at[1] - 1 + tooth * teeth.depth);
		for (let y = edge; y <= at[1] + tall; y++) {
			let spot: Spot = [(x - middle) / half, (y - at[1]) / tall];
			let away = Math.hypot(...spot);
			if (away > 1.06) continue;
			let isSpot = grain((x + 40) >> 2, y >> 2, 60 + head) > 0.8;
			let color = shellColor(head, spot, isSpot);
			if (away > 0.95) color = LAIR_PALETTE[0]!;
			else if (y === edge) color = "#fffaf0";
			paper.put(x, y, color);
		}
	}
}

/** How far down the seal of a nest is. */
const SEAL_ROW = 36;

/** Builds the nest of a head in the far wall. */
function buildNest(paper: Paper, head: number): void {
	let middle = NESTS[head]!;
	let [, body, shadow] = TONES[head]!;
	paper.each({ from: [middle - 50, 30], to: [middle + 50, 98] }, (x, y) =>
		hollowAt(x - middle + 0.5, y, body),
	);
	heapSalt(paper, middle);
	paper.each({ from: [middle - 15, 70], to: [middle + 16, 80] }, (x, y) =>
		Math.hypot((x - middle) / 16, (y - 77) / 7) < 1 ? mix(shadow, HOLLOW, 0.45) : null,
	);
	for (let shell of SHELLS) leaveShell(paper, head, shell);
	paper.each({ from: [middle - 12, SEAL_ROW - 12], to: [middle + 13, SEAL_ROW + 13] }, (x, y) =>
		sealAt(head, x - middle, y - SEAL_ROW, true),
	);
}

/** Paints the nests and the scales, clear where the floor shows. */
export function paintCarpet(): Pixels {
	let paper = new Paper(CARPET.width, CARPET.height);
	for (let head of NESTS.keys()) layScales(paper, head);
	for (let head of NESTS.keys()) buildNest(paper, head);
	return paper.pixels;
}
