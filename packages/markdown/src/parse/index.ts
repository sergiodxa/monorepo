/**
 * The Markdown parser on its own entry point, so code that only reads Markdown imports
 * the parser and nothing that writes or walks a tree. `Markdown.parse` and
 * `Markdown.frontmatter` call these same functions.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";
import type { StandardSchemaV1 } from "@standard-schema/spec";

import type { Markdown } from "../index.js";

import { parseDocument, parseFrontmatter } from "../lib/parse.js";

/**
 * Reads the frontmatter block and the body in one traversal of the source.
 * Positions on every node index the file as written, frontmatter included,
 * so a failure names the line an author has to open.
 *
 * @param source - Markdown source, with or without a frontmatter block
 * @param options - Frontmatter schema and the tags the document may use
 * @returns The validated frontmatter and the parsed document
 * @example parse(source, { frontmatter: Frontmatter })
 */
export function parse<
	Schema extends StandardSchemaV1,
	const Syntax extends readonly Markdown.CrossReferenceSyntax[] = [],
>(
	source: string,
	options: Markdown.Options<Schema> & { frontmatter: Schema; crossReferences?: Syntax },
): Result<
	Markdown.Parsed<StandardSchemaV1.InferOutput<Schema>, Markdown.CrossReferenceOf<Syntax>>,
	Markdown.ParseError
>;
export function parse<const Syntax extends readonly Markdown.CrossReferenceSyntax[] = []>(
	source: string,
	options?: Markdown.Options & { crossReferences?: Syntax },
): Result<Markdown.Parsed<unknown, Markdown.CrossReferenceOf<Syntax>>, Markdown.ParseError>;
export function parse(
	source: string,
	options: Markdown.Options = {},
): Result<Markdown.Parsed<unknown>, Markdown.ParseError> {
	return parseDocument(source, options);
}

/**
 * Reads the frontmatter block and stops, leaving the body unparsed, so an
 * index over a hundred posts costs a hundred small reads instead of a
 * hundred documents.
 *
 * @param source - Markdown source, with or without a frontmatter block
 * @param options - The same options {@link parse} takes; only the schema is read
 * @returns The validated frontmatter
 * @example frontmatter(source, { frontmatter: Frontmatter })
 */
export function frontmatter<Schema extends StandardSchemaV1>(
	source: string,
	options: Markdown.Options<Schema> & { frontmatter: Schema },
): Result<Markdown.Frontmatter<StandardSchemaV1.InferOutput<Schema>>, Markdown.ParseError>;
export function frontmatter(
	source: string,
	options?: Markdown.Options,
): Result<Markdown.Frontmatter<unknown>, Markdown.ParseError>;
export function frontmatter(
	source: string,
	options: Markdown.Options = {},
): Result<Markdown.Frontmatter<unknown>, Markdown.ParseError> {
	return parseFrontmatter(source, options);
}
