/**
 * Live preview for `ChangeLog`: what changed around a personal site, grouped by month, each
 * row dated and tagged with the room it happened in and a dot in that room's colour, and the
 * same changes in the `stack` layout with the date in a margin.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { HeadingScope } from "@sdxc/ui";
import { ChangeLog } from "@sdxc/ui/personal/change-log";

/** The source the page shows, matching the markup below. */
const CODE = `import { ChangeLog } from "@sdxc/ui/personal";

<ChangeLog items={changes} group={(change) => monthOf(change.date)} locale="en-GB">
	{(change) => (
		<ChangeLog.Row>
			<ChangeLog.Date date={change.date} />
			<ChangeLog.Tag style={\`--ui-change-log-tag-color: \${change.color}\`}>
				{change.room}
			</ChangeLog.Tag>
			<ChangeLog.Text>
				{change.verb} <a href={change.href}>{change.title}</a>
			</ChangeLog.Text>
		</ChangeLog.Row>
	)}
</ChangeLog>

<ChangeLog items={changes} layout="stack">…</ChangeLog>`;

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

/** Draws one change as a row of the log. */
function row(change: (typeof CHANGES)[number]) {
	return (
		<ChangeLog.Row>
			<ChangeLog.Date date={change.date} />
			<ChangeLog.Tag style={`--ui-change-log-tag-color: oklch(0.62 0.13 ${change.hue})`}>
				{change.room}
			</ChangeLog.Tag>
			<ChangeLog.Text>
				{change.verb} <a href={`/examples/changes/${change.date}`}>{change.title}</a>
			</ChangeLog.Text>
		</ChangeLog.Row>
	);
}

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<HeadingScope
			level={3}
			mix={[
				raw({
					display: "grid",
					gap: "3rem",
					inlineSize: "100%",
					maxInlineSize: "48rem",
					paddingBlock: "1.5rem",
				}),
			]}
		>
			<ChangeLog items={CHANGES} group={(change) => monthOf(change.date)} locale="en-GB">
				{row}
			</ChangeLog>
			<ChangeLog items={CHANGES.slice(0, 3)} layout="stack" locale="en-GB">
				{row}
			</ChangeLog>
		</HeadingScope>
	),
};
