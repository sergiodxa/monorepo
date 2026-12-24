/**
 * Reads a page from a Markdown file. Its frontmatter is checked field by field and unknown fields are
 * refused, so a misspelled `spoiler` stops the page instead of giving its secret away.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { MarkdownParseError } from "@sdxc/markdown";
import type { Result } from "@sdxc/result";

import * as s from "@remix-run/data-schema";
import * as coerce from "@remix-run/data-schema/coerce";
import { Markdown } from "@sdxc/markdown";
import { failure, isFailure, success } from "@sdxc/result";

import type { InfoboxRow, Page } from "../types.js";

import { WikiContentError } from "../errors.js";

/** Refuses fields no page has, which are nearly always a misspelling. */
const STRICT = { unknownKeys: "error" } as const;

/** An infobox value: inline Markdown, or a number the page's language formats. */
const VALUE = s.createSchema<unknown, string | number>((value, context) => {
	if (typeof value === "string" || typeof value === "number") return { value };
	return s.fail("Expected string or number", context.path);
});

const ROW = s
	.object(
		{
			id: s.optional(s.string()),
			label: s.string(),
			value: VALUE,
			spoiler: s.optional(s.boolean()),
			highlight: s.optional(s.boolean()),
		},
		STRICT,
	)
	.transform((row): InfoboxRow => ({ ...row, id: row.id ?? idFrom(row.label) }));

const GROUP = s
	.object(
		{
			title: s.optional(s.string()),
			collapsed: s.optional(s.boolean()),
			spoiler: s.optional(s.boolean()),
			rows: s.array(ROW),
		},
		STRICT,
	)
	.refine(
		(group) => !group.collapsed || Boolean(group.title),
		"A collapsed group needs a title to open it by",
	);

const IMAGE = s.object(
	{ src: s.string(), alt: s.optional(s.string()), caption: s.optional(s.string()) },
	STRICT,
);

const INFOBOX = s
	.object({ images: s.optional(s.array(IMAGE)), groups: s.optional(s.array(GROUP)) }, STRICT)
	.transform((infobox) => ({ ...infobox, groups: infobox.groups ?? [] }));

/**
 * Every field is optional and none has a default here, so an empty result means the file has no
 * frontmatter and an opening `---` belongs to its text.
 */
const FRONTMATTER = s.object(
	{
		title: s.optional(s.string()),
		categories: s.optional(s.array(s.string())),
		aliases: s.optional(s.array(s.string())),
		template: s.optional(s.string()),
		sort: s.optional(s.string()),
		icon: s.optional(s.string()),
		color: s.optional(s.string()),
		group: s.optional(s.string()),
		spoiler: s.optional(s.boolean()),
		infobox: s.optional(INFOBOX),
		disambiguation: s.optional(s.boolean()),
		see: s.optional(s.string()),
		updatedAt: s.optional(coerce.date()),
	},
	STRICT,
);

/** The delimited block a file opens with. */
const BLOCK = /^---[^\S\n]*\n[\s\S]*?^---[^\S\n]*(?:\n|$(?![\s\S]))/mu;

/** Where a page lives, which its file's path says and its text does not. */
export interface PageAddress {
	slug: string;
	language: string;
}

/**
 * @param text - The file, frontmatter included
 * @param address - The page's address and language
 * @returns The page, or an error naming it and every field to correct
 * @example parsePage("---\ntitle: Caves\n---\n\nDark.", { slug: "caves", language: "en" })
 */
export function parsePage(text: string, address: PageAddress): Result<Page, WikiContentError> {
	let source = text.replace(/^\uFEFF/u, "");
	let parsed = Markdown.frontmatter(source, { frontmatter: FRONTMATTER });
	if (isFailure(parsed)) {
		let message = `The page "${address.slug}" (${address.language}) ${explain(parsed.error)}`;
		return failure(new WikiContentError(message, { cause: parsed.error, page: { ...address } }));
	}

	let { frontmatter } = parsed.data;
	let body = Object.keys(frontmatter).length === 0 ? source : source.replace(BLOCK, "");

	return success({
		...frontmatter,
		slug: address.slug,
		language: address.language,
		title: frontmatter.title?.trim() || lastPart(address.slug),
		body: body.trim(),
		categories: frontmatter.categories ?? [],
		aliases: frontmatter.aliases ?? [],
		spoiler: frontmatter.spoiler ?? false,
	});
}

/** Says what to correct: the fields a schema refused, or the line YAML stopped at. */
function explain(error: MarkdownParseError): string {
	if (error.issues.length === 0) {
		return `has frontmatter that is not valid YAML, at line ${error.position?.start.line ?? 1}`;
	}

	let fields = error.issues.map((issue) => {
		let message = issue.message.charAt(0).toLowerCase() + issue.message.slice(1);
		return `${fieldOf(issue.path ?? [])}: ${message}`;
	});
	return `has invalid frontmatter. ${fields.join("; ")}`;
}

/** Writes an issue's path as the field an author would look for, such as `infobox.groups[0].title`. */
function fieldOf(path: NonNullable<MarkdownParseError["issues"][number]["path"]>): string {
	let field = "";
	for (let part of path) {
		let key = typeof part === "object" ? part.key : part;
		if (typeof key === "number") field += `[${key}]`;
		else field += field === "" ? String(key) : `.${String(key)}`;
	}
	return field;
}

/** Names a row by its label, for the pages of a wiki that never lists them by column. */
function idFrom(label: string): string {
	return label
		.toLowerCase()
		.replace(/[^\p{L}\p{M}\p{N}]+/gu, "-")
		.replace(/^-|-$/gu, "");
}

/** `skeleton` for `enemies/skeleton`. */
function lastPart(slug: string): string {
	return slug.slice(slug.lastIndexOf("/") + 1);
}
