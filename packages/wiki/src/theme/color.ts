/**
 * Decides which colors of a page reach a stylesheet. Pages may be written by anyone, so a color is
 * accepted by its form and anything else is dropped before it can add styles of its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** A hex color, a name, or a color function over plain numbers. */
const COLOR =
	/^(?:#[\da-f]{3,8}|[a-z]{3,30}|(?:rgb|hsl|hwb|lab|lch|oklab|oklch)a?\([\d\s.,%/a-z+-]*\))$/i;

/**
 * @param color - As a page gives it
 * @returns The color, or `undefined` for a page without one or a value that is not a plain color
 */
export function safeColor(color: string | undefined): string | undefined {
	let value = color?.trim();
	return value !== undefined && COLOR.test(value) ? value : undefined;
}
