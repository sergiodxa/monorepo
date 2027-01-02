/**
 * Reads the demo Worker's recent invocation count and decides how long to refuse traffic.
 * A burst writes a KV flag with a TTL; a later run extends that flag while the burst lasts,
 * and a quiet run leaves the TTL to lift it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, success } from "@sdxc/result";

/** The KV key the Worker reads at the start of every request. */
export const BLOCK_KEY = "blocked";

/**
 * The `503` a blocked host answers, or `null` when the flag is unset and the request
 * should render.
 *
 * @param flag The KV value, if any.
 */
export function blockedResponse(flag: string | null): Response | null {
	if (flag === null) return null;
	return new Response(null, { status: 503, headers: { "retry-after": "1200" } });
}

/**
 * Invocations in the last fifteen minutes that count as a burst. The figure sits well above
 * ordinary demo traffic and well below a scrape that would spend the account's Worker budget.
 */
export const BURST_REQUESTS = 8_000;

/** How long the first block lasts, longer than the fifteen-minute cron so the next run still sees it. */
export const FIRST_BLOCK_SECONDS = 20 * 60;

/** How long a continuing burst extends the block. */
export const EXTENDED_BLOCK_SECONDS = 60 * 60;

/** How long a burst that is still running after an extension stays blocked. */
export const LONG_BLOCK_SECONDS = 6 * 60 * 60;

/** The stored block, whose level decides the next extension. */
export interface BlockState {
	level: 1 | 2 | 3;
}

/**
 * The next block to write, or `null` when traffic is quiet and the current TTL should expire.
 *
 * @param requests Invocations in the last fifteen minutes.
 * @param current The block already stored, if any.
 */
export function nextBlock(
	requests: number,
	current: BlockState | null,
): {
	state: BlockState;
	ttl: number;
} | null {
	if (requests < BURST_REQUESTS) return null;
	if (current === null) return { state: { level: 1 }, ttl: FIRST_BLOCK_SECONDS };
	if (current.level === 1) return { state: { level: 2 }, ttl: EXTENDED_BLOCK_SECONDS };
	return { state: { level: 3 }, ttl: LONG_BLOCK_SECONDS };
}

/**
 * Reads `workersInvocationsAdaptive` for the demo script over the last fifteen minutes.
 *
 * @param token A Cloudflare API token with analytics read.
 * @param accountId The account that owns the Worker.
 * @param scriptName The Worker script name.
 */
export async function readRecentRequests(
	token: string,
	accountId: string,
	scriptName: string,
): Promise<Result<number, Error>> {
	let until = new Date();
	let since = new Date(until.getTime() - 15 * 60 * 1000);
	try {
		let response = await fetch("https://api.cloudflare.com/client/v4/graphql", {
			method: "POST",
			headers: {
				authorization: `Bearer ${token}`,
				"content-type": "application/json",
			},
			body: JSON.stringify({
				query: `query($account: String!, $script: String!, $since: Time!, $until: Time!) {
				viewer {
					accounts(filter: { accountTag: $account }) {
						workersInvocationsAdaptive(
							limit: 100
							filter: { scriptName: $script, datetime_geq: $since, datetime_leq: $until }
						) {
							sum { requests }
						}
					}
				}
			}`,
				variables: {
					account: accountId,
					script: scriptName,
					since: since.toISOString(),
					until: until.toISOString(),
				},
			}),
		});
		if (!response.ok) return failure(new Error(`analytics responded ${response.status}`));
		let body = (await response.json()) as {
			data?: {
				viewer?: {
					accounts?: Array<{
						workersInvocationsAdaptive?: Array<{ sum?: { requests?: number } }>;
					}>;
				};
			};
			errors?: Array<{ message: string }>;
		};
		if (body.errors?.length) {
			return failure(new Error(body.errors[0]?.message ?? "analytics error"));
		}
		let rows = body.data?.viewer?.accounts?.[0]?.workersInvocationsAdaptive ?? [];
		let requests = rows.reduce((total, row) => total + (row.sum?.requests ?? 0), 0);
		return success(requests);
	} catch (error) {
		return failure(error instanceof Error ? error : new Error("analytics request failed"));
	}
}
