/**
 * Paints everything a stratum is drawn with, as plain numbers, so a thread can do it while the game
 * goes on. A stratum looks the same in every playthrough.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Canvas } from "@sdxc/raster";
import { unwrap } from "@sdxc/result";

import type { RoomWorld } from "~/app/services/game/world/types";

import type { Drawing } from "../item";
import type { PaintedSheet } from "../room";
import type { Pixels } from "../sprite";

import { paintLight, paintSheet } from "../room";
import { stamp, toPixels } from "../sprite";

import type { Glow, StratumId, StratumLight } from "./stratum";
import type { Ways } from "./ways";

import { stratumNamed } from "./stratum";

import { createAbyss, createRefuge, createStratum } from "./index";

/** How many floors of the caves share a set of colors before the next one. */
const FLOORS_PER_COLORS = 3;

/** What decides how a floor looks. The walls and the floor are of two strata only in the Abyss. */
export interface StratumLook {
	walls: StratumId;
	floor: StratumId;
	isAbyss: boolean;
	/** Which of their sets of colors the caves have. */
	colors: number;
}

/** The look of a floor of the dungeon. */
export function lookOf(
	{ rules, stratum }: Pick<RoomWorld, "rules" | "stratum">,
	floor: number,
): StratumLook {
	if (stratum === "abyss") {
		let [walls = "caves", under = walls] = rules;
		return { walls, floor: under, isAbyss: true, colors: 0 };
	}
	let colors = stratum === "caves" ? Math.floor((floor - 1) / FLOORS_PER_COLORS) % 3 : 0;
	return { walls: stratum, floor: stratum, isAbyss: false, colors };
}

/** The look asked for from outside, or null when one of its strata is unknown. */
export function knownLook({ colors, floor, isAbyss, walls }: StratumLook): StratumLook | null {
	let [around, under] = [stratumNamed(walls), stratumNamed(floor)];
	if (around === null || under === null) return null;
	return { walls: around, floor: under, isAbyss, colors };
}

/** A light as numbers: what it opens in the dark, and the color it leaves. */
export interface PaintedGlow {
	reach: Pixels;
	glow: Pixels;
	pace: number;
}

/** A stratum as numbers. */
export interface PaintedStratum {
	sheet: PaintedSheet;
	night: StratumLight["night"];
	vein: PaintedGlow;
	/** The light of its lava, or null when nothing on its floor shines. */
	floor: PaintedGlow | null;
	ways: Readonly<Record<keyof Ways, Pixels>>;
}

/** Paints a light of a stratum. */
async function paintGlow({ pace, reach, rings, tint }: Glow): Promise<PaintedGlow> {
	return { reach: await paintLight(reach), glow: await paintLight(rings, tint), pace };
}

/** Paints a drawing that comes at full detail. */
async function paintDrawing({ grid, palette }: Drawing): Promise<Pixels> {
	let canvas = new Canvas(grid[0]!.length, grid.length);
	stamp(canvas, grid, palette);
	return unwrap(await toPixels(canvas));
}

/** Paints a stratum with what its safe zones and its city are built with. It takes around 200 ms. */
export async function paintStratum(look: StratumLook): Promise<PaintedStratum> {
	let stratum = look.isAbyss
		? createAbyss(look.walls, look.floor)
		: createStratum(look.walls, look.colors);
	let { palette, tiles } = createRefuge(stratum);
	let { floor, night, vein } = stratum.light;
	return {
		sheet: await paintSheet(tiles, palette),
		night,
		vein: await paintGlow(vein),
		floor: floor === null ? null : await paintGlow(floor),
		ways: {
			stairsUp: await paintDrawing(stratum.ways.stairsUp),
			stairsDown: await paintDrawing(stratum.ways.stairsDown),
			passage: await paintDrawing(stratum.ways.passage),
		},
	};
}
