/**
 * Answers a burst of demo traffic with a 503 before the router renders anything. One isolate
 * counts the demo requests it sees, and once that count passes the burst limit it refuses
 * further demo requests for a few minutes, so a scrape costs a path check instead of a render.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** Demo requests one isolate serves inside {@link DEMO_SHED_WINDOW_MS} before it starts shedding. */
export const DEMO_SHED_LIMIT = 40;

/** How long one isolate counts demo requests before the count starts over. */
export const DEMO_SHED_WINDOW_MS = 10_000;

/** How long an isolate keeps answering demo requests with 503 after a burst. */
export const DEMO_SHED_COOLDOWN_MS = 5 * 60_000;

/** Start of the window this isolate is counting. */
let windowStartedAt = 0;

/** Demo requests this isolate has seen since {@link windowStartedAt}. */
let windowCount = 0;

/** Instant until which this isolate refuses demo requests, or 0 while demos are open. */
let shedUntil = 0;

/**
 * Whether `pathname` is a demo screen, one of its frames, streams, files or clips, or a
 * former `/demo` address that redirects onto those. The showcase index and a case study stay
 * outside, so a shed leaves the rest of the site readable.
 *
 * @param pathname The request path, without the query string.
 */
export function isDemoPath(pathname: string): boolean {
	if (pathname === "/demo" || pathname.startsWith("/demo/")) return true;
	if (pathname === "/showcase/media" || pathname.startsWith("/showcase/media/")) return true;

	let parts = pathname.split("/");
	return parts[1] === "showcase" && parts[3] === "demo";
}

/**
 * Returns a 503 when this isolate is shedding demo traffic, or when `request` is the demo
 * request that crosses the burst limit. Any other request returns `null` and continues.
 *
 * @param request The incoming request. Only its path decides whether the shed applies.
 * @param now The instant to count against, in milliseconds. Tests pass a fixed clock.
 */
export function shedDemoRequest(request: Request, now = Date.now()): Response | null {
	let pathname = new URL(request.url).pathname;
	if (!isDemoPath(pathname)) return null;

	if (now < shedUntil) return unavailable(shedUntil - now);

	if (now - windowStartedAt >= DEMO_SHED_WINDOW_MS) {
		windowStartedAt = now;
		windowCount = 0;
	}

	windowCount += 1;
	if (windowCount <= DEMO_SHED_LIMIT) return null;

	shedUntil = now + DEMO_SHED_COOLDOWN_MS;
	windowCount = 0;
	return unavailable(DEMO_SHED_COOLDOWN_MS);
}

/**
 * Clears the count and the cooldown. Tests call this so one case cannot shed the next.
 */
export function resetDemoShed(): void {
	windowStartedAt = 0;
	windowCount = 0;
	shedUntil = 0;
}

/**
 * The refusal a shed demo request receives. `Retry-After` tells a client when this isolate
 * will try the demos again, and `no-store` keeps the 503 from being reused after that.
 *
 * @param remainingMs Milliseconds left in the cooldown.
 */
function unavailable(remainingMs: number): Response {
	let retryAfter = Math.max(1, Math.ceil(remainingMs / 1000));
	return new Response("Demos are temporarily unavailable.\n", {
		status: 503,
		headers: {
			"cache-control": "no-store",
			"content-type": "text/plain; charset=utf-8",
			"retry-after": String(retryAfter),
		},
	});
}
