/**
 * What changed around a personal site: grouped by month with a colored tag for each room, and the
 * same changes stacked with the date in a margin.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { HeadingScope } from "../components/heading-scope.js";

import { ChangeLog } from "./change-log.js";

/** Five changes across two months, newest first. */
const CHANGES = [
	{ date: "2026-11-21", room: "Garden", hue: 145, verb: "Planted", title: "Hedge laying" },
	{ date: "2026-11-14", room: "Kitchen", hue: 40, verb: "Filed", title: "Leek and potato soup" },
	{ date: "2026-11-02", room: "Gallery", hue: 280, verb: "Hung", title: "Twelve fogs" },
	{ date: "2026-10-30", room: "Workshop", hue: 220, verb: "Finished", title: "The bird box" },
	{ date: "2026-10-12", room: "Study", hue: 20, verb: "Shelved", title: "On slow mornings" },
];

/** The month a change falls in, written out. */
function monthOf(date: string): string {
	return new Date(`${date}T12:00:00Z`).toLocaleDateString("en-GB", {
		month: "long",
		year: "numeric",
		timeZone: "UTC",
	});
}

/** One change: its day, the room it happened in and what was done there. */
function Change(handle: Handle<{ change: (typeof CHANGES)[number] }>) {
	return () => {
		let { date, hue, room, title, verb } = handle.props.change;
		return (
			<ChangeLog.Row>
				<ChangeLog.Date date={date} />
				<ChangeLog.Tag style={{ "--ui-change-log-tag-color": `oklch(0.62 0.13 ${hue})` }}>
					{room}
				</ChangeLog.Tag>
				<ChangeLog.Text>
					{verb} <a href={`/changes/${date}`}>{title}</a>
				</ChangeLog.Text>
			</ChangeLog.Row>
		);
	};
}

export default {
	byMonth: () => (
		<HeadingScope level={2}>
			<ChangeLog
				mix={css({ maxInlineSize: "48rem" })}
				items={CHANGES}
				group={(change) => monthOf(change.date)}
				locale="en-GB"
			>
				{(change) => <Change key={change.date} change={change} />}
			</ChangeLog>
		</HeadingScope>
	),
	stack: () => (
		<ChangeLog
			items={CHANGES.slice(0, 3)}
			layout="stack"
			locale="en-GB"
			mix={css({ maxInlineSize: "32rem" })}
		>
			{(change) => <Change key={change.date} change={change} />}
		</ChangeLog>
	),
} satisfies Stories;
