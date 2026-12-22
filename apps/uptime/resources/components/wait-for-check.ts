/**
 * Waits in the browser for a queued HTTP check to land, by polling the monitor's run-status
 * route. Shared by every island that starts from "a check is on its way" and has something to
 * say once its result is in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "remix/data-schema";

import { poll } from "./poll";

/** What a completed check can classify a monitor as, or `null` before the first one. */
export const RunStatusSchema = s.nullable(s.enum_(["up", "down", "degraded"]));

/** The run-status route's answer: the monitor row's cached last check outcome. */
const RunStatusResponseSchema = s.object({
	status: RunStatusSchema,
	checkedAt: s.nullable(s.number()),
});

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
	let result = await poll(
		statusUrl,
		RunStatusResponseSchema,
		(answer) => answer.checkedAt !== since,
		signal,
	);
	return result?.status;
}
