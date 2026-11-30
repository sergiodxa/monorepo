/**
 * Live preview for `RankedList`: a blog's most read posts this month, ranked by views, with
 * one title long enough to wrap beside its figure.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { RankedList } from "@sdxc/ui/ranked-list";

/** The source the page shows, matching the markup below. */
const CODE = `<RankedList aria-label="Most read this month">
	{posts.map((post) => (
		<RankedList.Item>
			<RankedList.Label href={post.href}>{post.title}</RankedList.Label>
			<RankedList.Value>{post.views}</RankedList.Value>
		</RankedList.Item>
	))}
</RankedList>`;

/** The month's most read posts, most read first. */
const POSTS = [
	{ slug: "tide-tables", title: "Reading tide tables before a coastal walk", views: "2,418" },
	{ slug: "wool", title: "Why wool still wins in the wet", views: "1,903" },
	{ slug: "maps", title: "Paper maps", views: "1,277" },
	{ slug: "kettle", title: "A camp kettle that boils in four minutes", views: "775" },
	{ slug: "boots", title: "Resoling old boots", views: "512" },
];

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<RankedList
			aria-label="Most read this month"
			mix={[raw({ inlineSize: "100%", maxInlineSize: "22rem", paddingBlock: "1.5rem" })]}
		>
			{POSTS.map((post) => (
				<RankedList.Item>
					<RankedList.Label href={`#${post.slug}`}>{post.title}</RankedList.Label>
					<RankedList.Value>{post.views}</RankedList.Value>
				</RankedList.Item>
			))}
		</RankedList>
	),
};
