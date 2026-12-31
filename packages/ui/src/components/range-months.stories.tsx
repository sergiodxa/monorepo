/**
 * Two months of links to pick a stay from, with nightly prices and taken nights, a stay with only its
 * first day chosen, and one month to pick a single day.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { RangeMonths } from "./range-months.js";

/** Nights another guest already holds. */
const BOOKED = new Set(["2026-09-08", "2026-09-09", "2026-09-24", "2026-09-25", "2026-10-03"]);

/** The words each calendar reads out. */
const LABELS = {
	previous: "Previous month",
	next: "Next month",
	start: "check-in",
	end: "check-out",
	selected: "selected",
};

/** The price of a night, higher on Fridays and Saturdays. */
function nightlyPrice(date: string): number {
	let weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
	return weekday === 5 || weekday === 6 ? 168 : 132;
}

export default {
	stay: () => (
		<div mix={css({ maxInlineSize: "40rem" })}>
			<RangeMonths
				label="Stay dates"
				labels={LABELS}
				locale="en-US"
				month="2026-09"
				start="2026-09-14"
				end="2026-09-18"
				today="2026-09-02"
				min="2026-09-02"
				isUnavailable={(date) => BOOKED.has(date)}
				dayNote={(date) => <RangeMonths.Note>{`$${nightlyPrice(date)}`}</RangeMonths.Note>}
				href={() => "#stay"}
			/>
		</div>
	),
	startOnly: () => (
		<div mix={css({ maxInlineSize: "40rem" })}>
			<RangeMonths
				label="Stay dates"
				labels={LABELS}
				locale="en-US"
				month="2026-09"
				start="2026-09-14"
				today="2026-09-02"
				min="2026-09-02"
				nights
				isUnavailable={(date) => BOOKED.has(date)}
				href={() => "#start-only"}
			/>
		</div>
	),
	singleDay: () => (
		<div mix={css({ maxInlineSize: "20rem" })}>
			<RangeMonths
				single
				months={1}
				label="Jump to a day"
				labels={LABELS}
				locale="en-US"
				month="2026-09"
				start="2026-09-17"
				today="2026-09-02"
				weekStartsOn={1}
				href={() => "#single-day"}
			/>
		</div>
	),
} satisfies Stories;
