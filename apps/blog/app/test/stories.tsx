/**
 * What the blog's stories share: one moment, a stand-in for the build's assets, a picture that
 * needs no network, and the renderer that gives a page view its model the way `ctx.render` does.
 * The stories server adds the real stylesheets and script to the page itself.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";
import type { Honeypot } from "@sdxc/honeypot";
import type { RemixNode } from "remix/component";

import { unwrap } from "@sdxc/result";

import type { MarkdownPage } from "~/app/services/markdown-page";

import { parseMarkdownPage } from "~/app/services/markdown-page";

/** The moment every story happens at, so its dates read the same each day. */
export const STORY_NOW = new Date("2026-12-10T15:30:00Z");

/** Where the stories server serves any file from its absolute path. */
const SERVED_FILES = "/assets/files";

/**
 * The stylesheets after the theme, in the order `resources/layouts/document.tsx` imports them.
 * They are linked one by one because the stories server's bundler, which builds the ones
 * `.config/stories.tsx` imports, rejects their `::highlight()` rules and `/fonts/` addresses.
 */
const LINKED_STYLESHEETS = [
	"node_modules/@sdxc/highlight/styles.css",
	"resources/css/highlight.css",
	"resources/css/encore.css",
	"resources/css/wakaba.css",
	"resources/css/malfoid.css",
	"resources/css/malfoid-puzzle.css",
	"resources/css/stories.css",
	"resources/css/stories-downloads.css",
	"resources/css/story-comments.css",
];

/** The path of the app's folder, as this module's own address gives it. */
const APP_PATH = import.meta.url.replace(/^\w+:\/\/[^/]*/, "").replace(/\/app\/test\/.*$/, "");

/** What a page's document links, in place of what a build would have written. */
export const STORY_ASSETS: DocumentAssets = {
	stylesheets: LINKED_STYLESHEETS.map((path) => `${SERVED_FILES}${APP_PATH}/${path}`),
	script: { href: "data:text/javascript,", preloads: [], importMap: { imports: {} } },
};

/** A square picture that loads from the page itself. */
export const STORY_PICTURE = `data:image/svg+xml,${encodeURIComponent(
	'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><path fill="#7a8aa8" d="M0 0h1v1H0z"/></svg>',
)}`;

/**
 * Renders a page view with its model, so a story shows the whole document a controller answers
 * with. The model is checked against the view's own type.
 *
 * @param View The view a controller passes to `ctx.render`.
 * @param model The data that controller would load.
 * @example renderPage(FeedView, { items: [] })
 */
export function renderPage<Model>(
	View: () => (props: { model: Model; assets: DocumentAssets }) => RemixNode,
	model: NoInfer<Model>,
): RemixNode {
	return View()({ model, assets: STORY_ASSETS });
}

/** The trap fields of a form issued for a story, whose token no server verifies. */
export const STORY_HONEYPOT: Honeypot.Fields = {
	tokenField: "form_token",
	token: "sample-token",
	trapField: "website_sample",
};

/** The body every Markdown page of a story shows: each block a page's source may hold. */
const STORY_MARKDOWN = `---
title: Sample page
description: A page written in Markdown.
---

The opening paragraph has a [link](https://example.com), some \`inline code\`, **strong words** and *softer ones*.

## A section

A paragraph long enough to wrap on every screen, so the measure and the space between lines can be judged beside the lists and the code around it.

- An item of a list.
- Another one, with \`code\` inside and enough words to take a second line on a narrow screen.

1. The first step.
2. The second step.

> A quote that somebody else said.

### A smaller section

\`\`\`ts
export function greet(name: string): string {
	return \`Hello, \${name}! This line is long enough to scroll inside its block on a phone.\`;
}
\`\`\`

| Field | Why it is kept | For how long |
| ----- | -------------- | ------------ |
| Email | To answer the message | Until it is answered |
| Topic | To sort the message | Until it is answered |
`;

/**
 * Parses a Markdown page's source the way its controller does.
 *
 * @param source The page's source, frontmatter included; a sample of every block by default.
 */
export function markdownPage(source: string = STORY_MARKDOWN): MarkdownPage {
	return unwrap(parseMarkdownPage(source));
}
