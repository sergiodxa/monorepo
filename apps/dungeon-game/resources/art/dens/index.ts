/**
 * The den of each dragon with a name: what lies over its floor and its far wall, and its pillars. The rest of its walls
 * and its floor are those of a style, darkened by the Abyss.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DenId } from "~/app/services/game/world/types";

import type { Pixels } from "../sprite";
import type { Kit } from "../strata/kit";

import { joinKits } from "../strata/kit";

import { DenPaper } from "./brush";
import { FAFNIR_DEN } from "./fafnir";
import { LADON_DEN } from "./ladon";
import { LEVIATHAN_DEN } from "./leviathan";
import { LINDORM_DEN } from "./lindorm";
import { NIDHOGG_DEN } from "./nidhogg";
import { TYPHON_DEN } from "./typhon";

/** How a den is drawn. */
export interface DenLook {
	/** Paints what lies on its floor and hangs from its far wall. */
	paint: (paper: DenPaper) => void;
	/** Draws its pillar, a tile wide and two tall. */
	pillar: () => Kit["tiles"][string];
	/** The colors of its pillar. */
	palette: Kit["palette"];
}

/** The look of each den. */
export const DEN_LOOKS: Readonly<Record<DenId, DenLook>> = {
	fafnir: FAFNIR_DEN,
	typhon: TYPHON_DEN,
	leviathan: LEVIATHAN_DEN,
	lindorm: LINDORM_DEN,
	nidhogg: NIDHOGG_DEN,
	ladon: LADON_DEN,
};

/** Paints what a den has over its floor and its far wall, clear where they show. */
export function paintDen(id: DenId): Pixels {
	let paper = new DenPaper();
	DEN_LOOKS[id].paint(paper);
	return paper.pixels;
}

/** Puts the pillar of a den in the place of the ones of its style. */
export function dressDen<T extends Kit>(stratum: T, id: DenId): T {
	let { palette, pillar } = DEN_LOOKS[id];
	let grid = pillar();
	let half = grid.length / 2;
	let tiles = { "pillar-upper": grid.slice(0, half), "pillar-lower": grid.slice(half) };
	return { ...stratum, ...joinKits(stratum, { tiles, palette }) };
}
