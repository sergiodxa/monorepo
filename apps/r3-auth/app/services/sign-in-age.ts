/**
 * How long ago a person may have proved who they are and still be let into an app. The app may
 * ask with `max_age`, and its client may carry a limit of its own; the shorter one decides, so
 * an app can ask for more than its client requires and never for less.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** Seconds in a day, the unit a client's limit is chosen in. */
const DAY_SECONDS = 86_400;

/** The limits a client may have, in seconds, all shorter than the 30 days a session lasts. */
export const SIGN_IN_MAX_AGES = [1, 3, 7, 14].map((days) => days * DAY_SECONDS);

/** A limit in whole days, for wording it. */
export function maxAgeInDays(seconds: number): number {
	return Math.round(seconds / DAY_SECONDS);
}

/**
 * The limit a request is answered under, in seconds, or `undefined` when nothing sets one.
 *
 * @param requested - The `max_age` the app sent.
 * @param limit - The limit its client carries.
 */
export function strictestMaxAge(
	requested: number | undefined,
	limit: number | null,
): number | undefined {
	if (limit === null) return requested;
	return requested === undefined ? limit : Math.min(requested, limit);
}

/** Whether something proved at `at`, in epoch milliseconds, is recent enough for a limit. */
export function isFresh(at: number | null, maxAge: number | undefined, now: number): boolean {
	if (maxAge === undefined) return true;
	return at !== null && now - at <= maxAge * 1000;
}
