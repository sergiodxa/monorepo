/**
 * The numbers of the cheats: how far down one takes the character, and how much each of the others gives.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The deepest floor a cheat reaches. */
export const DEEPEST = 999;

/** What a purse holds, in coins and in the value of the crystals. */
export const PURSES = { coins: 10_000, crystals: 1000 } as const;

/** What an attribute rises by, in points of its layer: one letter. */
export const LETTER = 100;

/** The highest level a cheat teaches a spell at, well past the last of its effects. */
export const SPELL_LEVEL = 30;
