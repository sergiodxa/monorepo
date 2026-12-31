/**
 * Three weeks of days in a phone-wide strip that opens on the current one, with today ringed and a
 * dot under each day that has events.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { DayStrip } from "./day-strip.js";

/** The November days that carry events. */
const BUSY = new Set([9, 12, 17, 18, 20, 24]);

export default {
	threeWeeks: () => (
		<div
			mix={css({
				maxInlineSize: "22rem",
				border: "1px solid var(--ui-neutral-border)",
				borderRadius: "var(--ui-radius-lg)",
				backgroundColor: "var(--ui-bg)",
				overflow: "hidden",
			})}
		>
			<DayStrip label="November 2026" locale="en-US" today="2026-11-18">
				{Array.from({ length: 21 }, (_, index) => {
					let day = index + 6;
					let date = `2026-11-${String(day).padStart(2, "0")}`;
					return (
						<DayStrip.Day
							key={date}
							date={date}
							href={`/days/${date}`}
							current={day === 20}
							label={BUSY.has(day) ? "Has events" : undefined}
						>
							{BUSY.has(day) ? (
								<DayStrip.Note>
									<span
										mix={css({
											inlineSize: "0.3125rem",
											blockSize: "0.3125rem",
											borderRadius: "999px",
											backgroundColor: "currentColor",
											opacity: "0.7",
										})}
									/>
								</DayStrip.Note>
							) : null}
						</DayStrip.Day>
					);
				})}
			</DayStrip>
		</div>
	),
} satisfies Stories;
