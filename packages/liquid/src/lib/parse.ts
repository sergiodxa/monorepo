/**
 * Builds a template from tokens. Core tags are read into typed nodes; any other tag
 * becomes a generic `tag` node, a block when a matching `end` tag follows it, so a
 * template using a plugin's tags parses without the plugin. Text, comments and every
 * delimiter's trim markers stay in the tree, so it can be written back as it was laid out.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";

import type { Liquid } from "../index.js";

import type { ExpressionProblem } from "./expression.js";
import type { LiquidToken, TagToken, Token } from "./lexer.js";

import { LiquidParseError } from "./errors.js";
import { ExpressionParser } from "./expression.js";
import { tokenize, withEndTrim, withTrim } from "./lexer.js";
import { SourceMap } from "./source.js";

/** Tags that only make sense inside a block, so meeting one at the top is an error. */
const INNER_TAGS = new Set(["else", "elsif", "when"]);

/** What an empty `{{ }}` holds: the empty string, which prints nothing. */
function emptyOutput(): Liquid.Filtered {
	return { expression: { type: "literal", value: "" }, filters: [] };
}

/**
 * Parses source into a template.
 *
 * @param source - The template text
 * @returns The template, or the first syntax error
 */
export function parseTemplate(source: string): Result<Liquid.Template, LiquidParseError> {
	let map = new SourceMap(source);
	let tokens = tokenize(source, map);
	if (isFailure(tokens)) return tokens;
	let parser = new TemplateParser(tokens.data, map);
	let body = parser.body(new Set());
	if (parser.error) return failure(parser.error);
	if (body.stop) {
		return failure(
			new LiquidParseError(
				"unexpected-tag",
				{ tag: body.stop.name },
				map.position(body.stop.start, body.stop.end),
			),
		);
	}
	return success({ type: "template", children: body.nodes });
}

/** Nodes read up to a stopping tag, and that tag. */
interface Body {
	nodes: Liquid.Node[];
	stop: TagToken | null;
}

/** Reads tokens into nodes, one block at a time. */
class TemplateParser {
	/** The first error, which ends the parse. */
	error: LiquidParseError | null = null;

	/** Index of the next token. */
	private index = 0;

	/**
	 * @param tokens - The lexed template
	 * @param map - Offsets to points
	 */
	constructor(
		private tokens: Token[],
		private map: SourceMap,
	) {}

	/**
	 * Reads nodes until a tag named in `stops`, which it consumes and returns.
	 *
	 * @param stops - Tag names that end this body
	 */
	body(stops: Set<string>): Body {
		let nodes: Liquid.Node[] = [];
		while (this.index < this.tokens.length && !this.error) {
			let token = this.tokens[this.index++]!;
			switch (token.kind) {
				case "text":
					nodes.push({ type: "text", value: token.value, position: this.span(token) });
					continue;
				case "raw": {
					let text: Liquid.Text = {
						type: "text",
						value: token.value,
						raw: true,
						position: this.span(token),
					};
					nodes.push(withEndTrim(withTrim(text, token.trim), token.endTrim));
					continue;
				}
				case "comment": {
					let comment: Liquid.Comment = {
						type: "comment",
						kind: token.comment,
						text: token.text,
						position: this.span(token),
					};
					nodes.push(withEndTrim(withTrim(comment, token.trim), token.endTrim));
					continue;
				}
				case "output": {
					let value = token.markup ? this.filtered(token.markup, token) : emptyOutput();
					if (!value) continue;
					let output: Liquid.Output = { type: "output", value, position: this.span(token) };
					nodes.push(withTrim(output, token.trim));
					continue;
				}
				case "liquid": {
					let node = this.liquid(token);
					if (node) nodes.push(node);
					continue;
				}
				case "tag":
					break;
			}
			if (stops.has(token.name)) return { nodes, stop: token };
			if (INNER_TAGS.has(token.name) || token.name.startsWith("end")) {
				this.fail(new LiquidParseError("unexpected-tag", { tag: token.name }, this.span(token)));
				break;
			}
			let node = this.tag(token);
			if (node) nodes.push(withTrim(node, token.trim));
		}
		return { nodes, stop: null };
	}

	/**
	 * Reads the lines of `{% liquid %}` as a template of their own, so a block opened on
	 * one of its lines closes on another of them.
	 */
	private liquid(token: LiquidToken): Liquid.LiquidTag | null {
		let parser = new TemplateParser(token.lines, this.map);
		let body = parser.body(new Set());
		if (parser.error) return this.fail(parser.error);
		if (body.stop) {
			return this.fail(
				new LiquidParseError("unexpected-tag", { tag: body.stop.name }, this.span(body.stop)),
			);
		}
		let node: Liquid.LiquidTag = {
			type: "liquid",
			children: body.nodes,
			position: this.span(token),
		};
		return withTrim(node, token.trim);
	}

	/** Reads one tag into its node. */
	private tag(token: TagToken): Liquid.Node | null {
		switch (token.name) {
			case "if":
			case "unless":
				return this.conditional(token);
			case "case":
				return this.caseTag(token);
			case "for":
				return this.loop(token);
			case "tablerow":
				return this.tablerow(token);
			case "assign":
				return this.assign(token);
			case "capture":
				return this.capture(token);
			case "cycle":
				return this.cycle(token);
			case "increment":
			case "decrement":
				return this.counter(token);
			case "break":
			case "continue":
				return { type: token.name, position: this.span(token) };
			case "echo": {
				let value = this.filtered(token.markup, token);
				return value ? { type: "output", value, position: this.span(token) } : null;
			}
			case "render":
			case "include":
				return this.partial(token);
			default:
				return this.custom(token);
		}
	}

	/** Reads `if`/`unless` with its `elsif` and `else` branches. */
	private conditional(token: TagToken): Liquid.If | null {
		let end = `end${token.name}`;
		let stops = new Set(["elsif", "else", end]);
		let branches: Liquid.If["branches"] = [];
		let current: TagToken = token;
		let elseNodes: Liquid.Node[] | undefined;

		while (!this.error) {
			let condition = this.condition(current.markup, current);
			if (!condition) return null;
			if (current === token && token.name === "unless") condition = { type: "not", condition };
			let body = this.body(stops);
			let branch: Liquid.If["branches"][number] = { condition, children: body.nodes };
			branches.push(current === token ? branch : withTrim(branch, current.trim));
			let stop = this.expectStop(body, token, end);
			if (!stop) return null;
			if (stop.name === "elsif") {
				current = stop;
				continue;
			}
			if (stop.name === "else") {
				let rest = this.body(new Set([end]));
				if (!this.expectStop(rest, token, end)) return null;
				elseNodes = rest.nodes;
				let node: Omit<Liquid.If, "position"> = { type: "if", branches, else: elseNodes };
				if (stop.trim) node.elseTrim = stop.trim;
				return this.finish(node, token);
			}
			return this.finish({ type: "if", branches }, token);
		}
		return null;
	}

	/**
	 * Reads `case` and its `when` and `else` branches; text before the first `when` is
	 * dropped. Only an `else` written last becomes the node's `else`; one followed by more
	 * branches stays among the `when`s, where it renders when no earlier `when` matched.
	 */
	private caseTag(token: TagToken): Liquid.Case | null {
		let parser = new ExpressionParser(token.markup);
		let subject = parser.expression();
		if (!subject || !parser.end()) return this.failExpression(parser, token);

		let stops = new Set(["when", "else", "endcase"]);
		let lead = this.body(stops);
		let stop = this.expectStop(lead, token, "endcase");
		let whens: Liquid.Case["whens"] = [];
		let elseNodes: Liquid.Node[] | undefined;
		let elseTrim: Liquid.Trim | undefined;

		while (stop && stop.name !== "endcase") {
			let body = this.body(stops);
			if (elseNodes) {
				let otherwise: Liquid.Case["whens"][number] = {
					values: [],
					children: elseNodes,
					else: true,
				};
				whens.push(withTrim(otherwise, elseTrim));
			}
			elseNodes = undefined;
			if (stop.name === "when") {
				let values = this.whenValues(stop);
				if (!values) return null;
				let when: Liquid.Case["whens"][number] = { values, children: body.nodes };
				whens.push(withTrim(when, stop.trim));
			} else {
				elseNodes = body.nodes;
				elseTrim = stop.trim;
			}
			stop = this.expectStop(body, token, "endcase");
		}
		if (!stop) return null;
		let node: Omit<Liquid.Case, "position"> = { type: "case", subject, whens };
		if (lead.nodes.length > 0) node.lead = lead.nodes;
		if (elseNodes) {
			node.else = elseNodes;
			if (elseTrim) node.elseTrim = elseTrim;
		}
		return this.finish(node, token);
	}

	/** Reads the values of one `when`, separated by `or` or commas. */
	private whenValues(token: TagToken): Liquid.Expression[] | null {
		let parser = new ExpressionParser(token.markup);
		let values: Liquid.Expression[] = [];
		do {
			let value = parser.expression();
			if (!value) return this.failExpression(parser, token);
			values.push(value);
		} while (parser.accept(",") || parser.accept("or"));
		if (!parser.end()) return this.failExpression(parser, token);
		return values;
	}

	/** Reads the head shared by `for` and `tablerow`: `item in collection` and its attributes. */
	private loopHead(token: TagToken): {
		variable: string;
		collection: Liquid.Expression;
		collectionMarkup: string;
		attributes: Record<string, Liquid.Expression | "continue">;
		reversed: boolean;
	} | null {
		let head = /^([A-Za-z_][\w-]*)\s+in\s+(.+)$/s.exec(token.markup);
		if (!head)
			return this.fail(new LiquidParseError("invalid-loop", { tag: token.name }, this.span(token)));
		let parser = new ExpressionParser(head[2]!);
		let collection = parser.expression();
		if (!collection) return this.failExpression(parser, token);
		let collectionMarkup = head[2]!
			.split(/\s+(?=reversed\b|limit\s*:|offset\s*:|cols\s*:)/)[0]!
			.trim();
		let attributes: Record<string, Liquid.Expression | "continue"> = {};
		let reversed = false;
		while (!parser.done && !parser.error) {
			parser.accept(",");
			let name = parser.identifier();
			if (!name) return this.failExpression(parser, token);
			if (name === "reversed") {
				reversed = true;
				continue;
			}
			if (!parser.accept(":")) {
				return this.fail(
					new LiquidParseError("invalid-loop-attribute", { name }, this.span(token)),
				);
			}
			if (name === "offset" && parser.peek()?.text === "continue") {
				parser.identifier();
				attributes.offset = "continue";
				continue;
			}
			let value = parser.expression();
			if (!value) return this.failExpression(parser, token);
			attributes[name] = value;
		}
		if (parser.error) return this.failExpression(parser, token);
		return { variable: head[1]!, collection, collectionMarkup, attributes, reversed };
	}

	/** Reads a `for` loop and its optional `else`. */
	private loop(token: TagToken): Liquid.For | null {
		let head = this.loopHead(token);
		if (!head) return null;
		let body = this.body(new Set(["else", "endfor"]));
		let stop = this.expectStop(body, token, "endfor");
		if (!stop) return null;
		let node: Liquid.For = {
			type: "for",
			variable: head.variable,
			collection: head.collection,
			name: `${head.variable}-${head.collectionMarkup}`,
			reversed: head.reversed,
			children: body.nodes,
			position: this.span(token),
		};
		let { limit, offset } = head.attributes;
		if (limit && limit !== "continue") node.limit = limit;
		if (offset) node.offset = offset;
		if (stop.name === "else") {
			let rest = this.body(new Set(["endfor"]));
			if (!this.expectStop(rest, token, "endfor")) return null;
			node.else = rest.nodes;
			if (stop.trim) node.elseTrim = stop.trim;
		}
		return this.finish(node, token);
	}

	/** Reads a `tablerow` loop. */
	private tablerow(token: TagToken): Liquid.Tablerow | null {
		let head = this.loopHead(token);
		if (!head) return null;
		let body = this.body(new Set(["endtablerow"]));
		if (!this.expectStop(body, token, "endtablerow")) return null;
		let node: Liquid.Tablerow = {
			type: "tablerow",
			variable: head.variable,
			collection: head.collection,
			children: body.nodes,
			position: this.span(token),
		};
		for (let key of ["cols", "limit", "offset"] as const) {
			let value = head.attributes[key];
			if (value && value !== "continue") node[key] = value;
		}
		return this.finish(node, token);
	}

	/** Reads `assign name = value | filters`. */
	private assign(token: TagToken): Liquid.Assign | null {
		let match = /^([A-Za-z_][\w-]*(?:\[[^\]]*\]|\.[\w-]+)*)\s*=\s*(.*)$/s.exec(token.markup);
		if (!match) return this.fail(new LiquidParseError("invalid-assign", {}, this.span(token)));
		let value = this.filtered(match[2]!, token);
		return value ? { type: "assign", name: match[1]!, value, position: this.span(token) } : null;
	}

	/** Reads `capture name` and its body. */
	private capture(token: TagToken): Liquid.Capture | null {
		let name = token.markup.trim().replace(/^(["'])(.*)\1$/, "$2");
		if (!/^[A-Za-z_][\w-]*$/.test(name))
			return this.fail(new LiquidParseError("invalid-capture", {}, this.span(token)));
		let body = this.body(new Set(["endcapture"]));
		if (!this.expectStop(body, token, "endcapture")) return null;
		return this.finish({ type: "capture", name, children: body.nodes }, token);
	}

	/** Reads `cycle 'a', 'b'` or `cycle group: 'a', 'b'`. */
	private cycle(token: TagToken): Liquid.Cycle | null {
		let parser = new ExpressionParser(token.markup);
		let first = parser.expression();
		if (!first) return this.failExpression(parser, token);
		let node: Liquid.Cycle = { type: "cycle", values: [], position: this.span(token) };
		if (parser.accept(":")) {
			node.group = first;
		} else {
			node.values.push(first);
			if (!parser.accept(",") && !parser.done) return this.failExpression(parser, token);
		}
		while (!parser.done) {
			let value = parser.expression();
			if (!value) return this.failExpression(parser, token);
			node.values.push(value);
			if (!parser.accept(",")) break;
		}
		if (!parser.end()) return this.failExpression(parser, token);
		return node;
	}

	/** Reads `increment name` or `decrement name`. */
	private counter(token: TagToken): Liquid.Counter | null {
		let name = token.markup.trim();
		if (!/^[A-Za-z_][\w-]*$/.test(name)) {
			return this.fail(
				new LiquidParseError("invalid-counter", { tag: token.name }, this.span(token)),
			);
		}
		return { type: token.name as "increment" | "decrement", name, position: this.span(token) };
	}

	/** Reads `render` or `include` with their binding and arguments. */
	private partial(token: TagToken): Liquid.Render | Liquid.Include | null {
		let parser = new ExpressionParser(token.markup);
		let name = parser.expression();
		if (!name) return this.failExpression(parser, token);
		let binding: Liquid.Binding | undefined;
		let next = parser.peek();
		if (next?.kind === "id" && (next.text === "with" || next.text === "for")) {
			parser.identifier();
			let value = parser.expression();
			if (!value) return this.failExpression(parser, token);
			binding = { kind: next.text, value };
			if (parser.peek()?.text === "as") {
				parser.identifier();
				let alias = parser.identifier();
				if (!alias) return this.failExpression(parser, token);
				binding.alias = alias;
			}
		}
		let args = parser.keywords();
		if (!args) return this.failExpression(parser, token);

		let position = this.span(token);
		if (token.name === "render") {
			if (name.type !== "literal" || typeof name.value !== "string") {
				return this.fail(new LiquidParseError("unquoted-partial-name", {}, this.span(token)));
			}
			let node: Liquid.Render = { type: "render", name: name.value, arguments: args, position };
			if (binding) node.binding = binding;
			return node;
		}
		let node: Liquid.Include = { type: "include", name, arguments: args, position };
		if (binding) node.binding = binding;
		return node;
	}

	/** Reads a tag the core does not define, taking a body when a matching `end` tag follows. */
	private custom(token: TagToken): Liquid.Tag | null {
		let node: Liquid.Tag = {
			type: "tag",
			name: token.name,
			markup: token.markup,
			position: this.span(token),
		};
		if (!this.hasEnd(token.name)) return node;
		let body = this.body(new Set([`end${token.name}`]));
		if (!this.expectStop(body, token, `end${token.name}`)) return null;
		node.children = body.nodes;
		return this.finish(node, token);
	}

	/** Whether an `end<name>` closes a tag of this name opened at the current depth. */
	private hasEnd(name: string): boolean {
		let depth = 0;
		for (let index = this.index; index < this.tokens.length; index++) {
			let token = this.tokens[index]!;
			if (token.kind !== "tag") continue;
			if (token.name === name) depth++;
			else if (token.name === `end${name}`) {
				if (depth === 0) return true;
				depth--;
			}
		}
		return false;
	}

	/** Requires a body to have ended at a tag, reporting the unclosed block otherwise. */
	private expectStop(body: Body, open: TagToken, end: string): TagToken | null {
		if (this.error) return null;
		if (body.stop) return body.stop;
		return this.fail(
			new LiquidParseError("unclosed-tag", { tag: open.name, end }, this.span(open)),
		);
	}

	/** Extends a block node's position to the end tag just consumed, and keeps its trim markers. */
	private finish<N extends Liquid.Node>(node: Omit<N, "position">, open: TagToken): N {
		let close = this.tokens[this.index - 1]!;
		let finished = { ...node, position: this.map.position(open.start, close.end) } as N;
		if (close.kind === "tag" && close.trim)
			(finished as { endTrim?: Liquid.Trim }).endTrim = close.trim;
		return finished;
	}

	/** Reads a filtered value, reporting a syntax error at `token`. */
	private filtered(markup: string, token: Token): Liquid.Filtered | null {
		let parser = new ExpressionParser(markup);
		let value = parser.filtered();
		if (!value || !parser.end()) return this.failExpression(parser, token);
		return value;
	}

	/** Reads a condition, reporting a syntax error at `token`. */
	private condition(markup: string, token: Token): Liquid.Condition | null {
		let parser = new ExpressionParser(markup);
		let condition = parser.condition();
		if (!condition || !parser.end()) return this.failExpression(parser, token);
		return condition;
	}

	/** Reports what an expression parser found wrong. */
	private failExpression(parser: ExpressionParser, token: Token): null {
		let problem: ExpressionProblem = parser.error ?? {
			code: "expected-value",
			details: { markup: "markup" in token ? token.markup : "" },
		};
		return this.fail(new LiquidParseError(problem.code, problem.details, this.span(token)));
	}

	/** Records the first error. */
	private fail(error: LiquidParseError): null {
		this.error ??= error;
		return null;
	}

	/** The position of one token. */
	private span(token: Token): Liquid.Position {
		return this.map.position(token.start, token.end);
	}
}
