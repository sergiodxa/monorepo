/**
 * The pieces every building of the town is put together from, as 32 by 32 tiles: walls, roofs in several
 * colors, gables, doors, windows, chimneys and what tells one trade from another.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Family, Tiles } from "../tileset";

import { cut, cutFrames, join, named } from "../tileset";

import type { RoofColor } from "./palette";

import { AWNING } from "./buildings/awning";
import { BANNER } from "./buildings/banner";
import { BRACES } from "./buildings/brace";
import { CHIMNEY } from "./buildings/chimney";
import { DOORS } from "./buildings/door";
import { DORMERS } from "./buildings/dormer";
import { FORGE } from "./buildings/forge";
import { GABLE_WALLS } from "./buildings/gable-wall";
import { IVY } from "./buildings/ivy";
import { PORTAL } from "./buildings/portal";
import { ROOF_ENDS } from "./buildings/roof-end";
import { ROOF_PIECES } from "./buildings/roofs";
import { ROSE } from "./buildings/rose";
import { SHADE } from "./buildings/shade";
import { SIGNS } from "./buildings/sign";
import { SPIRES } from "./buildings/spire";
import { STAINED } from "./buildings/stained";
import { FRONT_WALLS } from "./buildings/walls";
import { WINDOWS } from "./buildings/window";
import { ROOFS } from "./palette";

/** Every roof with what comes out of it, one color after another. */
function roofs(): Array<Family | Tiles> {
	return (Object.keys(ROOFS) as RoofColor[]).flatMap((color) => [
		ROOF_PIECES[color],
		cut(`dormer-${color}`, DORMERS.frame(color)),
		cut(`spire-${color}`, SPIRES.frame(color)),
	]);
}

/** The pieces of the buildings. */
export const BUILDING_TILES: Tiles = join(
	FRONT_WALLS,
	...roofs(),
	named("gable-wall", GABLE_WALLS),
	named("roof-end", ROOF_ENDS),
	named("brace", BRACES),
	named("window", WINDOWS),
	cutFrames("door", DOORS),
	cut("portal", PORTAL),
	cut("stained", STAINED),
	{ rose: ROSE },
	cut("chimney", CHIMNEY),
	cut("banner", BANNER),
	named("sign", SIGNS),
	cut("awning", AWNING),
	cut("forge", FORGE),
	{ ivy: IVY, "shade-e": SHADE },
);

export type { GableLine } from "./buildings/roofs";
export type { WallKind } from "./buildings/surfaces";
