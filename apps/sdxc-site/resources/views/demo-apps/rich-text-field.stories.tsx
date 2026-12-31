/**
 * The rich text field of the demo apps: a bordered field with its toolbar, empty and holding a
 * formatted draft, and the borderless one a chat's composer frames.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { richText } from "~/app/test/rich-text";
import { RichTextField } from "~/resources/views/demo-apps/rich-text-field";

/** A draft that shows the marks and blocks a writer can set. */
const DRAFT = richText(`The cache **never expires**, so a *renamed* file keeps its \`ETag\`.

> It worked on my machine.

- Bump the version in the key
- Drop the old entries`);

export default {
	empty: () => (
		<RichTextField
			id="comment"
			name="comment"
			aria-label="Comment"
			placeholder="Leave a comment"
			toolbar
		/>
	),
	draft: () => (
		<RichTextField
			id="comment"
			name="comment"
			aria-label="Comment"
			defaultDocument={DRAFT}
			toolbar
		/>
	),
	composer: () => (
		<RichTextField
			id="message"
			name="message"
			aria-label="Message"
			placeholder="Message #general"
			variant="composer"
		/>
	),
} satisfies Stories;
