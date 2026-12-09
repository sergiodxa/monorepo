/**
 * Writes a template tree back as Liquid. Text, raw bodies, comments and custom tag markup
 * come back as written, with every delimiter's `-`; tags and outputs are written with
 * normalized spacing, so a second parse of the output yields the same tree.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { failure, success } from "@sdxc/result";

import type { Liquid } from "../index.js";

import type { LiquidStringifyErrorCode, LiquidStringifyErrorDetails } from "./errors.js";

import { LiquidStringifyError } from "./errors.js";
import { ExpressionParser } from "./expression.js";

/** A name a `.` lookup, a keyword or a variable root can be written as. */
const IDENTIFIER = /^[A-Za-z_][\w-]*\??$/;

/** A number as the expression reader reads one back. */
const NUMBER = /^-?\d+(\.\d+)?$/;

/** Words that read as a value on their own, so a variable of that name needs a lookup after it. */
const LITERAL_WORDS = new Set(["true", "false", "nil", "null", "empty", "blank"]);

/** What `{{` or `{%` would start inside text, which makes it read back as a delimiter. */
const DELIMITER = /\{[{%]/;

/** The indent of one level of lines inside `{% liquid %}`. */
const INDENT = "  ";

/** One piece of a block: a tag, or a body of nodes between two tags. */
type Part =
	| { kind: "tag"; trim: Liquid.Trim | undefined; markup: string }
	| { kind: "body"; nodes: Liquid.Node[] };

/**
 * Writes a template.
 *
 * @param template - The template to write
 * @returns The Liquid source, or the first node with no Liquid form
 */
export function stringifyTemplate(template: Liquid.Template): Result<string, LiquidStringifyError> {
	let writer = new Writer();
	let source = writer.nodes(template.children);
	if (writer.error) return failure(writer.error);
	return success(source);
}

/** Writes nodes, recording the first one it cannot write. */
class Writer {
	/** The first failure, which ends the write. */
	error: LiquidStringifyError | null = null;

	/** The delimiter that closes the markup being written, which a string must not hold. */
	private closer = "%}";

	/** The node being written, whose position a failure carries. */
	private current: Liquid.Node | null = null;

	/** Writes a list of nodes as template source. */
	nodes(nodes: Liquid.Node[]): string {
		let out = "";
		for (let node of nodes) {
			if (this.error) return out;
			out = this.join(out, this.node(node));
		}
		return out;
	}

	/** Writes one node as template source. */
	private node(node: Liquid.Node): string {
		this.current = node;
		switch (node.type) {
			case "text":
				return node.raw ? this.raw(node) : this.text(node.value);
			case "output":
				return this.output(node);
			case "comment":
				return this.comment(node);
			case "liquid":
				return this.liquid(node);
			default: {
				let parts = this.parts(node);
				let out = "";
				for (let part of parts) {
					if (this.error) return out;
					let written =
						part.kind === "tag" ? this.tag(part.trim, part.markup) : this.nodes(part.nodes);
					out = this.join(out, written);
				}
				return out;
			}
		}
	}

	/**
	 * Appends written source, failing when text ending in `{` meets a delimiter, which
	 * would read back as `{{` and swallow the delimiter.
	 */
	private join(out: string, written: string): string {
		if (out.endsWith("{") && written.startsWith("{")) {
			return this.fail("unwritable-text", { text: out.slice(out.lastIndexOf("}") + 1) });
		}
		return out + written;
	}

	/** Writes text as it was, which holds no delimiter when it came from a parse. */
	private text(value: string): string {
		if (DELIMITER.test(value)) return this.fail("unwritable-text", { text: value });
		return value;
	}

	/** Writes `raw` with its body as it was. */
	private raw(node: Liquid.Text): string {
		if (/\{%-?\s*endraw\s*-?%\}/.test(node.value)) {
			return this.fail("unwritable-text", { text: node.value });
		}
		return `${this.tag(node.trim, "raw")}${node.value}${this.tag(node.endTrim, "endraw")}`;
	}

	/** Writes `{{ … }}`. */
	private output(node: Liquid.Output): string {
		this.closer = "}}";
		let markup = this.filtered(node.value);
		this.closer = "%}";
		return `{{${left(node.trim)} ${markup} ${right(node.trim)}}}`;
	}

	/** Writes a comment, its text as it was. */
	private comment(node: Liquid.Comment): string {
		if (node.kind === "inline") return this.tag(node.trim, node.text ? `# ${node.text}` : "#");
		let name = node.kind === "doc" ? "doc" : "comment";
		return `${this.tag(node.trim, name)}${node.text}${this.tag(node.endTrim, `end${name}`)}`;
	}

	/** Writes `{% liquid %}`, one line per tag, indented by depth. */
	private liquid(node: Liquid.LiquidTag): string {
		if (node.children.length === 0) return this.tag(node.trim, "liquid");
		let lines = this.lines(node.children, 1);
		return `{%${left(node.trim)} liquid\n${lines.join("\n")}\n${right(node.trim)}%}`;
	}

	/** Writes nodes as the lines of `{% liquid %}`. */
	private lines(nodes: Liquid.Node[], depth: number): string[] {
		let lines: string[] = [];
		for (let node of nodes) {
			if (this.error) return lines;
			lines.push(...this.line(node, depth));
		}
		return lines;
	}

	/** Writes one node as lines of `{% liquid %}`. */
	private line(node: Liquid.Node, depth: number): string[] {
		this.current = node;
		let indent = INDENT.repeat(depth);
		switch (node.type) {
			case "text":
				return this.misplaced(node.type);
			case "output":
				return [this.single(`${indent}echo ${this.filtered(node.value)}`)];
			case "liquid":
				return this.lines(node.children, depth);
			case "comment": {
				if (node.kind === "inline") return [this.single(`${indent}# ${node.text}`.trimEnd())];
				if (node.kind === "doc") return this.misplaced("doc");
				let inner = node.text
					? node.text.split("\n").map((text) => `${indent}${INDENT}${text}`)
					: [];
				return [`${indent}comment`, ...inner, `${indent}endcomment`];
			}
			default: {
				let lines: string[] = [];
				for (let part of this.parts(node)) {
					if (this.error) return lines;
					if (part.kind === "tag") lines.push(this.single(`${indent}${part.markup}`));
					else lines.push(...this.lines(part.nodes, depth + 1));
				}
				return lines;
			}
		}
	}

	/** Requires a line of `{% liquid %}` to stay one line. */
	private single(line: string): string {
		if (line.includes("\n")) this.misplaced(this.current?.type ?? "text");
		return line;
	}

	/** Fails on a node `{% liquid %}` cannot hold. */
	private misplaced(type: string): string[] {
		this.fail("misplaced-node", { type });
		return [];
	}

	/** Writes `{% markup %}` with its trim markers. */
	private tag(trim: Liquid.Trim | undefined, markup: string): string {
		return `{%${left(trim)} ${markup} ${right(trim)}%}`;
	}

	/** The tags and bodies of a tag node, in source order. */
	private parts(node: Liquid.Node): Part[] {
		switch (node.type) {
			case "if":
				return this.ifParts(node);
			case "case":
				return this.caseParts(node);
			case "for":
				return this.forParts(node);
			case "tablerow": {
				let head = `tablerow ${node.variable} in ${this.expression(node.collection)}`;
				for (let key of ["cols", "limit", "offset"] as const) {
					let value = node[key];
					if (value) head += ` ${key}: ${this.expression(value)}`;
				}
				return block(node.trim, head, node.children, node.endTrim, "endtablerow");
			}
			case "capture":
				return block(node.trim, `capture ${node.name}`, node.children, node.endTrim, "endcapture");
			case "tag": {
				let head = node.markup ? `${node.name} ${node.markup}` : node.name;
				if (!node.children) return [{ kind: "tag", trim: node.trim, markup: head }];
				return block(node.trim, head, node.children, node.endTrim, `end${node.name}`);
			}
			default:
				return [{ kind: "tag", trim: node.trim, markup: this.statement(node) }];
		}
	}

	/** The markup of a tag with no body. */
	private statement(node: Liquid.Node): string {
		switch (node.type) {
			case "assign":
				return `assign ${node.name} = ${this.filtered(node.value)}`;
			case "cycle": {
				let values = node.values.map((value) => this.expression(value)).join(", ");
				return node.group ? `cycle ${this.expression(node.group)}: ${values}` : `cycle ${values}`;
			}
			case "increment":
			case "decrement":
				return `${node.type} ${node.name}`;
			case "break":
			case "continue":
				return node.type;
			case "render":
				return this.partial("render", this.string(node.name), node.binding, node.arguments);
			case "include":
				return this.partial("include", this.expression(node.name), node.binding, node.arguments);
			default:
				return this.fail("misplaced-node", { type: node.type });
		}
	}

	/** `if`, or `unless` when its first condition is the negation `unless` reads into. */
	private ifParts(node: Liquid.If): Part[] {
		let parts: Part[] = [];
		let first = node.branches[0]?.condition;
		let negated = first?.type === "not";
		let name = negated ? "unless" : "if";
		node.branches.forEach((branch, index) => {
			let condition =
				index === 0 && branch.condition.type === "not"
					? branch.condition.condition
					: branch.condition;
			let head = index === 0 ? name : "elsif";
			let trim = index === 0 ? node.trim : branch.trim;
			parts.push({ kind: "tag", trim, markup: `${head} ${this.condition(condition)}` });
			parts.push({ kind: "body", nodes: branch.children });
		});
		if (node.else) {
			parts.push({ kind: "tag", trim: node.elseTrim, markup: "else" });
			parts.push({ kind: "body", nodes: node.else });
		}
		parts.push({ kind: "tag", trim: node.endTrim, markup: `end${name}` });
		return parts;
	}

	/** `case` with what was written before its first `when`, its `when`s and `else`. */
	private caseParts(node: Liquid.Case): Part[] {
		let parts: Part[] = [
			{ kind: "tag", trim: node.trim, markup: `case ${this.expression(node.subject)}` },
		];
		if (node.lead) parts.push({ kind: "body", nodes: node.lead });
		for (let when of node.whens) {
			let markup = when.else
				? "else"
				: `when ${when.values.map((value) => this.expression(value)).join(", ")}`;
			parts.push({ kind: "tag", trim: when.trim, markup });
			parts.push({ kind: "body", nodes: when.children });
		}
		if (node.else) {
			parts.push({ kind: "tag", trim: node.elseTrim, markup: "else" });
			parts.push({ kind: "body", nodes: node.else });
		}
		parts.push({ kind: "tag", trim: node.endTrim, markup: "endcase" });
		return parts;
	}

	/** `for` with its attributes and `else`. */
	private forParts(node: Liquid.For): Part[] {
		let head = `for ${node.variable} in ${this.collection(node)}`;
		if (node.reversed) head += " reversed";
		if (node.limit) head += ` limit: ${this.expression(node.limit)}`;
		if (node.offset === "continue") head += " offset: continue";
		else if (node.offset) head += ` offset: ${this.expression(node.offset)}`;
		let parts: Part[] = [
			{ kind: "tag", trim: node.trim, markup: head },
			{ kind: "body", nodes: node.children },
		];
		if (node.else) {
			parts.push({ kind: "tag", trim: node.elseTrim, markup: "else" });
			parts.push({ kind: "body", nodes: node.else });
		}
		parts.push({ kind: "tag", trim: node.endTrim, markup: "endfor" });
		return parts;
	}

	/**
	 * A loop's collection as its author wrote it, when that still reads as the collection,
	 * since the loop's `name` is built from that text and keys `offset: continue`. A comma
	 * the author wrote before the attributes stays, while attributes follow it.
	 */
	private collection(node: Liquid.For): string {
		let prefix = `${node.variable}-`;
		if (node.name.startsWith(prefix)) {
			let written = node.name.slice(prefix.length);
			let parser = new ExpressionParser(written);
			let read = parser.expression();
			let attributes = node.reversed || node.limit !== undefined || node.offset !== undefined;
			let rest = parser.done || (attributes && parser.accept(",") && parser.done);
			if (read && rest && JSON.stringify(read) === JSON.stringify(node.collection)) {
				return written;
			}
		}
		return this.expression(node.collection);
	}

	/** `render` or `include` with its binding and arguments. */
	private partial(
		tag: string,
		name: string,
		binding: Liquid.Binding | undefined,
		args: Record<string, Liquid.Expression>,
	): string {
		let markup = `${tag} ${name}`;
		if (binding) {
			markup += ` ${binding.kind} ${this.expression(binding.value)}`;
			if (binding.alias) markup += ` as ${this.name(binding.alias)}`;
		}
		for (let [key, value] of Object.entries(args)) {
			markup += `, ${this.name(key)}: ${this.expression(value)}`;
		}
		return markup;
	}

	/** A value and its filters: `value | name: arg, key: arg`. */
	private filtered(filtered: Liquid.Filtered): string {
		let markup = this.expression(filtered.expression);
		for (let call of filtered.filters) {
			let args = call.args.map((arg) => this.expression(arg));
			for (let [key, value] of Object.entries(call.keywords ?? {})) {
				args.push(`${this.name(key)}: ${this.expression(value)}`);
			}
			markup += ` | ${this.name(call.name)}`;
			if (args.length > 0) markup += `: ${args.join(", ")}`;
		}
		return markup;
	}

	/**
	 * A condition. Liquid groups `and` and `or` from the right and has no parentheses, so
	 * a joined condition on the left, or a negation anywhere but `unless`, has no syntax.
	 */
	private condition(condition: Liquid.Condition): string {
		switch (condition.type) {
			case "and":
			case "or":
				if (condition.left.type === "and" || condition.left.type === "or") {
					return this.fail("unwritable-condition", { type: condition.left.type });
				}
				return `${this.condition(condition.left)} ${condition.type} ${this.condition(condition.right)}`;
			case "not":
				return this.fail("unwritable-condition", { type: "not" });
			case "comparison":
				return `${this.expression(condition.left)} ${condition.operator} ${this.expression(condition.right)}`;
			default:
				return this.expression(condition);
		}
	}

	/** A value. */
	private expression(expression: Liquid.Expression): string {
		switch (expression.type) {
			case "literal":
				return this.literal(expression.value);
			case "range":
				return `(${this.expression(expression.start)}..${this.expression(expression.end)})`;
			case "variable":
				return this.variable(expression.path);
			case "empty":
			case "blank":
				return expression.type;
		}
	}

	/** A literal value. */
	private literal(value: string | number | boolean | null): string {
		if (value === null) return "nil";
		if (typeof value === "string") return this.string(value);
		if (typeof value === "number") return this.number(value);
		return String(value);
	}

	/** A quoted string: `"` unless it holds one, then `'`. Liquid strings have no escapes. */
	private string(value: string): string {
		if (value.includes(this.closer)) return this.fail("unwritable-string", { value });
		if (!value.includes('"')) return `"${value}"`;
		if (!value.includes("'")) return `'${value}'`;
		return this.fail("unwritable-string", { value });
	}

	/** A number in the plain decimal form the expression reader reads back. */
	private number(value: number): string {
		if (Object.is(value, -0)) return "-0";
		let written = String(value);
		if (NUMBER.test(written)) return written;
		if (Number.isFinite(value)) {
			let plain = value.toLocaleString("en-US", {
				useGrouping: false,
				maximumFractionDigits: 100,
			});
			if (NUMBER.test(plain) && Number(plain) === value) return plain;
		}
		return this.fail("unwritable-number", { value: written });
	}

	/** A lookup: the root, then `.key` where a key reads as a name and `[key]` otherwise. */
	private variable(path: Liquid.Variable["path"]): string {
		let [root, ...keys] = path;
		if (typeof root !== "string" || !isName(root)) {
			return this.fail("unwritable-name", {
				name: String(typeof root === "object" ? root.type : root),
			});
		}
		if (keys.length === 0 && LITERAL_WORDS.has(root))
			return this.fail("unwritable-name", { name: root });
		let markup = root;
		for (let key of keys) {
			if (typeof key === "string") markup += isName(key) ? `.${key}` : `[${this.string(key)}]`;
			else if (typeof key === "number") markup += `[${this.number(key)}]`;
			else markup += `[${this.expression(key)}]`;
		}
		return markup;
	}

	/** A name written bare: a keyword, a filter, an alias. */
	private name(name: string): string {
		return isName(name) ? name : this.fail("unwritable-name", { name });
	}

	/** Records the first failure, at the node being written, and returns empty text. */
	private fail<C extends LiquidStringifyErrorCode>(
		code: C,
		details: LiquidStringifyErrorDetails[C],
	): string {
		this.error ??= new LiquidStringifyError(code, details, this.current?.position);
		return "";
	}
}

/** The parts of a block with one body between its tag and its end tag. */
function block(
	trim: Liquid.Trim | undefined,
	markup: string,
	nodes: Liquid.Node[],
	endTrim: Liquid.Trim | undefined,
	end: string,
): Part[] {
	return [
		{ kind: "tag", trim, markup },
		{ kind: "body", nodes },
		{ kind: "tag", trim: endTrim, markup: end },
	];
}

/** Whether a name reads back as itself: a word, and not the `contains` operator. */
function isName(name: string): boolean {
	return IDENTIFIER.test(name) && name !== "contains";
}

/** The `-` after an opening delimiter. */
function left(trim: Liquid.Trim | undefined): string {
	return trim?.left ? "-" : "";
}

/** The `-` before a closing delimiter. */
function right(trim: Liquid.Trim | undefined): string {
	return trim?.right ? "-" : "";
}
