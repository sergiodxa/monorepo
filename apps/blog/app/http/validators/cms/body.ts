/**
 * A CMS post body as the form posts it: the rich-text editor's document tree as JSON under
 * `content_document`, or Markdown under `content` from the textarea a body the parser stops on
 * opens in. Either way the controller receives the Markdown the site stores as `content`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Markdown } from "@sdxc/markdown";
import { documentSchema } from "@sdxc/markdown/schema";
import { createSchema, fail } from "remix/data-schema";

/**
 * The editor's document posted as JSON, checked node by node with the document schema and
 * written back as Markdown. A value that is no JSON, a tree the schema refuses, or one Markdown
 * cannot write fails validation, so a malformed body is never stored.
 */
export const DOCUMENT_BODY = createSchema<unknown, string>((value, context) => {
	if (typeof value !== "string") return fail("Expected the body as JSON", context.path);
	let json = parseJSON(value);
	if (json === undefined) return fail("The body is not valid JSON", context.path);
	let checked = documentSchema["~standard"].validate(json);
	if (checked.issues) {
		return {
			issues: checked.issues.map((issue) => ({
				...issue,
				path: [...(context.path ?? []), ...(issue.path ?? [])],
			})),
		};
	}
	let written = Markdown.stringify(checked.value);
	if (written.status !== "success") return fail("The body cannot be written", context.path);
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
 * Folds a parsed form's two body fields into `content`: the editor's document when it posted
 * one, else the Markdown the textarea posted.
 */
export function withDocumentBody<Form extends { content: string; content_document?: string }>(
	form: Form,
): Omit<Form, "content_document"> {
	let { content_document: document, ...rest } = form;
	return { ...rest, content: document ?? rest.content };
}
