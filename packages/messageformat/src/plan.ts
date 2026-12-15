/**
 * Compiled formatting plans: a message built only from text, markup, `.input` declarations
 * and default functions with literal options settles every option, formatter and variant key
 * once, so formatting reads the values and joins strings, with no per-call resolution.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Expression, MessageData, Pattern } from "./data-model.js";
import type { FunctionContext, NumberSelector } from "./functions.js";
import type { Direction } from "./values.js";

import { localeDirection } from "./direction.js";
import { exactKey, isCategoryKey, isNumberKey, numberSelector, numericSetup } from "./functions.js";
import { nfc } from "./nfc.js";

/** What a plan needs to know about the formatter that compiles it. */
export interface PlanOptions {
	locales: string[];
	dir: Direction;
	bidiIsolation: "compatibility" | "none";
	/** Names of the custom functions, which take precedence over the default ones. */
	functions: string[];
}

/**
 * A compiled message. `format` returns `undefined` when a value has a shape the plan leaves
 * to the full resolver (missing, a numeric string, a bigint…), before any error could arise,
 * so the caller formats that call the general way with an identical result.
 */
export interface Plan {
	format(values: Record<string, unknown>): string | undefined;
}

/** A variable an `.input` declaration annotates with a default function. */
interface Slot {
	name: string;
	/** `true` for `:string`, which formats a string as itself. */
	text: boolean;
	integer: boolean;
	/** The number formatter; `undefined` for `:string`. */
	formatter: Intl.NumberFormat | undefined;
	/** `:number` and `:integer` selection; `undefined` for `:string`. */
	selector: NumberSelector | undefined;
}

/** A placeholder: an `.input` slot, an unannotated external variable or an annotated one. */
interface Placeholder {
	name: string;
	/** Index into the slots, or -1 for an external variable read on each call. */
	slot: number;
	/** For an annotated external variable: `string`, `number` or `integer`; else `undefined`. */
	fn: "string" | "number" | "integer" | undefined;
	/** The annotated function's formatter, for `number` and `integer`. */
	formatter: Intl.NumberFormat | undefined;
}

/** One selector: the slot it reads and the keys its variants name, by kind. */
interface Selector {
	slot: number;
	/** Every key, for a `:string` selector, whose value matches a key equal to its NFC form. */
	keys: Set<string>;
	numberKeys: Set<string>;
	categoryKeys: Set<string>;
}

/** A variant: one key per selector (`undefined` for `*`) and its compiled pattern. */
interface Variant {
	keys: Array<string | undefined>;
	pattern: Element[];
}

/** A compiled pattern element: literal text or a placeholder. */
type Element = string | Placeholder;

/** The functions a plan handles itself. */
const DEFAULT_NAMES = ["string", "number", "integer"];

/** The Unicode isolate controls. */
const LRI = "\u2066";
const RLI = "\u2067";
const FSI = "\u2068";
const PDI = "\u2069";

/** The resolved slots of a message without any, shared since nothing writes to it. */
const NO_VALUES: Array<string | number> = [];

/** Thrown inside compilation for a message the plan does not cover; never escapes {@link compile}. */
const UNSUPPORTED = Symbol("unsupported");

/**
 * Compiles a message, or returns `undefined` when it uses anything a plan does not cover:
 * `.local`, literal operands, custom functions, `u:` options, variable options, or any
 * option a default function would report as invalid.
 */
export function compile(message: MessageData, options: PlanOptions): Plan | undefined {
	if (options.functions.some((name) => DEFAULT_NAMES.includes(name))) return undefined;
	try {
		return new Compiler(options).plan(message);
	} catch (error) {
		if (error === UNSUPPORTED) return undefined;
		throw error;
	}
}

/** Builds a plan from one message's declarations, selectors and patterns. */
class Compiler {
	readonly #options: PlanOptions;
	readonly #slots: Slot[] = [];

	/** @param options The formatter's settled locales, direction and isolation. */
	constructor(options: PlanOptions) {
		this.#options = options;
	}

	/** Compiles the declarations, then either the pattern or the selectors and variants. */
	plan(message: MessageData): Plan {
		for (let declaration of message.declarations) {
			if (declaration.type !== "input") throw UNSUPPORTED;
			if (declaration.value.function) {
				this.#slots.push(this.#slot(declaration.name, declaration.value));
			}
		}
		let numberAffixes = this.#numberAffixes();
		let stringAffixes = this.#options.bidiIsolation === "none" ? ["", ""] : [FSI, PDI];
		let slots = this.#slots;
		let runtime = new Runtime(slots, numberAffixes, stringAffixes, this.#options.locales);
		if (message.type === "message") {
			let pattern = this.#pattern(message.pattern);
			if (slots.length === 0 && pattern.every((element) => typeof element === "string")) {
				let constant = pattern.join("");
				return { format: () => constant };
			}
			return { format: (values) => runtime.pattern(pattern, values) };
		}
		let selectors = message.selectors.map((selector) => {
			let slot = slots.findIndex((candidate) => candidate.name === selector.name);
			if (slot < 0) throw UNSUPPORTED;
			return {
				slot,
				keys: new Set<string>(),
				numberKeys: new Set<string>(),
				categoryKeys: new Set<string>(),
			};
		});
		let variants: Variant[] = message.variants.map((variant) => ({
			keys: variant.keys.map((key, index) => {
				if (key.type === "*") return undefined;
				let value = nfc(key.value);
				let selector = selectors[index];
				selector?.keys.add(value);
				if (selector && isNumberKey(value)) selector.numberKeys.add(value);
				if (selector && isCategoryKey(value)) selector.categoryKeys.add(value);
				return value;
			}),
			pattern: this.#pattern(variant.value),
		}));
		let [only] = selectors;
		if (only && selectors.length === 1) {
			let byKey = new Map<string, Element[]>();
			let fallback: Element[] = [];
			for (let variant of variants) {
				let [key] = variant.keys;
				if (key === undefined) fallback = variant.pattern;
				else if (!byKey.has(key)) byKey.set(key, variant.pattern);
			}
			return { format: (values) => runtime.selectOne(only, byKey, fallback, values) };
		}
		return { format: (values) => runtime.select(selectors, variants, values) };
	}

	/** An annotated `.input` declaration as a slot, settling its options now. */
	#slot(name: string, expression: Expression): Slot {
		let fn = this.#function(expression);
		if (!fn.setup) {
			return { name, text: true, integer: false, formatter: undefined, selector: undefined };
		}
		let { mode, options, formatter } = fn.setup;
		if (mode === undefined) throw UNSUPPORTED;
		let selector = numberSelector(mode, options, this.#options.locales);
		return { name, text: false, integer: fn.name === "integer", formatter, selector };
	}

	/**
	 * Settles a default function's literal options as the function would on every call,
	 * refusing the expression when any option is reported or the formatter cannot be built.
	 * `:string` reads no options, so its setup is `undefined`.
	 */
	#function(expression: Expression) {
		let fn = expression.function;
		if (fn?.name !== "string" && fn?.name !== "number" && fn?.name !== "integer") throw UNSUPPORTED;
		let literals: Record<string, unknown> = {};
		for (let [name, value] of Object.entries(fn.options ?? {})) {
			if (value.type !== "literal" || name.startsWith("u:")) throw UNSUPPORTED;
			literals[name] = value.value;
		}
		let context: FunctionContext = {
			locales: this.#options.locales,
			dir: this.#options.dir,
			source: "",
			literalOptionKeys: new Set(Object.keys(literals)),
			onError: () => {
				throw UNSUPPORTED;
			},
		};
		let setup =
			fn.name === "string" ? undefined : numericSetup(context, {}, literals, fn.name === "integer");
		return { name: fn.name as NonNullable<Placeholder["fn"]>, setup };
	}

	/** Compiles a pattern; markup formats as nothing and drops out. */
	#pattern(pattern: Pattern): Element[] {
		let elements: Element[] = [];
		for (let element of pattern) {
			if (typeof element === "string") pushText(elements, element);
			else if (element.type === "markup") {
				for (let [name, value] of Object.entries(element.options ?? {})) {
					if (value.type !== "literal" || name === "u:dir") throw UNSUPPORTED;
				}
			} else elements.push(this.#placeholder(element));
		}
		return elements;
	}

	/** A placeholder whose operand is a variable. */
	#placeholder(expression: Expression): Placeholder {
		let arg = expression.arg;
		if (arg?.type !== "variable") throw UNSUPPORTED;
		let name = arg.name;
		let slot = this.#slots.findIndex((candidate) => candidate.name === name);
		if (!expression.function) return { name, slot, fn: undefined, formatter: undefined };
		if (slot >= 0) throw UNSUPPORTED;
		let fn = this.#function(expression);
		return { name, slot: -1, fn: fn.name, formatter: fn.setup?.formatter };
	}

	/** The isolate controls around a number, whose direction is its locale's. */
	#numberAffixes(): [string, string] {
		let { bidiIsolation, dir, locales } = this.#options;
		let numberDir = localeDirection(locales[0] ?? "und");
		if (bidiIsolation === "none" || numberDir === dir) return ["", ""];
		return [numberDir === "ltr" ? LRI : RLI, PDI];
	}
}

/** Appends text, joining it to text already at the end. */
function pushText(elements: Element[], text: string) {
	let last = elements.length - 1;
	let previous = elements[last];
	if (typeof previous === "string") elements[last] = previous + text;
	else elements.push(text);
}

/**
 * Formats compiled patterns against one call's values. The selector scratch arrays are reused
 * across calls: they are filled after every value is read and consumed before any other, so
 * a getter that formats with the same instance leaves them as the outer call needs them.
 */
class Runtime {
	readonly #slots: Slot[];
	/** Each selector's best and second-best matching key in the current call. */
	readonly #first: Array<string | undefined> = [];
	readonly #second: Array<string | undefined> = [];
	readonly #numberStart: string;
	readonly #numberEnd: string;
	readonly #stringStart: string;
	readonly #stringEnd: string;
	readonly #number: Intl.NumberFormat;

	/**
	 * @param slots The message's annotated `.input` declarations.
	 * @param numberAffixes Isolate controls around a number.
	 * @param stringAffixes Isolate controls around a string.
	 * @param locales The formatter's locales, for unannotated numbers.
	 */
	constructor(slots: Slot[], numberAffixes: string[], stringAffixes: string[], locales: string[]) {
		this.#slots = slots;
		this.#numberStart = numberAffixes[0] ?? "";
		this.#numberEnd = numberAffixes[1] ?? "";
		this.#stringStart = stringAffixes[0] ?? "";
		this.#stringEnd = stringAffixes[1] ?? "";
		this.#number = numericSetup(
			{
				locales,
				dir: "ltr",
				source: "",
				literalOptionKeys: new Set(),
				onError: () => {},
			},
			{},
			{},
			false,
		).formatter;
	}

	/** Formats a pattern message, or `undefined` when a value needs the full resolver. */
	pattern(pattern: Element[], values: Record<string, unknown>): string | undefined {
		let resolved = this.#resolve(values);
		if (resolved === undefined) return undefined;
		return this.#join(pattern, values, resolved);
	}

	/**
	 * Formats a message with one selector: the variant keyed by the best match, then by the
	 * second best, then the catch-all, which is the variant the general ranking picks.
	 */
	selectOne(
		selector: Selector,
		byKey: Map<string, Element[]>,
		fallback: Element[],
		values: Record<string, unknown>,
	): string | undefined {
		let resolved = this.#resolve(values);
		if (resolved === undefined) return undefined;
		this.#match(selector, resolved, 0);
		let first = this.#first[0];
		let second = this.#second[0];
		let pattern =
			(first === undefined ? undefined : byKey.get(first)) ??
			(second === undefined ? undefined : byKey.get(second)) ??
			fallback;
		return this.#join(pattern, values, resolved);
	}

	/** Picks the variant whose keys rank best, comparing the first selector first. */
	select(
		selectors: Selector[],
		variants: Variant[],
		values: Record<string, unknown>,
	): string | undefined {
		let resolved = this.#resolve(values);
		if (resolved === undefined) return undefined;
		let count = selectors.length;
		for (let index = 0; index < count; index++) {
			this.#match(selectors[index] as Selector, resolved, index);
		}
		let first = this.#first;
		let second = this.#second;
		let best: Element[] = [];
		let bestScore = Number.POSITIVE_INFINITY;
		for (let variant of variants) {
			let score = 0;
			let keys = variant.keys;
			let index = 0;
			for (; index < count; index++) {
				let key = keys[index];
				let rank: number;
				if (key === undefined) rank = 2;
				else if (key === first[index]) rank = 0;
				else if (key === second[index]) rank = 1;
				else break;
				score = score * 3 + rank;
			}
			if (index === count && score < bestScore) {
				bestScore = score;
				best = variant.pattern;
			}
		}
		return this.#join(best, values, resolved);
	}

	/**
	 * Stores the selector's best matching key (an exact number, else its category, or the
	 * string's NFC form) and, for a number matching both, its category as second best.
	 */
	#match(selector: Selector, resolved: Array<string | number>, index: number) {
		let slot = this.#slots[selector.slot] as Slot;
		let value = resolved[selector.slot] as string | number;
		if (slot.text) {
			let text = value as string;
			this.#first[index] = selector.keys.has(text) ? text : nfc(text);
			this.#second[index] = undefined;
			return;
		}
		let numberSelector = slot.selector as NumberSelector;
		let exact = selector.numberKeys.size > 0 ? exactKey(numberSelector, value as number) : "";
		let exactMatch = selector.numberKeys.has(exact) ? exact : undefined;
		let category =
			numberSelector.rules && selector.categoryKeys.size > 0
				? numberSelector.rules.select(value as number)
				: "";
		let categoryMatch = selector.categoryKeys.has(category) ? category : undefined;
		this.#first[index] = exactMatch ?? categoryMatch;
		this.#second[index] = exactMatch === undefined ? undefined : categoryMatch;
	}

	/** Reads every slot's value, or `undefined` when one is missing or of another shape. */
	#resolve(values: Record<string, unknown>): Array<string | number> | undefined {
		let slots = this.#slots;
		if (slots.length === 0) return NO_VALUES;
		let resolved: Array<string | number> = [];
		for (let slot of slots) {
			if (!Object.hasOwn(values, slot.name)) return undefined;
			let raw = values[slot.name];
			if (slot.text) {
				if (typeof raw !== "string") return undefined;
				resolved.push(raw);
			} else {
				if (typeof raw !== "number" || !Number.isFinite(raw)) return undefined;
				resolved.push(slot.integer ? Math.trunc(raw) : raw);
			}
		}
		return resolved;
	}

	/** Joins a pattern's text and formatted placeholders. */
	#join(
		pattern: Element[],
		values: Record<string, unknown>,
		resolved: Array<string | number>,
	): string | undefined {
		if (pattern.length === 1 && typeof pattern[0] === "string") return pattern[0];
		let output = "";
		for (let element of pattern) {
			if (typeof element === "string") {
				output += element;
				continue;
			}
			if (element.slot >= 0) {
				let slot = this.#slots[element.slot] as Slot;
				let value = resolved[element.slot] as string | number;
				if (slot.text) output += `${this.#stringStart}${value as string}${this.#stringEnd}`;
				else {
					let formatter = slot.formatter as Intl.NumberFormat;
					output += this.#numberStart + formatter.format(value as number) + this.#numberEnd;
				}
				continue;
			}
			if (!Object.hasOwn(values, element.name)) return undefined;
			let raw = values[element.name];
			let fn = element.fn;
			if (typeof raw === "string" && (fn === undefined || fn === "string")) {
				output += `${this.#stringStart}${raw}${this.#stringEnd}`;
			} else if (typeof raw === "number" && Number.isFinite(raw) && fn !== "string") {
				let formatter = element.formatter ?? this.#number;
				let value = fn === "integer" ? Math.trunc(raw) : raw;
				output += this.#numberStart + formatter.format(value) + this.#numberEnd;
			} else return undefined;
		}
		return output;
	}
}
