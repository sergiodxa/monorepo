/**
 * A row of a list of posts: each size, with a description, a badge, a note read in place, no
 * date, and words that do not break.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";
import type { Handle, RemixNode } from "remix/component";

import { gap, grid } from "@sdxc/u/layout";
import { m, mis, p } from "@sdxc/u/size";
import { Badge } from "@sdxc/ui";

import { KINDS } from "~/app/models/kinds";
import { ActivityRow } from "~/resources/components/activity-row";

const DATE = "2026-12-08T09:00:00Z";

/** The list a row belongs to. */
function List(handle: Handle<{ children: RemixNode }>) {
	return () => <ul mix={[m(0), p(0), grid(), gap(3)]}>{handle.props.children}</ul>;
}

export default {
	everyKind: () => (
		<List>
			{KINDS.map((kind) => (
				<ActivityRow key={kind} kind={kind} href="/post" date={DATE}>
					Streaming HTML from a Worker
				</ActivityRow>
			))}
		</List>
	),
	large: () => (
		<List>
			<ActivityRow
				kind="article"
				href="/post"
				date={DATE}
				size="lg"
				kindLabel="Article"
				description="Send the first bytes before the data is ready, and let the browser draw them."
			>
				Streaming HTML from a Worker
			</ActivityRow>
		</List>
	),
	preview: () => (
		<List>
			<ActivityRow
				kind="tutorial"
				href="/post"
				date={DATE}
				badge={
					<Badge color="warning" variant="secondary" mix={[mis(2)]}>
						Preview
					</Badge>
				}
			>
				Validate a form in Remix v3
			</ActivityRow>
		</List>
	),
	inPlace: () => (
		<List>
			<ActivityRow
				kind="note"
				href="/post"
				date={DATE}
				inline={<p mix={[m(0)]}>Forms work before the script arrives.</p>}
			>
				Note
			</ActivityRow>
		</List>
	),
	longAndUndated: () => (
		<List>
			<ActivityRow kind="bookmark" href="/post" date={null}>
				example.com/a/very/long/address/that/never/breaks/because-it-has-no-spaces-at-all
			</ActivityRow>
		</List>
	),
} satisfies Stories;
