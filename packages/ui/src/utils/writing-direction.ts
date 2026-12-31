/**
 * Reads an element's writing direction for the behavior CSS cannot mirror: pointer math,
 * scroll offsets and arrow keys, which all report physical sides while a page lays its
 * content out along the reading direction.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The horizontal arrow keys, each paired with the one that means the same on a mirrored page. */
const MIRRORED_ARROWS: Record<string, string> = {
	ArrowLeft: "ArrowRight",
	ArrowRight: "ArrowLeft",
};

/**
 * Whether `node` lays its content out right to left, inherited `dir` included.
 *
 * @param node Element whose computed direction is read.
 * @example let forward = isRightToLeft(track) ? -1 : 1;
 */
export function isRightToLeft(node: Element): boolean {
	return getComputedStyle(node).direction === "rtl";
}

/**
 * Names a pressed key by reading order, so a handler written for left-to-right pages takes
 * `ArrowRight` as "forward" and `ArrowLeft` as "back" in either direction. Every other key
 * comes back as pressed.
 *
 * @param key The event's `key`.
 * @param node Element whose direction the keys follow.
 * @returns The key a left-to-right page would have received for the same move.
 * @example switch (logicalArrowKey(event.key, event.currentTarget)) { … }
 */
export function logicalArrowKey(key: string, node: Element): string {
	let mirrored = MIRRORED_ARROWS[key];
	return mirrored !== undefined && isRightToLeft(node) ? mirrored : key;
}
