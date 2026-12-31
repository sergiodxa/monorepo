/**
 * How this app's stories look: the app's own document around each story, with the stylesheets the
 * landing loads and no room added, since every story here is a whole page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { StoryDocument } from "~/app/test/stories";

/** Puts a story in the document its controller renders. */
export default function StoriesLayout(handle: Handle<{ children: RemixNode }>) {
	return () => <StoryDocument>{handle.props.children}</StoryDocument>;
}
