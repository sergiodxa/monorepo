/**
 * The furniture of the better homes and the bank, on one sheet with the pieces of the
 * buildings that already trade and with the ones of the character's first room.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Tiles } from "../tileset";

import { flatOf } from "../bitmap";
import { CHEST, PLANT, RUG, SHELVES } from "../home";
import { BED } from "../item";
import { cut, cutFrames, join } from "../tileset";
import { SERVICE_TILES } from "../town/services";

import { ARMOR_STAND } from "./furniture/armor-stand";
import { BARBER_CHAIR } from "./furniture/barber-chair";
import { COINS } from "./furniture/coins";
import { GRAND_BED } from "./furniture/grand-bed";
import { GRILLES } from "./furniture/grille";
import { MIRROR } from "./furniture/mirror";
import { STEW } from "./furniture/stew";
import { VAULT } from "./furniture/vault";
import { HOUSEHOLD_TILES } from "./household";
import { SHOWCASES } from "./showcase";
import { INTERIOR_TILES } from "./tiles";

/** The new pieces that use the colors of the town. */
const PIECES: Tiles = join(
	cut("grand-bed", GRAND_BED),
	cut("vault", VAULT),
	cut("grille", GRILLES.frame("closed")),
	cut("grille-open", GRILLES.frame("open")),
	cut("coins", COINS),
	cut("armor-stand", ARMOR_STAND),
	cut("barber-chair", BARBER_CHAIR),
	cut("mirror", MIRROR),
	{ stew: STEW },
);

/** Joins every piece that a home or a building made with them can hold. */
export function createFurniture(): Tiles {
	return join(
		INTERIOR_TILES,
		SERVICE_TILES,
		HOUSEHOLD_TILES,
		PIECES,
		cut("bed", flatOf(BED)),
		cut("chest", CHEST),
		cutFrames("shelf", SHELVES),
		cutFrames("showcase", SHOWCASES),
		cut("plant", PLANT),
		cut("rug", RUG),
	);
}
