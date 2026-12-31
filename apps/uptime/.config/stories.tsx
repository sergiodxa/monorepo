/**
 * How this app's stories look: the stylesheets every page loads, in cascade order, and the
 * app's own document around a story that is a part of a page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { p } from "@sdxc/u/size";

import { StoryPage } from "~/app/test/stories";

import "@sdxc/ui/reset.css";
import "~/resources/css/colors.css";
import "@sdxc/ui/theme.css";
import "@sdxc/highlight/styles.css";

/** Puts a story on the page background, with the room a page's content has around it. */
export default function StoriesLayout(handle: Handle<{ children: RemixNode }>) {
	return () => (
		<StoryPage>
			<main mix={p(6)}>{handle.props.children}</main>
		</StoryPage>
	);
}
