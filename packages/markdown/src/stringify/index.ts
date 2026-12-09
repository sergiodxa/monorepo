/**
 * The Markdown writer on its own entry point, so code that turns a document tree into
 * Markdown, such as a preview of what an editor will save, imports no parser.
 * `Markdown.stringify` calls this same function.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import type { Markdown } from "../index.js";

import { stringifyDocument } from "../lib/stringify.js";

/**
 * Writes a document back as markdown, normalized rather than reproduced, so
 * a second parse of the output yields the same tree. Only the frontmatter
 * branch can fail, when a value is one YAML cannot write.
 *
 * @param document - The document to serialize
 * @param options - Frontmatter to prepend as a YAML block
 * @returns The markdown source
 * @example stringify(document, { frontmatter })
 */
export function stringify(
	document: Markdown.Document,
	options: Markdown.StringifyOptions = {},
): Result<string, Markdown.StringifyError> {
	return stringifyDocument(document, options);
}
