/**
 * Paints everything a stratum is drawn with, as plain numbers, so a thread can do it while the game
 * goes on. A stratum looks the same in every playthrough.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DenId, NewStyleId, RoomWorld, StyleId } from "~/app/services/game/world/types";

import { LIT } from "~/app/services/game/world/lit";
import { isCity, stratumOfStyle } from "~/app/services/game/world/strata";
import { NEW_STYLES } from "~/app/services/game/world/types";

import type { PaintedSheet } from "../room";
import type { Pixels } from "../sprite";
import type { StyleLook } from "../styles/look";
import type { Stone } from "../tiamat/door";

import { DEN_LOOKS, dressDen, paintDen } from "../dens/index";
import { withEnormous } from "../enormous/index";
import { withHandmade } from "../handmade/index";
import { paintGrid } from "../imprint";
import { paintLight, paintSheet } from "../room";
import { STYLE_LOOKS } from "../styles/looks";
import { stoneOf } from "../tiamat/door";
import { createLair } from "../tiamat/lair";
import { paintCarpet } from "../tiamat/nests";

import type { Swatches } from "./grounds/index";
import type { PaintedGrounds } from "./grounds/lay";
import type { Glow, StratumId, StratumLight } from "./stratum";
import type { Ways } from "./ways";

import { stratumNamed } from "./stratum";

import type { WholeStratum } from "./index";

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
	/** The dragon whose den it is, or null in any other place. */
	den: DenId | null;
	/** Whether it is the lair of Tiamat, which is built with stone of its own. */
	isLair: boolean;
	/** Whether its floor has the color of its style; the places with a light of their own keep the plain one. */
	isDyed: boolean;
}

/** The style as one with a look of its own, or null while it looks as its stratum always did. */
function dressed(style: StyleId): NewStyleId | null {
	let known: Partial<Record<StyleId, StyleLook | null>> = STYLE_LOOKS;
	return (known[style] ?? null) === null ? null : (style as NewStyleId);
}

/** What of a room says how it looks; without its kind it looks as its floor does. */
export type LookedAt = Pick<RoomWorld, "rules" | "stratum" | "style"> &
	Partial<Pick<RoomWorld, "kind">> & { den?: DenId | null };

/** The look of a floor of the dungeon. The city where a stratum ends looks as the stratum does, and a den as its dragon. */
export function lookOf(
	{ den = null, kind, rules, stratum, style }: LookedAt,
	floor: number,
): StratumLook {
	let isLair = kind === "lair";
	let isDyed = !isCity(floor) && !LIT.some((lit) => lit === kind);
	if (stratum === "abyss") {
		let [one = "caves", other = one] = den === null ? rules : [];
		let worn = { stratum: stratumOfStyle(style), style: dressed(style) };
		return { rules: [one, other], isAbyss: true, colors: 0, ...worn, den, isLair, isDyed };
	}
	let colors = stratum === "caves" ? Math.floor((floor - 1) / FLOORS_PER_COLORS) % 3 : 0;
	let worn = isCity(floor) ? null : dressed(style);
	return {
		rules: [stratum, stratum],
		isAbyss: false,
		colors: worn === null ? colors : 0,
		stratum,
		style: worn,
		den,
		isLair,
		isDyed,
	};
}

/** The look asked for from outside, or null when one of its strata or its style is unknown. */
export function knownLook({ den, style, ...look }: StratumLook): StratumLook | null {
	let [one, other] = look.rules.map(stratumNamed);
	let stratum = stratumNamed(look.stratum);
	let worn = NEW_STYLES.find((id) => id === style) ?? null;
	if (!one || !other || stratum === null || worn !== style) return null;
	return {
		rules: [one, other],
		isAbyss: look.isAbyss,
		colors: look.colors,
		stratum,
		style: worn,
		den: den !== null && Object.hasOwn(DEN_LOOKS, den) ? den : null,
		isLair: look.isLair,
		isDyed: look.isDyed,
	};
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
	/** The stone of its walls, for what is built into them. */
	stone: Stone;
	/** The other grounds of its style, or null in a place that only has its usual floor, as the lair and the dens. */
	grounds: PaintedGrounds | null;
	/** What lies over its floor and its far wall, from their corner, or null in any place but the lair and the dens. */
	carpet: Pixels | null;
}

/** Paints a light of a stratum. */
async function paintGlow({ pace, reach, rings, tint }: Glow): Promise<PaintedGlow> {
	return { reach: await paintLight(reach), glow: await paintLight(rings, tint), pace };
}

/** Paints the other grounds of a style. */
function paintGrounds({ others: [one, other], path }: Swatches): PaintedGrounds {
	return { others: [paintGrid(one), paintGrid(other)], path: paintGrid(path) };
}

/** Draws what a look is built with. */
function drawnAs(look: StratumLook): WholeStratum {
	if (look.isLair) return createLair();
	if (look.isAbyss) {
		let stratum = createAbyss(look.rules, look);
		return look.den === null ? stratum : dressDen(stratum, look.den);
	}
	return createStratum(look.stratum, look.colors, look.style, look.isDyed);
}

/** Paints a stratum with what its safe zones and its city are built with. It takes a few frames. */
export async function paintStratum(look: StratumLook): Promise<PaintedStratum> {
	let stratum = drawnAs(look);
	let { palette, tiles } = look.isLair
		? stratum
		: withHandmade(
				withEnormous(createRefuge(stratum), look.isAbyss ? "abyss" : look.stratum),
				look.style ?? look.stratum,
			);
	let carpet = look.isLair ? paintCarpet() : null;
	if (look.den !== null) carpet = paintDen(look.den);
	let { floor, night, vein } = stratum.light;
	let grounds = look.den === null ? stratum.grounds : null;
	return {
		sheet: paintSheet(tiles, palette),
		night,
		vein: await paintGlow(vein),
		floor: floor === null ? null : await paintGlow(floor),
		ways: {
			stairsUp: paintGrid(stratum.ways.stairsUp),
			stairsDown: paintGrid(stratum.ways.stairsDown),
			passage: paintGrid(stratum.ways.passage),
		},
		grounds: grounds === null ? null : paintGrounds(grounds),
		stone: stoneOf(palette),
		carpet,
	};
}
