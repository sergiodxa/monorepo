/**
 * The monsters that came with the Cursed Castle, each declared in a file of its own beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Monster } from "../monster";

import type { CASTLE_SPECIES } from "./species";

import { DARK_MAGE } from "./dark-mage";
import { EMPTY_ARMOR } from "./empty-armor";
import { HEADLESS_RIDER } from "./headless-rider";
import { SPELL_BOOK } from "./spell-book";
import { VAMPIRE } from "./vampire";

/** What each monster of the style is. */
export const CASTLE_MONSTERS = {
	"empty-armor": EMPTY_ARMOR,
	"spell-book": SPELL_BOOK,
	vampire: VAMPIRE,
	"dark-mage": DARK_MAGE,
	"headless-rider": HEADLESS_RIDER,
} as const satisfies Record<(typeof CASTLE_SPECIES)[number], Monster>;
