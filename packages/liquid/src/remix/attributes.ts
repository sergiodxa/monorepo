/**
 * Reads attribute values and validates them against a component's attribute schema,
 * shared by `toRemix`, which validates the values a run produced, and `check`, which
 * validates the values a template wrote as literal text before it ever runs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";
import type { StandardSchemaV1 } from "@standard-schema/spec";

import { failure, success } from "@sdxc/result";

import { LiquidRenderError } from "../lib/errors.js";

/** Named entities decoded in markup; any other `&name;` stays as written. */
const NAMED_ENTITIES: Record<string, string> = {
	amp: "&",
	lt: "<",
	gt: ">",
	quot: '"',
	apos: "'",
	nbsp: " ",
	copy: "©",
	reg: "®",
	trade: "™",
	hellip: "…",
	mdash: "—",
	ndash: "–",
	lsquo: "‘",
	rsquo: "’",
	ldquo: "“",
	rdquo: "”",
	laquo: "«",
	raquo: "»",
	middot: "·",
	bull: "•",
	times: "×",
	divide: "÷",
	euro: "€",
	pound: "£",
	yen: "¥",
	cent: "¢",
	deg: "°",
	para: "¶",
	sect: "§",
};

/**
 * Runs an attribute schema synchronously. A schema that answers with a Promise fails,
 * since rendering builds the whole tree in one pass.
 *
 * @param element - The element name, for the error
 * @param schema - The registered attribute schema
 * @param attributes - The resolved attributes
 * @returns The schema's output, which may coerce, or the failure naming the element
 */
export function validateAttributes(
	element: string,
	schema: StandardSchemaV1,
	attributes: Record<string, unknown>,
): Result<Record<string, unknown>, LiquidRenderError> {
	let result = schema["~standard"].validate(attributes);
	if (result instanceof Promise) {
		return failure(new LiquidRenderError("async-attribute-schema", { element }));
	}
	if (result.issues) {
		let listed = result.issues.map((issue) => formatIssue(issue)).join("; ");
		return failure(
			new LiquidRenderError(
				"invalid-attributes",
				{ element },
				{ issues: result.issues, message: `Invalid attributes for <${element}>: ${listed}` },
			),
		);
	}
	return success(result.value as Record<string, unknown>);
}

/**
 * An issue as `path: message`, or the message alone for an issue about the whole object.
 *
 * @param issue - A schema issue
 * @returns The line an author reads
 */
export function formatIssue(issue: StandardSchemaV1.Issue): string {
	let path = issuePath(issue);
	return path ? `${path}: ${issue.message}` : issue.message;
}

/**
 * The dotted path an issue is about, empty for an issue about the attributes as a whole.
 *
 * @param issue - A schema issue
 */
export function issuePath(issue: StandardSchemaV1.Issue): string {
	return issue.path?.map((key) => String(typeof key === "object" ? key.key : key)).join(".") ?? "";
}

/**
 * The attribute an issue is about: the first key of its path, absent for an issue
 * about the attributes as a whole.
 *
 * @param issue - A schema issue
 * @returns The attribute name, or undefined
 */
export function issueAttribute(issue: StandardSchemaV1.Issue): string | undefined {
	let first = issue.path?.[0];
	if (first === undefined) return undefined;
	return String(typeof first === "object" ? first.key : first);
}

/**
 * Decodes numeric and known named character references.
 *
 * @param text - Markup text or an attribute value as written
 * @returns The text a browser would read
 */
export function decodeEntities(text: string): string {
	if (!text.includes("&")) return text;
	return text.replace(/&(#x[\da-fA-F]+|#\d+|[A-Za-z][A-Za-z\d]*);/g, (whole, body: string) => {
		if (body.startsWith("#x") || body.startsWith("#X"))
			return codePoint(Number.parseInt(body.slice(2), 16), whole);
		if (body.startsWith("#")) return codePoint(Number.parseInt(body.slice(1), 10), whole);
		return NAMED_ENTITIES[body] ?? whole;
	});
}

/** The character for a code point, or the reference as written when the point is invalid. */
function codePoint(point: number, written: string): string {
	if (!Number.isFinite(point) || point <= 0 || point > 0x10ffff) return written;
	return String.fromCodePoint(point);
}
