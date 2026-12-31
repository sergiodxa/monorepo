/**
 * The lowest fare of each departure day, over a whole month and along a strip of the days
 * around the chosen one, with days nobody flies.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { FareCalendar } from "./fare-calendar.js";

/** Lowest fares for March 2026, in dollars; a zero is a day without flights. */
const PRICES = [
	164, 142, 158, 0, 131, 189, 212, 149, 118, 89, 97, 138, 176, 204, 151, 129, 89, 143, 167, 238,
	251, 146, 112, 99, 134, 0, 198, 226, 157, 121, 108,
];

/** Each March day's fare, leveled by price: under $100 is cheapest, over $200 is dear. */
const FARES: Record<string, FareCalendar.Fare | undefined> = Object.fromEntries(
	PRICES.map((price, index) => {
		let date = `2026-03-${String(index + 1).padStart(2, "0")}`;
		if (price === 0) return [date, undefined];
		let level: FareCalendar.Level = "mid";
		if (price < 100) level = "low";
		if (price > 200) level = "high";
		return [date, { amount: `$${price}`, level }];
	}),
);

/** The days either side of the chosen one the strip shows. */
const STRIP_DAYS = Array.from(
	{ length: 9 },
	(_, index) => `2026-03-${String(index + 2).padStart(2, "0")}`,
);

export default {
	month: () => (
		<div mix={css({ maxInlineSize: "24rem" })}>
			<FareCalendar
				month="2026-03"
				fares={FARES}
				selected="2026-03-10"
				today="2026-03-02"
				href={(day) => `/flights?depart=${day}`}
				prevHref="/flights?month=2026-02"
				nextHref="/flights?month=2026-04"
				locale="en-US"
				label="Departure dates"
				labels={{
					previous: "Previous month",
					next: "Next month",
					cheapest: "cheapest",
					noFlights: "no flights",
				}}
			/>
		</div>
	),
	strip: () => (
		<div mix={css({ maxInlineSize: "40rem" })}>
			<FareCalendar
				variant="strip"
				days={STRIP_DAYS}
				fares={FARES}
				selected="2026-03-07"
				href={(day) => `/flights?depart=${day}`}
				prevHref="/flights?from=2026-02-21"
				nextHref="/flights?from=2026-03-11"
				locale="en-US"
				label="Nearby dates"
				labels={{
					previous: "Earlier",
					next: "Later",
					cheapest: "cheapest",
					noFlights: "no flights",
				}}
			/>
		</div>
	),
} satisfies Stories;
