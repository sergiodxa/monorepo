/**
 * The numbers of what the spells of light do in a room. Times are seconds and distances are art pixels.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/**
 * The sanctuary: its radius before and after it grows, its time, its rhythm, and the stamina and the mana
 * it gives each second to the character inside.
 */
export const SANCTUARY = {
	radius: 46,
	wider: 60,
	time: 6,
	every: 0.5,
	stamina: 14,
	more: 28,
	mana: 1.4,
} as const;

/** Healing: how far its light reaches before and after it grows, its wounds, and the stamina it returns. */
export const HEALING = { radius: 50, wider: 68, wounds: 1, more: 2, stamina: 45 } as const;
