/**
 * Live preview for `Pager`: the second of five pages of a feed, with "Newer" at the start,
 * "Older" at the end and where the reader is between them, then a post page's pair of
 * neighbours, each captioned over its title.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { Pager } from "@sdxc/ui";

/** The source the page shows, matching the markup below. */
const CODE = `<Pager
	label="Older and newer posts"
	previous={{ href: "?page=1", label: "Newer" }}
	next={{ href: "?page=3", label: "Older" }}
>
	Page 2 of 5
</Pager>

<Pager
	label="More posts"
	previous={{ href: "?post=tuning-a-cache", caption: "Previous", label: "Tuning a cache by hand" }}
	next={{ href: "?post=quiet-deploys", caption: "Next", label: "Quiet deploys on a Friday" }}
	mix={[raw({ "--ui-pager-link-inline-size": "100%", "--ui-pager-link-padding": "0.875rem 1rem" })]}
/>`;

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<div
			mix={[
				raw({
					display: "grid",
					gap: "2rem",
					inlineSize: "100%",
					maxInlineSize: "36rem",
					paddingBlock: "1.5rem",
				}),
			]}
		>
			<Pager
				label="Older and newer posts"
				previous={{ href: "?page=1", label: "Newer" }}
				next={{ href: "?page=3", label: "Older" }}
			>
				Page 2 of 5
			</Pager>
			<Pager
				label="More posts"
				previous={{
					href: "?post=tuning-a-cache",
					caption: "Previous",
					label: "Tuning a cache by hand",
				}}
				next={{ href: "?post=quiet-deploys", caption: "Next", label: "Quiet deploys on a Friday" }}
				mix={[
					raw({
						"--ui-pager-link-inline-size": "100%",
						"--ui-pager-link-padding": "0.875rem 1rem",
					}),
				]}
			/>
		</div>
	),
};
