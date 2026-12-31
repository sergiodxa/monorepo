/**
 * The light of a nail at the tip of a finger or a toe, or null outside of it. Shared by the enormous things of
 * the dungeon.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The light of a nail at the tip of a finger or a toe, or null outside of it. */
export function nail(across: number, up: number): number | null {
	let shape = Math.max(Math.abs(across) / 0.56, Math.hypot(across / 0.8, (up - 0.48) / 0.42));
	if (shape >= 1) return null;
	if (shape > 0.88) return 0.44;
	return up < 0.24 ? 0.98 : 0.8 - (across + 0.2) ** 2 * 0.3;
}
