/**
 * The one moment every story happens at, so the dates it prints read the same each day.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The moment every story happens at. */
export const STORY_NOW = Date.parse("2026-12-10T15:30:00Z");

/** One minute in milliseconds. */
const MINUTE = 60_000;

/** A moment `minutes` before {@link STORY_NOW}, or after it when negative. */
export function minutesAgo(minutes: number): number {
	return STORY_NOW - minutes * MINUTE;
}
