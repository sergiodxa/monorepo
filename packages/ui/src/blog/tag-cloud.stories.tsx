/**
 * Ten tags sized by how many posts carry each, larger for a page of their own, and all at one size.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { is, maxIs } from "@sdxc/u/size";

import { TagCloud } from "./tag-cloud.js";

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

/** The least and most used tags' counts. */
const RANGE = { least: 1, most: 14 };

/** Props accepted by {@link Topics}. */
interface TopicsProps {
	range?: TagCloud.Range;
	scale?: number;
	width: string;
}

/** The cloud at one width. */
function Topics(handle: Handle<TopicsProps>) {
	return () => {
		let { range, scale, width } = handle.props;
		return (
			<TagCloud range={range} scale={scale} mix={[is("full"), maxIs(width)]}>
				{TAGS.map((tag) => (
					<TagCloud.Tag key={tag.label} href={`/tags/${tag.label}`} count={tag.count}>
						{tag.label}
						<TagCloud.Count />
						<TagCloud.CountLabel>
							{" "}
							({tag.count === 1 ? "1 post" : `${tag.count} posts`})
						</TagCloud.CountLabel>
					</TagCloud.Tag>
				))}
			</TagCloud>
		);
	};
}

export default {
	sizedByCount: () => <Topics range={RANGE} width="28rem" />,
	ownPage: () => <Topics range={RANGE} scale={1.5} width="48rem" />,
	oneSize: () => <Topics width="28rem" />,
} satisfies Stories;
