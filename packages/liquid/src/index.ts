/**
 * Liquid templates: parse source to a JSON tree, change it with visitors, and evaluate
 * it with variables into segments labeled markup or value, which `./html` joins into
 * the string Liquid writes and `./remix` turns into Remix nodes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import type {
	LiquidParseError,
	LiquidPluginError,
	LiquidRenderError,
	LiquidStringifyError,
	LiquidWalkError,
} from "./lib/errors.js";

import { evaluateTemplate } from "./lib/evaluate.js";
import { parseTemplate } from "./lib/parse.js";
import { mergePlugins } from "./lib/plugins.js";
import { stringifyTemplate } from "./lib/stringify.js";
import { Markup } from "./lib/values.js";
import { composeVisitors, walkNode } from "./lib/walk.js";

export type {
	LiquidParseErrorCode,
	LiquidParseErrorDetails,
	LiquidPluginErrorCode,
	LiquidPluginErrorDetails,
	LiquidProblemCode,
	LiquidProblemDetails,
	LiquidRenderErrorCode,
	LiquidRenderErrorDetails,
	LiquidStringifyErrorCode,
	LiquidStringifyErrorDetails,
	LiquidWalkErrorCode,
	LiquidWalkErrorDetails,
} from "./lib/errors.js";
export {
	LiquidLimitError,
	LiquidParseError,
	LiquidPluginError,
	LiquidRenderError,
	LiquidStringifyError,
	LiquidWalkError,
} from "./lib/errors.js";
export { STANDARD_FILTERS } from "./lib/filters.js";
export { Markup } from "./lib/values.js";

/** The steps over a template, each a pure function of its arguments. */
export class Liquid {
	private constructor() {}

	/**
	 * Reads source into a template. Needs no configuration: a tag with a matching
	 * `end` tag is a block, and filters are checked later, by `check` or `evaluate`.
	 *
	 * @param source - The template text
	 * @returns The template, or the first syntax error with its position
	 * @example Liquid.parse("Hello {{ user.name | capitalize }}!")
	 */
	static parse(source: string): Result<Liquid.Template, LiquidParseError> {
		return parseTemplate(source);
	}

	/**
	 * Writes a template back as Liquid, normalized rather than reproduced, so a second parse
	 * of the output yields the same tree. Text, comments, raw bodies, custom tag markup and
	 * every `-` come back as written; tags and outputs get one space inside their delimiters.
	 *
	 * @param template - A parsed, optionally walked, template
	 * @returns The source, or the first value Liquid has no syntax for, like a string holding both quotes
	 * @example Liquid.stringify(unwrap(Liquid.parse("{{user.name|upcase}}"))) // "{{ user.name | upcase }}"
	 */
	static stringify(template: Liquid.Template): Result<string, LiquidStringifyError> {
		return stringifyTemplate(template);
	}

	/**
	 * Walks a template depth first, letting a visitor replace, splice or remove nodes.
	 *
	 * @param node - The template or node to walk
	 * @param visitor - Handlers keyed by node type
	 * @returns The walked node, or the error a handler threw
	 */
	static walk<N extends Liquid.Node | Liquid.Template>(
		node: N,
		visitor: Liquid.Visitor,
	): Result<N, LiquidWalkError> {
		return walkNode(node, visitor);
	}

	/**
	 * Merges visitors into one walk; handlers for one node type run in the order given.
	 *
	 * @param visitors - The visitors to merge
	 */
	static compose(...visitors: Liquid.Visitor[]): Liquid.Visitor {
		return composeVisitors(visitors);
	}

	/**
	 * Runs a template synchronously. The template is compiled to closures on first use
	 * and cached by identity, so evaluating one parsed template repeatedly pays the
	 * compile once.
	 *
	 * @param template - A parsed, optionally walked, template
	 * @param options - Variables, partials, filters, tags, limits and error modes
	 * @returns The rendered segments, or the error that stopped the template
	 * @example Liquid.evaluate(template, { variables: { user } })
	 */
	static evaluate(
		template: Liquid.Template,
		options: Liquid.EvaluateOptions = {},
	): Result<Liquid.Segment[], LiquidRenderError> {
		return evaluateTemplate(template, options);
	}

	/**
	 * Merges plugins in order into one set that spreads into `Liquid.evaluate`, whose
	 * `visitors` go to `Liquid.compose` and which `check` accepts. A filter or tag name two
	 * plugins define fails, unless the later plugin lists it in `overrides`.
	 *
	 * @param plugins - The plugins, later ones on top of earlier ones
	 * @returns The merged filters, tags and visitors, or the name two plugins share
	 * @example let set = unwrap(Liquid.plugins(shopify(), { filters: { money } }))
	 */
	static plugins(...plugins: Liquid.Plugin[]): Result<Liquid.PluginSet, LiquidPluginError> {
		return mergePlugins(plugins);
	}

	/**
	 * Labels a string as markup, for a filter or tag whose result is safe HTML.
	 *
	 * @param html - Markup to emit unescaped in every renderer
	 */
	static markup(html: string): Markup {
		return new Markup(html);
	}
}

/** The template shape, the evaluation contract and the visitor contract. */
export namespace Liquid {
	/** 1-based line and column, 0-based offset into the source. */
	export interface Point {
		line: number;
		column: number;
		offset: number;
	}

	/** The span of source a node was read from. */
	export interface Position {
		start: Point;
		end: Point;
	}

	/** A value written in the template. */
	export type Expression = Literal | Range | Variable | Empty | Blank;

	/** A string, number, boolean or `nil` written as is. */
	export interface Literal {
		type: "literal";
		value: string | number | boolean | null;
	}

	/** `(start..end)`, inclusive, read lazily so a wide range allocates nothing. */
	export interface Range {
		type: "range";
		start: Expression;
		end: Expression;
	}

	/** A lookup: the root name, then each `.key` or `[key]`; a computed key is an expression. */
	export interface Variable {
		type: "variable";
		path: Array<string | number | Expression>;
	}

	/** `empty`, equal to an empty string, array or hash. */
	export interface Empty {
		type: "empty";
	}

	/** `blank`, equal to `nil`, `false`, `empty` or a string of whitespace. */
	export interface Blank {
		type: "blank";
	}

	/** One `| name: args` in a chain; `keywords` is present only when written. */
	export interface FilterCall {
		name: string;
		args: Expression[];
		keywords?: Record<string, Expression>;
	}

	/** A value and the filters applied to it, left to right. */
	export interface Filtered {
		expression: Expression;
		filters: FilterCall[];
	}

	/** A condition: a value tested for truth, a comparison, or two conditions joined. */
	export type Condition = Expression | Comparison | Logical | Not;

	/** `left operator right`; `<>` is read as `!=`. */
	export interface Comparison {
		type: "comparison";
		operator: "==" | "!=" | "<" | ">" | "<=" | ">=" | "contains";
		left: Expression;
		right: Expression;
	}

	/** Two conditions joined, already grouped from the right. */
	export interface Logical {
		type: "and" | "or";
		left: Condition;
		right: Condition;
	}

	/** The negation `unless` puts on its first condition. */
	export interface Not {
		type: "not";
		condition: Condition;
	}

	/**
	 * The `-` an author wrote inside a delimiter: `left` for `{{-` or `{%-`, `right` for `-}}`
	 * or `-%}`. Evaluation strips the whitespace of the text on that side; the tree keeps the
	 * text as written, so `Liquid.stringify` gives the author's layout back.
	 */
	export interface Trim {
		left?: true;
		right?: true;
	}

	/** The root of a parsed template. */
	export interface Template {
		type: "template";
		children: Node[];
	}

	/** Every node a template holds. */
	export type Node =
		| Text
		| Output
		| If
		| Case
		| For
		| Tablerow
		| Assign
		| Capture
		| Cycle
		| Counter
		| Interrupt
		| Render
		| Include
		| Tag
		| Comment
		| LiquidTag;

	/**
	 * Template text as written, whitespace included, and the body of `raw`, marked `raw` so
	 * its whitespace is kept where Liquid drops the whitespace of a block that renders nothing
	 * else. A `raw` body carries the trim markers of its `raw` and `endraw` tags.
	 */
	export interface Text {
		type: "text";
		value: string;
		raw?: true;
		trim?: Trim;
		endTrim?: Trim;
		position: Position;
	}

	/** `{{ … }}` or `echo`; an empty `{{ }}` holds the empty string. */
	export interface Output {
		type: "output";
		value: Filtered;
		trim?: Trim;
		position: Position;
	}

	/**
	 * `if`, `elsif` and `else`, with `unless` as a negated first branch. `trim` is the opening
	 * tag's, each later branch's `trim` its `elsif` tag's, and `elseTrim` and `endTrim` those
	 * of `else` and the end tag.
	 */
	export interface If {
		type: "if";
		branches: Array<{ condition: Condition; children: Node[]; trim?: Trim }>;
		else?: Node[];
		trim?: Trim;
		elseTrim?: Trim;
		endTrim?: Trim;
		position: Position;
	}

	/**
	 * `case` with its `when` branches; a `when` may list several values. An `else` written
	 * before a later `when` stays in order among them, marked `else`, with no values. `lead`
	 * is what was written before the first `when`, which never renders.
	 */
	export interface Case {
		type: "case";
		subject: Expression;
		lead?: Node[];
		whens: Array<{ values: Expression[]; children: Node[]; else?: true; trim?: Trim }>;
		else?: Node[];
		trim?: Trim;
		elseTrim?: Trim;
		endTrim?: Trim;
		position: Position;
	}

	/** A `for` loop. `name` keys `offset: continue` to this loop and collection. */
	export interface For {
		type: "for";
		variable: string;
		collection: Expression;
		name: string;
		reversed: boolean;
		limit?: Expression;
		offset?: Expression | "continue";
		children: Node[];
		else?: Node[];
		trim?: Trim;
		elseTrim?: Trim;
		endTrim?: Trim;
		position: Position;
	}

	/** A `tablerow` loop, writing `<tr>` and `<td>` around its body. */
	export interface Tablerow {
		type: "tablerow";
		variable: string;
		collection: Expression;
		cols?: Expression;
		limit?: Expression;
		offset?: Expression;
		children: Node[];
		trim?: Trim;
		endTrim?: Trim;
		position: Position;
	}

	/** `assign name = value | filters`. */
	export interface Assign {
		type: "assign";
		name: string;
		value: Filtered;
		trim?: Trim;
		position: Position;
	}

	/** `capture name`, keeping the segments it captured. */
	export interface Capture {
		type: "capture";
		name: string;
		children: Node[];
		trim?: Trim;
		endTrim?: Trim;
		position: Position;
	}

	/** `cycle`, optionally in a named group. */
	export interface Cycle {
		type: "cycle";
		group?: Expression;
		values: Expression[];
		trim?: Trim;
		position: Position;
	}

	/** `increment` or `decrement`, whose counters live apart from assigned variables. */
	export interface Counter {
		type: "increment" | "decrement";
		name: string;
		trim?: Trim;
		position: Position;
	}

	/** `break` or `continue`. */
	export interface Interrupt {
		type: "break" | "continue";
		trim?: Trim;
		position: Position;
	}

	/** How `render` or `include` binds a value: `with x as y` or `for xs as y`. */
	export interface Binding {
		kind: "with" | "for";
		value: Expression;
		alias?: string;
	}

	/** `render 'name'`: a partial in its own scope, seeing only its arguments and globals. */
	export interface Render {
		type: "render";
		name: string;
		binding?: Binding;
		arguments: Record<string, Expression>;
		trim?: Trim;
		position: Position;
	}

	/** `include name`: a partial sharing the caller's scope; the name may be computed. */
	export interface Include {
		type: "include";
		name: Expression;
		binding?: Binding;
		arguments: Record<string, Expression>;
		trim?: Trim;
		position: Position;
	}

	/**
	 * A tag the core does not define, evaluated by a handler from `EvaluateOptions.tags`.
	 * `endTrim` belongs to the end tag of a tag with children.
	 */
	export interface Tag {
		type: "tag";
		name: string;
		markup: string;
		children?: Node[];
		trim?: Trim;
		endTrim?: Trim;
		position: Position;
	}

	/**
	 * A comment, kept so a written-back template keeps it; it renders nothing. `block` is
	 * `{% comment %}`, `doc` is `{% doc %}`, each with its body as written, and `inline` is
	 * `{% # … %}` or a `#` line of `{% liquid %}`, with the text after the `#`.
	 */
	export interface Comment {
		type: "comment";
		kind: "block" | "doc" | "inline";
		text: string;
		trim?: Trim;
		endTrim?: Trim;
		position: Position;
	}

	/** `{% liquid %}`: one tag per line, read as the tags it holds and run in place. */
	export interface LiquidTag {
		type: "liquid";
		children: Node[];
		trim?: Trim;
		position: Position;
	}

	/** Rendered output cut by where it came from. */
	export type Segment = MarkupSegment | ValueSegment;

	/** Text the template author wrote, or a filter labeled safe; renderers emit it as markup. */
	export interface MarkupSegment {
		type: "markup";
		text: string;
	}

	/**
	 * Text printed from data; `value` is what was printed, before it became text. A value that
	 * prints as nothing, such as `nil` or an empty array, keeps its segment with empty text.
	 */
	export interface ValueSegment {
		type: "value";
		text: string;
		value: unknown;
	}

	/** A filter: receives the piped value, positional arguments and keyword arguments. */
	export type Filter = (
		input: unknown,
		args: unknown[],
		keywords: Record<string, unknown>,
	) => unknown;

	/** What a custom tag's handler can do while it runs. */
	export interface TagContext {
		/** Evaluates a value with its filters, as `{{ }}` would read it. */
		evaluate(markup: string): unknown;
		/**
		 * Renders the tag's body into the output at this point; `variables` shadow the
		 * caller's for the body only, the way a `for` loop's variable does.
		 */
		renderChildren(variables?: Record<string, unknown>): void;
		/**
		 * Renders a partial from `EvaluateOptions.partials` with `render`'s isolated scope,
		 * seeing only `variables` and the globals. A missing partial prints `Liquid error: …`.
		 */
		render(partial: string, variables?: Record<string, unknown>): void;
		/** Writes a value; a `Markup` is written as markup, anything else as a value. */
		write(value: unknown): void;
		/** Reads a variable by name from the current scope. */
		get(name: string): unknown;
	}

	/** A custom tag's behavior. */
	export type TagHandler = (tag: Tag, context: TagContext) => void;

	/** The ceilings a template runs under; reaching any one stops it with `LiquidLimitError`. */
	export interface Limits {
		/** Nodes run, loop iterations counted each time. */
		renderScore: number;
		/** Characters assigned or captured. */
		assignScore: number;
		/** Characters of output. */
		outputBytes: number;
		/** Nesting of partials and blocks. */
		depth: number;
	}

	/** What `Liquid.evaluate` takes. */
	export interface EvaluateOptions {
		/** The template's starting variables. */
		variables?: Record<string, unknown>;
		/** Variables every partial sees too, `render` included. */
		globals?: Record<string, unknown>;
		/** Parsed partials by name, for `render` and `include`. */
		partials?: Record<string, Template>;
		/** Filters by name; the standard filters apply when this is absent. */
		filters?: Record<string, Filter>;
		/** Handlers for custom tags by name. */
		tags?: Record<string, TagHandler>;
		/** Overrides for the default limits. */
		limits?: Partial<Limits>;
		/** Fails on an undefined variable instead of printing nothing. */
		strictVariables?: boolean;
		/** Fails on an undefined filter instead of passing the value through. */
		strictFilters?: boolean;
		/** The moment `date: "now"` and `"today"` read. @default new Date() */
		now?: Date;
		/**
		 * Receives each error a lax run writes inline as `Liquid error: …`, with its `code`
		 * and `details`, so an app can log or translate what the output only shows in English.
		 */
		onError?: (error: LiquidRenderError) => void;
	}

	/** Filters, tags and visitors packaged together, merged with others by `Liquid.plugins`. */
	export interface Plugin {
		/** Filters by name, added to the standard set. */
		filters?: Record<string, Filter>;
		/** Handlers for custom tags by name. */
		tags?: Record<string, TagHandler>;
		/** Visitors to run over a template before it is stored or evaluated. */
		visitors?: Visitor[];
		/** Filter and tag names this plugin replaces from an earlier plugin on purpose. */
		overrides?: string[];
	}

	/** What `Liquid.plugins` returns: every plugin's filters, tags and visitors, merged in order. */
	export interface PluginSet {
		filters: Record<string, Filter>;
		tags: Record<string, TagHandler>;
		visitors: Visitor[];
	}

	/** What a visitor handler may return: a node, nodes to splice, `null` to remove, or nothing to keep. */
	export type Visited = Node | Node[] | null | undefined | void;

	/** Handlers keyed by node type. */
	export type Visitor = {
		[K in Node["type"]]?: (node: Extract<Node, { type: K }>) => Visited;
	};
}
