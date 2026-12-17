/**
 * Reads a legal document written as a Markdown file, with its title and description in the
 * frontmatter, so its words are edited in one place that reads like the page does.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { Markdown } from "@sdxc/markdown";
import { isFailure, success } from "@sdxc/result";
import * as s from "remix/data-schema";

/** What each file declares about itself. */
const FrontmatterSchema = s.object({ title: s.string(), description: s.string() });

/** A legal document, ready to render. */
export interface LegalDocument {
	title: string;
	description: string;
	body: Markdown.Document;
}

/** Parses a document's file, or says why it could not be. */
export function parseLegalDocument(source: string): Result<LegalDocument, Error> {
	let parsed = Markdown.parse(source, { frontmatter: FrontmatterSchema });
	if (isFailure(parsed)) return parsed;

	let { frontmatter, document } = parsed.data;
	return success({ ...frontmatter, body: document });
}
