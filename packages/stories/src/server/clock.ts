/**
 * Stops the clock, so a view that says "2 minutes ago" draws the same in two runs. The same code
 * runs where a story renders and in the page that hydrates it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/**
 * Replaces the global `Date` with one whose present is always `now`. Dates made from a value, and
 * timers, work as they did. It is sent to a page as source, so it uses nothing outside itself.
 *
 * @param now - The present, in milliseconds since 1970.
 */
export function stopClock(now: number): void {
	let Real = globalThis.Date;
	globalThis.Date = new Proxy(Real, {
		construct: (target, args, self) => Reflect.construct(target, args.length ? args : [now], self),
		apply: () => new Real(now).toString(),
		get: (target, key, self) => (key === "now" ? () => now : Reflect.get(target, key, self)),
	});
	Real.prototype.constructor = globalThis.Date;
}

/** The script that stops a page's clock before its own scripts run. */
export function stopClockScript(now: number): string {
	return `(${stopClock.toString()})(${now})`;
}
