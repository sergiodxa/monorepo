/**
 * Waits in the browser for a queued HTTP check to land, by polling the monitor's run-status
 * route. Shared by every island that starts from "a check is on its way" and has something to
 * say once its result is in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "remix/data-schema";

/** How long to wait between run-status polls while a queued check is still outstanding. */
const POLL_INTERVAL_MS = 2000;

/**
 * How long to keep polling before giving up. Generous, since the wait covers queue
 * delivery plus the probe's own timeout; giving up only means silence, never a wrong result.
 */
export const POLL_TIMEOUT_MS = 45_000;

/** What a completed check can classify a monitor as, or `null` before the first one. */
export const RunStatusSchema = s.nullable(s.enum_(["up", "down", "degraded"]));

/** The run-status route's answer: the monitor row's cached last check outcome. */
const RunStatusResponseSchema = s.object({
	status: RunStatusSchema,
	checkedAt: s.nullable(s.number()),
});

/** Resolves after `ms`, or as soon as `signal` aborts, whichever comes first. */
function delay(ms: number, signal: AbortSignal): Promise<void> {
	return new Promise((resolve) => {
		let timer = setTimeout(resolve, ms);
		signal.addEventListener("abort", () => {
			clearTimeout(timer);
			resolve();
		});
	});
}

/**
 * Polls `statusUrl` until the monitor's last-checked instant moves past `since`,
 * distinguishing the queued check's own result from one already there. Returns
 * `undefined` on timeout, abort or an unusable response, which all read as "say nothing."
 *
 * @param since - The last-checked instant before the check was queued, `null` for a new monitor.
 */
export async function waitForCheck(
	statusUrl: string,
	since: number | null,
	signal: AbortSignal,
): Promise<s.InferOutput<typeof RunStatusSchema> | undefined> {
	let deadline = Date.now() + POLL_TIMEOUT_MS;

	while (Date.now() < deadline && !signal.aborted) {
		await delay(POLL_INTERVAL_MS, signal);
		if (signal.aborted) return undefined;

		try {
			let response = await fetch(statusUrl, {
				credentials: "same-origin",
				headers: { accept: "application/json" },
				signal,
			});
			if (!response.ok) return undefined;

			let result = s.parse(RunStatusResponseSchema, await response.json());
			if (result.checkedAt !== since) return result.status;
		} catch {
			return undefined;
		}
	}

	return undefined;
}
