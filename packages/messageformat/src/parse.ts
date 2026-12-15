/**
 * A recursive-descent parser for the full Unicode MessageFormat 2 syntax, producing the
 * data model and then validating it, so a message that parses is ready to format and a
 * broken one is rejected with the specification's error name and the offset it starts at.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure } from "@sdxc/result";

import type {
	Attributes,
	CatchallKey,
	Declaration,
	Expression,
	FunctionRef,
	Literal,
	Markup,
	MessageData,
	Options,
	Pattern,
	VariableExpression,
	VariableRef,
} from "./data-model.js";

import { MessageError } from "./errors.js";
import { validate } from "./validate.js";

/**
 * Parses MessageFormat 2 source into its data model. The failure is a {@link MessageError}
 * whose `type` is `syntax-error` (with `start` at the offending offset) or one of the data
 * model errors, such as `duplicate-declaration` or `missing-fallback-variant`.
 *
 * @example parse(".input {$n :number}\n.match $n\none {{One}}\n* {{{$n} items}}");
 */
export function parse(source: string): Result<MessageData, MessageError> {
	let parser = new Parser(source);
	let message: MessageData;
	try {
		message = parser.message();
	} catch (error) {
		if (error instanceof MessageError) return failure(error);
		throw error;
	}
	if (parser.deferred) return failure(parser.deferred);
	return validate(message);
}

/** True for the whitespace the grammar's `ws` rule accepts. */
function isWhitespace(code: number) {
	return code === 0x20 || code === 0x09 || code === 0x0d || code === 0x0a || code === 0x3000;
}

/** True for the ALM, LRM, RLM and isolate controls the grammar's `bidi` rule accepts. */
function isBidi(code: number) {
	return (
		code === 0x061c || code === 0x200e || code === 0x200f || (code >= 0x2066 && code <= 0x2069)
	);
}

/**
 * The grammar's `name-start`: letters, `+`, `_` and most of Unicode, minus whitespace,
 * bidi controls, surrogates and noncharacters.
 */
function isNameStart(code: number) {
	if ((code >= 0x41 && code <= 0x5a) || (code >= 0x61 && code <= 0x7a)) return true;
	if (code === 0x2b || code === 0x5f) return true;
	if (code < 0xa1 || code > 0x10fffd) return false;
	if (code === 0x061c || code === 0x1680 || code === 0x205f || code === 0x3000) return false;
	if (code >= 0x2000 && code <= 0x200a) return false;
	if (code === 0x200e || code === 0x200f) return false;
	if (code >= 0x2028 && code <= 0x202f) return false;
	if (code >= 0x2066 && code <= 0x2069) return false;
	if (code >= 0xd800 && code <= 0xdfff) return false;
	if (code >= 0xfdd0 && code <= 0xfdef) return false;
	return (code & 0xfffe) !== 0xfffe;
}

/** The grammar's `name-char`: a `name-start`, a digit, `-` or `.`. */
function isNameChar(code: number) {
	return isNameStart(code) || (code >= 0x30 && code <= 0x39) || code === 0x2d || code === 0x2e;
}

/** The grammar's `name-char` by ASCII code unit, so names scan without a call per character. */
const ASCII_NAME_CHARS = Array.from({ length: 0x80 }, (_, code) => isNameChar(code));

/** The grammar's `name-start` by ASCII code unit. */
const ASCII_NAME_START = Array.from({ length: 0x80 }, (_, code) => isNameStart(code));

/**
 * Parser state over one source string. Failures are raised as {@link MessageError} and
 * caught by {@link parse}, the only caller; a duplicate option name is held in `deferred`
 * so a later syntax error in the same message takes priority over it.
 */
class Parser {
	readonly #source: string;
	#pos = 0;
	/** The first duplicate option name found, reported once the whole message parses. */
	deferred: MessageError | undefined;

	/** @param source The message source. */
	constructor(source: string) {
		this.#source = source;
	}

	/** Parses the whole source as a simple or complex message. */
	message(): MessageData {
		this.#skipOptional();
		if (this.#at(".") || this.#at("{{")) return this.#complexMessage();
		this.#pos = 0;
		let pattern = this.#pattern();
		if (this.#pos < this.#source.length) this.#fail("Unexpected `}` in text");
		return { type: "message", declarations: [], pattern };
	}

	/** Declarations followed by a quoted pattern or a matcher, then only whitespace. */
	#complexMessage(): MessageData {
		let declarations: Declaration[] = [];
		let message: MessageData | undefined;
		while (message === undefined) {
			this.#skipOptional();
			if (this.#at(".input")) {
				this.#pos += 6;
				this.#skipOptional();
				let value = this.#expression();
				if (value.arg?.type !== "variable") this.#fail("`.input` requires a variable expression");
				declarations.push({
					type: "input",
					name: value.arg.name,
					value: value as VariableExpression,
				});
			} else if (this.#at(".local")) {
				this.#pos += 6;
				this.#requireSpace();
				let variable = this.#variable();
				this.#skipOptional();
				this.#expect("=");
				this.#skipOptional();
				declarations.push({ type: "local", name: variable.name, value: this.#expression() });
			} else if (this.#at(".match")) {
				message = this.#matcher(declarations);
			} else if (this.#at("{{")) {
				message = { type: "message", declarations, pattern: this.#quotedPattern() };
			} else {
				this.#fail("Expected a declaration, `.match` or a quoted pattern");
			}
		}
		this.#skipOptional();
		if (this.#pos < this.#source.length) this.#fail("Unexpected content after the message body");
		return message;
	}

	/** `.match` with its selectors and variants. */
	#matcher(declarations: Declaration[]): MessageData {
		this.#pos += 6;
		let selectors: VariableRef[] = [];
		for (;;) {
			let start = this.#pos;
			if (this.#trySpace() && this.#at("$")) selectors.push(this.#variable());
			else {
				this.#pos = start;
				break;
			}
		}
		if (selectors.length === 0) this.#fail("`.match` requires at least one selector");
		this.#requireSpace();
		let variants = [this.#variant()];
		for (;;) {
			let start = this.#pos;
			this.#skipOptional();
			if (this.#isKeyStart()) variants.push(this.#variant());
			else {
				this.#pos = start;
				break;
			}
		}
		return { type: "select", declarations, selectors, variants };
	}

	/** One or more keys separated by whitespace, then a quoted pattern. */
	#variant() {
		let keys = [this.#key()];
		for (;;) {
			let start = this.#pos;
			if (this.#trySpace() && this.#isKeyStart()) keys.push(this.#key());
			else {
				this.#pos = start;
				break;
			}
		}
		this.#skipOptional();
		return { keys, value: this.#quotedPattern() };
	}

	/** True when the next character can start a variant key. */
	#isKeyStart() {
		let code = this.#code();
		if (code < 0x80) return code === 0x2a || code === 0x7c || ASCII_NAME_CHARS[code] === true;
		return isNameChar(this.#peek() ?? -1);
	}

	/** A literal key or the `*` catch-all. */
	#key(): Literal | CatchallKey {
		if (this.#at("*")) {
			this.#pos += 1;
			return { type: "*" };
		}
		return this.#literal();
	}

	/** `{{…}}` */
	#quotedPattern(): Pattern {
		this.#expect("{{");
		let pattern = this.#pattern();
		this.#expect("}}");
		return pattern;
	}

	/** Text, escapes and placeholders up to the end of input or the first unescaped `}`. */
	#pattern(): Pattern {
		let pattern: Pattern = [];
		let text = "";
		for (;;) {
			text += this.#text(0x7d);
			let code = this.#code();
			if (code === 0x7b) {
				if (text) pattern.push(text);
				text = "";
				pattern.push(this.#placeholder());
			} else if (code === 0x5c) text += this.#escape();
			else break;
		}
		if (text) pattern.push(text);
		return pattern;
	}

	/**
	 * A run of text up to the end, `{`, a backslash or `stop`, sliced in one piece; rejects
	 * NULL and lone surrogates where they stand.
	 */
	#text(stop: number) {
		let source = this.#source;
		let start = this.#pos;
		let pos = start;
		let length = source.length;
		while (pos < length) {
			let code = source.charCodeAt(pos);
			if (code === stop || code === 0x7b || code === 0x5c) break;
			if (code === 0) this.#failAt(pos, "Invalid character");
			if (code >= 0xd800 && code <= 0xdfff) {
				let next = source.charCodeAt(pos + 1);
				if (code > 0xdbff || !(next >= 0xdc00 && next <= 0xdfff)) {
					this.#failAt(pos, "Invalid character");
				}
				pos += 2;
			} else pos += 1;
		}
		this.#pos = pos;
		return start === pos ? "" : source.slice(start, pos);
	}

	/** `\\`, `\{`, `\|` or `\}`. */
	#escape() {
		let char = this.#source[this.#pos + 1];
		if (char !== "\\" && char !== "{" && char !== "|" && char !== "}") {
			this.#fail("Invalid escape sequence");
		}
		this.#pos += 2;
		return char;
	}

	/** An expression or markup in braces. */
	#placeholder(): Expression | Markup {
		this.#expect("{");
		this.#skipOptional();
		let code = this.#code();
		if (code === 0x23 || code === 0x2f) return this.#markup();
		return this.#expressionBody();
	}

	/** A literal, variable or function expression in braces, with its attributes. */
	#expression(): Expression {
		this.#expect("{");
		this.#skipOptional();
		return this.#expressionBody();
	}

	/** An expression after its opening brace and whitespace, through its closing brace. */
	#expressionBody(): Expression {
		let arg: Literal | VariableRef | undefined;
		let fn: FunctionRef | undefined;
		let code = this.#code();
		if (code === 0x24) arg = this.#variable();
		else if (code === 0x3a) fn = this.#function();
		else if (code === 0x23 || code === 0x2f) this.#fail("Markup is not allowed here");
		else arg = this.#literal();
		let attributes: Attributes = {};
		let hasAttributes = false;
		for (;;) {
			let start = this.#pos;
			if (!this.#trySpace()) break;
			let next = this.#code();
			if (next === 0x3a && !fn && !hasAttributes) fn = this.#function();
			else if (next === 0x40) {
				let [name, value] = this.#attribute();
				defineEntry(attributes, name, value);
				hasAttributes = true;
			} else {
				this.#pos = start;
				break;
			}
		}
		this.#skipOptional();
		this.#expect("}");
		if (arg && fn) return { type: "expression", attributes, arg, function: fn } as Expression;
		if (arg) return { type: "expression", attributes, arg } as Expression;
		return { type: "expression", attributes, function: fn } as Expression;
	}

	/** `{#name …}`, `{#name …/}` or `{/name …}`, after the opening brace and whitespace. */
	#markup(): Markup {
		let close = this.#at("/");
		this.#pos += 1;
		let name = this.#identifier();
		let options = this.#options();
		let attributes: Attributes = {};
		for (;;) {
			let start = this.#pos;
			if (this.#trySpace() && this.#at("@")) {
				let [key, value] = this.#attribute();
				defineEntry(attributes, key, value);
			} else {
				this.#pos = start;
				break;
			}
		}
		this.#skipOptional();
		let kind: Markup["kind"] = close ? "close" : "open";
		if (!close && this.#at("/")) {
			this.#pos += 1;
			kind = "standalone";
		}
		this.#expect("}");
		return { type: "markup", kind, name, options, attributes };
	}

	/** `:identifier` followed by its options. */
	#function(): FunctionRef {
		this.#pos += 1;
		let name = this.#identifier();
		return { type: "function", name, options: this.#options() };
	}

	/** Whitespace-separated `name=value` options, recording the first duplicate name. */
	#options(): Options {
		let options: Options = {};
		for (;;) {
			let start = this.#pos;
			if (!this.#trySpace() || !this.#isNameStartAt()) {
				this.#pos = start;
				return options;
			}
			let at = this.#pos;
			let name = this.#identifier();
			this.#skipOptional();
			this.#expect("=");
			this.#skipOptional();
			let value = this.#code() === 0x24 ? this.#variable() : this.#literal();
			if (Object.hasOwn(options, name)) {
				this.deferred ??= new MessageError(
					"duplicate-option-name",
					`Duplicate option name \`${name}\``,
					{ start: at },
				);
			}
			defineEntry(options, name, value);
		}
	}

	/** `@name` with an optional `= literal`. */
	#attribute(): [string, Literal | true] {
		this.#pos += 1;
		let name = this.#identifier();
		let start = this.#pos;
		this.#skipOptional();
		if (!this.#at("=")) {
			this.#pos = start;
			return [name, true];
		}
		this.#pos += 1;
		this.#skipOptional();
		return [name, this.#literal()];
	}

	/** `$name` */
	#variable(): VariableRef {
		this.#expect("$");
		return { type: "variable", name: this.#name() };
	}

	/** `{` inside a quoted literal, where it is plain text. */
	#brace() {
		this.#pos += 1;
		return "{";
	}

	/** A quoted `|…|` or unquoted literal. */
	#literal(): Literal {
		if (this.#code() !== 0x7c) {
			let start = this.#pos;
			this.#nameChars();
			if (start === this.#pos) this.#fail("Expected a literal");
			return { type: "literal", value: this.#source.slice(start, this.#pos) };
		}
		this.#pos += 1;
		let value = "";
		for (;;) {
			value += this.#text(0x7c);
			let code = this.#code();
			if (code === 0x7c) break;
			if (code === 0x5c) value += this.#escape();
			else if (code === 0x7b) value += this.#brace();
			else this.#fail("Unterminated quoted literal");
		}
		this.#pos += 1;
		return { type: "literal", value };
	}

	/** `namespace:name` or `name`. */
	#identifier() {
		let name = this.#name();
		if (this.#code() !== 0x3a) return name;
		this.#pos += 1;
		return `${name}:${this.#name()}`;
	}

	/** A name with its optional surrounding bidi marks dropped, normalized to NFC. */
	#name() {
		if (isBidi(this.#code())) this.#pos += 1;
		let start = this.#pos;
		if (!this.#isNameStartAt()) this.#fail("Expected a name");
		let ascii = this.#nameChars();
		let name = this.#source.slice(start, this.#pos);
		if (!ascii) name = name.normalize("NFC");
		if (isBidi(this.#code())) this.#pos += 1;
		return name;
	}

	/**
	 * Moves past `name-char`s, testing ASCII by table; returns whether they were all ASCII,
	 * which is already in NFC.
	 */
	#nameChars() {
		let source = this.#source;
		let length = source.length;
		let pos = this.#pos;
		let ascii = true;
		while (pos < length) {
			let code = source.charCodeAt(pos);
			if (code < 0x80) {
				if (!ASCII_NAME_CHARS[code]) break;
				pos += 1;
				continue;
			}
			let point = source.codePointAt(pos) ?? 0;
			if (!isNameChar(point)) break;
			ascii = false;
			pos += point > 0xffff ? 2 : 1;
		}
		this.#pos = pos;
		return ascii;
	}

	/** The grammar's `s`: bidi marks, at least one whitespace, then `o`; restores on miss. */
	#trySpace() {
		let start = this.#pos;
		while (isBidi(this.#code())) this.#pos += 1;
		if (!isWhitespace(this.#code())) {
			this.#pos = start;
			return false;
		}
		this.#skipOptional();
		return true;
	}

	/** Like {@link Parser.#trySpace} but fails when the whitespace is missing. */
	#requireSpace() {
		if (!this.#trySpace()) this.#fail("Expected whitespace");
	}

	/** The grammar's `o`: any whitespace and bidi marks. */
	#skipOptional() {
		let source = this.#source;
		let pos = this.#pos;
		for (;;) {
			let code = source.charCodeAt(pos);
			if (!(isWhitespace(code) || isBidi(code))) break;
			pos += 1;
		}
		this.#pos = pos;
	}

	/** True when a `name-start` is at the cursor, testing ASCII by table. */
	#isNameStartAt() {
		let code = this.#code();
		if (code < 0x80) return ASCII_NAME_START[code] === true;
		return isNameStart(this.#peek() ?? -1);
	}

	/** The code point at the cursor, or `undefined` at the end. */
	#peek() {
		return this.#source.codePointAt(this.#pos);
	}

	/** The UTF-16 code unit at the cursor; `NaN` at the end, which matches no test. */
	#code() {
		return this.#source.charCodeAt(this.#pos);
	}

	/** True when the source continues with `text` at the cursor; the first unit rejects most. */
	#at(text: string) {
		let source = this.#source;
		let pos = this.#pos;
		if (source.charCodeAt(pos) !== text.charCodeAt(0)) return false;
		return text.length === 1 || source.startsWith(text, pos);
	}

	/** Consumes `text` or fails. */
	#expect(text: string) {
		if (!this.#at(text)) this.#fail(`Expected \`${text}\``);
		this.#pos += text.length;
	}

	/** Raises a syntax error at the cursor. */
	#fail(message: string): never {
		this.#failAt(this.#pos, message);
	}

	/** Raises a syntax error at `pos`, leaving the cursor there. */
	#failAt(pos: number, message: string): never {
		this.#pos = pos;
		throw new MessageError("syntax-error", `${message} at offset ${pos}`, { start: pos });
	}
}

/**
 * Adds an own enumerable property, so a name such as `__proto__` becomes a plain entry
 * of the options or attributes record.
 */
function defineEntry<T>(record: Record<string, T>, name: string, value: T) {
	if (name !== "__proto__") record[name] = value;
	else {
		Object.defineProperty(record, name, {
			value,
			enumerable: true,
			writable: true,
			configurable: true,
		});
	}
}
