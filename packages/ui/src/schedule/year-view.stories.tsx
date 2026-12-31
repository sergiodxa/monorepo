/**
 * A year as twelve small months, the autumn's working days dotted by how busy they are, today ringed
 * and a chosen day filled; and a year with nothing in it yet.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { YearView } from "./year-view.js";

/** Weekday counts from September on, heavier mid-week, so the dots read as a working rhythm. */
function counts(): Record<string, number> {
	let result: Record<string, number> = {};
	for (let at = Date.UTC(2026, 8, 1); at < Date.UTC(2027, 0, 1); at += 86_400_000) {
		let weekday = new Date(at).getUTCDay();
		if (weekday === 0 || weekday === 6) continue;
		result[new Date(at).toISOString().slice(0, 10)] = [0, 2, 3, 5, 3, 1][weekday] ?? 1;
	}
	return result;
}

export default {
	busyAutumn: () => (
		<YearView
			year={2026}
			today="2026-11-18"
			selected="2026-11-20"
			weekStartsOn={1}
			locale="en-US"
			counts={counts()}
			dayHref={(date) => `/days/${date}`}
			monthHref={(month) => `/months/${month}`}
			labels={{ count: "{count} events" }}
		/>
	),
	emptyYear: () => (
		<YearView
			year={2027}
			locale="en-US"
			dayHref={(date) => `/days/${date}`}
			labels={{ count: "{count} events" }}
		/>
	),
} satisfies Stories;
