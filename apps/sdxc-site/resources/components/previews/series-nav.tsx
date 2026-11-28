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
const CODE = `import { SeriesNav } from "@sdxc/ui/blog";

<SeriesNav current={3} total={4}>
	<SeriesNav.Header>
		<SeriesNav.Label>
			Series · <SeriesNav.Progress />
		</SeriesNav.Label>
		<SeriesNav.Title href="/series/job-queue">Building a job queue</SeriesNav.Title>
	</SeriesNav.Header>
	<SeriesNav.Parts>
		<SeriesNav.Part href="/job-queue-1">Why a queue at all</SeriesNav.Part>
		<SeriesNav.Part href="/job-queue-2">One table, three states</SeriesNav.Part>
		<SeriesNav.Part href="/job-queue-3" current>Retries without a thundering herd</SeriesNav.Part>
		<SeriesNav.Part href="/job-queue-4">Watching it in production</SeriesNav.Part>
	</SeriesNav.Parts>
	<SeriesNav.Next href="/job-queue-4">
		Next: Watching it in production <span aria-hidden="true">→</span>
	</SeriesNav.Next>
</SeriesNav>`;

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<div mix={[raw({ inlineSize: "100%", maxInlineSize: "30rem", paddingBlock: "1.5rem" })]}>
			<SeriesNav current={3} total={4}>
				<SeriesNav.Header>
					<SeriesNav.Label>
						Series · <SeriesNav.Progress />
					</SeriesNav.Label>
					<SeriesNav.Title href="#">Building a job queue</SeriesNav.Title>
				</SeriesNav.Header>
				<SeriesNav.Parts>
					<SeriesNav.Part href="#">Why a queue at all</SeriesNav.Part>
					<SeriesNav.Part href="#">One table, three states</SeriesNav.Part>
					<SeriesNav.Part href="#" current>
						Retries without a thundering herd
					</SeriesNav.Part>
					<SeriesNav.Part href="#">Watching it in production</SeriesNav.Part>
				</SeriesNav.Parts>
				<SeriesNav.Next href="#">
					Next: Watching it in production <span aria-hidden="true">→</span>
				</SeriesNav.Next>
			</SeriesNav>
		</div>
	),
};
