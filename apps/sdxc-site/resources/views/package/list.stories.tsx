/**
 * Each kind of list a package's site has: guides by section, no guide yet, an index of utilities,
 * and tiles of components.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { StoryBlock } from "~/app/test/stories";
import PackageListView from "~/resources/views/package/list";

const LINKS = {
	packageHref: "#package",
	href: "#list",
	markdownHref: "#markdown",
	markdownUrl: "https://example.com/list.md",
	sourceUrl: "https://example.com/source",
};

const GUIDE = {
	title: "Handle a failure as a value",
	href: "#handle",
	description: "Return it, check it, and keep what succeeded.",
};

export default {
	guides: () => (
		<StoryBlock column>
			<PackageListView
				{...LINKS}
				name="@sdxc/result"
				title="Guides"
				description="Every guide on @sdxc/result."
				content={{
					kind: "guides",
					guides: {
						packageName: "@sdxc/result",
						sections: [
							{ title: "Getting started", guides: [GUIDE] },
							{
								title: "Recipes",
								guides: [
									{
										title: "Collect every failure of a batch",
										href: "#collect",
										description: "Run them all, then report what went wrong with each one.",
									},
								],
							},
						],
						using: [
							{
								title: "Keep a session in a signed cookie",
								href: "#cookies",
								description: "Sign a cookie and read it back on every request.",
							},
						],
					},
				}}
			/>
		</StoryBlock>
	),
	noGuides: () => (
		<StoryBlock column>
			<PackageListView
				{...LINKS}
				name="@sdxc/catch-response-middleware"
				title="Guides"
				description="Every guide on @sdxc/catch-response-middleware."
				content={{
					kind: "guides",
					guides: { packageName: "@sdxc/catch-response-middleware", sections: [], using: [] },
				}}
			/>
		</StoryBlock>
	),
	utilities: () => (
		<StoryBlock column>
			<PackageListView
				{...LINKS}
				name="@sdxc/u"
				title="Utilities"
				description="Every utility, by the family it is imported from."
				content={{
					kind: "groups",
					groups: [
						{
							title: "Color",
							entries: [
								{ title: "background-color", href: "#bg", description: "Fills an element." },
								{ title: "color", href: "#fg", description: "Colors its text." },
							],
						},
						{ title: "Layout", entries: [{ title: "display: grid", href: "#grid" }] },
					],
				}}
			/>
		</StoryBlock>
	),
} satisfies Stories;
