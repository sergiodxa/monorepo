/**
 * What the stories share: the document the landing's controller renders, with the site's own title
 * and description. The stories server adds the stylesheets to the page itself.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";
import type { Handle, RemixNode } from "remix/component";

import { raw } from "@sdxc/u/general";

import { SITE_DESCRIPTION, SITE_ORIGIN, SITE_TITLE } from "~/config/site";
import DocumentLayout from "~/resources/layouts/document";

/** The assets of a page with nothing of its own to load. */
const STORY_ASSETS: DocumentAssets = {
	stylesheets: [],
	script: { href: "data:text/javascript,", preloads: [], importMap: { imports: {} } },
};

/** The document around a page, so a story of one fills its window as the live page does. */
export function StoryDocument(handle: Handle<{ children: RemixNode }>) {
	return () => (
		<DocumentLayout
			assets={STORY_ASSETS}
			title={SITE_TITLE}
			description={SITE_DESCRIPTION}
			canonical={SITE_ORIGIN}
		>
			{handle.props.children}
		</DocumentLayout>
	);
}

/** The landing's column around one of its sections, with the page's margins and reading width. */
export function StorySection(handle: Handle<{ children: RemixNode }>) {
	return () => (
		<main mix={[raw({ padding: "clamp(1.5rem, 4vw, 3rem)", maxWidth: "56rem" })]}>
			{handle.props.children}
		</main>
	);
}
