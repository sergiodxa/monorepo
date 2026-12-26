/**
 * The numbers of what the spells of lightning do in a room. Times are seconds and distances are art pixels.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** Chain lightning: the foes it reaches before and after it grows, the longest jump, and what each keeps. */
export const CHAIN = { foes: 4, more: 7, jump: 62, kept: 0.88, restores: 1.5 } as const;

/** The storm: how long it lasts, the time between bolts, how each lands, and the bolts once multiplied. */
export const STORM = { time: 4, every: 0.4, fall: 0.22, radius: 14, count: 2 } as const;

/** The charge the storm leaves is one for each bolt, so it is smaller and shorter. */
export const CHARGE_LEFT = { radius: 14, time: 1 } as const;
