/**
 * The `intents` native module: a catalog of the App Intents Shortcuts, Siri and Spotlight
 * run, one handler per intent, and a runner that answers every run through middleware and
 * the intent's handler, so an intent's result is what its handler returns.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ContextEntries, ContextEntry, ContextValue } from "@remix-run/fetch-router";
import type { Result } from "@sdxc/result";

import { failure, isFailure, success, wrap } from "@sdxc/result";

import type { IntentParameterSpec, IntentParameterType, IntentSpec } from "../config.js";

import type { SFSymbol } from "./sf-symbols.data.js";

import { call } from "./call.js";
import { on } from "./events.js";

/** A parameter value as it arrives: dates as ISO 8601 strings, an empty optional one as `null`. */
export type IntentValue = string | number | boolean | null;

/** An intent run, as the `intent` event carries it to every listener. */
export interface IntentRequest {
	/** Names this run in the reply the runner sends. */
	id: string;
	/** The intent's key in the catalog. */
	intent: string;
	parameters: Record<string, IntentValue>;
	/** When the host stops waiting, in milliseconds since the epoch; Shortcuts then reports a failure. */
	deadline: number;
}

/** One intent of a catalog: its spec, with `symbol` limited to names macOS renders. */
export interface IntentDefinition extends Omit<IntentSpec, "symbol"> {
	/** The SF Symbol on the App Shortcut's tile. */
	symbol?: SFSymbol;
}

/** What a run ends with: the text Shortcuts passes on and Siri reads out, or why it failed. */
export type IntentOutcome = Result<string | undefined, Error>;

/** What a handler may return: text, nothing, or a `Result` whose failure fails the run. */
export type IntentReturn = string | undefined | void | Result<string | undefined | void, Error>;

/** The value a parameter of `Type` arrives as. */
type ParameterValue<Type extends IntentParameterType> = Type extends "number" | "integer"
	? number
	: Type extends "boolean"
		? boolean
		: string;

/** The parameters of an intent, typed from its spec; an optional one may be `null`. */
export type IntentParams<Definition> = Definition extends {
	parameters: infer Parameters extends Record<string, IntentParameterSpec>;
}
	? {
			[Key in keyof Parameters]:
				| ParameterValue<Parameters[Key]["type"]>
				| (Parameters[Key] extends { optional: true } ? null : never);
		}
	: Record<string, never>;

/** The value `get(key)` answers for `Key` after the middleware that published `Entries`. */
type EntryValue<Entries extends ContextEntries, Key> = Entries extends readonly [
	...infer Rest extends ContextEntries,
	infer Last extends ContextEntry,
]
	? [Key] extends [Last["key"]]
		? Last["value"]
		: EntryValue<Rest, Key>
	: Key extends { defaultValue: infer Value }
		? Value
		: ContextValue<Key> | undefined;

/**
 * What middleware and a handler receive for one run. `signal` aborts at the host's
 * deadline, and `get`/`set` carry values middleware publishes under `createContextKey` keys.
 */
export interface IntentContext<
	Params = Record<string, IntentValue>,
	Entries extends ContextEntries = [],
> {
	intent: string;
	params: Params;
	signal: AbortSignal;
	get: <Key extends object>(key: Key) => EntryValue<Entries, Key>;
	has: (key: object) => boolean;
	set: <Key extends object>(key: Key, value: ContextValue<Key>) => void;
}

/** Hidden type of what a middleware publishes, read by {@link createIntents}. */
declare const PUBLISHES: unique symbol;

/**
 * Runs around a handler: it may publish values with `context.set`, wrap `next()`, or end
 * the run early by returning its own outcome. `Publishes` names what it sets, as
 * `{ key, value }` or a list of them, so handlers read those values typed.
 */
export type IntentMiddleware<Publishes extends ContextEntry | ContextEntries = []> = ((
	context: IntentContext<Record<string, IntentValue>, ContextEntries>,
	next: () => Promise<IntentOutcome>,
) => Promise<IntentOutcome>) & { readonly [PUBLISHES]?: Publishes };

/** A middleware publishing anything. */
// oxlint-disable-next-line typescript/no-explicit-any -- the published entries vary per middleware
export type AnyIntentMiddleware = IntentMiddleware<any>;

/** The entries a middleware list publishes, in order. */
type Published<List extends readonly AnyIntentMiddleware[]> = List extends readonly [
	infer First,
	...infer Rest extends readonly AnyIntentMiddleware[],
]
	? First extends IntentMiddleware<infer Publishes>
		? [...(Publishes extends ContextEntry ? [Publishes] : Publishes), ...Published<Rest>]
		: Published<Rest>
	: [];

/**
 * The app's intent types, augmented once with the runner's context so every handler reads
 * what the runner's middleware publishes.
 *
 * @example declare module "@sdxc/desktop/macos/intents" { interface IntentTypes { context: IntentRunnerContext<typeof intentRunner> } }
 */
// oxlint-disable-next-line typescript/no-empty-interface -- filled by module augmentation
export interface IntentTypes {}

/** The entries the app's runner publishes, from {@link IntentTypes}. */
type AppEntries = IntentTypes extends { context: IntentContext<unknown, infer Entries> }
	? Entries
	: [];

/** A catalog `define()` answers: every intent named after its key. */
export type IntentCatalog<
	Specs extends Record<string, IntentDefinition> = Record<string, IntentDefinition>,
> = {
	[Name in keyof Specs & string]: Specs[Name] & { name: Name };
};

/** A handler bound to one intent, with the middleware it runs after the runner's. */
export interface Intent<Definition extends IntentDefinition = IntentDefinition> {
	definition: Definition;
	middleware: readonly AnyIntentMiddleware[];
	handler(context: IntentContext<IntentParams<Definition>, ContextEntries>): Promise<IntentReturn>;
}

/** A handler of `Definition` that also reads what `Middleware` publishes. */
type IntentHandler<Definition, Middleware extends readonly AnyIntentMiddleware[]> = (
	context: IntentContext<IntentParams<Definition>, [...AppEntries, ...Published<Middleware>]>,
) => IntentReturn | Promise<IntentReturn>;

/**
 * Names every intent after its key and keeps its literal types, so handlers read typed
 * parameters; the same object is the app config's `intents`, which builds the Shortcuts actions.
 *
 * @example export default intents.define({ addNote: { title: "Add Note", parameters: { text: { title: "Text", type: "string" } } } });
 */
export function define<const Specs extends Record<string, IntentDefinition>>(
	specs: Specs,
): IntentCatalog<Specs> {
	let catalog: Record<string, IntentDefinition & { name: string }> = {};
	for (let [name, spec] of Object.entries(specs)) catalog[name] = { ...spec, name };
	return catalog as IntentCatalog<Specs>;
}

/**
 * Binds `handler` to one intent of a catalog, with `middleware` that runs only for it.
 *
 * @example export default intents.createIntent(intentset.addNote, async ({ params, signal }) => { await save(params.text, { signal }); return "Added."; });
 * @example export default intents.createIntent(intentset.exportVault, { middleware: [unlocked()], handler: ({ get }) => exportAll(get(Vault)) });
 */
export function createIntent<
	Definition extends IntentDefinition,
	const Middleware extends readonly AnyIntentMiddleware[] = [],
>(
	definition: Definition,
	handler:
		| IntentHandler<Definition, Middleware>
		| { middleware?: Middleware; handler: IntentHandler<Definition, Middleware> },
): Intent<Definition> {
	let options = typeof handler === "function" ? { handler } : handler;
	let run = options.handler as (context: IntentContext<IntentParams<Definition>>) => IntentReturn;
	return {
		definition,
		middleware: options.middleware ?? [],
		handler: async (context) => run(context as IntentContext<IntentParams<Definition>>),
	};
}

/** Options for {@link createIntents}. */
export interface IntentsOptions<Middleware extends readonly AnyIntentMiddleware[]> {
	/** Runs, in order, before every intent's own middleware and handler. */
	middleware?: Middleware;
}

/** Options for {@link IntentRunner.listen} and {@link IntentRunner.invoke}. */
export interface IntentRunOptions {
	/** Stops listening and aborts the runs in flight, or aborts an invoked run, when it aborts. */
	signal?: AbortSignal;
}

/** Answers the runs of one catalog's intents. */
export interface IntentRunner<
	Catalog extends IntentCatalog,
	Entries extends ContextEntries,
	Mapped extends string = never,
> {
	/** Carries the runner's context type to {@link IntentRunnerContext}. */
	readonly [PUBLISHES]?: Entries;
	/** Answers runs of `definition` with `intent`; mapping an intent twice is a type error. */
	map<Name extends Exclude<keyof Catalog & string, Mapped>>(
		definition: Catalog[Name] & { name: Name },
		intent: Intent<Catalog[Name]>,
	): IntentRunner<Catalog, Entries, Mapped | Name>;
	/**
	 * Answers every `intent` event until `signal` aborts, which also aborts the runs in flight
	 * and sends them no reply. A run of an intent nothing is mapped to fails right away.
	 */
	listen(options?: IntentRunOptions): void;
	/** Runs `definition` with `params` the way a Shortcuts run would, for tests and the app itself. */
	invoke<Name extends keyof Catalog & string>(
		definition: Catalog[Name] & { name: Name },
		params: IntentParams<Catalog[Name]>,
		options?: IntentRunOptions,
	): Promise<IntentOutcome>;
}

/** The context a runner's handlers receive, for {@link IntentTypes}. */
export type IntentRunnerContext<Runner> =
	// oxlint-disable-next-line typescript/no-explicit-any -- any catalog and mapped set
	Runner extends IntentRunner<any, infer Entries, any>
		? IntentContext<Record<string, IntentValue>, Entries>
		: never;

/**
 * Creates the runner for `catalog`, with `middleware` that runs before every intent.
 *
 * @example export const intentRunner = intents.createIntents(intentset, { middleware: [openNotes()] }).map(intentset.addNote, addNote);
 */
export function createIntents<
	Catalog extends IntentCatalog,
	const Middleware extends readonly AnyIntentMiddleware[] = [],
>(
	_catalog: Catalog,
	options: IntentsOptions<Middleware> = {},
): IntentRunner<Catalog, Published<Middleware>> {
	let shared = options.middleware ?? [];
	let handlers = new Map<string, Intent>();

	/** Runs the middleware chain and the handler mapped to `name`. */
	async function run(
		name: string,
		params: Record<string, IntentValue>,
		signal: AbortSignal,
	): Promise<IntentOutcome> {
		let intent = handlers.get(name);
		if (!intent) return failure(new Error(`No handler is mapped to the intent "${name}".`));
		let context = createContext(name, params, signal);
		let chain = [...shared, ...intent.middleware];
		let step = async (index: number): Promise<IntentOutcome> => {
			let middleware = chain[index];
			if (middleware) return middleware(context, async () => step(index + 1));
			return settle(await wrap(async () => intent.handler(context as IntentContext<never>)));
		};
		let outcome = await wrap(async () => step(0));
		return isFailure(outcome) ? outcome : outcome.data;
	}

	let runner: IntentRunner<Catalog, Published<Middleware>, string> = {
		map(definition, intent) {
			handlers.set(definition.name, intent as unknown as Intent);
			return runner;
		},
		listen({ signal } = {}) {
			on(
				"intent",
				(request) => {
					let aborts = runSignal(request.deadline, signal);
					void run(request.intent, request.parameters, aborts).then(async (outcome) => {
						if (!aborts.aborted) await answer(request.id, outcome);
					});
				},
				{ signal },
			);
		},
		async invoke(definition, params, { signal = new AbortController().signal } = {}) {
			return run(definition.name, params as Record<string, IntentValue>, signal);
		},
	};
	return runner as IntentRunner<Catalog, Published<Middleware>>;
}

/**
 * Aborts at `deadline` or when `stop` aborts, whichever comes first, built from a controller
 * and a timer so it runs on the WebKit of every supported macOS.
 */
function runSignal(deadline: number, stop: AbortSignal | undefined): AbortSignal {
	let controller = new AbortController();
	let abort = () => controller.abort(new DOMException("The intent run ended.", "AbortError"));
	let timer = setTimeout(abort, Math.max(0, deadline - Date.now()));
	controller.signal.addEventListener("abort", () => clearTimeout(timer), { once: true });
	if (stop?.aborted) abort();
	stop?.addEventListener("abort", abort, { once: true, signal: controller.signal });
	return controller.signal;
}

/** A fresh context for one run; values set on it live only for that run. */
function createContext(
	intent: string,
	params: Record<string, IntentValue>,
	signal: AbortSignal,
): IntentContext<Record<string, IntentValue>, ContextEntries> {
	let values = new Map<object, unknown>();
	return {
		intent,
		params,
		signal,
		get: (key) =>
			(values.has(key)
				? values.get(key)
				: (key as { defaultValue?: unknown }).defaultValue) as never,
		has: (key) => values.has(key),
		set: (key, value) => {
			values.set(key, value);
		},
	};
}

/** A handler's return as an outcome: a thrown error, or a failed `Result`, fails the run. */
function settle(returned: Result<IntentReturn, Error>): IntentOutcome {
	if (isFailure(returned)) return returned;
	let value = returned.data;
	if (typeof value === "object" && value !== null) {
		return isFailure(value) ? value : success(value.data ?? undefined);
	}
	return success(value ?? undefined);
}

/** Sends `outcome` to the host as the run's reply. */
async function answer(id: string, outcome: IntentOutcome): Promise<void> {
	if (isFailure(outcome)) await call("intents", "reply", { id, error: outcome.error.message });
	else if (outcome.data === undefined) await call("intents", "reply", { id });
	else await call("intents", "reply", { id, text: outcome.data });
}
