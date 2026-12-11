/**
 * The server's side of the demos' rich-text field: the field posts its document tree as JSON,
 * which the server checks with the document schema and stores as Markdown, and a field seeded
 * with stored Markdown receives the tree the server parsed, so the browser loads no parser.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Markdown } from "@sdxc/markdown";
import { documentSchema } from "@sdxc/markdown/schema";
import * as s from "remix/data-schema";

import { MENTION_TAG } from "~/resources/views/demo-apps/rich-text-field";

/** The position a tree built here carries, which nothing reads back. */
const EMPTY_POSITION: Markdown.Position = {
	start: { line: 1, column: 1, offset: 0 },
	end: { line: 1, column: 1, offset: 0 },
};

/**
 * Writes each mention pill as the plain `@handle` it stands for, so stored messages keep the
 * text every renderer, mention count and preview already reads.
 */
const MENTION_TEXT = {
	tag: (node: Markdown.Tag): Markdown.Tag | Markdown.Text => {
		let handle = node.attributes.handle;
		if (node.name !== MENTION_TAG || typeof handle !== "string") return node;
		return { type: "text", value: `@${handle}`, position: node.position };
	},
} satisfies Markdown.Visitor;

/**
 * A rich-text field's posted value: the document tree as JSON, checked node by node with the
 * document schema and written back as Markdown, mention pills as their `@handle`. A value that is no JSON, a tree the schema
 * refuses, or one Markdown cannot write fails, so a malformed post is never stored.
 */
export const RICH_TEXT_MARKDOWN = s.createSchema<unknown, string>((value, context) => {
	if (typeof value !== "string") return s.fail("Expected the document as JSON", context.path);
	let json = parseJSON(value);
	if (json === undefined) return s.fail("The document is not valid JSON", context.path);
	let checked = documentSchema["~standard"].validate(json);
	if (checked instanceof Promise) return s.fail("The document check is synchronous", context.path);
	if (checked.issues) {
		return {
			issues: checked.issues.map((issue) => ({
				...issue,
				path: [...(context.path ?? []), ...(issue.path ?? [])],
			})),
		};
	}
	let plain = Markdown.walk(checked.value, MENTION_TEXT);
	if (plain.status !== "success") return s.fail("The document cannot be written", context.path);
	let written = Markdown.stringify(plain.data);
	if (written.status !== "success") return s.fail("The document cannot be written", context.path);
	return { value: written.data };
});

/** @returns The value `text` holds, or `undefined` when it is no JSON */
function parseJSON(text: string): unknown {
	try {
		return JSON.parse(text) as unknown;
	} catch {
		return undefined;
	}
}

/**
 * The Markdown a rich-text field posted under `name`. An absent or malformed field reads as
 * empty, which every demo answers as it answers a blank message.
 */
export function postedMarkdown(form: FormData, name: string): string {
	let parsed = s.parseSafe(RICH_TEXT_MARKDOWN, form.get(name) ?? undefined);
	return parsed.success ? parsed.value : "";
}

/**
 * The tree a rich-text field starts from, parsed here from stored Markdown; text the parser
 * cannot read starts the field empty.
 */
export function markdownDocument(source: string): Markdown.Document {
	let parsed = Markdown.parse(source);
	if (parsed.status === "success") return parsed.data.document;
	return { type: "document", children: [], position: EMPTY_POSITION };
}

/** @returns The tree `markdownDocument` parses, as the JSON a rich-text field starts from */
export function markdownDocumentJSON(source: string): string {
	return JSON.stringify(markdownDocument(source), (key, value: unknown) =>
		key === "position" ? undefined : value,
	);
}
