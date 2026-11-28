/**
 * Live preview for `SeriesNav`: a four-part tutorial series on the third part, its name
 * linking to the series page, the parts numbered with the current one marked, and the next
 * part as the way on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { SeriesNav } from "@sdxc/ui/blog/series-nav";

/** The source the page shows, matching the markup below. */
const CODE = `<SeriesNav
	title="Building a job queue"
	href="/series/job-queue"
	parts={[
		{ title: "Why a queue at all", href: "/job-queue-1" },
		{ title: "One table, three states", href: "/job-queue-2" },
		{ title: "Retries without a thundering herd", href: "/job-queue-3", current: true },
		{ title: "Watching it in production", href: "/job-queue-4" },
	]}
/>`;

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<div mix={[raw({ inlineSize: "100%", maxInlineSize: "30rem", paddingBlock: "1.5rem" })]}>
			<SeriesNav
				title="Building a job queue"
				href="#"
				parts={[
					{ title: "Why a queue at all", href: "#" },
					{ title: "One table, three states", href: "#" },
					{ title: "Retries without a thundering herd", href: "#", current: true },
					{ title: "Watching it in production", href: "#" },
				]}
			/>
		</div>
	),
};
