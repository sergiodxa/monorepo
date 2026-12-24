/**
 * Trims the slashes around an address, for the base path an app writes and the link targets a page
 * holds. It walks in from each end, so the time it takes grows evenly with the length of the text.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/**
 * @returns The text with the slashes inside it kept, and empty when it holds nothing but slashes
 * @example trimSlashes("/guides/caves/") // "guides/caves"
 */
export function trimSlashes(text: string): string {
	let start = 0;
	let end = text.length;
	while (start < end && text[start] === "/") start += 1;
	while (end > start && text[end - 1] === "/") end -= 1;
	return text.slice(start, end);
}
