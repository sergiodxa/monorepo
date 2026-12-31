/**
 * A short post read inside a list: a note, a TIL with its title and code, and one with no words
 * yet.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { Markdown } from "@sdxc/markdown";
import { unwrap } from "@sdxc/result";

import { InlinePost } from "~/resources/components/inline-post";

const NOTE = unwrap(
	Markdown.parse("Forms work before the script arrives, see [the platform](https://example.com)."),
);

const TIL = unwrap(
	Markdown.parse(
		"This keeps the page still:\n\n```css\nhtml:has(dialog:modal) {\n\toverflow: hidden;\n}\n```",
	),
);

export default {
	note: () => <InlinePost title={null} document={NOTE.document} />,
	til: () => <InlinePost title=":has() can read a dialog's state" document={TIL.document} />,
	withoutWords: () => <InlinePost title="A title alone" document={null} />,
} satisfies Stories;
