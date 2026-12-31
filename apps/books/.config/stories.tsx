/**
 * How this app's stories look: the app's own document, with the stylesheets every page loads, around
 * a story that is a part of a page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { raw } from "@sdxc/u/general";
import { p } from "@sdxc/u/size";

import { StoryDocument } from "~/app/test/stories";

/**
 * Puts a part of a page on the paper, with room around it for its focus rings and edges. It is a
 * container as a page's bands are, so a part that answers to its band's width lays out the same.
 */
export default function StoriesLayout(handle: Handle<{ children: RemixNode }>) {
	return () => (
		<StoryDocument>
			<div mix={[p(6)]}>
				<div mix={[raw({ containerType: "inline-size" })]}>{handle.props.children}</div>
			</div>
		</StoryDocument>
	);
}
