/**
 * The docs shell around an article with its rail and pager, with its menu open on a phone,
 * thanking a reader for a vote, under a full-width opening, and around a page outside the tree.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";
import type { Handle, RemixNode } from "remix/component";

import { Typeset } from "@sdxc/ui";

import type { NavTree } from "~/app/services/navigation-tree";

import { STORY_SEARCH_FRAMES, StoryPage } from "~/app/test/stories";
import DocsLayout from "~/resources/layouts/docs";
import LandingHero from "~/resources/views/package/landing/hero";

const TREE: NavTree = {
	label: "Documentation",
	href: "/docs",
	sections: [
		{
			title: "Start",
			entries: [
				{ title: "Install a package", href: "/docs/start/install" },
				{ title: "Versioning", href: "/docs/start/versioning" },
			],
			groups: [],
		},
		{
			title: "Identity and security",
			entries: [{ title: "Keep a session in a signed cookie", href: "/docs/security/cookies" }],
			groups: [
				{
					title: "Tokens",
					entries: [
						{ title: "Sign a token", href: "/docs/security/tokens/sign" },
						{
							title: "Verify a token another service signed",
							href: "/docs/security/tokens/verify",
						},
					],
				},
			],
		},
		{
			title: "Background work",
			entries: [{ title: "Run a job every night", href: "/docs/jobs/nightly" }],
			groups: [],
		},
	],
};

const ANCHORS = [
	{ id: "sign", text: "Sign the cookie", level: 2 },
	{ id: "read", text: "Read it back on every request", level: 2 },
	{ id: "rotate", text: "Rotate the secret", level: 2 },
	{ id: "old", text: "Remove the old one", level: 3 },
];

/** The article every shell is shown around. */
function Article(_handle: Handle) {
	return () => (
		<Typeset preset="docs">
			<h1>Keep a session in a signed cookie</h1>
			{ANCHORS.map((anchor) => (
				<section key={anchor.id}>
					<h2 id={anchor.id}>{anchor.text}</h2>
					<p>
						A cookie the browser holds can be read by anyone who holds the browser, so sign it: the
						server then knows it wrote what comes back.
					</p>
				</section>
			))}
		</Typeset>
	);
}

namespace Shell {
	export interface Props {
		activePath?: string;
		anchors?: typeof ANCHORS;
		children?: RemixNode;
		feedback?: { sent: boolean };
		filterQuery?: string;
		hero?: RemixNode;
		/** What to press once the story loads. */
		press?: string;
	}
}

/** The shell in a document, open on the guide about cookies unless told otherwise. */
function Shell(handle: Handle<Shell.Props>) {
	return () => {
		let { children, press, ...props } = handle.props;
		return (
			<StoryPage siteFooter={false} press={press}>
				<DocsLayout tree={TREE} activePath="/docs/security/cookies" {...props}>
					{children ?? <Article />}
				</DocsLayout>
			</StoryPage>
		);
	};
}

export const frames = STORY_SEARCH_FRAMES;

export default {
	article: () => <Shell anchors={ANCHORS} feedback={{ sent: false }} />,
	menuOpen: () => (
		<Shell anchors={ANCHORS} feedback={{ sent: false }} press='[data-slot="docs-menu"] button' />
	),
	feedbackSent: () => <Shell anchors={ANCHORS} feedback={{ sent: true }} />,
	withHero: () => (
		<Shell
			activePath="/docs"
			hero={
				<LandingHero
					name="@sdxc/result"
					description="Success and failure as values, so a function's type says how it can go wrong."
					packages={["@sdxc/result"]}
					start={{ title: "Handle a failure as a value", href: "#start" }}
					facts={["6 guides", "No dependencies"]}
					href="#package"
					markdownHref="#markdown"
					markdownUrl="https://example.com/package.md"
					sourceUrl="https://example.com/source"
					apiHref="#api"
				/>
			}
		>
			<Typeset preset="docs">
				<h2>Start here</h2>
				<p>Every section is entered at its first page.</p>
			</Typeset>
		</Shell>
	),
	filtered: () => <Shell anchors={ANCHORS} filterQuery="token" />,
	outsideTheTree: () => (
		<Shell activePath="/docs/nowhere">
			<Typeset preset="docs">
				<h1>Contact</h1>
				<p>A page the sidebar does not list has no pager.</p>
			</Typeset>
		</Shell>
	),
} satisfies Stories;
