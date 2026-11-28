/**
 * Live preview for `Widget`: a blog sidebar with two widgets, the newest posts by title and
 * date, and the categories with their counts.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { fg } from "@sdxc/u/color";
import { listStyle, raw } from "@sdxc/u/general";
import { hstack, vstack } from "@sdxc/u/layout";
import { m, p } from "@sdxc/u/size";
import { text, weight } from "@sdxc/u/typography";
import { Widget } from "@sdxc/ui/blog/widget";

/** The source the page shows, matching the markup below. */
const CODE = `<aside aria-label="Sidebar">
	<Widget>
		<Widget.Heading>Recent posts</Widget.Heading>
		<ul>
			{recent.map((post) => (
				<li>
					<a href={post.href}>{post.title}</a>
					<time datetime={post.date}>{post.day}</time>
				</li>
			))}
		</ul>
	</Widget>
	<Widget>
		<Widget.Heading>Categories</Widget.Heading>
		<ul>
			{categories.map((category) => (
				<li>
					<a href={category.href}>{category.label}</a> {category.count}
				</li>
			))}
		</ul>
	</Widget>
</aside>`;

/** The three newest posts. */
const RECENT = [
	{ title: "Retries without a thundering herd", date: "2026-11-18", day: "Nov 18, 2026" },
	{ title: "Idempotency keys, briefly", date: "2026-10-02", day: "Oct 2, 2026" },
	{ title: "What the RFC says about caching", date: "2026-08-21", day: "Aug 21, 2026" },
];

/** Every category with its post count. */
const CATEGORIES = [
	{ label: "Tutorials", count: 12 },
	{ label: "Notes", count: 31 },
	{ label: "Links", count: 18 },
];

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<aside
			aria-label="Sidebar"
			mix={[
				vstack({ gap: 8, align: "stretch" }),
				raw({ inlineSize: "100%", maxInlineSize: "17.5rem", paddingBlock: "1.5rem" }),
			]}
		>
			<Widget>
				<Widget.Heading>Recent posts</Widget.Heading>
				<ul mix={[m(0), p(0), listStyle(), vstack({ gap: 3, align: "stretch" })]}>
					{RECENT.map((post) => (
						<li mix={[vstack({ gap: 0, align: "stretch" })]}>
							<a href={`#${post.date}`} mix={[weight("medium"), fg("neutral.emphasis")]}>
								{post.title}
							</a>
							<time datetime={post.date} mix={[text("xs"), fg("neutral.muted")]}>
								{post.day}
							</time>
						</li>
					))}
				</ul>
			</Widget>
			<Widget>
				<Widget.Heading>Categories</Widget.Heading>
				<ul mix={[m(0), p(0), listStyle(), vstack({ gap: 2, align: "stretch" })]}>
					{CATEGORIES.map((category) => (
						<li mix={[hstack({ gap: 2, align: "baseline", justify: "between" })]}>
							<a href={`#${category.label.toLowerCase()}`} mix={[fg("neutral.emphasis")]}>
								{category.label}
							</a>
							<span mix={[text("sm"), fg("neutral.muted")]}>{category.count}</span>
						</li>
					))}
				</ul>
			</Widget>
		</aside>
	),
};
