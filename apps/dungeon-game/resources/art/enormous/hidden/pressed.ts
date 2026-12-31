/**
 * The key of a groove or a ridge in the stone, by how deep it is: below 0 is in shadow and over 0 in the
 * light. Shared by the enormous things of the dungeon.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { grain } from "../../sketch";

/** How much of a relief shows at a height of the wall, which its top hides in the dark. */
function shown(y: number): number {
	return Math.min(1, Math.max(0, (y - 14) / 22));
}

/** The key of a groove or a ridge in the stone, by how deep it is: below 0 is in shadow and over 0 in the light. */
export function pressed(depth: number, x: number, y: number): string | null {
	let felt = depth * shown(y) + (grain(x >> 1, y >> 1, 41) - 0.5) * 0.16;
	if (felt < -0.62) return "D";
	if (felt < -0.24) return "d";
	if (felt > 0.62) return "L";
	return felt > 0.26 ? "l" : null;
}
