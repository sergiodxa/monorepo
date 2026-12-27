/**
 * Paints everything a stratum is drawn with, as plain numbers, so a thread can do it while the game
 * goes on. A stratum looks the same in every playthrough.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Canvas } from "@sdxc/raster";
import { unwrap } from "@sdxc/result";

import type { NewStyleId, RoomWorld, StyleId } from "~/app/services/game/world/types";

import { isCity, stratumOfStyle } from "~/app/services/game/world/strata";
import { NEW_STYLES } from "~/app/services/game/world/types";

import type { Drawing } from "../item";
import type { PaintedSheet } from "../room";
import type { Pixels } from "../sprite";
import type { StyleLook } from "../styles/look";

import { paintLight, paintSheet } from "../room";
import { stamp, toPixels } from "../sprite";
import { STYLE_LOOKS } from "../styles/looks";

import type { Glow, StratumId, StratumLight } from "./stratum";
import type { Ways } from "./ways";

import { stratumNamed } from "./stratum";

import { createAbyss, createRefuge, createStratum } from "./index";

/** How many floors of the caves share a set of colors before the next one. */
const FLOORS_PER_COLORS = 3;

/** What decides how a floor looks. */
export interface StratumLook {
	/** Its two rules, which are the same one twice everywhere but in the Abyss. */
	rules: readonly [StratumId, StratumId];
	isAbyss: boolean;
	/** Which of their sets of colors the caves have. */
	colors: number;
	/** The stratum its walls and its floor are of, and the style of it they have, once it has a look of its own. */
	stratum: StratumId;
	style: NewStyleId | null;
}

/** The style as one with a look of its own, or null while it looks as its stratum always did. */
function dressed(style: StyleId): NewStyleId | null {
	let known: Partial<Record<StyleId, StyleLook | null>> = STYLE_LOOKS;
	return (known[style] ?? null) === null ? null : (style as NewStyleId);
}

/** The look of a floor of the dungeon. The city where a stratum ends looks as the stratum does. */
export function lookOf(
	{ rules, stratum, style }: Pick<RoomWorld, "rules" | "stratum" | "style">,
	floor: number,
): StratumLook {
	if (stratum === "abyss") {
		let [one = "caves", other = one] = rules;
		let worn = { stratum: stratumOfStyle(style), style: dressed(style) };
		return { rules: [one, other], isAbyss: true, colors: 0, ...worn };
	}
	let colors = stratum === "caves" ? Math.floor((floor - 1) / FLOORS_PER_COLORS) % 3 : 0;
	let worn = isCity(floor) ? null : dressed(style);
	return {
		rules: [stratum, stratum],
		isAbyss: false,
		colors: worn === null ? colors : 0,
		stratum,
		style: worn,
	};
}

/** The look asked for from outside, or null when one of its strata or its style is unknown. */
export function knownLook({ style, ...look }: StratumLook): StratumLook | null {
	let [one, other] = look.rules.map(stratumNamed);
	let stratum = stratumNamed(look.stratum);
	let worn = NEW_STYLES.find((id) => id === style) ?? null;
	if (!one || !other || stratum === null || worn !== style) return null;
	return { rules: [one, other], isAbyss: look.isAbyss, colors: look.colors, stratum, style: worn };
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
		? createAbyss(look.rules, look)
		: createStratum(look.stratum, look.colors, look.style);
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
