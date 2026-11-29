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
const CODE = `<Pager aria-label="Older and newer posts">
	<Pager.Previous href="?page=1">Newer</Pager.Previous>
	<Pager.Status>Page 2 of 5</Pager.Status>
	<Pager.Next href="?page=3">Older</Pager.Next>
</Pager>

<Pager
	aria-label="More posts"
	mix={[raw({ "--ui-pager-link-inline-size": "100%", "--ui-pager-link-padding": "0.875rem 1rem" })]}
>
	<Pager.Previous href="?post=tuning-a-cache">
		<Pager.Caption>Previous</Pager.Caption>
		<Pager.Label>Tuning a cache by hand</Pager.Label>
	</Pager.Previous>
	<Pager.Next href="?post=quiet-deploys">
		<Pager.Caption>Next</Pager.Caption>
		<Pager.Label>Quiet deploys on a Friday</Pager.Label>
	</Pager.Next>
</Pager>`;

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
			<Pager aria-label="Older and newer posts">
				<Pager.Previous href="?page=1">Newer</Pager.Previous>
				<Pager.Status>Page 2 of 5</Pager.Status>
				<Pager.Next href="?page=3">Older</Pager.Next>
			</Pager>
			<Pager
				aria-label="More posts"
				mix={[
					raw({
						"--ui-pager-link-inline-size": "100%",
						"--ui-pager-link-padding": "0.875rem 1rem",
					}),
				]}
			>
				<Pager.Previous href="?post=tuning-a-cache">
					<Pager.Caption>Previous</Pager.Caption>
					<Pager.Label>Tuning a cache by hand</Pager.Label>
				</Pager.Previous>
				<Pager.Next href="?post=quiet-deploys">
					<Pager.Caption>Next</Pager.Caption>
					<Pager.Label>Quiet deploys on a Friday</Pager.Label>
				</Pager.Next>
			</Pager>
		</div>
	),
};
