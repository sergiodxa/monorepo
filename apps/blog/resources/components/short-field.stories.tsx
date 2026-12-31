/**
 * The content of a note or TIL with its count of X's limit: empty, with room left, over the limit,
 * refused by a save, and as Markdown the editor cannot read.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { editorDocument } from "~/app/services/editor-document";
import { CMSPane } from "~/app/test/stories-cms";
import { ShortField } from "~/resources/components/short-field";

/** The field on `content`, parsed as the server parses it. */
function field(content: string, error = "") {
	return (
		<CMSPane>
			<ShortField
				id="content"
				kind="note"
				content={content}
				document={editorDocument(content)}
				label="Note"
				placeholder="Write a note…"
				error={error}
			/>
		</CMSPane>
	);
}

/** A sentence that passes X's limit when repeated. */
const SENTENCE = "The best part of streaming is still how little code it takes. ";

export default {
	empty: () => field(""),
	roomLeft: () => field(`${SENTENCE}See [the guide](https://example.com/streaming).`),
	overLimit: () => field(SENTENCE.repeat(6).trim()),
	refused: () =>
		field(SENTENCE.repeat(6).trim(), "The content is 115 characters too long to share on X"),
	unreadableMarkdown: () => field("A tag left open stops the parser.\n\n{% callout\n"),
} satisfies Stories;
