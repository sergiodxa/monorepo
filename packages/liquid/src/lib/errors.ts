/**
 * The ways reading, walking or running a template fails. Each carries a stable `code` and the
 * `details` a translation interpolates beside its English message, and the position it failed
 * at when one exists, so a caller points an author at the line to open in their own language.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { StandardSchemaV1 } from "@standard-schema/spec";

import type { Liquid } from "../index.js";

/** No values to interpolate. */
type NoDetails = Record<string, never>;

/** The text of the markup a value expression was read from. */
interface MarkupDetails {
	markup: string;
}

/** The details each parse error code carries, keyed by code. */
export interface LiquidParseErrorDetails {
	"unterminated-output": NoDetails;
	"unterminated-tag": NoDetails;
	"missing-tag-name": NoDetails;
	"unclosed-tag": { tag: string; end: string };
	"unexpected-tag": { tag: string };
	"invalid-loop": { tag: string };
	"invalid-loop-attribute": { name: string };
	"invalid-assign": NoDetails;
	"invalid-capture": NoDetails;
	"invalid-counter": { tag: string };
	"unquoted-partial-name": NoDetails;
	"unterminated-string": MarkupDetails;
	"unexpected-character": MarkupDetails & { character: string };
	"unexpected-token": MarkupDetails & { token: string };
	"expected-value": MarkupDetails;
	"expected-name": MarkupDetails;
	"expected-property": MarkupDetails;
	"expected-range-dots": MarkupDetails;
	"unclosed-range": MarkupDetails;
	"unclosed-bracket": MarkupDetails;
	"bare-bracket": MarkupDetails;
	"expected-argument": MarkupDetails;
}

/** Why `Liquid.parse` rejected a template. */
export type LiquidParseErrorCode = keyof LiquidParseErrorDetails;

/** The details each render error code carries, keyed by code. */
export interface LiquidRenderErrorDetails {
	"undefined-variable": { name: string };
	"undefined-filter": { name: string };
	"filter-failed": { name: string; reason: string };
	"tag-failed": { name: string; reason: string };
	"unknown-tag": { name: string };
	"invalid-tag-markup": { tag: string; markup: string; reason: string };
	incomparable: { left: string; right: string };
	"invalid-integer": NoDetails;
	"missing-partial": { name: string };
	"include-in-render": NoDetails;
	"limit-exceeded": { limit: keyof Liquid.Limits };
	"value-in-tag": { text: string };
	"invalid-attributes": { element: string };
	"async-attribute-schema": { element: string };
}

/** Why a run or a render failed, or what a lax run wrote inline as `Liquid error: …`. */
export type LiquidRenderErrorCode = keyof LiquidRenderErrorDetails;

/** The details each walk error code carries, keyed by code. */
export interface LiquidWalkErrorDetails {
	"visitor-failed": { type: string; reason: string };
	"node-removed": NoDetails;
}

/** Why `Liquid.walk` failed. */
export type LiquidWalkErrorCode = keyof LiquidWalkErrorDetails;

/** The details each stringify error code carries, keyed by code. */
export interface LiquidStringifyErrorDetails {
	"unwritable-string": { value: string };
	"unwritable-number": { value: string };
	"unwritable-name": { name: string };
	"unwritable-condition": { type: string };
	"unwritable-text": { text: string };
	"misplaced-node": { type: string };
}

/** Why `Liquid.stringify` could not write a template. */
export type LiquidStringifyErrorCode = keyof LiquidStringifyErrorDetails;

/** The details each plugin error code carries, keyed by code. */
export interface LiquidPluginErrorDetails {
	"duplicate-filter": { name: string };
	"duplicate-tag": { name: string };
}

/** Why `Liquid.plugins` could not merge its plugins. */
export type LiquidPluginErrorCode = keyof LiquidPluginErrorDetails;

/** The details each problem `check` reports carries, keyed by code. */
export interface LiquidProblemDetails {
	"unknown-filter": { name: string };
	"unknown-partial": { name: string };
	"unknown-tag": { name: string };
	"invalid-attributes": { element: string; path: string; issue: string };
	"async-attribute-schema": { element: string };
}

/** What `check` found wrong with a template. */
export type LiquidProblemCode = keyof LiquidProblemDetails;

/** English messages by code, each built from the details a translation would interpolate. */
type Messages<Details> = { [Code in keyof Details]: (details: Details[Code]) => string };

/** The English message of each parse error code. */
const PARSE_MESSAGES: Messages<LiquidParseErrorDetails> = {
	"unterminated-output": () => "Variable was not properly terminated",
	"unterminated-tag": () => "Tag was not properly terminated",
	"missing-tag-name": () => "Tag name is missing",
	"unclosed-tag": ({ tag, end }) => `'${tag}' tag was never closed with '${end}'`,
	"unexpected-tag": ({ tag }) => `Unexpected '${tag}'`,
	"invalid-loop": ({ tag }) => `Syntax error in '${tag}': expected 'item in collection'`,
	"invalid-loop-attribute": ({ name }) => `Expected ':' after '${name}'`,
	"invalid-assign": () => "Syntax error in 'assign': expected 'name = value'",
	"invalid-capture": () => "Syntax error in 'capture': expected a name",
	"invalid-counter": ({ tag }) => `Syntax error in '${tag}'`,
	"unquoted-partial-name": () =>
		"Syntax error in 'render': the partial name must be a quoted string",
	"unterminated-string": ({ markup }) => `Unterminated string in "${markup}"`,
	"unexpected-character": ({ character, markup }) =>
		`Unexpected character '${character}' in "${markup}"`,
	"unexpected-token": ({ token, markup }) => `Unexpected '${token}' in "${markup}"`,
	"expected-value": ({ markup }) => `Expected a value in "${markup}"`,
	"expected-name": ({ markup }) => `Expected a name in "${markup}"`,
	"expected-property": ({ markup }) => `Expected a property name after '.' in "${markup}"`,
	"expected-range-dots": ({ markup }) => `Expected '..' in a range in "${markup}"`,
	"unclosed-range": ({ markup }) => `Expected ')' to close a range in "${markup}"`,
	"unclosed-bracket": ({ markup }) => `Expected ']' in "${markup}"`,
	"bare-bracket": ({ markup }) => `Bare bracket access is not allowed, use self[…] in "${markup}"`,
	"expected-argument": ({ markup }) => `Expected 'name: value' in "${markup}"`,
};

/** The English message of each render error code. */
const RENDER_MESSAGES: Messages<LiquidRenderErrorDetails> = {
	"undefined-variable": ({ name }) => `Undefined variable '${name}'`,
	"undefined-filter": ({ name }) => `Undefined filter '${name}'`,
	"filter-failed": ({ reason }) => reason,
	"tag-failed": ({ reason }) => reason,
	"unknown-tag": ({ name }) => `Unknown tag '${name}'`,
	"invalid-tag-markup": ({ reason }) => reason,
	incomparable: ({ left, right }) => `comparison of ${left} with ${right} failed`,
	"invalid-integer": () => "invalid integer",
	"missing-partial": ({ name }) => `Could not find partial '${name}'`,
	"include-in-render": () => "include usage is not allowed in this context",
	"limit-exceeded": ({ limit }) => `Template exceeded its ${limit} limit`,
	"value-in-tag": ({ text }) =>
		`A value was printed inside a tag where only an attribute value can go: "${text}"`,
	"invalid-attributes": ({ element }) => `Invalid attributes for <${element}>`,
	"async-attribute-schema": ({ element }) => `The <${element}> attribute schema is asynchronous`,
};

/** The English message of each walk error code. */
const WALK_MESSAGES: Messages<LiquidWalkErrorDetails> = {
	"visitor-failed": ({ reason }) => reason,
	"node-removed": () => "A visitor removed or split the walked node",
};

/** The English message of each stringify error code. */
const STRINGIFY_MESSAGES: Messages<LiquidStringifyErrorDetails> = {
	"unwritable-string": ({ value }) =>
		`The string ${JSON.stringify(value)} holds both quote kinds or the delimiter that closes it`,
	"unwritable-number": ({ value }) => `The number ${value} has no form Liquid reads back`,
	"unwritable-name": ({ name }) => `The name ${JSON.stringify(name)} reads back as something else`,
	"unwritable-condition": ({ type }) =>
		`A '${type}' condition in this place has no Liquid syntax; only 'unless' negates`,
	"unwritable-text": ({ text }) =>
		`The text ${JSON.stringify(text)} holds a Liquid delimiter, so it would read back as a tag`,
	"misplaced-node": ({ type }) => `A '${type}' node has no form as a line of '{% liquid %}'`,
};

/** The English message of each plugin error code. */
const PLUGIN_MESSAGES: Messages<LiquidPluginErrorDetails> = {
	"duplicate-filter": ({ name }) =>
		`Two plugins define the filter '${name}'; list it in the later one's overrides to replace it`,
	"duplicate-tag": ({ name }) =>
		`Two plugins define the tag '${name}'; list it in the later one's overrides to replace it`,
};

/** The English message of each problem `check` reports. */
const PROBLEM_MESSAGES: Messages<LiquidProblemDetails> = {
	"unknown-filter": ({ name }) => `Unknown filter '${name}'`,
	"unknown-partial": ({ name }) => `Unknown partial '${name}'`,
	"unknown-tag": ({ name }) => `Unknown tag '${name}'`,
	"invalid-attributes": ({ element, path, issue }) =>
		`Invalid attributes for <${element}>: ${path ? `${path}: ${issue}` : issue}`,
	"async-attribute-schema": ({ element }) => `The <${element}> attribute schema is asynchronous`,
};

/**
 * Builds the English message for a code from its details.
 *
 * @param messages - The message table of the error kind
 * @param code - The code
 * @param details - Its details
 */
function describe<Details, Code extends keyof Details>(
	messages: Messages<Details>,
	code: Code,
	details: Details[Code],
): string {
	return messages[code](details);
}

/**
 * The English message of a parse error code, for a reader that builds one before an error
 * exists, as a custom tag's markup does when it runs.
 *
 * @param code - The parse error code
 * @param details - Its details
 */
export function parseMessage<C extends LiquidParseErrorCode>(
	code: C,
	details: LiquidParseErrorDetails[C],
): string {
	return describe(PARSE_MESSAGES, code, details);
}

/**
 * The English message of a problem `check` reports.
 *
 * @param code - The problem code
 * @param details - Its details
 */
export function problemMessage<C extends LiquidProblemCode>(
	code: C,
	details: LiquidProblemDetails[C],
): string {
	return describe(PROBLEM_MESSAGES, code, details);
}

/**
 * Signals source the parser rejected: malformed syntax, an unclosed block, a stray end tag.
 *
 * @template C - The code, narrowing `details`
 */
export class LiquidParseError<C extends LiquidParseErrorCode = LiquidParseErrorCode> extends Error {
	override name = "LiquidParseError";

	/** Stable across releases, for translating or branching on the failure. */
	code: C;

	/** The values the message interpolates, for a translation to interpolate too. */
	details: LiquidParseErrorDetails[C];

	/** Where in the source the template stopped making sense. */
	position: Liquid.Position;

	/**
	 * @param code - What the parser could not read
	 * @param details - The values the message names
	 * @param position - Where it gave up
	 */
	constructor(code: C, details: LiquidParseErrorDetails[C], position: Liquid.Position) {
		super(parseMessage(code, details));
		this.code = code;
		this.details = details;
		this.position = position;
	}
}

/**
 * Signals a template that failed while running or rendering: a strict-mode miss, a filter
 * that threw, or a component whose attribute schema rejected what the template passed. A lax
 * run writes the same error inline as `Liquid error: …` and hands it to `onError`.
 *
 * @template C - The code, narrowing `details`
 */
export class LiquidRenderError<
	C extends LiquidRenderErrorCode = LiquidRenderErrorCode,
> extends Error {
	override name = "LiquidRenderError";

	/** Stable across releases, for translating or branching on the failure. */
	code: C;

	/** The values the message interpolates, for a translation to interpolate too. */
	details: LiquidRenderErrorDetails[C];

	/** The node that was running, absent for a failure outside any node. */
	position?: Liquid.Position;

	/** Issues a component's attribute schema reported. */
	issues: ReadonlyArray<StandardSchemaV1.Issue>;

	/**
	 * @param code - What went wrong
	 * @param details - The values the message names
	 * @param options - The running node's position, the issues a schema raised, a message
	 *   replacing the code's own, and the value a filter or tag threw
	 */
	constructor(
		code: C,
		details: LiquidRenderErrorDetails[C],
		options: ErrorOptions & {
			position?: Liquid.Position;
			issues?: ReadonlyArray<StandardSchemaV1.Issue>;
			message?: string;
		} = {},
	) {
		super(options.message ?? describe(RENDER_MESSAGES, code, details), options);
		this.code = code;
		this.details = details;
		this.position = options.position;
		this.issues = options.issues ?? [];
	}
}

/** Signals a template that reached one of its limits, which stops it whatever the error mode. */
export class LiquidLimitError extends LiquidRenderError<"limit-exceeded"> {
	override name = "LiquidLimitError";

	/** Which limit was reached. */
	limit: keyof Liquid.Limits;

	/**
	 * @param limit - The limit reached
	 * @param position - The node that reached it
	 */
	constructor(limit: keyof Liquid.Limits, position?: Liquid.Position) {
		super("limit-exceeded", { limit }, { position });
		this.limit = limit;
	}
}

/**
 * Signals a visitor that threw, carrying the node it was standing on.
 *
 * @template C - The code, narrowing `details`
 */
export class LiquidWalkError<C extends LiquidWalkErrorCode = LiquidWalkErrorCode> extends Error {
	override name = "LiquidWalkError";

	/** Stable across releases, for translating or branching on the failure. */
	code: C;

	/** The values the message interpolates, for a translation to interpolate too. */
	details: LiquidWalkErrorDetails[C];

	/** The visited node's position. */
	position?: Liquid.Position;

	/**
	 * @param code - What the walk could not do
	 * @param details - The values the message names
	 * @param options - The visited node's position and the value the handler threw
	 */
	constructor(
		code: C,
		details: LiquidWalkErrorDetails[C],
		options: ErrorOptions & { position?: Liquid.Position } = {},
	) {
		super(describe(WALK_MESSAGES, code, details), options);
		this.code = code;
		this.details = details;
		this.position = options.position;
	}
}

/**
 * Signals a tree `Liquid.stringify` cannot write as Liquid that reads back to the same tree,
 * such as a string holding both quote kinds, which Liquid has no escape for.
 *
 * @template C - The code, narrowing `details`
 */
export class LiquidStringifyError<
	C extends LiquidStringifyErrorCode = LiquidStringifyErrorCode,
> extends Error {
	override name = "LiquidStringifyError";

	/** Stable across releases, for translating or branching on the failure. */
	code: C;

	/** The values the message interpolates, for a translation to interpolate too. */
	details: LiquidStringifyErrorDetails[C];

	/** The node being written, absent for a tree built without positions. */
	position?: Liquid.Position;

	/**
	 * @param code - What could not be written
	 * @param details - The values the message names
	 * @param position - The node being written
	 */
	constructor(code: C, details: LiquidStringifyErrorDetails[C], position?: Liquid.Position) {
		super(describe(STRINGIFY_MESSAGES, code, details));
		this.code = code;
		this.details = details;
		this.position = position;
	}
}

/**
 * Signals plugins that both define a filter or tag of one name, where the later plugin does
 * not list the name in its `overrides`, so one plugin never replaces another's by accident.
 *
 * @template C - The code, narrowing `details`
 */
export class LiquidPluginError<
	C extends LiquidPluginErrorCode = LiquidPluginErrorCode,
> extends Error {
	override name = "LiquidPluginError";

	/** Stable across releases, for translating or branching on the failure. */
	code: C;

	/** The values the message interpolates, for a translation to interpolate too. */
	details: LiquidPluginErrorDetails[C];

	/**
	 * @param code - Which kind of name two plugins share
	 * @param details - The shared name
	 */
	constructor(code: C, details: LiquidPluginErrorDetails[C]) {
		super(describe(PLUGIN_MESSAGES, code, details));
		this.code = code;
		this.details = details;
	}
}
