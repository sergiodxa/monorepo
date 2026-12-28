/**
 * Whether a page has room for the game, which is made for a computer or an iPad.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/**
 * The least room the panels and the dungeon need. The narrowest iPad is 744 wide, and one on its side keeps
 * more than 480 under the bars of its browser, which no phone has.
 */
const LEAST = { width: 740, height: 480 } as const;

/** Whether the game fits in a page of this size. */
export function hasRoom(width: number, height: number): boolean {
	return width >= LEAST.width && height >= LEAST.height;
}
