/**
 * How the monsters of the Cursed Castle look, one file for each beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CASTLE_SPECIES } from "~/app/services/game/styles/castle/species";

import type { StyleCreature } from "../look";

import { DARK_MAGE } from "./dark-mage";
import { EMPTY_ARMOR } from "./empty-armor";
import { HEADLESS_RIDER } from "./headless-rider";
import { SPELL_BOOK } from "./spell-book";
import { VAMPIRE } from "./vampire";

/** The monsters by species. */
export const CASTLE_CREATURES = {
	"empty-armor": EMPTY_ARMOR,
	"spell-book": SPELL_BOOK,
	vampire: VAMPIRE,
	"dark-mage": DARK_MAGE,
	"headless-rider": HEADLESS_RIDER,
} as const satisfies Record<(typeof CASTLE_SPECIES)[number], StyleCreature>;
