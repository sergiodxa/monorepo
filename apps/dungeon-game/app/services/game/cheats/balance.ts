/**
 * The numbers of the cheats: how far down one takes the character, and how much each of the others gives.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The deepest floor a cheat reaches. */
export const DEEPEST = 999;

/** What a purse can hold, in coins or in the value of the crystals. */
export const PURSES = [1000, 10_000, 100_000] as const;

/** How many gems come at once: enough for one step, for a piece, or for everything worn. */
export const GEM_BAGS = [1, 10, 100] as const;

/** What an attribute rises by, in points of its layer: one letter. */
export const LETTER = 100;

/** The highest level a cheat teaches a spell at, past the last effect of all of them: ancestral ones reach theirs at 35. */
export const SPELL_LEVEL = 99;
