/**
 * Client island: Inkwell's writing column as a rich-text editor over the post's Markdown.
 * The server draws the frame and the field holding the Markdown; once script runs the
 * column becomes editable, and every edit rewrites that field, which the form submits as `body`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { Markdown } from "@sdxc/markdown";
import { fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { font } from "@sdxc/u/typography";
import { WysiwygEditor } from "@sdxc/wysiwyg/ui";
import { clientEntry } from "remix/component";

/** Props must be a `type` rather than an `interface` to satisfy `SerializableProps`. */
type BodyEditorProps = {
	/** The field the Markdown submits under. */
	name: string;
	/** The post's body as Markdown; empty for a new post. */
	markdown: string;
	"aria-label": string;
	/** What the empty column says, as a textarea's placeholder would. */
	placeholder: string;
};

/** The position a hand-built document carries, which nothing reads back. */
const EMPTY_POSITION: Markdown.Position = {
	start: { line: 1, column: 1, offset: 0 },
	end: { line: 1, column: 1, offset: 0 },
};

/** @returns The body's tree, or an empty document for a body Markdown cannot read */
function documentOf(source: string): Markdown.Document {
	let parsed = Markdown.parse(source);
	if (parsed.status === "success") return parsed.data.document;
	return { type: "document", children: [], position: EMPTY_POSITION };
}

/**
 * The post's body in the serif reading face, borderless so it reads as the page it will
 * become; bold, italic, links, lists, quotes and code edit in place with the usual shortcuts.
 */
export const BodyEditor = clientEntry(
	import.meta.url,
	function BodyEditor(handle: Handle<BodyEditorProps>) {
		let document = documentOf(handle.props.markdown);
		return () => (
			<WysiwygEditor
				document={document}
				name={handle.props.name}
				aria-label={handle.props["aria-label"]}
				aria-placeholder={handle.props.placeholder}
				mix={[
					font("serif"),
					fg("neutral.emphasis"),
					raw({
						"--wysiwyg-border": "none",
						"--wysiwyg-padding": "0",
						"--wysiwyg-radius": "0",
						"--wysiwyg-min-height": "16rem",
						"--wysiwyg-line-height": "1.7",
						"--wysiwyg-focus-ring": "none",
						fontSize: "1.1875rem",
					}),
				]}
			/>
		);
	},
);
