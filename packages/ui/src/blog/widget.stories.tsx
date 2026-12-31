/**
 * A blog's sidebar with its recent posts and its categories, each block under its heading.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { fg } from "@sdxc/u/color";
import { listStyle } from "@sdxc/u/general";
import { hstack, vstack } from "@sdxc/u/layout";
import { is, m, maxIs, p } from "@sdxc/u/size";
import { text, weight } from "@sdxc/u/typography";

import { Widget } from "./widget.js";

/** The three newest posts. */
const RECENT = [
	{
		title: "Retries without a thundering herd",
		href: "/retries",
		date: "2026-11-18",
		day: "Nov 18, 2026",
	},
	{
		title: "Idempotency keys, briefly",
		href: "/idempotency",
		date: "2026-10-02",
		day: "Oct 2, 2026",
	},
	{
		title: "What the RFC says about caching",
		href: "/rfc-caching",
		date: "2026-08-21",
		day: "Aug 21, 2026",
	},
];

/** Every category with its post count. */
const CATEGORIES = [
	{ label: "Tutorials", href: "/tutorials", count: 12 },
	{ label: "Notes", href: "/notes", count: 31 },
	{ label: "Links", href: "/links", count: 18 },
];

export default {
	sidebar: () => (
		<aside
			aria-label="Sidebar"
			mix={[vstack({ gap: 8, align: "stretch" }), is("full"), maxIs("17.5rem")]}
		>
			<Widget>
				<Widget.Heading>Recent posts</Widget.Heading>
				<ul mix={[m(0), p(0), listStyle(), vstack({ gap: 3, align: "stretch" })]}>
					{RECENT.map((post) => (
						<li key={post.href} mix={vstack({ gap: 0, align: "stretch" })}>
							<a href={post.href} mix={[weight("medium"), fg("neutral.emphasis")]}>
								{post.title}
							</a>
							<time dateTime={post.date} mix={[text("xs"), fg("neutral.muted")]}>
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
						<li key={category.href} mix={hstack({ gap: 2, align: "baseline", justify: "between" })}>
							<a href={category.href} mix={fg("neutral.emphasis")}>
								{category.label}
							</a>
							<span mix={[text("sm"), fg("neutral.muted")]}>{category.count}</span>
						</li>
					))}
				</ul>
			</Widget>
		</aside>
	),
} satisfies Stories;
