/**
 * How the bar of the status writes coins and crystals: whole while they are short, and in thousands or
 * millions once they are not, so a fortune takes no more room than a small purse.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The amount the bar starts to shorten at. Whoever has less reads every coin. */
const LONG = 100_000;

const MILLION = 1_000_000;

/**
 * Writes an amount in five characters at most until ten thousand million. What is left out never rounds up,
 * so the bar never shows more than there is.
 *
 * @param write Writes a number with decimals as the player's language does.
 * @example shortAmount(125_500, write) // "125k"
 * @example shortAmount(12_345_678, write) // "12,3M"
 */
export function shortAmount(count: number, write: (count: number) => string): string {
	if (count < LONG) return `${count}`;
	if (count < MILLION) return `${Math.floor(count / 1000)}k`;
	let tenths = Math.floor(count / (MILLION / 10));
	return tenths >= 1000 ? `${Math.floor(tenths / 10)}M` : `${write(tenths / 10)}M`;
}
