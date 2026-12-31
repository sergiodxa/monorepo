/**
 * How this app's stories look: the stylesheets every page loads, in cascade order, and the
 * app's own document around a story that is a part of a page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { p } from "@sdxc/u/size";

import { STORY_ASSETS } from "~/app/test/stories";
import DocumentLayout from "~/resources/layouts/document";

import "@sdxc/ui/reset.css";
import "@sdxc/ui/theme.css";

/** Puts a story on the page background, with room for its focus rings. */
export default function StoriesLayout(handle: Handle<{ children: RemixNode }>) {
	return () => (
		<DocumentLayout assets={STORY_ASSETS}>
			<div mix={p(6)}>{handle.props.children}</div>
		</DocumentLayout>
	);
}
