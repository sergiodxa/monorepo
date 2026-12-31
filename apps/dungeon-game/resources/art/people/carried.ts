/**
 * What the adventurers carry in town, which in a fight is in their hands or left behind.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Pieces } from "./costume";

import { ARCHERY } from "./pieces/archery";
import { BOOK_IN_ARMS } from "./pieces/book-in-arms";
import { BREAD_BASKET } from "./pieces/bread-basket";
import { CLOCKWORK_BIRD } from "./pieces/clockwork-bird";
import { CROOK_ON_SHOULDER } from "./pieces/crook-on-shoulder";
import { FISH_IN_HAND } from "./pieces/fish-in-hand";
import { GREAT_HAMMER_IN_HAND } from "./pieces/great-hammer-in-hand";
import { HAMMER_IN_HAND } from "./pieces/hammer-in-hand";
import { KITE } from "./pieces/kite";
import { LAMB_IN_ARMS } from "./pieces/lamb-in-arms";
import { LANTERN_IN_HAND } from "./pieces/lantern-in-hand";
import { MALLET_IN_HAND } from "./pieces/mallet-in-hand";
import { MASK_IN_HAND } from "./pieces/mask-in-hand";
import { MILESTONE_ON_BACK } from "./pieces/milestone-on-back";
import { RAVEN } from "./pieces/raven";
import { SATCHEL } from "./pieces/satchel";
import { SHOVEL_IN_HAND } from "./pieces/shovel-in-hand";
import { SPEAR_AND_SHIELD } from "./pieces/spear-and-shield";
import { SWORD_ON_BACK } from "./pieces/sword-on-back";
import { TRIDENT_IN_HAND } from "./pieces/trident-in-hand";
import { TWO_AXES } from "./pieces/two-axes";
import { WALKING_STICK } from "./pieces/walking-stick";

/** Everything they carry. */
export const CARRIED: ReadonlySet<Pieces> = new Set([
	SWORD_ON_BACK,
	ARCHERY,
	SPEAR_AND_SHIELD,
	GREAT_HAMMER_IN_HAND,
	TWO_AXES,
	KITE,
	BOOK_IN_ARMS,
	BREAD_BASKET,
	WALKING_STICK,
	LANTERN_IN_HAND,
	RAVEN,
	SHOVEL_IN_HAND,
	HAMMER_IN_HAND,
	CROOK_ON_SHOULDER,
	LAMB_IN_ARMS,
	MILESTONE_ON_BACK,
	MALLET_IN_HAND,
	MASK_IN_HAND,
	CLOCKWORK_BIRD,
	SATCHEL,
	TRIDENT_IN_HAND,
	FISH_IN_HAND,
]);
