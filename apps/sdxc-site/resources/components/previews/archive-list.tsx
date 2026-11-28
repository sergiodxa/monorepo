/**
 * Live preview for `ArchiveList`: two years of posts under year headings with their counts,
 * a jump list to each year, and one dense line per post with its day, kind and title, one
 * with a badge after its title.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { Badge } from "@sdxc/ui";
import { ArchiveList } from "@sdxc/ui/blog/archive-list";

/** The source the page shows, matching the markup below. */
const CODE = `import { Badge } from "@sdxc/ui";
import { ArchiveList } from "@sdxc/ui/blog";

<ArchiveList
	groups={[
		{
			label: "2026",
			id: "2026",
			entries: [
				{
					date: "2026-11-18",
					title: "Retries without a thundering herd",
					href: "/retries",
					kind: "Tutorial",
					extra: <Badge>Updated</Badge>,
				},
				{ date: "2026-10-02", title: "Idempotency keys, briefly", href: "/idempotency", kind: "Note" },
				{ date: "2026-08-21", title: "What the RFC says about caching", href: "/rfc-caching", kind: "Link" },
			],
		},
		{
			label: "2025",
			id: "2025",
			entries: [
				{ date: "2025-12-30", title: "A year of small services", href: "/year-review", kind: "Essay" },
				{ date: "2025-06-11", title: "Logging one line per request", href: "/wide-events", kind: "Tutorial" },
			],
		},
	]}
/>`;

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<div mix={[raw({ inlineSize: "100%", maxInlineSize: "40rem", paddingBlock: "1.5rem" })]}>
			<ArchiveList
				groups={[
					{
						label: "2026",
						id: "archive-preview-2026",
						entries: [
							{
								date: "2026-11-18",
								title: "Retries without a thundering herd",
								href: "#",
								kind: "Tutorial",
								extra: <Badge>Updated</Badge>,
							},
							{ date: "2026-10-02", title: "Idempotency keys, briefly", href: "#", kind: "Note" },
							{
								date: "2026-08-21",
								title: "What the RFC says about caching",
								href: "#",
								kind: "Link",
							},
						],
					},
					{
						label: "2025",
						id: "archive-preview-2025",
						entries: [
							{ date: "2025-12-30", title: "A year of small services", href: "#", kind: "Essay" },
							{
								date: "2025-06-11",
								title: "Logging one line per request",
								href: "#",
								kind: "Tutorial",
							},
						],
					},
				]}
			/>
		</div>
	),
};
