/**
 * A month with a trip across a week boundary, a day that overflows into a count of the rest and an event that
 * opens a popover, and a month with nothing in it. Each day turns into dots as the box narrows.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { MonthView } from "./month-view.js";

/** Meetings on one Wednesday, more than a day shows. */
const BUSY = ["9a Standup", "11a Design review", "2p 1:1 with Mara", "4p Launch prep", "5p Drinks"];

/** The strings both months show. */
const LABELS = { more: "+{count} more", count: "{count} events" };

/** A busy month, with an event that opens its details. */
function November() {
	return () => (
		<div
			mix={css({
				border: "1px solid var(--ui-neutral-border)",
				borderRadius: "var(--ui-radius-lg)",
				overflow: "hidden",
			})}
		>
			<MonthView
				id="month"
				month="2026-11"
				today="2026-11-18"
				weekStartsOn={1}
				locale="en-US"
				dayHref={(date) => `/days/${date}`}
				labels={LABELS}
				events={[
					{
						id: "trip",
						start: "2026-11-13",
						end: "2026-11-16",
						title: "Lisbon trip",
						color: "oklch(0.62 0.1 200)",
					},
					{
						id: "holiday",
						start: "2026-11-26",
						end: "2026-11-26",
						allDay: true,
						title: "Thanksgiving",
						color: "oklch(0.72 0.15 75)",
					},
					{
						id: "dentist",
						start: "2026-11-05",
						time: "8a",
						title: "Dentist",
						color: "oklch(0.58 0.12 150)",
					},
					{
						id: "review",
						start: "2026-11-23",
						time: "1p",
						title: "Roadmap review",
						popover: (
							<p mix={css({ margin: "0", padding: "1rem", maxInlineSize: "16rem" })}>
								Noor walks through the next quarter; read the draft first.
							</p>
						),
					},
					...BUSY.map((entry, index) => {
						let [time = "", ...title] = entry.split(" ");
						return { id: `wed-${index}`, start: "2026-11-18", time, title: title.join(" ") };
					}),
				]}
			/>
		</div>
	);
}

export default {
	november: () => <November />,
	empty: () => (
		<div
			mix={css({
				border: "1px solid var(--ui-neutral-border)",
				borderRadius: "var(--ui-radius-lg)",
				overflow: "hidden",
			})}
		>
			<MonthView
				id="month"
				month="2027-02"
				selected="2027-02-10"
				locale="en-US"
				dayHref={(date) => `/days/${date}`}
				labels={LABELS}
				events={[]}
			/>
		</div>
	),
	open: () => (
		<div data-story-press="[popovertarget]">
			<November />
		</div>
	),
} satisfies Stories;
