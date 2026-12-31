/**
 * A month's most read posts in order, numbered and plain.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { RankedList } from "./ranked-list.js";

/** The posts, most read first. */
const POSTS = [
	{ slug: "tide-tables", title: "Reading tide tables before a coastal walk", views: "2,418" },
	{ slug: "wool", title: "Why wool still wins in the wet", views: "1,903" },
	{ slug: "maps", title: "Paper maps", views: "1,277" },
	{ slug: "kettle", title: "A camp kettle that boils in four minutes", views: "775" },
	{ slug: "boots", title: "Resoling old boots", views: "512" },
];

/** The list both stories show. */
function MostRead(handle: Handle<{ numbered?: boolean }>) {
	return () => (
		<RankedList
			aria-label="Most read this month"
			numbered={handle.props.numbered}
			mix={css({ maxInlineSize: "22rem" })}
		>
			{POSTS.map((post) => (
				<RankedList.Item key={post.slug}>
					<RankedList.Label href={`#${post.slug}`}>{post.title}</RankedList.Label>
					<RankedList.Value>{post.views}</RankedList.Value>
				</RankedList.Item>
			))}
		</RankedList>
	);
}

export default {
	numbered: () => <MostRead />,
	plain: () => <MostRead numbered={false} />,
} satisfies Stories;
