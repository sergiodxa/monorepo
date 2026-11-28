/**
 * Live preview for `TagCloud`: a blog's tags in alphabetical order, each set larger the more
 * posts carry it, with the count beside it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { TagCloud } from "@sdxc/ui/blog/tag-cloud";

/** The source the page shows, matching the markup below. */
const CODE = `<TagCloud
	tags={[
		{ label: "accessibility", href: "/tags/accessibility", count: 3 },
		{ label: "backups", href: "/tags/backups", count: 2 },
		{ label: "caching", href: "/tags/caching", count: 14 },
		{ label: "css", href: "/tags/css", count: 9 },
		{ label: "databases", href: "/tags/databases", count: 6 },
		{ label: "deploys", href: "/tags/deploys", count: 4 },
		{ label: "logging", href: "/tags/logging", count: 7 },
		{ label: "queues", href: "/tags/queues", count: 5 },
		{ label: "security", href: "/tags/security", count: 1 },
		{ label: "testing", href: "/tags/testing", count: 11 },
	]}
/>`;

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
			<TagCloud tags={TAGS.map((tag) => ({ ...tag, href: "#" }))} />
		</div>
	),
};
