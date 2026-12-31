/**
 * The size of every shot, and how it plays. Shared by the shots of foes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The size of every shot, and how it plays. */
export const FLIGHT = {
	width: 26,
	height: 18,
	anchor: [17, 9],
	frames: 4,
	rate: 12,
	loops: true,
} as const;
