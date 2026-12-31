/**
 * The home page's list of everything published here, newest first, each row an `h-entry` that a
 * feed reader can follow.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { mf } from "@sdxc/microformats/ui";
import { listStyle } from "@sdxc/u/general";
import { gap, grid } from "@sdxc/u/layout";
import { m, mbs, mis, p } from "@sdxc/u/size";
import { text } from "@sdxc/u/typography";
import { Badge, Heading } from "@sdxc/ui";

import type { FeedViewModel } from "~/app/http/view-models/feed";

import { ActivityRow } from "~/resources/components/activity-row";
import { InlinePost } from "~/resources/components/inline-post";
import { entryPrefetch } from "~/resources/components/prefetch-hints";

/** Everything published here, newest first, each kind by its own icon; a note or a TIL is read in place. */
export function Activity(handle: Handle<{ activity: ReadonlyArray<FeedViewModel.ActivityItem> }>) {
	return () => {
		let { activity } = handle.props;
		return (
			<>
				<Heading level={2} mix={[m(0), mbs(2), text("2xl")]}>
					Activity
				</Heading>

				<ol mix={[m(0), p(0), listStyle("none"), grid(), gap(4)]}>
					{activity.map((item, index) => (
						<ActivityRow
							key={item.href + String(index)}
							kind={item.kind}
							href={item.href}
							date={item.date}
							prefetch={entryPrefetch(index, item.href)}
							mix={[mf("h-entry")]}
							inline={item.inline ? <InlinePost {...item.inline} /> : undefined}
							linkMix={[
								item.inline
									? mf("u-url")
									: mf(item.kind === "bookmark" ? "u-bookmark-of" : "u-url", "p-name"),
							]}
							dateMix={[mf("dt-published")]}
							badge={
								item.preview ? (
									<Badge color="warning" variant="secondary" mix={[mis(2)]}>
										Preview
									</Badge>
								) : undefined
							}
						>
							{item.label}
						</ActivityRow>
					))}
				</ol>
			</>
		);
	};
}
