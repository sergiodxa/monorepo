/**
 * The pages this site offers as resources, declared as the URLs they already answer on. A resource is what a
 * person attaches before they start, and `resources/list` is what puts a corpus in their client's picker — so
 * every declaration enumerates: every package, its API, every guide and every page of each package's site.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { resource, resources } from "@sdxc/mcp/server";

import { SITE_URL } from "~/config/constants";

export default resources({
	package: resource(`${SITE_URL}/pkg/:name.md`, {
		name: "package",
		title: "Package",
		description:
			"One published package's entry page: what it is, how to install it, where its site leads, and its README's sections other than the API, as Markdown.",
		mimeType: "text/markdown",
	}),

	api: resource(`${SITE_URL}/pkg/:name/api.md`, {
		name: "api",
		title: "Package API",
		description: "One published package's API: every export, by entry point, as Markdown.",
		mimeType: "text/markdown",
	}),

	guide: resource(`${SITE_URL}/docs/*slug.md`, {
		name: "guide",
		title: "Guide",
		description: "One handwritten guide to a task that spans the collection, as Markdown.",
		mimeType: "text/markdown",
	}),

	item: resource(`${SITE_URL}/pkg/:name/:kind/*slug.md`, {
		name: "item",
		title: "Package page",
		description:
			"One page of a package's site, as Markdown: a guide written for the package, an @sdxc/u utility, an @sdxc/ui component, or an export of @sdxc/ui/mixins, /behaviors, /animations or /styles.",
		mimeType: "text/markdown",
	}),
});
