/**
 * The `services` native module: a catalog of the entries an app adds to every app's
 * Services menu, one handler per service, and a runner that answers every run through
 * middleware and the service's handler, writing returned text over the other app's selection.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ContextEntries, ContextEntry, ContextValue } from "@remix-run/fetch-router";
import type { Result } from "@sdxc/result";

import { failure, isFailure, success, wrap } from "@sdxc/result";

import type { ServiceDataType, ServiceSpec } from "../config.js";

import { call } from "./call.js";
import { on } from "./events.js";

/** A service run, as the `service` event carries it to every listener. */
export interface ServiceRequest {
	/** Names this run in the reply the runner sends. */
	id: string;
	/** The service's key in the catalog. */
	service: string;
	/** Whether the other app waits for a reply, because the service has return types. */
	returns: boolean;
	/** When the host stops waiting, in milliseconds since the epoch, for a run that returns. */
	deadline?: number;
	text?: string;
	urls?: string[];
	files?: string[];
}

/** The selection fields each send type fills. */
interface SelectionFields {
	text: string;
	/** Web links in the selection. */
	urls: string[];
	/** Paths of the files selected in Finder. */
	files: string[];
}

/** The selection field a send type fills. */
type SelectionKey<Type extends ServiceDataType> = Type extends "text"
	? "text"
	: Type extends "url"
		? "urls"
		: "files";

/** Whether `Type` is a union of several members. */
type IsUnion<Type, All = Type> = Type extends unknown
	? [All] extends [Type]
		? false
		: true
	: never;

/**
 * The selection a service receives: a service with one send type always gets that field,
 * one with several gets whichever the other app's selection held.
 */
export type ServiceSelection<Definition extends ServiceSpec> =
	true extends IsUnion<Definition["sendTypes"][number]>
		? Partial<Pick<SelectionFields, SelectionKey<Definition["sendTypes"][number]>>>
		: Pick<SelectionFields, SelectionKey<Definition["sendTypes"][number]>>;

/** What a run ends with: the text that replaces the selection, nothing to keep it, or why it failed. */
export type ServiceOutcome = Result<string | undefined, Error>;

/**
 * What a handler may return: the replacement text for a service with return types, else
 * nothing, or a `Result` whose failure fails the run.
 */
export type ServiceReturn<Definition extends ServiceSpec = ServiceSpec> = Definition extends {
	returnTypes: "text"[];
}
	? string | Result<string, Error>
	: undefined | void | Result<undefined | void, Error>;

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
 * What middleware and a handler receive for one run. `signal` aborts once a reply can no
 * longer reach the other app, and `get`/`set` carry values under `createContextKey` keys.
 */
export interface ServiceContext<
	Selection = Partial<SelectionFields>,
	Entries extends ContextEntries = [],
> {
	service: string;
	selection: Selection;
	signal: AbortSignal;
	get: <Key extends object>(key: Key) => EntryValue<Entries, Key>;
	has: (key: object) => boolean;
	set: <Key extends object>(key: Key, value: ContextValue<Key>) => void;
}

/** Hidden type of what a middleware publishes, read by {@link createServices}. */
declare const PUBLISHES: unique symbol;

/**
 * Runs around a handler: it may publish values with `context.set`, wrap `next()`, or end
 * the run early by returning its own outcome. `Publishes` names what it sets, as
 * `{ key, value }` or a list of them, so handlers read those values typed.
 */
export type ServiceMiddleware<Publishes extends ContextEntry | ContextEntries = []> = ((
	context: ServiceContext<Partial<SelectionFields>, ContextEntries>,
	next: () => Promise<ServiceOutcome>,
) => Promise<ServiceOutcome>) & { readonly [PUBLISHES]?: Publishes };

/** A middleware publishing anything. */
// oxlint-disable-next-line typescript/no-explicit-any -- the published entries vary per middleware
export type AnyServiceMiddleware = ServiceMiddleware<any>;

/** The entries a middleware list publishes, in order. */
type Published<List extends readonly AnyServiceMiddleware[]> = List extends readonly [
	infer First,
	...infer Rest extends readonly AnyServiceMiddleware[],
]
	? First extends ServiceMiddleware<infer Publishes>
		? [...(Publishes extends ContextEntry ? [Publishes] : Publishes), ...Published<Rest>]
		: Published<Rest>
	: [];

/**
 * The app's service types, augmented once with the runner's context so every handler reads
 * what the runner's middleware publishes.
 *
 * @example declare module "@sdxc/desktop/macos/services" { interface ServiceTypes { context: ServiceRunnerContext<typeof serviceRunner> } }
 */
// oxlint-disable-next-line typescript/no-empty-interface -- filled by module augmentation
export interface ServiceTypes {}

/** The entries the app's runner publishes, from {@link ServiceTypes}. */
type AppEntries = ServiceTypes extends { context: ServiceContext<unknown, infer Entries> }
	? Entries
	: [];

/** A handler bound to one service, with the middleware it runs after the runner's. */
export interface Service<Definition extends ServiceSpec = ServiceSpec> {
	definition: Definition;
	middleware: readonly AnyServiceMiddleware[];
	handler(
		context: ServiceContext<ServiceSelection<Definition>, ContextEntries>,
	): Promise<ServiceReturn<Definition>>;
}

/** A handler of `Definition` that also reads what `Middleware` publishes. */
type ServiceHandler<
	Definition extends ServiceSpec,
	Middleware extends readonly AnyServiceMiddleware[],
> = (
	context: ServiceContext<ServiceSelection<Definition>, [...AppEntries, ...Published<Middleware>]>,
) => ServiceReturn<Definition> | Promise<ServiceReturn<Definition>>;

/** A catalog entry: its spec, named after the key `define()` filed it under. */
export type NamedService<
	Name extends string = string,
	Spec extends ServiceSpec = ServiceSpec,
> = Spec & {
	name: Name;
};

/** The catalog `define()` answers: every entry named after its key. */
export type ServiceCatalog<
	Specs extends Record<string, ServiceSpec> = Record<string, ServiceSpec>,
> = {
	[Name in keyof Specs & string]: NamedService<Name, Specs[Name]>;
};

/**
 * Names every service after its key and keeps its literal send and return types, so handlers
 * read a typed selection. The same object is the app config's `services`, which builds the menu.
 *
 * @example export default services.define({ titleCase: { label: "Title Case", sendTypes: ["text"], returnTypes: ["text"] } });
 */
export function define<Specs extends Record<string, ServiceSpec>>(
	specs: Specs,
): ServiceCatalog<Specs> {
	let catalog: Record<string, NamedService> = {};
	for (let [name, spec] of Object.entries(specs)) catalog[name] = { ...spec, name };
	return catalog as ServiceCatalog<Specs>;
}

/**
 * Binds `handler` to one service of a catalog, with `middleware` that runs only for it.
 *
 * @example export default services.createService(serviceset.titleCase, ({ selection }) => titleCase(selection.text));
 * @example export default services.createService(serviceset.saveAsNote, { middleware: [unlocked()], handler: ({ get, selection }) => save(get(Notes), selection.text) });
 */
export function createService<
	Definition extends ServiceSpec,
	const Middleware extends readonly AnyServiceMiddleware[] = [],
>(
	definition: Definition,
	handler:
		| ServiceHandler<Definition, Middleware>
		| { middleware?: Middleware; handler: ServiceHandler<Definition, Middleware> },
): Service<Definition> {
	let options = typeof handler === "function" ? { handler } : handler;
	let run = options.handler as (
		context: ServiceContext<ServiceSelection<Definition>>,
	) => ServiceReturn<Definition>;
	return {
		definition,
		middleware: options.middleware ?? [],
		handler: async (context) => run(context as ServiceContext<ServiceSelection<Definition>>),
	};
}

/** Options for {@link createServices}. */
export interface ServicesOptions<Middleware extends readonly AnyServiceMiddleware[]> {
	/** Runs, in order, before every service's own middleware and handler. */
	middleware?: Middleware;
}

/** Options for {@link ServiceRunner.listen} and {@link ServiceRunner.invoke}. */
export interface ServiceRunOptions {
	/** Stops listening, or aborts an invoked run, when it aborts. */
	signal?: AbortSignal;
}

/** Answers the runs of one catalog's services. */
export interface ServiceRunner<
	Catalog extends ServiceCatalog,
	Entries extends ContextEntries,
	Mapped extends string = never,
> {
	/** Carries the runner's context type to {@link ServiceRunnerContext}. */
	readonly [PUBLISHES]?: Entries;
	/** Answers runs of `definition`, a member of the catalog, with `service`; mapping one twice is a type error. */
	map<Definition extends Catalog[Exclude<keyof Catalog & string, Mapped>]>(
		definition: Definition,
		service: Service<Definition>,
	): ServiceRunner<Catalog, Entries, Mapped | Definition["name"]>;
	/**
	 * Answers every `service` event until `signal` aborts. A run of a service nothing is
	 * mapped to fails right away, and other `on("service")` listeners still see every run.
	 */
	listen(options?: ServiceRunOptions): void;
	/** Runs `definition` on `selection` the way the Services menu would, for tests and the app itself. */
	invoke<Definition extends Catalog[keyof Catalog]>(
		definition: Definition,
		selection: ServiceSelection<Definition>,
		options?: ServiceRunOptions,
	): Promise<ServiceOutcome>;
}

/** The context a runner's handlers receive, for {@link ServiceTypes}. */
export type ServiceRunnerContext<Runner> =
	// oxlint-disable-next-line typescript/no-explicit-any -- any catalog and mapped set
	Runner extends ServiceRunner<any, infer Entries, any>
		? ServiceContext<Partial<SelectionFields>, Entries>
		: never;

/**
 * Creates the runner for `catalog`, with `middleware` that runs before every service.
 *
 * @example export const serviceRunner = services.createServices(serviceset, { middleware: [openNotes()] }).map(serviceset.titleCase, titleCase);
 */
export function createServices<
	Catalog extends ServiceCatalog,
	const Middleware extends readonly AnyServiceMiddleware[] = [],
>(
	_catalog: Catalog,
	options: ServicesOptions<Middleware> = {},
): ServiceRunner<Catalog, Published<Middleware>> {
	let shared = options.middleware ?? [];
	let handlers = new Map<string, Service>();

	/** Runs the middleware chain and the handler mapped to `name`. */
	async function run(
		name: string,
		selection: Partial<SelectionFields>,
		signal: AbortSignal,
	): Promise<ServiceOutcome> {
		let service = handlers.get(name);
		if (!service) return failure(new Error(`No handler is mapped to the service "${name}".`));
		let context = createContext(name, selection, signal);
		let chain = [...shared, ...service.middleware];
		let step = async (index: number): Promise<ServiceOutcome> => {
			let middleware = chain[index];
			if (middleware) return middleware(context, async () => step(index + 1));
			return settle(await wrap(async () => service.handler(context as ServiceContext<never>)));
		};
		let outcome = await wrap(async () => step(0));
		return isFailure(outcome) ? outcome : outcome.data;
	}

	let runner: ServiceRunner<Catalog, Published<Middleware>, string> = {
		map(definition, service) {
			handlers.set(definition.name, service as unknown as Service);
			return runner;
		},
		listen({ signal } = {}) {
			on(
				"service",
				(request) => {
					let ended = runSignal(request, signal);
					void run(request.service, selectionOf(request), ended).then(async (outcome) => {
						if (request.returns && !ended.aborted) await answer(request.id, outcome);
					});
				},
				{ signal },
			);
		},
		async invoke(definition, selection, { signal = new AbortController().signal } = {}) {
			return run(definition.name, selection as Partial<SelectionFields>, signal);
		},
	};
	return runner as ServiceRunner<Catalog, Published<Middleware>>;
}

/** Aborts at the run's deadline, or when the runner stops listening. */
function runSignal(request: ServiceRequest, stop: AbortSignal | undefined): AbortSignal {
	let controller = new AbortController();
	let abort = () => controller.abort(new DOMException("The service run ended.", "AbortError"));
	if (stop?.aborted) abort();
	stop?.addEventListener("abort", abort, { once: true });
	if (request.deadline !== undefined) {
		let timer = setTimeout(abort, Math.max(0, request.deadline - Date.now()));
		controller.signal.addEventListener("abort", () => clearTimeout(timer), { once: true });
	}
	return controller.signal;
}

/** The selection fields the request carries. */
function selectionOf(request: ServiceRequest): Partial<SelectionFields> {
	let selection: Partial<SelectionFields> = {};
	if (request.text !== undefined) selection.text = request.text;
	if (request.urls !== undefined) selection.urls = request.urls;
	if (request.files !== undefined) selection.files = request.files;
	return selection;
}

/** A fresh context for one run; values set on it live only for that run. */
function createContext(
	service: string,
	selection: Partial<SelectionFields>,
	signal: AbortSignal,
): ServiceContext<Partial<SelectionFields>, ContextEntries> {
	let values = new Map<object, unknown>();
	return {
		service,
		selection,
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
function settle(returned: Result<unknown, Error>): ServiceOutcome {
	if (isFailure(returned)) return returned;
	let value = returned.data;
	if (typeof value === "object" && value !== null && "status" in value) {
		let result = value as Result<unknown, Error>;
		if (isFailure(result)) return result;
		return success(typeof result.data === "string" ? result.data : undefined);
	}
	return success(typeof value === "string" ? value : undefined);
}

/** Sends `outcome` to the host as the run's reply; a run the host gave up on ignores it. */
async function answer(id: string, outcome: ServiceOutcome): Promise<void> {
	if (isFailure(outcome)) await call("services", "reply", { id, error: outcome.error.message });
	else if (outcome.data === undefined) await call("services", "reply", { id });
	else await call("services", "reply", { id, text: outcome.data });
}
