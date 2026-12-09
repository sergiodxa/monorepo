/**
 * Reads the markup inside a tag or `{{ }}`: literals, ranges, variable lookups, filter
 * chains with positional and keyword arguments, and conditions joined by `and` and `or`.
 * Conditions group from the right, as Liquid's do, so `a and b or c` is `a and (b or c)`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Liquid } from "../index.js";

import type { LiquidParseErrorCode, LiquidParseErrorDetails } from "./errors.js";

/** One lexical unit of markup. */
interface Lexeme {
	kind: "id" | "string" | "number" | "comparison" | "punct";
	text: string;
	value?: string | number;
}

/** Literal words that read as values rather than variables. */
const LITERALS: Record<string, Liquid.Expression> = {
	true: { type: "literal", value: true },
	false: { type: "literal", value: false },
	nil: { type: "literal", value: null },
	null: { type: "literal", value: null },
	empty: { type: "empty" },
	blank: { type: "blank" },
};

/**
 * What stopped an expression from reading: a parse error code and its details, which the
 * caller turns into an error at the position of the tag or output that held the markup.
 *
 * @template C - The code, narrowing `details`
 */
export interface ExpressionProblem<C extends LiquidParseErrorCode = LiquidParseErrorCode> {
	code: C;
	details: LiquidParseErrorDetails[C];
}

/** Codes whose only detail is the markup being read. */
type MarkupCode = {
	[C in LiquidParseErrorCode]: LiquidParseErrorDetails[C] extends { markup: string }
		? keyof LiquidParseErrorDetails[C] extends "markup"
			? C
			: never
		: never;
}[LiquidParseErrorCode];

/** A number as Liquid reads it, which a dot followed by a digit does not end. */
const NUMBER = /^-?\d+(\.\d+)?(?!\.\d)/;

/** Single-character punctuation. */
const PUNCTUATION = "|.[](),:=";

/** Whether a character code is an ASCII letter or `_`, which starts a word. */
function isWordStart(code: number): boolean {
	return (code >= 97 && code <= 122) || (code >= 65 && code <= 90) || code === 95;
}

/** Whether a character code continues a word: a letter, digit, `_` or `-`. */
function isWordPart(code: number): boolean {
	return isWordStart(code) || (code >= 48 && code <= 57) || code === 45;
}

/**
 * The comparison operator at `index`, longest first so `<=` wins over `<`, or null. A
 * lone `=` is punctuation, read after this.
 */
function comparisonAt(markup: string, index: number): string | null {
	let code = markup.charCodeAt(index);
	let next = markup.charCodeAt(index + 1);
	if (code === 61) return next === 61 ? "==" : null;
	if (code === 33) return next === 61 ? "!=" : null;
	if (code === 60) {
		if (next === 62) return "<>";
		return next === 61 ? "<=" : "<";
	}
	if (code === 62) return next === 61 ? ">=" : ">";
	return null;
}

/**
 * Splits markup into lexemes, or returns the problem with the offending character. It
 * scans character codes, so reading a word or an operator allocates only its lexeme.
 */
function lex(markup: string): Lexeme[] | ExpressionProblem {
	let lexemes: Lexeme[] = [];
	let index = 0;
	let length = markup.length;
	while (index < length) {
		let code = markup.charCodeAt(index);
		if (code === 32 || code === 9 || code === 10 || code === 13) {
			index++;
			continue;
		}
		if (code === 34 || code === 39) {
			let end = markup.indexOf(markup[index]!, index + 1);
			if (end === -1) return { code: "unterminated-string", details: { markup } };
			lexemes.push({
				kind: "string",
				text: markup.slice(index, end + 1),
				value: markup.slice(index + 1, end),
			});
			index = end + 1;
			continue;
		}
		if ((code >= 48 && code <= 57) || code === 45) {
			let number = NUMBER.exec(markup.slice(index, index + 32));
			if (number) {
				let text = number[0];
				lexemes.push({ kind: "number", text, value: Number(text) });
				index += text.length;
				continue;
			}
		}
		if (isWordStart(code)) {
			let end = index + 1;
			while (end < length && isWordPart(markup.charCodeAt(end))) end++;
			if (markup.charCodeAt(end) === 63) end++;
			let word = markup.slice(index, end);
			lexemes.push({ kind: word === "contains" ? "comparison" : "id", text: word });
			index = end;
			continue;
		}
		let comparison = comparisonAt(markup, index);
		if (comparison) {
			lexemes.push({ kind: "comparison", text: comparison });
			index += comparison.length;
			continue;
		}
		if (code === 46 && markup.charCodeAt(index + 1) === 46) {
			lexemes.push({ kind: "punct", text: ".." });
			index += 2;
			continue;
		}
		let char = markup[index]!;
		if (PUNCTUATION.includes(char)) {
			lexemes.push({ kind: "punct", text: char });
			index++;
			continue;
		}
		return { code: "unexpected-character", details: { markup, character: char } };
	}
	return lexemes;
}

/** A recursive-descent reader over the lexemes of one piece of markup. */
export class ExpressionParser {
	/** The first problem found, which stops every read after it. */
	error: ExpressionProblem | null = null;

	/** Lexemes of the markup. */
	private lexemes: Lexeme[];

	/** Index of the next lexeme. */
	private index = 0;

	/** The markup as written, for error messages. */
	private markup: string;

	/** @param markup - The text inside the tag or output, past the tag name */
	constructor(markup: string) {
		this.markup = markup;
		let lexed = lex(markup);
		if (!Array.isArray(lexed)) {
			this.error = lexed;
			this.lexemes = [];
		} else {
			this.lexemes = lexed;
		}
	}

	/** Whether every lexeme was read. */
	get done(): boolean {
		return this.index >= this.lexemes.length;
	}

	/** The next lexeme, unread. */
	peek(offset = 0): Lexeme | undefined {
		return this.lexemes[this.index + offset];
	}

	/** Reads the next lexeme when it is `text`. */
	accept(text: string): boolean {
		if (this.lexemes[this.index]?.text !== text) return false;
		this.index++;
		return true;
	}

	/** Reads an identifier, or fails with what was expected. */
	identifier(): string | null {
		let next = this.lexemes[this.index];
		if (next?.kind !== "id") return this.fail("expected-name");
		this.index++;
		return next.text;
	}

	/** Records the first problem and returns null, so a caller returns it straight on. */
	fail(code: MarkupCode): null {
		this.error ??= { code, details: { markup: this.markup } };
		return null;
	}

	/** Records an unexpected lexeme as the first problem and returns null. */
	private unexpected(token: string): null {
		this.error ??= { code: "unexpected-token", details: { markup: this.markup, token } };
		return null;
	}

	/** Fails when lexemes remain. */
	end(): boolean {
		if (this.done || this.error) return !this.error;
		this.unexpected(this.lexemes[this.index]!.text);
		return false;
	}

	/** Reads one value: a literal, a range or a variable with its lookups. */
	expression(): Liquid.Expression | null {
		if (this.error) return null;
		let next = this.lexemes[this.index];
		if (!next) return this.fail("expected-value");

		if (next.kind === "string") {
			this.index++;
			return { type: "literal", value: next.value as string };
		}
		if (next.kind === "number") {
			this.index++;
			return { type: "literal", value: next.value as number };
		}
		if (next.text === "(") {
			this.index++;
			let start = this.expression();
			if (!start || !this.accept("..")) return this.fail("expected-range-dots");
			let end = this.expression();
			if (!end || !this.accept(")")) return this.fail("unclosed-range");
			return { type: "range", start, end };
		}
		if (next.kind === "id" && Object.hasOwn(LITERALS, next.text) && !isLookup(this.peek(1))) {
			this.index++;
			return LITERALS[next.text]!;
		}
		if (next.kind === "id") return this.variable();
		if (next.text === "[") return this.fail("bare-bracket");
		return this.unexpected(next.text);
	}

	/** Reads `name.key[expr]…` into a lookup path. */
	private variable(): Liquid.Variable | null {
		let path: Liquid.Variable["path"] = [this.lexemes[this.index++]!.text];
		while (!this.error) {
			if (this.accept(".")) {
				let name = this.lexemes[this.index];
				if (name?.kind !== "id") return this.fail("expected-property");
				this.index++;
				path.push(name.text);
				continue;
			}
			if (this.peek()?.text === "[") {
				let key = this.bracket();
				if (!key) return null;
				path.push(literalKey(key));
				continue;
			}
			break;
		}
		return { type: "variable", path };
	}

	/** Reads `[expression]`. */
	private bracket(): Liquid.Expression | null {
		this.accept("[");
		let key = this.expression();
		if (!key || !this.accept("]")) return this.fail("unclosed-bracket");
		return key;
	}

	/**
	 * Reads a value and the filters piped after it. A filter may end its arguments with a
	 * comma, or take a colon and none, as Liquid accepts both.
	 */
	filtered(): Liquid.Filtered | null {
		let expression = this.expression();
		if (!expression) return null;
		let filters: Liquid.FilterCall[] = [];
		while (this.accept("|")) {
			let name = this.identifier();
			if (!name) return null;
			let args: Liquid.Expression[] = [];
			let keywords: Record<string, Liquid.Expression> | null = null;
			if (this.accept(":")) {
				do {
					if (this.done || this.peek()?.text === "|") break;
					if (this.peek()?.kind === "id" && this.peek(1)?.text === ":") {
						let key = this.lexemes[this.index]!.text;
						this.index += 2;
						let value = this.expression();
						if (!value) return null;
						(keywords ??= {})[key] = value;
					} else {
						let value = this.expression();
						if (!value) return null;
						args.push(value);
					}
				} while (this.accept(","));
			}
			filters.push(keywords ? { name, args, keywords } : { name, args });
		}
		return { expression, filters };
	}

	/** Reads comparisons joined by `and`/`or`, grouping from the right. */
	condition(): Liquid.Condition | null {
		let left = this.comparison();
		if (!left) return null;
		let next = this.peek();
		if (next?.kind === "id" && (next.text === "and" || next.text === "or")) {
			this.index++;
			let right = this.condition();
			if (!right) return null;
			return { type: next.text, left, right };
		}
		return left;
	}

	/** Reads one value, or two joined by a comparison operator. */
	private comparison(): Liquid.Condition | null {
		let left = this.expression();
		if (!left) return null;
		let next = this.peek();
		if (next?.kind !== "comparison") return left;
		this.index++;
		let right = this.expression();
		if (!right) return null;
		let operator = (next.text === "<>" ? "!=" : next.text) as Liquid.Comparison["operator"];
		return { type: "comparison", operator, left, right };
	}

	/** Reads `key: value` pairs separated by commas, as `render` and `include` take them. */
	keywords(): Record<string, Liquid.Expression> | null {
		let result: Record<string, Liquid.Expression> = {};
		while (!this.done && !this.error) {
			this.accept(",");
			if (this.done) break;
			let key = this.identifier();
			if (!key || !this.accept(":")) return this.fail("expected-argument");
			let value = this.expression();
			if (!value) return null;
			result[key] = value;
		}
		return this.error ? null : result;
	}
}

/** Whether a lexeme continues a lookup, so the word before it names a variable. */
function isLookup(next: Lexeme | undefined): boolean {
	return next?.text === "." || next?.text === "[";
}

/** Names a dot reads as a collection's property, which a bracket reads only as a key. */
const COMMANDS = new Set(["size", "first", "last"]);

/**
 * Stores a literal bracket key as a plain string or number, so the path stays compact.
 * `["size"]`, `["first"]` and `["last"]` stay expressions, which read only a key.
 */
function literalKey(key: Liquid.Expression): string | number | Liquid.Expression {
	if (key.type !== "literal") return key;
	if (typeof key.value === "number") return key.value;
	if (typeof key.value === "string" && !COMMANDS.has(key.value)) return key.value;
	return key;
}
