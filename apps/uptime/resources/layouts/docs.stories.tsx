/**
 * Stories for the documentation's layout: a guide with its outline and neighbours, a wide
 * reference page and a page with neither.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { Typeset } from "@sdxc/ui";

import { STORY_DOC_LIST, DocsPage } from "~/app/test/stories-public";

const ANCHORS = [
	{ id: "create", text: "Create the monitor", level: 2 },
	{ id: "interval", text: "Pick how often it runs", level: 3 },
	{ id: "check", text: "Check it works", level: 2 },
];

/** A short guide the outline's links have targets in. */
const BODY = (
	<>
		<h1>Monitor a URL</h1>
		<p>Watch a page, an API endpoint or a health-check route, and hear when it stops answering.</p>
		<h2 id="create">Create the monitor</h2>
		<p>Give it a name and the full address, starting with https://.</p>
		<h3 id="interval">Pick how often it runs</h3>
		<p>Anywhere from every minute to every hour.</p>
		<h2 id="check">Check it works</h2>
		<p>Run it once by hand and read the result.</p>
	</>
);

export default {
	Guide: () => (
		<DocsPage
			activePath={STORY_DOC_LIST[1]!.path}
			section={STORY_DOC_LIST[1]!.frontmatter.section.title}
			anchors={ANCHORS}
			previous={{ title: STORY_DOC_LIST[0]!.frontmatter.title, href: STORY_DOC_LIST[0]!.path }}
			next={{ title: STORY_DOC_LIST[2]!.frontmatter.title, href: STORY_DOC_LIST[2]!.path }}
		>
			<Typeset>{BODY}</Typeset>
		</DocsPage>
	),
	"Wide reference": () => (
		<DocsPage wide anchors={ANCHORS}>
			<Typeset>{BODY}</Typeset>
		</DocsPage>
	),
	"No outline": () => (
		<DocsPage>
			<Typeset>{BODY}</Typeset>
		</DocsPage>
	),
} satisfies Stories;
