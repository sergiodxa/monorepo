/**
 * What the people of the town lose below or send there, as it lies on the floor waiting to be found. Each one
 * is small and has a shape of its own, so it is told apart from what a foe drops.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Thing } from "~/app/services/game/requests/tales";

import type { Plate } from "./bitmap";

import { BIRD } from "./asked/bird";
import { BOOK } from "./asked/book";
import { BOOTS } from "./asked/boots";
import { BREAD } from "./asked/bread";
import { BUTTON } from "./asked/button";
import { CANE } from "./asked/cane";
import { FLOWER } from "./asked/flower";
import { GLOVES } from "./asked/gloves";
import { HAMMER } from "./asked/hammer";
import { KITE } from "./asked/kite";
import { LAMB } from "./asked/lamb";
import { LAMP } from "./asked/lamp";
import { LETTER } from "./asked/letter";
import { MAP } from "./asked/map";
import { MASK } from "./asked/mask";
import { PARCEL } from "./asked/parcel";
import { POT } from "./asked/pot";
import { SHOVEL } from "./asked/shovel";
import { SIGN_ASKS } from "./asked/sign-asks";
import { SIGN_DUE } from "./asked/sign-due";
import { SIGN_WORD } from "./asked/sign-word";
import { STONE } from "./asked/stone";
import { TOY } from "./asked/toy";

/** The drawing of each one. */
const THINGS = {
	cane: { bitmap: CANE },
	bread: { bitmap: BREAD },
	toy: { bitmap: TOY },
	lamp: { bitmap: LAMP },
	boots: { bitmap: BOOTS },
	flower: { bitmap: FLOWER },
	map: { bitmap: MAP },
	book: { bitmap: BOOK },
	pot: { bitmap: POT },
	letter: { bitmap: LETTER },
	parcel: { bitmap: PARCEL },
	gloves: { bitmap: GLOVES },
	kite: { bitmap: KITE },
	button: { bitmap: BUTTON },
	shovel: { bitmap: SHOVEL },
	hammer: { bitmap: HAMMER },
	lamb: { bitmap: LAMB },
	stone: { bitmap: STONE },
	mask: { bitmap: MASK },
	bird: { bitmap: BIRD },
} as const satisfies Readonly<Record<Thing, Plate>>;

/** The drawing of something a person asked for. */
export function thingDrawing(thing: Thing): Plate {
	return THINGS[thing];
}

/**
 * The signs over somebody's head, as bubbles: there is something they would ask, or what they asked for is
 * done and they want to hear about it.
 */
export const SIGN_DRAWINGS = {
	asks: SIGN_ASKS,
	due: SIGN_DUE,
	/** Something to say, and nothing to ask. */
	word: SIGN_WORD,
} as const;
