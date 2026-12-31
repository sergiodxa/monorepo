/**
 * The cards that open a demo of its own: one, a few, and a card with a long title and text.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { StoryBlock } from "~/app/test/stories";
import DemoLinks from "~/resources/components/demo-links";

/** A landing, an app and a blog, two of them labelled. */
const LINKS = [
	{
		href: "/demos/landing-pages/keel",
		title: "Keel",
		description: "A metering product, sold with its own numbers.",
		eyebrow: "Landing page",
	},
	{
		href: "/demos/web-apps/cairn",
		title: "Cairn",
		description: "An issue tracker whose filters live in the address.",
		eyebrow: "Web app",
	},
	{
		href: "/demos/blogs/plinth",
		title: "A magazine with a title long enough to take a second line in its card",
		description:
			"Essays, notes and photographs from one desk, set in a grid that gives each kind of post its own shape and its own amount of room.",
	},
];

export default {
	several: () => (
		<StoryBlock>
			<DemoLinks links={LINKS} />
		</StoryBlock>
	),
	one: () => (
		<StoryBlock>
			<DemoLinks links={LINKS.slice(0, 1)} />
		</StoryBlock>
	),
} satisfies Stories;
