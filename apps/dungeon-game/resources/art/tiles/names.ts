/**
 * The names a room asks its tiles by, whatever the place it is in draws them as.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** How far a side opens: closed, onto the top of a wall or a doorway, or onto the room's floor. */
export type Opening = 0 | 1 | 2;

/** The name of a wall by its open sides, clockwise from the north. */
export function wallName(sides: readonly [Opening, Opening, Opening, Opening]): string {
	return `wall-${sides.join("")}`;
}

/** The name of a corner of the room by the diagonals it opens to. */
export function cornerName(
	corners: readonly [ne: boolean, nw: boolean, se: boolean, sw: boolean],
): string {
	return `corner-${corners.map(Number).join("")}`;
}

/** How many variants a wall face, a cap and each decal come in. */
export const VARIANTS = { face: 4, cap: 4, crack: 8, moss: 6, chips: 6, vein: 3 } as const;
