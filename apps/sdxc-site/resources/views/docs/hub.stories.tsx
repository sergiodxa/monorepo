/**
 * The documentation hub as an Apple keyboard's reader sees it, as everyone else does, and with a
 * single guide written.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { StoryBlock } from "~/app/test/stories";
import DocsHubView from "~/resources/views/docs/hub";

const DESCRIPTION =
	"Guides that solve one problem each with the packages, and the reference of every package behind them.";

const START = [
	{
		title: "What these are",
		href: "#what",
		description: "What the packages have in common, and which problem to bring to them.",
		eyebrow: "First",
	},
	{
		title: "Install and pin a package",
		href: "#install",
		description: "Add one package at an exact version, and know when to move to the next.",
		eyebrow: "Second",
	},
	{
		title: "Your first handler",
		href: "#handler",
		description: "Answer a request, and say in the type how it can go wrong.",
		eyebrow: "Third",
	},
];

const SECTIONS = [
	{
		title: "Conventions",
		href: "#conventions",
		description: "Results, subpath exports and dated versions.",
		count: "4 guides",
	},
	{
		title: "Identity and security",
		href: "#identity",
		description:
			"Sessions, signed cookies, passkeys, and the checks that run before any of them is trusted.",
		count: "12 guides",
	},
	{
		title: "Releases",
		href: "#releases",
		description: "How versions are named.",
		count: "1 guide",
	},
	{
		title: "Background work",
		href: "#jobs",
		description: "Queues, schedules and retries.",
		count: "6 guides",
	},
];

export default {
	usual: () => (
		<StoryBlock column>
			<DocsHubView description={DESCRIPTION} appleKeyboard start={START} sections={SECTIONS} />
		</StoryBlock>
	),
	otherKeyboard: () => (
		<StoryBlock column>
			<DocsHubView
				description={DESCRIPTION}
				appleKeyboard={false}
				start={START}
				sections={SECTIONS}
			/>
		</StoryBlock>
	),
	firstGuideOnly: () => (
		<StoryBlock column>
			<DocsHubView
				description={DESCRIPTION}
				appleKeyboard
				start={START.slice(0, 1)}
				sections={[]}
			/>
		</StoryBlock>
	),
} satisfies Stories;
