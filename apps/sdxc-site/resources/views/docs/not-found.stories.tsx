/**
 * The documentation's 404, for a short address and for one long enough to have to break.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { StoryBlock } from "~/app/test/stories";
import DocsNotFoundView from "~/resources/views/docs/not-found";

const LINKS = [
	{ title: "What these are", href: "#what", description: "What the packages have in common." },
	{
		title: "Install and pin a package",
		href: "#install",
		description: "Add one package at an exact version, and know when to move to the next.",
	},
];

export default {
	usual: () => (
		<StoryBlock column>
			<DocsNotFoundView path="/docs/session-cookie" links={LINKS} />
		</StoryBlock>
	),
	longAddress: () => (
		<StoryBlock column>
			<DocsNotFoundView
				path="/docs/identity-and-security/sign-a-cookie-and-rotate-its-secret-without-signing-anyone-out"
				links={LINKS}
			/>
		</StoryBlock>
	),
} satisfies Stories;
