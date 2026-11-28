/**
 * Live preview for `TagList`: a post's four tags as `#tag` links that wrap in a narrow column,
 * and the same tags as bare names under a "Topics" label.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { TagList } from "@sdxc/ui/blog/tag-list";

/** The source the page shows, matching the markup below. */
const CODE = `import { TagList } from "@sdxc/ui/blog";

let tags = [
	{ label: "caching", href: "/tags/caching" },
	{ label: "http", href: "/tags/http" },
	{ label: "edge", href: "/tags/edge" },
	{ label: "performance", href: "/tags/performance" },
];

<TagList>
	{tags.map((tag) => <TagList.Tag href={tag.href}>{tag.label}</TagList.Tag>)}
</TagList>
<TagList prefix="" aria-label="Topics">
	{tags.map((tag) => <TagList.Tag href={tag.href}>{tag.label}</TagList.Tag>)}
</TagList>`;

/** The tags both lists show. */
const TAGS = ["caching", "http", "edge", "performance"].map((label) => ({ label, href: "#" }));

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<div
			mix={[
				raw({
					display: "flex",
					flexDirection: "column",
					gap: "1rem",
					inlineSize: "100%",
					maxInlineSize: "24rem",
					paddingBlock: "1.5rem",
				}),
			]}
		>
			<TagList>
				{TAGS.map((tag) => (
					<TagList.Tag href={tag.href}>{tag.label}</TagList.Tag>
				))}
			</TagList>
			<TagList prefix="" aria-label="Topics">
				{TAGS.map((tag) => (
					<TagList.Tag href={tag.href}>{tag.label}</TagList.Tag>
				))}
			</TagList>
		</div>
	),
};
