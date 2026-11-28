/**
 * Live preview for `TagCloud`: a blog's tags in alphabetical order, each set larger the more
 * posts carry it, with the count beside it and the count in words for screen readers.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { TagCloud } from "@sdxc/ui/blog/tag-cloud";

/** The source the page shows, matching the markup below. */
const CODE = `import { TagCloud } from "@sdxc/ui/blog";

let tags = [
	{ label: "accessibility", count: 3 },
	{ label: "backups", count: 2 },
	{ label: "caching", count: 14 },
	{ label: "css", count: 9 },
	{ label: "databases", count: 6 },
	{ label: "deploys", count: 4 },
	{ label: "logging", count: 7 },
	{ label: "queues", count: 5 },
	{ label: "security", count: 1 },
	{ label: "testing", count: 11 },
];

<TagCloud range={{ least: 1, most: 14 }}>
	{tags.map((tag) => (
		<TagCloud.Tag href={\`/tags/\${tag.label}\`} count={tag.count}>
			{tag.label}
			<TagCloud.Count />
			<TagCloud.CountLabel> ({tag.count === 1 ? "1 post" : \`\${tag.count} posts\`})</TagCloud.CountLabel>
		</TagCloud.Tag>
	))}
</TagCloud>`;

/** Ten tags with how many posts carry each, alphabetical. */
const TAGS = [
	{ label: "accessibility", count: 3 },
	{ label: "backups", count: 2 },
	{ label: "caching", count: 14 },
	{ label: "css", count: 9 },
	{ label: "databases", count: 6 },
	{ label: "deploys", count: 4 },
	{ label: "logging", count: 7 },
	{ label: "queues", count: 5 },
	{ label: "security", count: 1 },
	{ label: "testing", count: 11 },
];

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<div mix={[raw({ inlineSize: "100%", maxInlineSize: "28rem", paddingBlock: "1.5rem" })]}>
			<TagCloud range={{ least: 1, most: 14 }}>
				{TAGS.map((tag) => (
					<TagCloud.Tag href="#" count={tag.count}>
						{tag.label}
						<TagCloud.Count />
						<TagCloud.CountLabel>
							{" "}
							({tag.count === 1 ? "1 post" : `${tag.count} posts`})
						</TagCloud.CountLabel>
					</TagCloud.Tag>
				))}
			</TagCloud>
		</div>
	),
};
