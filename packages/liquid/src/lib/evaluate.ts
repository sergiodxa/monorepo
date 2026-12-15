/**
 * Runs templates. Each template compiles once into closures, kept on the template, and a
 * run walks those closures writing segments: author text as markup, printed data as
 * values. Errors and loop interrupts travel as a flag rather than as exceptions.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { failure, success } from "@sdxc/result";

import type { Liquid } from "../index.js";

import type { LiquidRenderErrorCode, LiquidRenderErrorDetails } from "./errors.js";

import { LiquidLimitError, LiquidParseError, LiquidRenderError, parseMessage } from "./errors.js";
import { ExpressionParser } from "./expression.js";
import { CLOCK, STANDARD_FILTERS } from "./filters.js";
import {
	Captured,
	compare,
	contains,
	equals,
	isBlank,
	isEmpty,
	isTruthy,
	LiquidRange,
	incomparable,
	lookup,
	Markup,
	plain,
	SelfDrop,
	toCollection,
	toInteger,
	toIntegerStrict,
	toText,
} from "./values.js";

/** A compiled node: runs against a context, writing into its output. */
type Run = (context: Context) => void;

/** A compiled expression: reads a value out of a context. */
type Read = (context: Context) => unknown;

/** A compiled condition. */
type Test = (context: Context) => boolean;

/** Ceilings that apply when the caller sets none, generous enough for any real page. */
const DEFAULT_LIMITS: Liquid.Limits = {
	renderScore: 1_000_000,
	assignScore: 1_000_000,
	outputBytes: 10_000_000,
	depth: 100,
};

/** The variables of a run given none, and of a partial, which sees only its arguments. */
const NO_VARIABLES: Record<string, unknown> = Object.freeze({});

/**
 * The hidden property a template keeps its compiled form in, so a cached template
 * compiles once per process and a one-off template is collected with it.
 */
const COMPILED = Symbol("compiled");

/** Compiled forms of templates that cannot take a property, such as frozen ones. */
const SEALED = new WeakMap<Liquid.Template, Run>();

/** Marks a variable no scope defines, distinct from one defined as `nil`. */
const MISSING = Symbol("missing");

/** No interrupt is pending. */
const NONE = 0;
/** A `break` is unwinding to its loop. */
const BREAK = 1;
/** A `continue` is unwinding to its loop. */
const CONTINUE = 2;
/** An error is unwinding to the top. */
const HALT = 3;

/**
 * Runs a template.
 *
 * @param template - The parsed template
 * @param options - What the run reads
 * @returns The segments, or the error that stopped the run
 */
export function evaluateTemplate(
	template: Liquid.Template,
	options: Liquid.EvaluateOptions,
): Result<Liquid.Segment[], LiquidRenderError> {
	let context = new Context(options);
	let previous = CLOCK.now;
	CLOCK.now = options.now;
	compiled(template)(context);
	CLOCK.now = previous;
	if (context.error) return failure(context.error);
	return success(context.finish());
}

/**
 * The compiled form of a template, compiling it on first use. It lives on the template
 * as a non-enumerable property, which copies, JSON and equality checks leave out, so a
 * one-off template is collected together with its compiled form.
 */
function compiled(template: Liquid.Template): Run {
	let run = (template as { [COMPILED]?: Run })[COMPILED] ?? SEALED.get(template);
	if (run) return run;
	run = compileNodes(template.children, false, false);
	if (Object.isExtensible(template)) Object.defineProperty(template, COMPILED, { value: run });
	else SEALED.set(template, run);
	return run;
}

/** Per-loop state `forloop` exposes, one instance reused across a loop's iterations. */
class ForLoop {
	/** 0-based index of the current iteration. */
	index0 = 0;

	/**
	 * @param name - The loop's `variable-collection` name
	 * @param length - Iterations in the loop
	 * @param parentloop - The enclosing loop's state, or nil
	 */
	constructor(
		readonly name: string,
		readonly length: number,
		readonly parentloop: ForLoop | null,
	) {}

	/** 1-based index. */
	get index(): number {
		return this.index0 + 1;
	}

	/** Iterations left, counting this one. */
	get rindex(): number {
		return this.length - this.index0;
	}

	/** Iterations left after this one. */
	get rindex0(): number {
		return this.length - this.index0 - 1;
	}

	/** Whether this is the first iteration. */
	get first(): boolean {
		return this.index0 === 0;
	}

	/** Whether this is the last iteration. */
	get last(): boolean {
		return this.index0 === this.length - 1;
	}
}

/** Per-loop state `tablerowloop` exposes, adding the row and column of the cell. */
class TablerowLoop extends ForLoop {
	/**
	 * @param length - Cells in the table
	 * @param cols - Cells per row
	 */
	constructor(
		length: number,
		readonly cols: number,
	) {
		super("tablerow", length, null);
	}

	/** 1-based column. */
	get col(): number {
		return (this.index0 % this.cols) + 1;
	}

	/** 0-based column. */
	get col0(): number {
		return this.index0 % this.cols;
	}

	/** Whether the cell starts a row. */
	get col_first(): boolean {
		return this.col0 === 0;
	}

	/** Whether the cell ends a row. */
	get col_last(): boolean {
		return this.col === this.cols;
	}

	/** 1-based row. */
	get row(): number {
		return Math.floor(this.index0 / this.cols) + 1;
	}
}

/** State one run carries: scopes, output, registers, limits and the pending interrupt. */
class Context {
	/** Variable scopes, innermost last; index 0 is where `assign` and `capture` write. */
	scopes: Array<Record<string, unknown>>;

	/** The template's starting variables. */
	variables: Record<string, unknown>;

	/** Variables visible in every partial. */
	globals: Record<string, unknown>;

	/** `increment` and `decrement` counters, apart from assigned variables, made on first use. */
	counters: Record<string, number> | null = null;

	/** Positions of `cycle` groups, made on first use. */
	cycles: Map<string, number> | null = null;

	/** Where an `offset: continue` loop resumes, by loop name, made on the first loop. */
	offsets: Map<string, number> | null = null;

	/** Filters by name, the standard set with the caller's on top. */
	filters: Record<string, Liquid.Filter>;

	/** Options as given. */
	options: Liquid.EvaluateOptions;

	/** Effective limits. */
	limits: Liquid.Limits;

	/** Nodes run so far. */
	score = 0;

	/** Characters assigned so far. */
	assignScore = 0;

	/** Characters written so far. */
	written = 0;

	/** Partials currently nested. */
	depth = 0;

	/** The innermost running `for` loop, which becomes a new loop's `parentloop`. */
	loop: ForLoop | null = null;

	/** Whether a `render` partial is running, where `include` is an error. */
	inRender = false;

	/** What the last `ifchanged` rendered, which the next one compares against. */
	changed: string | null = null;

	/** The pending interrupt: none, break, continue or halt. */
	interrupt = NONE;

	/** Why the run halted. */
	error: LiquidRenderError | null = null;

	/** Completed segments. */
	private segments: Liquid.Segment[] = [];

	/** Markup not yet closed into a segment, so adjacent markup becomes one segment. */
	private pending = "";

	/** @param options - The run's options */
	constructor(options: Liquid.EvaluateOptions) {
		this.options = options;
		this.scopes = [Object.create(null)];
		this.variables = options.variables ?? NO_VARIABLES;
		this.globals = options.globals ?? {};
		this.filters = options.filters ? { ...STANDARD_FILTERS, ...options.filters } : STANDARD_FILTERS;
		this.limits = options.limits ? { ...DEFAULT_LIMITS, ...options.limits } : DEFAULT_LIMITS;
	}

	/** Counts one node toward the render score. */
	tick(position: Liquid.Position): boolean {
		if (++this.score > this.limits.renderScore) {
			this.halt(new LiquidLimitError("renderScore", position));
			return false;
		}
		return true;
	}

	/** Writes author markup. */
	markup(text: string): void {
		this.written += text.length;
		if (this.written > this.limits.outputBytes) {
			this.halt(new LiquidLimitError("outputBytes"));
			return;
		}
		this.pending += text;
	}

	/**
	 * Writes a printed value, keeping what was printed beside its text. A value that prints
	 * as nothing still gets its segment, so a renderer placing it as an attribute receives the
	 * original value rather than an empty string.
	 */
	value(text: string, value: unknown): void {
		this.written += text.length;
		if (this.written > this.limits.outputBytes) {
			this.halt(new LiquidLimitError("outputBytes"));
			return;
		}
		if (this.pending) {
			this.segments.push({ type: "markup", text: this.pending });
			this.pending = "";
		}
		this.segments.push({ type: "value", text, value });
	}

	/** Writes whatever a value is: markup, captured segments, or printed data. */
	print(value: unknown): void {
		if (value instanceof Markup) return this.markup(value.html);
		if (value instanceof Captured) {
			for (let segment of value.segments) {
				if (segment.type === "markup") this.markup(segment.text);
				else this.value(segment.text, segment.value);
			}
			return;
		}
		this.value(toText(value), value);
	}

	/** Starts capturing output, returning what to hand back to `release`. */
	hold(): [Liquid.Segment[], string] {
		let saved: [Liquid.Segment[], string] = [this.segments, this.pending];
		this.segments = [];
		this.pending = "";
		return saved;
	}

	/** Ends a capture, restoring the outer output and returning what was captured. */
	release(saved: [Liquid.Segment[], string]): Liquid.Segment[] {
		let captured = this.finish();
		[this.segments, this.pending] = saved;
		return captured;
	}

	/** Closes pending markup and returns every segment written. */
	finish(): Liquid.Segment[] {
		if (this.pending) {
			this.segments.push({ type: "markup", text: this.pending });
			this.pending = "";
		}
		return this.segments;
	}

	/** Reads a root variable through the scopes, counters, variables and globals. */
	resolve(name: string): unknown {
		return resolveIn(this.scopes, this.counters, this.variables, this.globals, name);
	}

	/**
	 * `self`: a drop over the variables in scope now. It keeps this scope chain, so passed
	 * into a `render` it still reads the caller's variables, and sees later assignments.
	 */
	self(): SelfDrop {
		let { scopes, variables, globals } = this;
		let counters = (this.counters ??= Object.create(null) as Record<string, number>);
		return new SelfDrop((name) => {
			let value = resolveIn(scopes, counters, variables, globals, name);
			return value === MISSING ? undefined : value;
		});
	}

	/** Assigns in the outermost scope, where `assign` writes. */
	assign(name: string, value: unknown): void {
		this.assignScore += assignedSize(value);
		if (this.assignScore > this.limits.assignScore) {
			this.halt(new LiquidLimitError("assignScore"));
			return;
		}
		this.scopes[0]![name] = value;
	}

	/**
	 * Reports a runtime problem. A strict-mode miss halts the run; anything else is written
	 * inline as `Liquid error: …`, as Liquid's lax rendering does, and handed to `onError`.
	 */
	fail<C extends LiquidRenderErrorCode>(
		code: C,
		details: LiquidRenderErrorDetails[C],
		position: Liquid.Position,
		halt: boolean,
		cause?: unknown,
	): void {
		let error = new LiquidRenderError(
			code,
			details,
			cause === undefined ? { position } : { position, cause },
		);
		if (halt) {
			this.halt(error);
			return;
		}
		let label = code === "unknown-tag" ? "Liquid syntax error" : "Liquid error";
		this.markup(`${label}: ${error.message}`);
		this.options.onError?.(error);
	}

	/** Stops the run with an error. */
	halt(error: LiquidRenderError): void {
		this.error ??= error;
		this.interrupt = HALT;
	}
}

/** Looks a root variable up through scopes, innermost first, then counters, variables and globals. */
function resolveIn(
	scopes: Array<Record<string, unknown>>,
	counters: Record<string, number> | null,
	variables: Record<string, unknown>,
	globals: Record<string, unknown>,
	name: string,
): unknown {
	for (let index = scopes.length - 1; index >= 0; index--) {
		let scope = scopes[index]!;
		if (name in scope) return scope[name];
	}
	if (counters && name in counters) return counters[name];
	if (hasKey(variables, name)) return variables[name];
	if (hasKey(globals, name)) return globals[name];
	return MISSING;
}

/**
 * Whether a node renders nothing but whitespace: blank text, `assign`, `capture`, and
 * blocks whose every branch is blank. Liquid drops the whitespace of a body made only
 * of these, so tags laid out on their own lines leave no blank lines behind.
 */
function isBlankNode(node: Liquid.Node): boolean {
	switch (node.type) {
		case "text":
			return node.raw ? node.value.length === 0 : /^[ \t\n\r\f\v]*$/.test(node.value);
		case "assign":
		case "capture":
		case "comment":
			return true;
		case "liquid":
			return isBlankBody(node.children);
		case "if":
			return (
				node.branches.every((branch) => isBlankBody(branch.children)) &&
				isBlankBody(node.else ?? [])
			);
		case "case":
			return node.whens.every((when) => isBlankBody(when.children)) && isBlankBody(node.else ?? []);
		case "for":
			return isBlankBody(node.children) && isBlankBody(node.else ?? []);
		case "tablerow":
			return isBlankBody(node.children);
		default:
			return false;
	}
}

/** Whether every node of a body is blank. */
function isBlankBody(nodes: Liquid.Node[]): boolean {
	for (let node of nodes) if (!isBlankNode(node)) return false;
	return true;
}

/**
 * Compiles a block's body, leaving out its whitespace when the whole body is blank.
 *
 * @param nodes - The body
 * @param open - Whether the tag before the body ends in `-`, trimming the body's start
 * @param close - Whether the tag after the body starts with `-`, trimming its end
 */
function compileBlock(nodes: Liquid.Node[], open: boolean, close: boolean): Run {
	if (!isBlankBody(nodes)) return compileNodes(nodes, open, close);
	return compileNodes(
		nodes.filter((node) => node.type !== "text" || node.raw),
		open,
		close,
	);
}

/** Whether a delimiter starts with `-`. */
function left(trim: Liquid.Trim | undefined): boolean {
	return trim?.left === true;
}

/** Whether a delimiter ends with `-`. */
function right(trim: Liquid.Trim | undefined): boolean {
	return trim?.right === true;
}

/** The trim markers of a node's last delimiter: its end tag's for a block, its only one's otherwise. */
function closingTrim(node: Liquid.Node): Liquid.Trim | undefined {
	switch (node.type) {
		case "text":
		case "if":
		case "case":
		case "for":
		case "tablerow":
		case "capture":
			return node.endTrim;
		case "tag":
			return node.children ? node.endTrim : node.trim;
		case "comment":
			return node.kind === "inline" ? node.trim : node.endTrim;
		default:
			return node.trim;
	}
}

/** Whitespace `-` control strips, matching Ruby's `\s`. */
function isTrimmable(code: number): boolean {
	return code === 32 || (code >= 9 && code <= 13);
}

/**
 * The text a node writes once the `-` of the delimiters around it strips its whitespace.
 *
 * @param value - The text as written
 * @param start - Whether the delimiter before it ends in `-`
 * @param end - Whether the delimiter after it starts with `-`
 */
function trimText(value: string, start: boolean, end: boolean): string {
	let from = 0;
	let to = value.length;
	if (start) while (from < to && isTrimmable(value.charCodeAt(from))) from++;
	if (end) while (to > from && isTrimmable(value.charCodeAt(to - 1))) to--;
	return from === 0 && to === value.length ? value : value.slice(from, to);
}

/** What an assignment counts toward the assign score: its characters, or 1 for anything else. */
function assignedSize(value: unknown): number {
	if (typeof value === "string") return value.length;
	if (value instanceof Captured) return value.text.length;
	return 1;
}

/** Whether a caller-supplied record defines a key, ignoring what every object inherits. */
function hasKey(record: Record<string, unknown>, name: string): boolean {
	return Object.hasOwn(record, name) || (name in record && !(name in Object.prototype));
}

/**
 * Compiles a list of nodes into one run that stops at the first interrupt. Whitespace
 * control applies here, once per template: each text is trimmed by the `-` of the
 * delimiters beside it, and comments compile to nothing.
 *
 * @param nodes - The list
 * @param open - Whether the delimiter before the list ends in `-`
 * @param close - Whether the delimiter after the list starts with `-`
 */
function compileNodes(nodes: Liquid.Node[], open: boolean, close: boolean): Run {
	let runs: Run[] = [];
	for (let index = 0; index < nodes.length; index++) {
		let node = nodes[index]!;
		if (node.type === "comment") continue;
		if (node.type !== "text" || node.raw) {
			runs.push(compileNode(node));
			continue;
		}
		let start = index === 0 ? open : right(closingTrim(nodes[index - 1]!));
		let end = index === nodes.length - 1 ? close : left(nodes[index + 1]!.trim);
		let value = trimText(node.value, start, end);
		if (value) runs.push(compileText(value, node.position));
	}
	if (runs.length === 0) return () => {};
	if (runs.length === 1) return runs[0]!;
	return (context) => {
		for (let index = 0; index < runs.length; index++) {
			runs[index]!(context);
			if (context.interrupt) return;
		}
	};
}

/** Compiles author text, which writes itself as markup. */
function compileText(value: string, position: Liquid.Position): Run {
	return (context) => {
		if (context.tick(position)) context.markup(value);
	};
}

/** Compiles one node; a list's text and comments are compiled by {@link compileNodes}. */
function compileNode(node: Liquid.Node): Run {
	switch (node.type) {
		case "text":
			return compileText(node.value, node.position);
		case "comment":
			return () => {};
		case "liquid":
			return compileNodes(node.children, false, false);
		case "output":
			return compileOutput(node);
		case "if":
			return compileIf(node);
		case "case":
			return compileCase(node);
		case "for":
			return compileFor(node);
		case "tablerow":
			return compileTablerow(node);
		case "assign": {
			let read = compileFiltered(node.value, node.position);
			let { name, position } = node;
			return (context) => {
				if (!context.tick(position)) return;
				let value = read(context);
				if (context.interrupt !== HALT) context.assign(name, value);
			};
		}
		case "capture": {
			let body = compileBlock(node.children, right(node.trim), left(node.endTrim));
			let { name, position } = node;
			return (context) => {
				if (!context.tick(position)) return;
				let saved = context.hold();
				body(context);
				let segments = context.release(saved);
				if (context.interrupt !== HALT) context.assign(name, new Captured(segments));
			};
		}
		case "cycle":
			return compileCycle(node);
		case "increment":
		case "decrement": {
			let { name, position } = node;
			let step = node.type === "increment" ? 1 : -1;
			return (context) => {
				if (!context.tick(position)) return;
				let counters = (context.counters ??= Object.create(null) as Record<string, number>);
				let current = counters[name] ?? 0;
				if (step === 1) {
					counters[name] = current + 1;
					context.value(String(current), current);
				} else {
					counters[name] = current - 1;
					context.value(String(current - 1), current - 1);
				}
			};
		}
		case "break":
			return (context) => {
				context.interrupt = BREAK;
			};
		case "continue":
			return (context) => {
				context.interrupt = CONTINUE;
			};
		case "render":
			return compileRender(node);
		case "include":
			return compileInclude(node);
		case "tag":
			return compileTag(node);
	}
}

/** Compiles `{{ }}`. A bare literal string is author text, so it prints as markup. */
function compileOutput(node: Liquid.Output): Run {
	let { position } = node;
	let { expression, filters } = node.value;
	if (
		filters.length === 0 &&
		expression.type === "literal" &&
		typeof expression.value === "string"
	) {
		let text = expression.value;
		return (context) => {
			if (context.tick(position)) context.markup(text);
		};
	}
	let read = compileFiltered(node.value, position);
	return (context) => {
		if (!context.tick(position)) return;
		let value = read(context);
		if (context.interrupt !== HALT) context.print(value);
	};
}

/** Compiles a value with its filters. The first filter reads the value unwrapped. */
function compileFiltered(filtered: Liquid.Filtered, position: Liquid.Position): Read {
	let read = compileExpression(filtered.expression, position);
	if (filtered.filters.length === 0) return read;
	let calls = filtered.filters.map((call) => compileFilter(call, position));
	return (context) => {
		let value = read(context);
		for (let index = 0; index < calls.length; index++) {
			value = calls[index]!(context, value);
			if (context.interrupt === HALT) return undefined;
		}
		return value;
	};
}

/** The options a filter called without keywords receives. */
const NO_KEYWORDS = Object.freeze({}) as Record<string, unknown>;

/** Compiles one filter call into a function from input to output. */
function compileFilter(
	call: Liquid.FilterCall,
	position: Liquid.Position,
): (context: Context, input: unknown) => unknown {
	let { name } = call;
	let args = call.args.map((arg) => compileExpression(arg, position));
	let keywords = call.keywords
		? Object.entries(call.keywords).map(
				([key, value]) => [key, compileExpression(value, position)] as const,
			)
		: [];
	return (context, input) => {
		let filter = context.filters[name];
		if (!filter) {
			if (context.options.strictFilters) context.fail("undefined-filter", { name }, position, true);
			return input;
		}
		let values: unknown[] = [];
		for (let index = 0; index < args.length; index++) values.push(plain(args[index]!(context)));
		let options = NO_KEYWORDS;
		if (keywords.length) {
			options = {};
			for (let [key, read] of keywords) options[key] = plain(read(context));
		}
		try {
			return filter(plain(input), values, options);
		} catch (error) {
			let reason = error instanceof Error ? error.message : String(error);
			context.fail("filter-failed", { name, reason }, position, false, error);
			return undefined;
		}
	};
}

/** Compiles a value written in the template. */
function compileExpression(expression: Liquid.Expression, position: Liquid.Position): Read {
	switch (expression.type) {
		case "literal": {
			let value = expression.value;
			return () => value;
		}
		case "empty":
		case "blank":
			return () => "";
		case "range": {
			let start = compileExpression(expression.start, position);
			let end = compileExpression(expression.end, position);
			return (context) => new LiquidRange(toInteger(start(context)), toInteger(end(context)));
		}
		case "variable":
			return compileVariable(expression, position);
	}
}

/**
 * Compiles a lookup path. A root no scope defines is an error under `strictVariables`,
 * except `self`, which then reads the scope itself. A bracketed key reads only a key, so
 * `list["first"]` is nil where `list.first` is the first item.
 */
function compileVariable(variable: Liquid.Variable, position: Liquid.Position): Read {
	let { path } = variable;
	let root = path[0]!;
	let readRoot =
		typeof root === "string" ? null : compileExpression(root as Liquid.Expression, position);
	let keys: Array<string | number | Read> = [];
	for (let index = 1; index < path.length; index++) {
		let key = path[index]!;
		keys.push(typeof key === "object" ? compileExpression(key, position) : key);
	}
	return (context) => {
		let value = readRoot
			? context.resolve(toText(readRoot(context)))
			: context.resolve(root as string);
		if (value === MISSING) {
			if (root !== "self") return missingVariable(context, variable, position);
			value = context.self();
		}
		for (let index = 0; index < keys.length; index++) {
			let key = keys[index]!;
			value =
				typeof key === "function" ? lookup(value, plain(key(context)), false) : lookup(value, key);
			if (value === undefined) return missingVariable(context, variable, position);
		}
		return value;
	};
}

/** Reads a variable that resolved to nothing: nil, or a halt under `strictVariables`. */
function missingVariable(
	context: Context,
	variable: Liquid.Variable,
	position: Liquid.Position,
): undefined {
	if (!context.options.strictVariables) return undefined;
	let name = variable.path.map((part) => (typeof part === "object" ? "[…]" : part)).join(".");
	context.fail("undefined-variable", { name }, position, true);
	return undefined;
}

/** Compiles a condition into a test. */
function compileCondition(condition: Liquid.Condition, position: Liquid.Position): Test {
	switch (condition.type) {
		case "and": {
			let left = compileCondition(condition.left, position);
			let right = compileCondition(condition.right, position);
			return (context) => left(context) && right(context);
		}
		case "or": {
			let left = compileCondition(condition.left, position);
			let right = compileCondition(condition.right, position);
			return (context) => left(context) || right(context);
		}
		case "not": {
			let inner = compileCondition(condition.condition, position);
			return (context) => !inner(context);
		}
		case "comparison":
			return compileComparison(condition, position);
		default: {
			let read = compileExpression(condition, position);
			return (context) => isTruthy(read(context));
		}
	}
}

/** Compiles one comparison, reading `empty` and `blank` on either side as checks. */
function compileComparison(comparison: Liquid.Comparison, position: Liquid.Position): Test {
	let { operator } = comparison;
	let special = specialSide(comparison);
	if (special && isSpecial(special.other)) {
		return operator === "!=" ? () => true : () => false;
	}
	if (special && (operator === "==" || operator === "!=")) {
		let read = compileExpression(special.other, position);
		let check = special.kind === "empty" ? isEmpty : isBlank;
		return operator === "=="
			? (context) => check(read(context))
			: (context) => !check(read(context));
	}
	let left = compileExpression(comparison.left, position);
	let right = compileExpression(comparison.right, position);
	switch (operator) {
		case "==":
			return (context) => equals(left(context), right(context));
		case "!=":
			return (context) => !equals(left(context), right(context));
		case "contains":
			return (context) => contains(left(context), right(context));
		default:
			return (context) => {
				let a = left(context);
				let b = right(context);
				if (!incomparable(a, b)) return compare(a, b, operator);
				let names = { left: typeName(a), right: typeName(b) };
				context.fail("incomparable", names, position, false);
				return false;
			};
	}
}

/** The name Liquid gives a value's type in an error: Integer, Float or String. */
function typeName(value: unknown): string {
	let target = plain(value);
	if (typeof target === "number") return Number.isInteger(target) ? "Integer" : "Float";
	return "String";
}

/** Whether an expression is `empty` or `blank`, which equal no literal of their kind. */
function isSpecial(expression: Liquid.Expression): boolean {
	return expression.type === "empty" || expression.type === "blank";
}

/** The side of a comparison that is `empty` or `blank`, with the other side. */
function specialSide(
	comparison: Liquid.Comparison,
): { kind: "empty" | "blank"; other: Liquid.Expression } | null {
	let { left, right } = comparison;
	if (right.type === "empty" || right.type === "blank") return { kind: right.type, other: left };
	if (left.type === "empty" || left.type === "blank") return { kind: left.type, other: right };
	return null;
}

/** Compiles `if` and `unless`. */
function compileIf(node: Liquid.If): Run {
	let { position } = node;
	let after = node.else ? node.elseTrim : node.endTrim;
	let branches = node.branches.map((branch, index) => ({
		test: compileCondition(branch.condition, position),
		body: compileBlock(
			branch.children,
			right(index === 0 ? node.trim : branch.trim),
			left(index + 1 < node.branches.length ? node.branches[index + 1]!.trim : after),
		),
	}));
	let otherwise = node.else
		? compileBlock(node.else, right(node.elseTrim), left(node.endTrim))
		: null;
	return (context) => {
		if (!context.tick(position)) return;
		for (let index = 0; index < branches.length; index++) {
			let branch = branches[index]!;
			if (branch.test(context)) {
				branch.body(context);
				return;
			}
		}
		otherwise?.(context);
	};
}

/**
 * Compiles `case`. A `when` renders once for each of its values that matches, and an
 * `else` renders when no `when` before it matched.
 */
function compileCase(node: Liquid.Case): Run {
	let { position } = node;
	let subject = compileExpression(node.subject, position);
	let after = node.else ? node.elseTrim : node.endTrim;
	let whens = node.whens.map((when, index) => ({
		otherwise: when.else === true,
		matches: when.values.map((value) => compileMatch(value, position)),
		body: compileBlock(
			when.children,
			right(when.trim),
			left(index + 1 < node.whens.length ? node.whens[index + 1]!.trim : after),
		),
	}));
	let otherwise = node.else
		? compileBlock(node.else, right(node.elseTrim), left(node.endTrim))
		: null;
	return (context) => {
		if (!context.tick(position)) return;
		let value = subject(context);
		let matched = false;
		for (let when of whens) {
			if (when.otherwise) {
				if (!matched) when.body(context);
				if (context.interrupt) return;
				continue;
			}
			for (let match of when.matches) {
				if (!match(context, value)) continue;
				matched = true;
				when.body(context);
				if (context.interrupt) return;
			}
		}
		if (!matched) otherwise?.(context);
	};
}

/** Compiles one `when` value into a test of the `case` subject. */
function compileMatch(
	value: Liquid.Expression,
	position: Liquid.Position,
): (context: Context, subject: unknown) => boolean {
	if (value.type === "empty") return (_, subject) => isEmpty(subject);
	if (value.type === "blank") return (_, subject) => isBlank(subject);
	let read = compileExpression(value, position);
	return (context, subject) => equals(subject, read(context));
}

/** A loop's slice of its collection: an array, or a range's bounds read lazily. */
interface Slice {
	length: number;
	at(index: number): unknown;
}

/**
 * Cuts a collection to `offset` and `limit`, then reverses it when asked, which is the
 * order Liquid applies them in. The limit counts from the offset even when the offset is
 * negative, so `offset: -2, limit: 4` keeps the first two members. A range stays a pair
 * of bounds.
 */
function slice(
	collection: unknown[] | LiquidRange,
	from: number,
	limit: number | null,
	reversed: boolean,
): Slice {
	let begin = Math.max(0, from);
	let to = limit === null ? Number.POSITIVE_INFINITY : Math.max(begin, from + limit);
	if (collection instanceof LiquidRange) {
		let start = collection.start + begin;
		let end = Math.min(collection.end, collection.start + to - 1);
		let length = Math.max(0, end - start + 1);
		return reversed
			? { length, at: (index) => end - index }
			: { length, at: (index) => start + index };
	}
	let items = limit === null ? collection.slice(begin) : collection.slice(begin, to);
	if (reversed) items.reverse();
	return { length: items.length, at: (index) => items[index] };
}

/** Compiles `for`. */
function compileFor(node: Liquid.For): Run {
	let { position, variable, name, reversed } = node;
	let collection = compileExpression(node.collection, position);
	let limit = node.limit ? compileExpression(node.limit, position) : null;
	let offset =
		node.offset && node.offset !== "continue" ? compileExpression(node.offset, position) : null;
	let resumes = node.offset === "continue";
	let body = compileBlock(
		node.children,
		right(node.trim),
		left(node.else ? node.elseTrim : node.endTrim),
	);
	let otherwise = node.else
		? compileBlock(node.else, right(node.elseTrim), left(node.endTrim))
		: null;

	return (context) => {
		if (!context.tick(position)) return;
		let items = toCollection(collection(context));
		let from: number | null = 0;
		if (resumes) from = context.offsets?.get(name) ?? 0;
		else if (offset) from = toIntegerStrict(offset(context));
		let count = limit ? toIntegerStrict(limit(context)) : null;
		if (from === null || (limit && count === null)) {
			context.fail("invalid-integer", {}, position, false);
			return;
		}
		let members = slice(items, from, count, reversed);
		(context.offsets ??= new Map()).set(name, from + members.length);

		if (members.length === 0) {
			otherwise?.(context);
			return;
		}

		let loop = new ForLoop(name, members.length, context.loop);
		let scope: Record<string, unknown> = Object.create(null);
		scope.forloop = loop;
		context.scopes.push(scope);
		let outer = context.loop;
		context.loop = loop;
		for (let index = 0; index < members.length; index++) {
			if (!context.tick(position)) break;
			loop.index0 = index;
			scope[variable] = members.at(index);
			body(context);
			if (context.interrupt) {
				if (context.interrupt === HALT) break;
				let interrupt = context.interrupt;
				context.interrupt = NONE;
				if (interrupt === BREAK) break;
			}
		}
		context.loop = outer;
		context.scopes.pop();
	};
}

/**
 * Cells per row: every cell in one row without `cols`, and with `cols: nil` a row that
 * never reports its last column, as Liquid's does.
 */
function rowWidth(cols: Read | null, context: Context, length: number): number {
	if (!cols) return length || 1;
	let value = plain(cols(context));
	if (value === null || value === undefined) return Number.POSITIVE_INFINITY;
	return toInteger(value) || length || 1;
}

/**
 * Compiles `tablerow`, writing the same `<tr>` and `<td>` markup Liquid writes. A string
 * is one cell whatever its `limit` and `offset`, and nil or any other scalar writes nothing.
 */
function compileTablerow(node: Liquid.Tablerow): Run {
	let { position, variable } = node;
	let collection = compileExpression(node.collection, position);
	let limit = node.limit ? compileExpression(node.limit, position) : null;
	let offset = node.offset ? compileExpression(node.offset, position) : null;
	let cols = node.cols ? compileExpression(node.cols, position) : null;
	let body = compileBlock(node.children, right(node.trim), left(node.endTrim));

	return (context) => {
		if (!context.tick(position)) return;
		let value = plain(collection(context));
		if (typeof value !== "string" && (typeof value !== "object" || value === null)) return;
		let from = offset ? toInteger(offset(context)) : 0;
		let count = limit ? toInteger(limit(context)) : null;
		let members =
			typeof value === "string"
				? slice(value ? [value] : [], 0, null, false)
				: slice(toCollection(value), from, count, false);
		let loop = new TablerowLoop(members.length, rowWidth(cols, context, members.length));
		let scope: Record<string, unknown> = Object.create(null);
		scope.tablerowloop = loop;
		context.scopes.push(scope);
		context.markup('<tr class="row1">\n');
		for (let index = 0; index < members.length; index++) {
			loop.index0 = index;
			scope[variable] = members.at(index);
			context.markup(`<td class="col${loop.col}">`);
			body(context);
			context.markup("</td>");
			if (context.interrupt) {
				if (context.interrupt === HALT) break;
				let interrupt = context.interrupt;
				context.interrupt = NONE;
				if (interrupt === BREAK) break;
			}
			if (loop.col_last && !loop.last) context.markup(`</tr>\n<tr class="row${loop.row + 1}">`);
		}
		context.markup("</tr>\n");
		context.scopes.pop();
	};
}

/** Counts unnamed cycles of non-literal values, each of which keeps its own position. */
const CYCLE_KEYS = { count: 0 };

/**
 * Compiles `cycle`. Literal strings are author text, so they print as markup. Unnamed
 * cycles of the same literal values share a position; one with a variable among its
 * values counts on its own.
 */
function compileCycle(node: Liquid.Cycle): Run {
	let { position } = node;
	let values = node.values.map((value) => compileExpression(value, position));
	let literal = node.values.map(
		(value) => value.type === "literal" && typeof value.value === "string",
	);
	let group = node.group ? compileExpression(node.group, position) : null;
	let key = node.values.every((value) => value.type === "literal")
		? JSON.stringify(node.values)
		: `#${++CYCLE_KEYS.count}`;
	return (context) => {
		if (!context.tick(position)) return;
		let name = group ? `group:${toText(group(context))}` : key;
		let cycles = (context.cycles ??= new Map());
		let index = cycles.get(name) ?? 0;
		cycles.set(name, (index + 1) % values.length);
		let value = values[index]!(context);
		if (literal[index]) context.markup(value as string);
		else context.print(value);
	};
}

/** Whether `render … for` iterates a value: an array, a range or a hash. */
function isIterable(value: unknown): boolean {
	let target = plain(value);
	return (
		Array.isArray(target) ||
		target instanceof LiquidRange ||
		(typeof target === "object" && target !== null && !(target instanceof SelfDrop))
	);
}

/**
 * Compiles `render`: the partial runs isolated, seeing its arguments and globals only,
 * with its own counters and cycles. A bound value other than nil wins over a same-named
 * argument; `for` renders per member of an array, range or hash, else once with it.
 */
function compileRender(node: Liquid.Render): Run {
	let { position, name } = node;
	let keys = Object.keys(node.arguments);
	let reads = keys.map((key) => compileExpression(node.arguments[key]!, position));
	let binding = node.binding ? compileExpression(node.binding.value, position) : null;
	let variableName = node.binding?.alias ?? name.split("/").at(-1)!;
	let loops = node.binding?.kind === "for";

	return (context) => {
		if (!context.tick(position)) return;
		let template = context.options.partials?.[name];
		if (!template) return context.fail("missing-partial", { name }, position, false);
		if (++context.depth > context.limits.depth) {
			context.halt(new LiquidLimitError("depth", position));
			return;
		}
		let resolved: unknown[] = [];
		for (let index = 0; index < reads.length; index++) resolved.push(reads[index]!(context));
		let bound = binding ? binding(context) : undefined;
		let { scopes, counters, loop, variables, cycles, inRender } = context;
		context.counters = null;
		context.loop = null;
		context.variables = NO_VARIABLES;
		context.cycles = null;
		context.inRender = true;
		let run = compiled(template);
		let renderOnce = (item: unknown, forloop: ForLoop | null) => {
			let scope: Record<string, unknown> = Object.create(null);
			for (let index = 0; index < keys.length; index++) scope[keys[index]!] = resolved[index];
			if (item !== null && item !== undefined) scope[variableName] = item;
			if (forloop) scope.forloop = forloop;
			context.scopes = [scope];
			run(context);
		};
		if (loops && isIterable(bound)) {
			let members = slice(toCollection(bound), 0, null, false);
			let forloop = new ForLoop(variableName, members.length, null);
			for (let index = 0; index < members.length; index++) {
				forloop.index0 = index;
				renderOnce(members.at(index), forloop);
				if (context.interrupt === HALT) break;
				context.interrupt = NONE;
			}
		} else {
			renderOnce(bound, null);
		}
		context.scopes = scopes;
		context.counters = counters;
		context.loop = loop;
		context.variables = variables;
		context.cycles = cycles;
		context.inRender = inRender;
		context.depth--;
		if (context.interrupt !== HALT) context.interrupt = NONE;
	};
}

/**
 * Compiles `include`: the partial shares the caller's scope, in a scope of its own on
 * top where each argument is assigned in order, so a later one reads an earlier one.
 * `for` renders once per member of an array and once with the value otherwise, and a
 * `break` or `continue` inside the partial reaches the caller's loop.
 */
function compileInclude(node: Liquid.Include): Run {
	let { position } = node;
	let name = compileExpression(node.name, position);
	let args = Object.entries(node.arguments).map(
		([key, value]) => [key, compileExpression(value, position)] as const,
	);
	let binding = node.binding ? compileExpression(node.binding.value, position) : null;
	let loops = node.binding?.kind === "for";

	return (context) => {
		if (!context.tick(position)) return;
		if (context.inRender) {
			return context.fail("include-in-render", {}, position, false);
		}
		let partialName = toText(name(context));
		let template = context.options.partials?.[partialName];
		if (!template) return context.fail("missing-partial", { name: partialName }, position, false);
		if (++context.depth > context.limits.depth) {
			context.halt(new LiquidLimitError("depth", position));
			return;
		}
		let scope: Record<string, unknown> = Object.create(null);
		context.scopes.push(scope);
		for (let [key, read] of args) scope[key] = read(context);
		let variableName = node.binding?.alias ?? partialName.split("/").at(-1)!;
		let run = compiled(template);
		let bound = binding ? binding(context) : undefined;
		let items = plain(bound);
		if (loops && Array.isArray(items)) {
			for (let item of items) {
				scope[variableName] = item;
				run(context);
				if (context.interrupt) break;
			}
		} else {
			if (binding) scope[variableName] = bound;
			run(context);
		}
		context.scopes.pop();
		context.depth--;
	};
}

/**
 * Liquid's `ifchanged`: renders its body and writes it only when the text differs from
 * what the previous `ifchanged` wrote, so a loop prints each run of equal values once.
 */
function ifchanged(context: Context, body: Run): void {
	let saved = context.hold();
	body(context);
	let captured = new Captured(context.release(saved));
	if (captured.text === context.changed) return;
	context.changed = captured.text;
	context.print(captured);
}

/**
 * Compiles a custom tag, which runs through the handler of its name. `ifchanged` is
 * built in, unless a handler of that name replaces it.
 */
function compileTag(node: Liquid.Tag): Run {
	let { position, name } = node;
	let body = node.children
		? compileNodes(node.children, right(node.trim), left(node.endTrim))
		: null;
	return (context) => {
		if (!context.tick(position)) return;
		let handler = context.options.tags?.[name];
		if (!handler && name === "ifchanged" && body) return ifchanged(context, body);
		if (!handler) return context.fail("unknown-tag", { name }, position, false);
		let tagContext: Liquid.TagContext = {
			evaluate(markup) {
				let parser = new ExpressionParser(markup);
				let filtered = parser.filtered();
				if (!filtered || !parser.end()) {
					let problem = parser.error ?? { code: "expected-value", details: { markup } };
					let cause = new LiquidParseError(problem.code, problem.details, position);
					let details = { tag: name, markup, reason: parseMessage(problem.code, problem.details) };
					context.fail("invalid-tag-markup", details, position, false, cause);
					return undefined;
				}
				return compileFiltered(filtered, position)(context);
			},
			renderChildren(variables) {
				if (!body) return;
				if (!variables) return body(context);
				context.scopes.push(Object.assign(Object.create(null), variables));
				body(context);
				context.scopes.pop();
			},
			render(partial, variables = {}) {
				renderIsolated(context, partial, variables, position);
			},
			write(value) {
				context.print(value);
			},
			get(variable) {
				let value = context.resolve(variable);
				return value === MISSING ? undefined : value;
			},
		};
		try {
			handler(node, tagContext);
		} catch (error) {
			let reason = error instanceof Error ? error.message : String(error);
			context.fail("tag-failed", { name, reason }, position, false, error);
		}
	};
}

/**
 * Runs a partial for a custom tag with `render`'s isolation: its own scope holding
 * `variables`, fresh counters, and the globals, restoring the caller's state after.
 */
function renderIsolated(
	context: Context,
	name: string,
	variables: Record<string, unknown>,
	position: Liquid.Position,
): void {
	let template = context.options.partials?.[name];
	if (!template) return context.fail("missing-partial", { name }, position, false);
	if (++context.depth > context.limits.depth) {
		context.halt(new LiquidLimitError("depth", position));
		return;
	}
	let { scopes, counters, loop } = context;
	let outer = context.variables;
	context.scopes = [Object.assign(Object.create(null), variables)];
	context.counters = null;
	context.loop = null;
	context.variables = NO_VARIABLES;
	compiled(template)(context);
	context.variables = outer;
	context.scopes = scopes;
	context.counters = counters;
	context.loop = loop;
	context.depth--;
	if (context.interrupt !== HALT) context.interrupt = NONE;
}
