/**
 * The `menu` native module: a catalog of the app's commands, one handler per command, and a
 * runner that answers every run from the menu bar, Dock, menu bar item, shortcut or context
 * menu through middleware, with typed context and shortcuts that rebind at run time.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ContextEntries, ContextEntry, ContextValue } from "@remix-run/fetch-router";
import type { Result } from "@sdxc/result";

import { failure, isFailure, success, wrap } from "@sdxc/result";

import type { MenuItemSpec } from "../config.js";
import type { Shortcut } from "../shortcut.js";

import type { DesktopEvents } from "./events.js";
import type { HotkeyCatalog } from "./hotkeys.js";
import type { StandardSchema } from "./keychain.js";
import type { SFSymbol } from "./sf-symbols.data.js";

import { NativeError, call } from "./call.js";
import { on } from "./events.js";

/** One command of a catalog: the item every menu shows for it and what it receives. */
export interface CommandDefinition {
	/** The item's title in every menu that shows it. */
	label: string;
	/** The menu bar key equivalent; a typo in the combination fails to type-check. */
	shortcut?: Shortcut;
	/** A path the window opens in place of running the command's handler. */
	href?: string;
	/**
	 * Validates the value a run carries: the JSON of the nearest `data-mac-context`
	 * attribute on a right-click, or the `context` given to `invoke` or `popup`.
	 */
	context?: StandardSchema;
}

/** Where a run came from. */
export type CommandSource = DesktopEvents["command"]["source"] | "invoke";

/** What a run ends with: nothing, or why its context or handler failed it. */
export type CommandOutcome = Result<void, Error>;

/** What a handler may return: nothing, or a `Result` whose failure fails the run. */
export type CommandReturn = undefined | void | Result<unknown, Error>;

/** The value a command's `context` schema validates to, `undefined` without a schema. */
export type CommandContextValue<Definition> = Definition extends {
	context: StandardSchema<infer Output>;
}
	? Output
	: undefined;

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
 * What middleware and a handler receive for one run. `context` is the value the command's
 * schema validated, `signal` aborts when the runner stops listening, and `get`/`set` carry
 * values middleware publishes under `createContextKey` keys.
 */
export interface CommandContext<Value = unknown, Entries extends ContextEntries = []> {
	command: string;
	source: CommandSource;
	context: Value;
	signal: AbortSignal;
	get: <Key extends object>(key: Key) => EntryValue<Entries, Key>;
	has: (key: object) => boolean;
	set: <Key extends object>(key: Key, value: ContextValue<Key>) => void;
}

/** Hidden type of what a middleware publishes, read by {@link createCommands}. */
declare const PUBLISHES: unique symbol;

/**
 * Runs around a handler: it may publish values with `context.set`, wrap `next()`, or end
 * the run early by returning its own outcome. `Publishes` names what it sets, as
 * `{ key, value }` or a list of them, so handlers read those values typed.
 */
export type CommandMiddleware<Publishes extends ContextEntry | ContextEntries = []> = ((
	context: CommandContext<unknown, ContextEntries>,
	next: () => Promise<CommandOutcome>,
) => Promise<CommandOutcome>) & { readonly [PUBLISHES]?: Publishes };

/** A middleware publishing anything. */
// oxlint-disable-next-line typescript/no-explicit-any -- the published entries vary per middleware
export type AnyCommandMiddleware = CommandMiddleware<any>;

/** The entries a middleware list publishes, in order. */
type Published<List extends readonly AnyCommandMiddleware[]> = List extends readonly [
	infer First,
	...infer Rest extends readonly AnyCommandMiddleware[],
]
	? First extends CommandMiddleware<infer Publishes>
		? [...(Publishes extends ContextEntry ? [Publishes] : Publishes), ...Published<Rest>]
		: Published<Rest>
	: [];

/**
 * The app's command types, augmented once with the runner's context so every handler reads
 * what the runner's middleware publishes.
 *
 * @example declare module "@sdxc/desktop/macos/menu" { interface CommandTypes { context: CommandRunnerContext<typeof commandRunner> } }
 */
// oxlint-disable-next-line typescript/no-empty-interface -- filled by module augmentation
export interface CommandTypes {}

/** The entries the app's runner publishes, from {@link CommandTypes}. */
type AppEntries = CommandTypes extends { context: CommandContext<unknown, infer Entries> }
	? Entries
	: [];

/** A catalog entry: its definition, named after the key `define()` filed it under. */
export type NamedCommand<
	Name extends string = string,
	Definition extends CommandDefinition = CommandDefinition,
> = Definition & { name: Name };

/** The catalog `define()` answers: every command named after its key. */
export type CommandCatalog<
	Definitions extends Record<string, CommandDefinition> = Record<string, CommandDefinition>,
> = {
	[Name in keyof Definitions & string]: NamedCommand<Name, Definitions[Name]>;
};

/** A handler bound to one command, with the middleware it runs after the runner's. */
export interface Command<Definition extends NamedCommand = NamedCommand> {
	definition: Definition;
	middleware: readonly AnyCommandMiddleware[];
	handler(context: CommandContext<unknown, ContextEntries>): Promise<CommandReturn>;
}

/** A handler of `Definition` that also reads what `Middleware` publishes. */
type CommandHandler<
	Definition extends NamedCommand,
	Middleware extends readonly AnyCommandMiddleware[],
> = (
	context: CommandContext<
		CommandContextValue<Definition>,
		[...AppEntries, ...Published<Middleware>]
	>,
) => CommandReturn | Promise<CommandReturn>;

/**
 * Names every command after its key and keeps its literal shortcut, so handlers, `update`
 * and the runner refer to the same entry. The same object is the app config's `commands`;
 * its `context` schemas stay out of the config the build writes.
 *
 * @example export default menu.define({ newNote: { label: "New Note", shortcut: "cmd+n" }, deleteNote: { label: "Delete", context: s.number() } });
 */
export function define<const Definitions extends Record<string, CommandDefinition>>(
	definitions: Definitions,
): CommandCatalog<Definitions> {
	let catalog: Record<string, NamedCommand> = {};
	for (let [name, { context, ...definition }] of Object.entries(definitions)) {
		let entry: NamedCommand = { ...definition, name };
		if (context) Object.defineProperty(entry, "context", { value: context, enumerable: false });
		catalog[name] = entry;
	}
	return catalog as CommandCatalog<Definitions>;
}

/**
 * Binds `handler` to one command of a catalog, with `middleware` that runs only for it.
 *
 * @example export default menu.createCommand(commandset.newNote, async () => { await windows.open("/notes/new"); });
 * @example export default menu.createCommand(commandset.deleteNote, { middleware: [unlocked()], handler: ({ context, get }) => get(Notes).delete(context) });
 */
export function createCommand<
	Definition extends NamedCommand,
	const Middleware extends readonly AnyCommandMiddleware[] = [],
>(
	definition: Definition,
	handler:
		| CommandHandler<Definition, Middleware>
		| { middleware?: Middleware; handler: CommandHandler<Definition, Middleware> },
): Command<Definition> {
	let options = typeof handler === "function" ? { handler } : handler;
	let run = options.handler as (context: CommandContext<unknown, ContextEntries>) => CommandReturn;
	return {
		definition,
		middleware: options.middleware ?? [],
		handler: async (context) => run(context),
	};
}

/** The shortcuts a catalog's entries declare. */
type DeclaredShortcuts<Catalog> = {
	[Name in keyof Catalog]: Catalog[Name] extends { shortcut: infer Combination extends string }
		? Combination
		: never;
}[keyof Catalog];

/** The hotkeys catalog, or a type error naming the combinations a command already holds. */
type HotkeysWithoutClash<Catalog, Hotkeys> = [
	Extract<DeclaredShortcuts<Catalog>, DeclaredShortcuts<Hotkeys>>,
] extends [never]
	? Hotkeys
	: {
			"shortcuts a command and a hotkey share": Extract<
				DeclaredShortcuts<Catalog>,
				DeclaredShortcuts<Hotkeys>
			>;
		};

/** Options for {@link createCommands}. */
export interface CommandsOptions<
	Catalog extends CommandCatalog,
	Middleware extends readonly AnyCommandMiddleware[],
	Hotkeys extends HotkeyCatalog,
> {
	/** Runs, in order, before every command's own middleware and handler. */
	middleware?: Middleware;
	/** The app's hotkeys; a combination both catalogs declare fails to type-check. */
	hotkeys?: HotkeysWithoutClash<Catalog, Hotkeys>;
}

/** Options for {@link CommandRunner.listen}. */
export interface CommandListenOptions<Catalog extends CommandCatalog> {
	/** Stops answering, aborts the runs in flight and restores the declared shortcuts when it aborts. */
	signal?: AbortSignal;
	/**
	 * The shortcut each command takes instead of its catalog `shortcut`, such as one the
	 * person picked in Settings; `null` leaves that command without one.
	 */
	bindings?: { [Name in keyof Catalog]?: Shortcut | null };
}

/** Options for {@link CommandRunner.invoke}, with `context` required when the command declares a schema. */
export type CommandInvokeOptions<Definition> = {
	/** Aborts the handler's `signal`. */
	signal?: AbortSignal;
} & (Definition extends { context: StandardSchema<infer Output> }
	? { context: Output }
	: { context?: undefined });

/** A popup menu entry, whose commands are a catalog's keys. */
export type PopupItem<Name extends string> =
	| Exclude<MenuItemSpec, { type: "command" } | { type: "submenu" }>
	| { type: "command"; command: Name }
	| { type: "submenu"; label: string; items: PopupItem<Name>[] };

/** Where {@link CommandRunner.popup} opens a menu, and what it opens. */
export type PopupOptions<Name extends string> = {
	/** CSS pixels from the left edge of the window's page, as `MouseEvent.clientX` measures. */
	x: number;
	/** CSS pixels from the top edge of the window's page, as `MouseEvent.clientY` measures. */
	y: number;
	/** The window to open over; the calling page's window, else the active one, when omitted. */
	window?: string;
	/** The value the chosen command's `context` schema validates. */
	context?: unknown;
} & ({ name: string; items?: undefined } | { items: PopupItem<Name>[]; name?: undefined });

/** What the person picked from a popup menu. */
export interface PopupChoice<Name extends string = string> {
	/** The chosen command, or `null` when the menu was dismissed or a link or role was chosen. */
	command: Name | null;
}

/** Answers the runs of one catalog's commands. */
export interface CommandRunner<
	Catalog extends CommandCatalog,
	Entries extends ContextEntries,
	Mapped extends string = never,
> {
	/** Carries the runner's context type to {@link CommandRunnerContext}. */
	readonly [PUBLISHES]?: Entries;
	/** Answers runs of `definition` with `command`; mapping a command twice is a type error. */
	map<Name extends Exclude<keyof Catalog & string, Mapped>>(
		definition: Catalog[Name] & { name: Name },
		command: Command<Catalog[Name]>,
	): CommandRunner<Catalog, Entries, Mapped | Name>;
	/**
	 * Applies `bindings` and answers every `command` event until `signal` aborts. A run of a
	 * command nothing is mapped to fails, and other `on("command")` listeners still see every run.
	 * Fails with `invalid` for a combination the menu bar cannot show, and nothing changes then.
	 */
	listen(options?: CommandListenOptions<Catalog>): Promise<Result<void, NativeError>>;
	/** Runs `definition`'s handler as a menu would, for tests and for a hotkey sharing it. */
	invoke<Definition extends Catalog[keyof Catalog]>(
		definition: Definition,
		...options: Definition extends { context: StandardSchema }
			? [CommandInvokeOptions<Definition>]
			: [CommandInvokeOptions<Definition>?]
	): Promise<CommandOutcome>;
	/**
	 * Pops up the context menu the config declares under `name`, or `items`, at a point in a
	 * window, and runs the chosen command with `context` once it closes. A command with an
	 * `href` opens its page instead. Fails with `not-found` for an undeclared menu or window.
	 *
	 * @example let chosen = await commandRunner.popup({ name: "note", context: note.id, x: event.clientX, y: event.clientY });
	 */
	popup(
		options: PopupOptions<keyof Catalog & string>,
	): Promise<Result<PopupChoice<keyof Catalog & string>, Error>>;
}

/** The context a runner's handlers receive, for {@link CommandTypes}. */
export type CommandRunnerContext<Runner> =
	// oxlint-disable-next-line typescript/no-explicit-any -- any catalog and mapped set
	Runner extends CommandRunner<any, infer Entries, any> ? CommandContext<unknown, Entries> : never;

/** One run's input: where it came from and its context, raw JSON text from an event. */
type RunInput = { source: CommandSource; signal: AbortSignal } & (
	| { value: unknown }
	| { json: string | undefined }
);

/**
 * Creates the runner for `catalog`, with `middleware` that runs before every command and
 * the app's `hotkeys` catalog, checked for combinations both declare.
 *
 * @example export const commandRunner = menu.createCommands(commandset, { middleware: [openNotes()], hotkeys: hotkeyset }).map(commandset.newNote, newNote);
 */
export function createCommands<
	Catalog extends CommandCatalog,
	const Middleware extends readonly AnyCommandMiddleware[] = [],
	Hotkeys extends HotkeyCatalog = HotkeyCatalog<Record<never, never>>,
>(
	catalog: Catalog,
	options: CommandsOptions<Catalog, Middleware, Hotkeys> = {},
): CommandRunner<Catalog, Published<Middleware>> {
	let shared = options.middleware ?? [];
	let handlers = new Map<string, Command>();

	/** Validates the run's context, then runs the middleware chain and the mapped handler. */
	async function run(name: string, input: RunInput): Promise<CommandOutcome> {
		let command = handlers.get(name);
		if (!command) return failure(new Error(`No handler is mapped to the command "${name}".`));
		let value = await contextOf(catalog[name], input);
		if (isFailure(value)) return value;
		let context = createContext(name, input.source, value.data, input.signal);
		let chain = [...shared, ...command.middleware];
		let step = async (index: number): Promise<CommandOutcome> => {
			let middleware = chain[index];
			if (middleware) return middleware(context, async () => step(index + 1));
			return settle(await wrap(async () => command.handler(context)));
		};
		let outcome = await wrap(async () => step(0));
		return isFailure(outcome) ? outcome : outcome.data;
	}

	let runner: CommandRunner<Catalog, Published<Middleware>, string> = {
		map(definition, command) {
			handlers.set(definition.name, command as unknown as Command);
			return runner;
		},
		async listen({ signal, bindings = {} } = {}) {
			if (signal?.aborted) return success(undefined);
			let rebound = bindings as Record<string, Shortcut | null | undefined>;
			let applied = await updateShortcuts(rebound);
			if (isFailure(applied)) return applied;
			let runs = new AbortController();
			on(
				"command",
				({ command, source, context }) =>
					void run(command, { source, json: context, signal: runs.signal }),
				{ signal },
			);
			signal?.addEventListener(
				"abort",
				() => {
					runs.abort(new DOMException("The command runner stopped.", "AbortError"));
					let declared: Record<string, Shortcut | null> = {};
					for (let name of Object.keys(rebound)) declared[name] = catalog[name]?.shortcut ?? null;
					void updateShortcuts(declared);
				},
				{ once: true },
			);
			return success(undefined);
		},
		async invoke(definition, ...[options]) {
			let { signal = new AbortController().signal, context } = options ?? {};
			return run(definition.name, { source: "invoke", value: context, signal });
		},
		async popup({ items, name, context, ...point }) {
			let shown = await call<PopupChoice>("menu", "popup", {
				...(name ? { name } : { items }),
				...point,
			});
			if (isFailure(shown)) return shown;
			let chosen = shown.data.command;
			if (chosen === null || !handlers.has(chosen)) return success({ command: chosen });
			let ran = await run(chosen, {
				source: "context-menu",
				value: context,
				signal: new AbortController().signal,
			});
			return isFailure(ran) ? ran : success({ command: chosen });
		},
	};
	return runner as CommandRunner<Catalog, Published<Middleware>>;
}

/** The changes {@link update} makes to a command; a field left out keeps its current value. */
export interface CommandUpdate {
	/** Greys out every item for the command and turns off its shortcut while `false`. */
	enabled?: boolean;
	checked?: boolean;
	/** The title every item shows; `null` restores the declared `label`. */
	label?: string | null;
	/** The menu bar key equivalent; `null` removes it. */
	shortcut?: Shortcut | null;
}

/**
 * Changes every item for `definition` in every menu that shows it, all at once or not at
 * all, until the app quits. Fails with `not-found` for a command the config does not
 * declare and `invalid` for an empty label or a combination the menu bar cannot show.
 *
 * @example await menu.update(commandset.pinNote, { checked: note.pinned, label: note.pinned ? "Unpin Note" : null });
 */
export async function update(
	definition: Pick<NamedCommand, "name">,
	changes: CommandUpdate,
): Promise<Result<void, NativeError>> {
	return call("menu", "update", { commands: { [definition.name]: changes } });
}

/** The changes {@link updateStatusItem} makes; a field left out keeps its current value. */
export interface StatusItemUpdate {
	/** The text beside the symbol; `null` removes it. */
	title?: string | null;
	/** The SF Symbol drawn in the menu bar; `null` removes it. */
	symbol?: SFSymbol | null;
	visible?: boolean;
}

/**
 * Changes the menu bar item the config declares, all at once or not at all. Fails with
 * `not-found` when the app declares no `statusItem`.
 *
 * @example await menu.updateStatusItem({ title: unread > 0 ? String(unread) : null, symbol: "tray.full" });
 */
export async function updateStatusItem(
	changes: StatusItemUpdate,
): Promise<Result<void, NativeError>> {
	return call("menu", "updateStatusItem", { ...changes });
}

/** Sets each named command's shortcut in one call; an empty map sends nothing. */
async function updateShortcuts(
	shortcuts: Record<string, Shortcut | null | undefined>,
): Promise<Result<void, NativeError>> {
	let commands: Record<string, CommandUpdate> = {};
	for (let [name, shortcut] of Object.entries(shortcuts)) {
		if (shortcut !== undefined) commands[name] = { shortcut };
	}
	if (Object.keys(commands).length === 0) return success(undefined);
	return call("menu", "update", { commands });
}

/**
 * The run's context after the command's schema: `undefined` without a schema, else the
 * validated value. Context from an event is JSON text, and text that is no JSON fails the run.
 */
async function contextOf(
	definition: CommandDefinition | undefined,
	input: RunInput,
): Promise<Result<unknown, Error>> {
	let schema = definition?.context;
	if (!schema) return success(undefined);
	let raw: unknown;
	if ("json" in input) {
		let parsed = wrap((): unknown =>
			input.json === undefined ? undefined : JSON.parse(input.json),
		);
		if (isFailure(parsed)) {
			return failure(new NativeError("invalid", `The context ${input.json} is not JSON.`));
		}
		raw = parsed.data;
	} else {
		raw = input.value;
	}
	let checked = await schema["~standard"].validate(raw);
	if (checked.issues) {
		let issues = checked.issues.map((issue) => issue.message).join("; ");
		return failure(new NativeError("invalid", `The command's context is invalid: ${issues}`));
	}
	return success(checked.value);
}

/** A fresh context for one run; values set on it live only for that run. */
function createContext(
	command: string,
	source: CommandSource,
	value: unknown,
	signal: AbortSignal,
): CommandContext<unknown, ContextEntries> {
	let values = new Map<object, unknown>();
	return {
		command,
		source,
		context: value,
		signal,
		get: (key) =>
			(values.has(key)
				? values.get(key)
				: (key as { defaultValue?: unknown }).defaultValue) as never,
		has: (key) => values.has(key),
		set: (key, entry) => {
			values.set(key, entry);
		},
	};
}

/** A handler's return as an outcome: a thrown error, or a failed `Result`, fails the run. */
function settle(returned: Result<CommandReturn, Error>): CommandOutcome {
	if (isFailure(returned)) return returned;
	let value = returned.data;
	if (typeof value === "object" && value !== null && isFailure(value)) return value;
	return success(undefined);
}
