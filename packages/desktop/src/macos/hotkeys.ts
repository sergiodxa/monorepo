/**
 * The `hotkeys` native module: a catalog of system-wide keyboard shortcuts, one handler per
 * hotkey, and a runner that binds them and answers every press through middleware, so a
 * hotkey works while another app is in front and its combination can change at run time.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";
import type { ContextEntries, ContextEntry, ContextValue } from "remix/router";

import { failure, isFailure, success, wrap } from "@sdxc/result";

import type { Shortcut } from "../shortcut.js";

import { parseShortcut } from "../shortcut.js";

import { call, NativeError } from "./call.js";
import { on } from "./events.js";

declare module "./events.js" {
	interface DesktopEvents {
		/** A hotkey the runner bound was pressed, in any app; `hotkey` is its catalog key. */
		hotkey: { hotkey: string };
	}
}

/** One hotkey of a catalog. */
export interface HotkeyDefinition {
	/** The combination `listen()` binds when the app gives none; without it the hotkey starts unbound. */
	shortcut?: Shortcut;
}

/** What a press ends with: nothing, or why its handler failed. */
export type HotkeyOutcome = Result<void, Error>;

/** What a handler may return: nothing, or a `Result` whose failure fails the press. */
export type HotkeyReturn = undefined | void | Result<unknown, Error>;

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
 * What middleware and a handler receive for one press. `signal` aborts when the runner stops
 * listening, and `get`/`set` carry values middleware publishes under `createContextKey` keys.
 */
export interface HotkeyContext<Entries extends ContextEntries = []> {
	hotkey: string;
	signal: AbortSignal;
	get: <Key extends object>(key: Key) => EntryValue<Entries, Key>;
	has: (key: object) => boolean;
	set: <Key extends object>(key: Key, value: ContextValue<Key>) => void;
}

/** Hidden type of what a middleware publishes, read by {@link createHotkeys}. */
declare const PUBLISHES: unique symbol;

/**
 * Runs around a handler: it may publish values with `context.set`, wrap `next()`, or end
 * the press early by returning its own outcome. `Publishes` names what it sets, as
 * `{ key, value }` or a list of them, so handlers read those values typed.
 */
export type HotkeyMiddleware<Publishes extends ContextEntry | ContextEntries = []> = ((
	context: HotkeyContext<ContextEntries>,
	next: () => Promise<HotkeyOutcome>,
) => Promise<HotkeyOutcome>) & { readonly [PUBLISHES]?: Publishes };

/** A middleware publishing anything. */
// oxlint-disable-next-line typescript/no-explicit-any -- the published entries vary per middleware
export type AnyHotkeyMiddleware = HotkeyMiddleware<any>;

/** The entries a middleware list publishes, in order. */
type Published<List extends readonly AnyHotkeyMiddleware[]> = List extends readonly [
	infer First,
	...infer Rest extends readonly AnyHotkeyMiddleware[],
]
	? First extends HotkeyMiddleware<infer Publishes>
		? [...(Publishes extends ContextEntry ? [Publishes] : Publishes), ...Published<Rest>]
		: Published<Rest>
	: [];

/**
 * The app's hotkey types, augmented once with the runner's context so every handler reads
 * what the runner's middleware publishes.
 *
 * @example declare module "@sdxc/desktop/macos/hotkeys" { interface HotkeyTypes { context: HotkeyRunnerContext<typeof hotkeyRunner> } }
 */
// oxlint-disable-next-line typescript/no-empty-interface -- filled by module augmentation
export interface HotkeyTypes {}

/** The entries the app's runner publishes, from {@link HotkeyTypes}. */
type AppEntries = HotkeyTypes extends { context: HotkeyContext<infer Entries> } ? Entries : [];

/** A catalog entry: its definition, named after the key `define()` filed it under. */
export type NamedHotkey<
	Name extends string = string,
	Definition extends HotkeyDefinition = HotkeyDefinition,
> = Definition & { name: Name };

/** A catalog `define()` answers: every hotkey named after its key. */
export type HotkeyCatalog<
	Definitions extends Record<string, HotkeyDefinition> = Record<string, HotkeyDefinition>,
> = {
	[Name in keyof Definitions & string]: NamedHotkey<Name, Definitions[Name]>;
};

/** A handler bound to one hotkey, with the middleware it runs after the runner's. */
export interface Hotkey<Definition extends NamedHotkey = NamedHotkey> {
	definition: Definition;
	middleware: readonly AnyHotkeyMiddleware[];
	handler(context: HotkeyContext<ContextEntries>): Promise<HotkeyReturn>;
}

/** A handler that also reads what `Middleware` publishes. */
type HotkeyHandler<Middleware extends readonly AnyHotkeyMiddleware[]> = (
	context: HotkeyContext<[...AppEntries, ...Published<Middleware>]>,
) => HotkeyReturn | Promise<HotkeyReturn>;

/**
 * Names every hotkey after its key, so handlers, `bind` and the runner refer to the same entry.
 *
 * @example export default hotkeys.define({ quickCapture: { shortcut: "ctrl+option+cmd+n" }, pasteLatest: {} });
 */
export function define<const Definitions extends Record<string, HotkeyDefinition>>(
	definitions: Definitions,
): HotkeyCatalog<Definitions> {
	let catalog: Record<string, NamedHotkey> = {};
	for (let [name, definition] of Object.entries(definitions)) {
		catalog[name] = { ...definition, name };
	}
	return catalog as HotkeyCatalog<Definitions>;
}

/**
 * Binds `handler` to one hotkey of a catalog, with `middleware` that runs only for it.
 *
 * @example export default hotkeys.createHotkey(hotkeyset.quickCapture, async () => { await windows.open("/capture"); });
 * @example export default hotkeys.createHotkey(hotkeyset.pasteLatest, { middleware: [unlocked()], handler: ({ get }) => paste(get(Vault)) });
 */
export function createHotkey<
	Definition extends NamedHotkey,
	const Middleware extends readonly AnyHotkeyMiddleware[] = [],
>(
	definition: Definition,
	handler:
		| HotkeyHandler<Middleware>
		| { middleware?: Middleware; handler: HotkeyHandler<Middleware> },
): Hotkey<Definition> {
	let options = typeof handler === "function" ? { handler } : handler;
	let run = options.handler as (context: HotkeyContext<ContextEntries>) => HotkeyReturn;
	return {
		definition,
		middleware: options.middleware ?? [],
		handler: async (context) => run(context),
	};
}

/** Options for {@link createHotkeys}. */
export interface HotkeysOptions<Middleware extends readonly AnyHotkeyMiddleware[]> {
	/** Runs, in order, before every hotkey's own middleware and handler. */
	middleware?: Middleware;
}

/** Options for {@link HotkeyRunner.listen}. */
export interface HotkeyListenOptions<Catalog extends HotkeyCatalog> {
	/** Unbinds every mapped hotkey, stops listening and aborts the presses in flight when it aborts. */
	signal?: AbortSignal;
	/**
	 * The combination each hotkey binds instead of its catalog `shortcut`, such as one the
	 * person picked in Settings; `null` leaves that hotkey unbound.
	 */
	bindings?: { [Name in keyof Catalog]?: Shortcut | null };
}

/** Options for {@link HotkeyRunner.invoke}. */
export interface HotkeyInvokeOptions {
	/** Aborts the handler's `signal`. */
	signal?: AbortSignal;
}

/** Binds one catalog's hotkeys and answers their presses. */
export interface HotkeyRunner<
	Catalog extends HotkeyCatalog,
	Entries extends ContextEntries,
	Mapped extends string = never,
> {
	/** Carries the runner's context type to {@link HotkeyRunnerContext}. */
	readonly [PUBLISHES]?: Entries;
	/** Answers presses of `definition` with `hotkey`; mapping a hotkey twice is a type error. */
	map<Name extends Exclude<keyof Catalog & string, Mapped>>(
		definition: Catalog[Name] & { name: Name },
		hotkey: Hotkey<Catalog[Name]>,
	): HotkeyRunner<Catalog, Entries, Mapped | Name>;
	/**
	 * Binds every mapped hotkey to its `bindings` entry or catalog `shortcut` and answers each
	 * press until `signal` aborts. Every hotkey is tried; the answer is the first that failed
	 * to bind (`invalid`, `taken`, `failed`), and presses of the others still run.
	 */
	listen(options?: HotkeyListenOptions<Catalog>): Promise<Result<void, NativeError>>;
	/** Runs `definition`'s handler as a press would, for tests and for a menu command sharing it. */
	invoke(definition: Catalog[keyof Catalog], options?: HotkeyInvokeOptions): Promise<HotkeyOutcome>;
}

/** The context a runner's handlers receive, for {@link HotkeyTypes}. */
export type HotkeyRunnerContext<Runner> =
	// oxlint-disable-next-line typescript/no-explicit-any -- any catalog and mapped set
	Runner extends HotkeyRunner<any, infer Entries, any> ? HotkeyContext<Entries> : never;

/**
 * Creates the runner for `catalog`, with `middleware` that runs before every hotkey.
 *
 * @example export const hotkeyRunner = hotkeys.createHotkeys(hotkeyset, { middleware: [openNotes()] }).map(hotkeyset.quickCapture, quickCapture);
 */
export function createHotkeys<
	Catalog extends HotkeyCatalog,
	const Middleware extends readonly AnyHotkeyMiddleware[] = [],
>(
	catalog: Catalog,
	options: HotkeysOptions<Middleware> = {},
): HotkeyRunner<Catalog, Published<Middleware>> {
	let shared = options.middleware ?? [];
	let handlers = new Map<string, Hotkey>();

	/** Runs the middleware chain and the handler mapped to `name`. */
	async function run(name: string, signal: AbortSignal): Promise<HotkeyOutcome> {
		let hotkey = handlers.get(name);
		if (!hotkey) return failure(new Error(`No handler is mapped to the hotkey "${name}".`));
		let context = createContext(name, signal);
		let chain = [...shared, ...hotkey.middleware];
		let step = async (index: number): Promise<HotkeyOutcome> => {
			let middleware = chain[index];
			if (middleware) return middleware(context, async () => step(index + 1));
			return settle(await wrap(async () => hotkey.handler(context)));
		};
		let outcome = await wrap(async () => step(0));
		return isFailure(outcome) ? outcome : outcome.data;
	}

	/** Binds each mapped hotkey, answering the first failure after trying them all. */
	async function bindAll(
		bindings: { [name: string]: Shortcut | null | undefined } = {},
	): Promise<Result<void, NativeError>> {
		let first: NativeError | null = null;
		for (let name of handlers.keys()) {
			let shortcut = name in bindings ? bindings[name] : catalog[name]?.shortcut;
			let definition = { name };
			let bound = shortcut ? await bind(definition, shortcut) : await unbind(definition);
			if (isFailure(bound)) first ??= bound.error;
		}
		return first ? failure(first) : success(undefined);
	}

	let runner: HotkeyRunner<Catalog, Published<Middleware>, string> = {
		map(definition, hotkey) {
			handlers.set(definition.name, hotkey as unknown as Hotkey);
			return runner;
		},
		async listen({ signal, bindings } = {}) {
			if (signal?.aborted) return success(undefined);
			let presses = new AbortController();
			on("hotkey", ({ hotkey }) => void run(hotkey, presses.signal), { signal });
			signal?.addEventListener(
				"abort",
				() => {
					presses.abort(new DOMException("The hotkey runner stopped.", "AbortError"));
					for (let name of handlers.keys()) void unbind({ name });
				},
				{ once: true },
			);
			return bindAll(bindings as { [name: string]: Shortcut | null | undefined });
		},
		async invoke(definition, { signal = new AbortController().signal } = {}) {
			return run(definition.name, signal);
		},
	};
	return runner as HotkeyRunner<Catalog, Published<Middleware>>;
}

/**
 * Binds `definition` to `shortcut` in every app, replacing the combination it held before.
 * Fails with `invalid` for a key macOS cannot register globally and `taken` when another
 * app, or another of this app's hotkeys, holds the combination; the old one then stays bound.
 *
 * @example await hotkeys.bind(hotkeyset.quickCapture, "shift+cmd+n");
 */
export async function bind(
	definition: Pick<NamedHotkey, "name">,
	shortcut: Shortcut,
): Promise<Result<void, NativeError>> {
	return call("hotkeys", "bind", { hotkey: definition.name, shortcut });
}

/** Frees the combination `definition` holds; a hotkey already unbound stays so. */
export async function unbind(
	definition: Pick<NamedHotkey, "name">,
): Promise<Result<void, NativeError>> {
	return call("hotkeys", "unbind", { hotkey: definition.name });
}

/** The combination `definition` holds now, or `null` while it is unbound. */
export async function binding(
	definition: Pick<NamedHotkey, "name">,
): Promise<Result<Shortcut | null, NativeError>> {
	return call<Shortcut | null>("hotkeys", "binding", { hotkey: definition.name });
}

/**
 * Reads a combination typed at run time, such as a setting's value, in any modifier order
 * and with aliases (`alt`, `command`, `esc`), as the {@link Shortcut} `bind` takes.
 * Fails with `invalid` for an unknown key or modifier.
 *
 * @example let shortcut = hotkeys.parse(value); if (isSuccess(shortcut)) await hotkeys.bind(hotkeyset.quickCapture, shortcut.data);
 */
export function parse(text: string): Result<Shortcut, NativeError> {
	let shortcut = parseShortcut(text);
	if (shortcut) return success(shortcut);
	return failure(new NativeError("invalid", `Cannot read the shortcut ${text}.`));
}

/** A fresh context for one press; values set on it live only for that press. */
function createContext(hotkey: string, signal: AbortSignal): HotkeyContext<ContextEntries> {
	let values = new Map<object, unknown>();
	return {
		hotkey,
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

/** A handler's return as an outcome: a thrown error, or a failed `Result`, fails the press. */
function settle(returned: Result<HotkeyReturn, Error>): HotkeyOutcome {
	if (isFailure(returned)) return returned;
	let value = returned.data;
	if (typeof value === "object" && value !== null && isFailure(value)) return value;
	return success(undefined);
}
