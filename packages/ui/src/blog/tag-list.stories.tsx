/**
 * A post's tags with the mark before each, as bare names, and enough of them to wrap.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { is, maxIs } from "@sdxc/u/size";

import { TagList } from "./tag-list.js";

/** The tags of a typical post. */
const FEW = ["caching", "http", "edge", "performance"];

/** The tags of a post that touches everything. */
const MANY = [
	...FEW,
	"content-delivery",
	"cloudflare-workers",
	"revalidation",
	"observability",
	"databases",
	"testing",
];

/** The tags of one post, each leading to its other posts. */
function PostTags(handle: Handle<{ tags: string[]; prefix?: string }>) {
	return () => (
		<TagList prefix={handle.props.prefix} mix={[is("full"), maxIs("24rem")]}>
			{handle.props.tags.map((tag) => (
				<TagList.Tag key={tag} href={`/tags/${tag}`}>
					{tag}
				</TagList.Tag>
			))}
		</TagList>
	);
}

export default {
	marked: () => <PostTags tags={FEW} />,
	bareNames: () => <PostTags tags={FEW} prefix="" />,
	manyTags: () => <PostTags tags={MANY} />,
} satisfies Stories;
