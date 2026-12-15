/**
 * Evaluates a parsed query against a JSON value per section 2. A query is first turned into a
 * plan of selectors and filter closures; selection then walks the document depth first, one
 * segment per level, which yields nodes in the order section 2 defines without building the
 * intermediate node lists.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type {
	Argument,
	Comparable,
	ComparisonOperator,
	FunctionCall,
	JSONValue,
	LogicalExpression,
	Query,
	Selector,
} from "./ast.js";

import { compileIRegexp } from "./i-regexp.js";
import { normalizedPath } from "./normalized-path.js";

/** The absence of a value, section 2.4.1's `Nothing`, distinct from JSON `null`. */
const NOTHING = Symbol("nothing");

/** A function's value result, or `Nothing`. */
type Value = JSONValue | typeof NOTHING;

/** A JSON object, as a filter or name selector reads it. */
type JSONObject = { [key: string]: JSONValue };

/** One selected value and where it sits in the document. */
export interface JsonPathNode {
	value: JSONValue;
	/** Member names and array indexes from the root, ready for a JSON Pointer. */
	location: (string | number)[];
	/** The normalized path, such as `$['store']['book'][0]`. */
	path: string;
}

/** A filter expression or test, compiled to a function of the current node and the document. */
type Test = (current: JSONValue, root: JSONValue) => boolean;

/** A comparison operand or function argument, compiled to the value it stands for. */
type Getter = (current: JSONValue, root: JSONValue) => Value;

/** A selector ready to run; `kind` picks the fields that apply. */
interface PlannedSelector {
	kind: number;
	name: string;
	index: number;
	start: number | null;
	end: number | null;
	step: number;
	test: Test;
}

/** Selector kinds, small integers so the selection switch compares numbers. */
const NAME = 0;
/** See `NAME`. */
const WILDCARD = 1;
/** See `NAME`. */
const INDEX = 2;
/** See `NAME`. */
const SLICE = 3;
/** See `NAME`. */
const FILTER = 4;

/** A segment ready to run. */
interface PlannedSegment {
	descendant: boolean;
	selectors: PlannedSelector[];
}

/** A query ready to run against any number of documents. */
export interface Plan {
	/** Whether `$` (`true`) or `@` (`false`) starts the query. */
	absolute: boolean;
	segments: PlannedSegment[];
}

/** A selection mode that collects the values it reaches. */
const VALUES = 0;
/** A selection mode that collects values with their locations and normalized paths. */
const NODES = 1;
/** A selection mode that counts nodes, keeps the first value, and stops at `limit`. */
const COUNT = 2;

/** The state of one selection: where it is in the document and what it has collected. */
interface Selection {
	mode: number;
	root: JSONValue;
	/** The member names and indexes from the root to the node being visited, in `Nodes` mode. */
	keys: (string | number)[];
	values: JSONValue[];
	nodes: JsonPathNode[];
	count: number;
	limit: number;
	first: JSONValue;
	/** Whether `limit` was reached, so every loop returns early. */
	done: boolean;
}

/** A selection in `mode` over the document `root`. */
function selection(mode: number, root: JSONValue, limit: number): Selection {
	return {
		mode,
		root,
		keys: [],
		values: [],
		nodes: [],
		count: 0,
		limit,
		first: null,
		done: false,
	};
}

/**
 * Turns a query's syntax tree into a plan: filters become closures over their operands, and
 * literal `match`/`search` patterns are compiled once.
 */
export function plan(query: Query): Plan {
	return {
		absolute: query.root === "$",
		segments: query.segments.map((segment) => ({
			descendant: segment.descendant,
			selectors: segment.selectors.map(planSelector),
		})),
	};
}

/** The values a plan selects from `document`. */
export function selectValues(planned: Plan, document: JSONValue): JSONValue[] {
	let state = selection(VALUES, document, Infinity);
	walk(state, planned.segments, 0, document);
	return state.values;
}

/** The nodes a plan selects from `document`, with their locations and normalized paths. */
export function selectNodes(planned: Plan, document: JSONValue): JsonPathNode[] {
	let state = selection(NODES, document, Infinity);
	walk(state, planned.segments, 0, document);
	return state.nodes;
}

/** A selector of the tree as the plan holds it, with unused fields at fixed defaults. */
function planSelector(selector: Selector): PlannedSelector {
	let planned: PlannedSelector = {
		kind: WILDCARD,
		name: "",
		index: 0,
		start: null,
		end: null,
		step: 1,
		test: alwaysFalse,
	};
	switch (selector.type) {
		case "name":
			planned.kind = NAME;
			planned.name = selector.name;
			break;
		case "wildcard":
			break;
		case "index":
			planned.kind = INDEX;
			planned.index = selector.index;
			break;
		case "slice":
			planned.kind = SLICE;
			planned.start = selector.start;
			planned.end = selector.end;
			planned.step = selector.step ?? 1;
			break;
		case "filter":
			planned.kind = FILTER;
			planned.test = planLogical(selector.expression);
	}
	return planned;
}

/** The test of a selector that is not a filter, never called. */
function alwaysFalse(): boolean {
	return false;
}

/** Applies segment `at` and every later one to `value`, or records `value` past the last. */
function walk(state: Selection, segments: PlannedSegment[], at: number, value: JSONValue): void {
	if (at === segments.length) {
		record(state, value);
		return;
	}
	let segment = segments[at] as PlannedSegment;
	if (segment.descendant) descend(state, segments, at, segment.selectors, value);
	else applySelectors(state, segments, at, segment.selectors, value);
}

/** Records one selected node as the selection's mode asks. */
function record(state: Selection, value: JSONValue): void {
	switch (state.mode) {
		case VALUES:
			state.values.push(value);
			return;
		case NODES:
			state.nodes.push({ value, location: state.keys.slice(), path: normalizedPath(state.keys) });
			return;
		case COUNT:
			if (state.count === 0) state.first = value;
			state.count++;
			if (state.count >= state.limit) state.done = true;
	}
}

/** Applies a descendant segment's selectors to `value` and then to every node below it, in order. */
function descend(
	state: Selection,
	segments: PlannedSegment[],
	at: number,
	selectors: PlannedSelector[],
	value: JSONValue,
): void {
	applySelectors(state, segments, at, selectors, value);
	if (typeof value !== "object" || value === null) return;
	let track = state.mode === NODES;
	if (Array.isArray(value)) {
		for (let index = 0; index < value.length; index++) {
			if (state.done) return;
			if (track) state.keys.push(index);
			descend(state, segments, at, selectors, value[index] as JSONValue);
			if (track) state.keys.pop();
		}
		return;
	}
	for (let key of Object.keys(value)) {
		if (state.done) return;
		if (track) state.keys.push(key);
		descend(state, segments, at, selectors, value[key] as JSONValue);
		if (track) state.keys.pop();
	}
}

/** Walks the rest of the query from the child `child` of the current node, under `key`. */
function visit(
	state: Selection,
	segments: PlannedSegment[],
	at: number,
	key: string | number,
	child: JSONValue,
): void {
	if (state.mode === NODES) {
		state.keys.push(key);
		walk(state, segments, at, child);
		state.keys.pop();
	} else {
		walk(state, segments, at, child);
	}
}

/** Applies one segment's selectors to `value`, walking the rest of the query from each child they pick. */
function applySelectors(
	state: Selection,
	segments: PlannedSegment[],
	at: number,
	selectors: PlannedSelector[],
	value: JSONValue,
): void {
	if (typeof value !== "object" || value === null) return;
	let next = at + 1;
	for (let selector of selectors) {
		if (state.done) return;
		switch (selector.kind) {
			case NAME:
				if (!Array.isArray(value) && Object.hasOwn(value, selector.name)) {
					visit(state, segments, next, selector.name, value[selector.name] as JSONValue);
				}
				break;
			case WILDCARD:
				eachChild(state, segments, next, value, null);
				break;
			case INDEX: {
				if (!Array.isArray(value)) break;
				let index = selector.index < 0 ? value.length + selector.index : selector.index;
				if (index >= 0 && index < value.length) {
					visit(state, segments, next, index, value[index] as JSONValue);
				}
				break;
			}
			case SLICE:
				if (Array.isArray(value)) slice(state, segments, next, selector, value);
				break;
			case FILTER:
				eachChild(state, segments, next, value, selector.test);
		}
	}
}

/** Walks the rest of the query from each child of `value` that `test` accepts, or from every child. */
function eachChild(
	state: Selection,
	segments: PlannedSegment[],
	at: number,
	value: JSONValue[] | JSONObject,
	test: Test | null,
): void {
	if (Array.isArray(value)) {
		for (let index = 0; index < value.length; index++) {
			if (state.done) return;
			let child = value[index] as JSONValue;
			if (test === null || test(child, state.root)) visit(state, segments, at, index, child);
		}
		return;
	}
	for (let key of Object.keys(value)) {
		if (state.done) return;
		let child = value[key] as JSONValue;
		if (test === null || test(child, state.root)) visit(state, segments, at, key, child);
	}
}

/** Section 2.3.4.2.2: walks the rest of the query from each element a slice selects, in order. */
function slice(
	state: Selection,
	segments: PlannedSegment[],
	at: number,
	selector: PlannedSelector,
	value: JSONValue[],
): void {
	let { step } = selector;
	if (step === 0) return;
	let length = value.length;
	if (step > 0) {
		let lower = clamp(normalize(selector.start ?? 0, length), 0, length);
		let upper = clamp(normalize(selector.end ?? length, length), 0, length);
		for (let index = lower; index < upper; index += step) {
			if (state.done) return;
			visit(state, segments, at, index, value[index] as JSONValue);
		}
		return;
	}
	let upper = clamp(normalize(selector.start ?? length - 1, length), -1, length - 1);
	let lower = clamp(normalize(selector.end ?? -length - 1, length), -1, length - 1);
	for (let index = upper; lower < index; index += step) {
		if (state.done) return;
		visit(state, segments, at, index, value[index] as JSONValue);
	}
}

/** A slice bound counted from the end when negative. */
function normalize(index: number, length: number): number {
	return index >= 0 ? index : length + index;
}

/** `value` held within `[low, high]`. */
function clamp(value: number, low: number, high: number): number {
	return Math.min(Math.max(value, low), high);
}

/** A logical expression as a test of the current node. */
function planLogical(expression: LogicalExpression): Test {
	switch (expression.type) {
		case "or":
			return planJoined(expression.operands.map(planLogical), true);
		case "and":
			return planJoined(expression.operands.map(planLogical), false);
		case "not": {
			let operand = planLogical(expression.operand);
			return (current, root) => !operand(current, root);
		}
		case "exists":
			return planExists(expression.query);
		case "comparison":
			return planComparison(expression.left, expression.operator, expression.right);
		case "call": {
			let call = planCall(expression);
			return (current, root) => call(current, root) === true;
		}
	}
}

/** Operands joined by `||` (`any`) or `&&`, evaluated left to right until one decides. */
function planJoined(operands: Test[], any: boolean): Test {
	if (operands.length === 2) {
		let [left, right] = operands as [Test, Test];
		if (any) return (current, root) => left(current, root) || right(current, root);
		return (current, root) => left(current, root) && right(current, root);
	}
	return (current, root) => {
		for (let operand of operands) if (operand(current, root) === any) return any;
		return !any;
	};
}

/** Whether a query selects at least one node. */
function planExists(query: Query): Test {
	let singular = singularPath(query);
	if (singular !== null) {
		let get = planSingular(query.root === "$", singular);
		return (current, root) => get(current, root) !== NOTHING;
	}
	let planned = plan(query);
	return (current, root) => countNodes(planned, current, root, 1).count > 0;
}

/** Runs a plan from `current` (or `root`) in `Count` mode, stopping after `limit` nodes. */
function countNodes(planned: Plan, current: JSONValue, root: JSONValue, limit: number): Selection {
	let state = selection(COUNT, root, limit);
	walk(state, planned.segments, 0, planned.absolute ? root : current);
	return state;
}

/** The name and index steps of a singular query, or `null` when the query is not singular. */
function singularPath(query: Query): (string | number)[] | null {
	let steps: (string | number)[] = [];
	for (let segment of query.segments) {
		let selector = segment.selectors[0];
		if (segment.descendant || segment.selectors.length !== 1 || selector === undefined) return null;
		if (selector.type === "name") steps.push(selector.name);
		else if (selector.type === "index") steps.push(selector.index);
		else return null;
	}
	return steps;
}

/** A singular query's value, read by following its steps, or `Nothing` when a step is missing. */
function planSingular(absolute: boolean, steps: (string | number)[]): Getter {
	if (steps.length === 1 && typeof steps[0] === "string") {
		let name = steps[0];
		return (current, root) => member(absolute ? root : current, name);
	}
	return (current, root) => {
		let value: Value = absolute ? root : current;
		for (let step of steps) {
			if (value === NOTHING) return NOTHING;
			value = typeof step === "string" ? member(value, step) : element(value, step);
		}
		return value;
	};
}

/** An object's own member `name`, or `Nothing`. */
function member(value: Value, name: string): Value {
	if (typeof value !== "object" || value === null || Array.isArray(value)) return NOTHING;
	return Object.hasOwn(value, name) ? (value[name] as JSONValue) : NOTHING;
}

/** An array's element at `index`, counted from the end when negative, or `Nothing`. */
function element(value: Value, index: number): Value {
	if (!Array.isArray(value)) return NOTHING;
	let at = index < 0 ? value.length + index : index;
	return at >= 0 && at < value.length ? (value[at] as JSONValue) : NOTHING;
}

/** A comparison, with the common shape of a value against a literal compiled to a direct check. */
function planComparison(
	leftOperand: Comparable,
	operator: ComparisonOperator,
	rightOperand: Comparable,
): Test {
	let left = planComparable(leftOperand);
	if (rightOperand.type === "literal") {
		let literal = rightOperand.value;
		if (operator === "==") return (current, root) => left(current, root) === literal;
		if (operator === "!=") return (current, root) => left(current, root) !== literal;
		if (typeof literal === "number") return planNumberOrder(left, operator, literal);
	}
	let right = planComparable(rightOperand);
	return (current, root) => compare(left(current, root), operator, right(current, root));
}

/** An ordering comparison of a value against a number literal; anything but a number is unordered. */
function planNumberOrder(left: Getter, operator: ComparisonOperator, literal: number): Test {
	switch (operator) {
		case "<":
			return (current, root) => {
				let value = left(current, root);
				return typeof value === "number" && value < literal;
			};
		case "<=":
			return (current, root) => {
				let value = left(current, root);
				return typeof value === "number" && value <= literal;
			};
		case ">":
			return (current, root) => {
				let value = left(current, root);
				return typeof value === "number" && value > literal;
			};
		default:
			return (current, root) => {
				let value = left(current, root);
				return typeof value === "number" && value >= literal;
			};
	}
}

/** The value one side of a comparison stands for; an empty singular query is `Nothing`. */
function planComparable(comparable: Comparable): Getter {
	switch (comparable.type) {
		case "literal": {
			let { value } = comparable;
			return () => value;
		}
		case "query":
			return planValueQuery(comparable.query);
		case "call":
			return planCall(comparable);
	}
}

/** A singular query's only value, or `Nothing`. */
function planValueQuery(query: Query): Getter {
	let singular = singularPath(query);
	if (singular !== null) return planSingular(query.root === "$", singular);
	let planned = plan(query);
	return (current, root) => {
		let counted = countNodes(planned, current, root, 2);
		return counted.count === 1 ? counted.first : NOTHING;
	};
}

/** A value-typed argument: a literal, a singular query's value, or a function's value. */
function planArgumentValue(argument: Argument): Getter {
	if (argument.type === "literal" || argument.type === "query" || argument.type === "call") {
		return planComparable(argument);
	}
	return () => NOTHING;
}

/** Runs a function extension; `match` and `search` answer `true` or `false` as their logical result. */
function planCall(expression: FunctionCall): Getter {
	let [first, second] = expression.args as [Argument, Argument | undefined];
	switch (expression.name) {
		case "length": {
			let argument = planArgumentValue(first);
			return (current, root) => lengthOf(argument(current, root));
		}
		case "count": {
			if (first.type !== "query") return () => 0;
			let planned = plan(first.query);
			return (current, root) => countNodes(planned, current, root, Infinity).count;
		}
		case "value":
			if (first.type !== "query") return () => NOTHING;
			return planValueQuery(first.query);
		case "match":
		case "search":
			return planRegexp(expression.name, first, second as Argument);
	}
}

/** `match()` or `search()`, with a literal pattern compiled once and any other looked up per call. */
function planRegexp(
	mode: "match" | "search",
	textArgument: Argument,
	patternArgument: Argument,
): Getter {
	let text = planArgumentValue(textArgument);
	if (patternArgument.type === "literal") {
		let pattern = patternArgument.value;
		let regexp = typeof pattern === "string" ? compileIRegexp(pattern, mode) : null;
		if (regexp === null) return () => false;
		return (current, root) => {
			let value = text(current, root);
			return typeof value === "string" && regexp.test(value);
		};
	}
	let patternValue = planArgumentValue(patternArgument);
	return (current, root) => {
		let value = text(current, root);
		let pattern = patternValue(current, root);
		if (typeof value !== "string" || typeof pattern !== "string") return false;
		return compileIRegexp(pattern, mode)?.test(value) ?? false;
	};
}

/** `length()`: code points of a string, elements of an array, members of an object, else `Nothing`. */
function lengthOf(value: Value): Value {
	if (typeof value === "string") return codePointLength(value);
	if (Array.isArray(value)) return value.length;
	if (typeof value === "object" && value !== null) return Object.keys(value).length;
	return NOTHING;
}

/** The number of code points in `text`, a surrogate pair counting once and a lone surrogate once. */
function codePointLength(text: string): number {
	let length = text.length;
	for (let index = 0; index < text.length - 1; index++) {
		let code = text.charCodeAt(index);
		if (code >= 0xd800 && code <= 0xdbff) {
			let next = text.charCodeAt(index + 1);
			if (next >= 0xdc00 && next <= 0xdfff) {
				length--;
				index++;
			}
		}
	}
	return length;
}

/** Section 2.3.5.2.2's comparison semantics, where `Nothing` equals only itself. */
function compare(left: Value, operator: ComparisonOperator, right: Value): boolean {
	switch (operator) {
		case "==":
			return isEqual(left, right);
		case "!=":
			return !isEqual(left, right);
		case "<":
			return isLess(left, right);
		case "<=":
			return isLess(left, right) || isEqual(left, right);
		case ">":
			return isLess(right, left);
		case ">=":
			return isLess(right, left) || isEqual(left, right);
	}
}

/** Deep equality over JSON values, member order ignored, `Nothing` equal only to `Nothing`. */
function isEqual(left: Value, right: Value): boolean {
	if (left === right) return true;
	if (left === NOTHING || right === NOTHING) return false;
	if (Array.isArray(left) || Array.isArray(right)) {
		if (!Array.isArray(left) || !Array.isArray(right) || left.length !== right.length) return false;
		return left.every((item, index) => isEqual(item, right[index] as JSONValue));
	}
	if (!isObject(left) || !isObject(right)) return false;
	let keys = Object.keys(left);
	if (keys.length !== Object.keys(right).length) return false;
	return keys.every(
		(key) => Object.hasOwn(right, key) && isEqual(left[key] as JSONValue, right[key] as JSONValue),
	);
}

/**
 * `<` between two numbers, or two strings by Unicode scalar value; every other pair is
 * unordered. UTF-16 order is code point order until both strings hold a unit at or above
 * U+D800 at the first difference, which the slow path settles by code point.
 */
function isLess(left: Value, right: Value): boolean {
	if (typeof left === "number" && typeof right === "number") return left < right;
	if (typeof left !== "string" || typeof right !== "string") return false;
	let shorter = Math.min(left.length, right.length);
	for (let index = 0; index < shorter; index++) {
		let a = left.charCodeAt(index);
		let b = right.charCodeAt(index);
		if (a === b) continue;
		if (a < 0xd800 || b < 0xd800) return a < b;
		return isLessByCodePoint(left, right);
	}
	return left.length < right.length;
}

/** `<` between two strings compared code point by code point. */
function isLessByCodePoint(left: string, right: string): boolean {
	let a = Array.from(left);
	let b = Array.from(right);
	for (let index = 0; index < Math.min(a.length, b.length); index++) {
		let difference = (a[index]?.codePointAt(0) ?? 0) - (b[index]?.codePointAt(0) ?? 0);
		if (difference !== 0) return difference < 0;
	}
	return a.length < b.length;
}

/** Whether a value is a JSON object. */
function isObject(value: Value): value is JSONObject {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}
