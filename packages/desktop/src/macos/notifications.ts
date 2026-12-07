/**
 * The `notifications` native module: a catalog of the app's kinds of notification, one
 * handler per kind, and a runner that registers their buttons, posts them, and answers
 * every click, action or dismissal through middleware and the kind's handler.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";
import type { ContextEntries, ContextEntry, ContextValue } from "remix/router";

import { failure, isFailure, success, wrap } from "@sdxc/result";

import type { StandardSchema } from "./keychain.js";

import { NativeError, call } from "./call.js";
import { on } from "./events.js";

/** A button on a notification of one kind; choosing it runs the kind's handler. */
export interface NotificationActionSpec {
	title: string;
	/** Draws the button in red, for an action that deletes or discards. */
	destructive?: boolean;
	/** Runs the handler with the app left where it is, as a snooze or a reply usually should. */
	background?: boolean;
	/** Turns the button into a text field; what the user types arrives as the context's `reply`. */
	reply?: { placeholder?: string; button?: string };
}

/** One kind of notification: the data it carries, its buttons, and whether a dismissal reaches it. */
export interface NotificationKind {
	/** Checks the data `show` posts and the data a click hands back, which arrives as JSON. */
	data?: StandardSchema;
	actions?: Record<string, NotificationActionSpec>;
	/** Runs the handler with `type: "dismiss"` when the user clears a notification of this kind. */
	dismiss?: boolean;
}

/** A catalog `define()` answers: every kind named after its key. */
export type NotificationCatalog<
	Specs extends Record<string, NotificationKind> = Record<string, NotificationKind>,
> = {
	[Name in keyof Specs & string]: Specs[Name] & { name: Name };
};

/** A kind named after its catalog key, as {@link define} answers it. */
export type NamedNotificationKind = NotificationKind & { name: string };

/** The data a notification of `Kind` carries, the output of its `data` schema. */
export type NotificationData<Kind> = Kind extends { data: StandardSchema<infer Output> }
	? Output
	: undefined;

/** The action ids a notification of `Kind` offers. */
export type NotificationActionName<Kind> = Kind extends { actions: infer Actions }
	? keyof Actions & string
	: never;

/**
 * What the user did: a click on the notification, a dismissal, or one of the kind's
 * actions, with the text typed into a reply field.
 */
export type NotificationResponse<Action extends string = string> =
	| { type: "click" | "dismiss"; action: null; reply: null }
	| { type: "action"; action: Action; reply: string | null };

/** A response as Swift sends it in the `notification` event, `data` still JSON. */
export interface NotificationRequest {
	id: string;
	/** The kind it was posted as, or `null` for one {@link show} posted without a kind. */
	kind: string | null;
	type: "click" | "action" | "dismiss";
	action: string | null;
	data: string | null;
	reply?: string;
}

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
 * What middleware and a handler receive for one response. `signal` aborts when the
 * runner stops listening, and `get`/`set` carry values middleware publishes.
 */
export type NotificationContext<
	Data = unknown,
	Action extends string = string,
	Entries extends ContextEntries = [],
> = NotificationResponse<Action> & {
	/** The notification's id, for {@link get} to update or dismiss it. */
	id: string;
	kind: string;
	data: Data;
	signal: AbortSignal;
	get: <Key extends object>(key: Key) => EntryValue<Entries, Key>;
	has: (key: object) => boolean;
	set: <Key extends object>(key: Key, value: ContextValue<Key>) => void;
};

/** How a response ended: done, or why the handler or the data check failed. */
export type NotificationOutcome = Result<void, Error>;

/** What a handler may return: nothing, or a `Result` whose failure fails the response. */
export type NotificationReturn = void | Result<unknown, Error>;

/** Hidden type of what a middleware publishes, read by {@link createNotifications}. */
declare const PUBLISHES: unique symbol;

/**
 * Runs around a handler: it may publish values with `context.set`, wrap `next()`, or end
 * the response early by returning its own outcome. `Publishes` names what it sets, as
 * `{ key, value }` or a list of them, so handlers read those values typed.
 */
export type NotificationMiddleware<Publishes extends ContextEntry | ContextEntries = []> = ((
	context: NotificationContext<unknown, string, ContextEntries>,
	next: () => Promise<NotificationOutcome>,
) => Promise<NotificationOutcome>) & { readonly [PUBLISHES]?: Publishes };

/** A middleware publishing anything. */
// oxlint-disable-next-line typescript/no-explicit-any -- the published entries vary per middleware
export type AnyNotificationMiddleware = NotificationMiddleware<any>;

/** The entries a middleware list publishes, in order. */
type Published<List extends readonly AnyNotificationMiddleware[]> = List extends readonly [
	infer First,
	...infer Rest extends readonly AnyNotificationMiddleware[],
]
	? First extends NotificationMiddleware<infer Publishes>
		? [...(Publishes extends ContextEntry ? [Publishes] : Publishes), ...Published<Rest>]
		: Published<Rest>
	: [];

/**
 * The app's notification types, augmented once with the runner's context so every handler
 * reads what the runner's middleware publishes.
 *
 * @example declare module "@sdxc/desktop/macos/notifications" { interface NotificationTypes { context: NotificationRunnerContext<typeof notificationRunner> } }
 */
// oxlint-disable-next-line typescript/no-empty-interface -- filled by module augmentation
export interface NotificationTypes {}

/** The entries the app's runner publishes, from {@link NotificationTypes}. */
type AppEntries = NotificationTypes extends {
	context: NotificationContext<unknown, string, infer Entries>;
}
	? Entries
	: [];

/** A handler bound to one kind, with the middleware it runs after the runner's. */
export interface NotificationHandler<Kind extends NotificationKind = NotificationKind> {
	definition: Kind;
	middleware: readonly AnyNotificationMiddleware[];
	handler(
		context: NotificationContext<unknown, string, ContextEntries>,
	): Promise<NotificationReturn>;
}

/** A handler of `Kind` that also reads what `Middleware` publishes. */
type KindHandler<Kind, Middleware extends readonly AnyNotificationMiddleware[]> = (
	context: NotificationContext<
		NotificationData<Kind>,
		NotificationActionName<Kind>,
		[...AppEntries, ...Published<Middleware>]
	>,
) => NotificationReturn | Promise<NotificationReturn>;

/** What a notification shows and when. */
export interface ShowOptions {
	/** Reusing an id replaces the earlier notification. A new id is generated when omitted. */
	id?: string;
	title: string;
	subtitle?: string;
	body?: string;
	/**
	 * Posts it without the default sound.
	 *
	 * @default false
	 */
	silent?: boolean;
	/** Groups notifications sharing it in Notification Center. */
	group?: string;
	/** Delivers it at this moment instead of now; a moment already past delivers it now. */
	at?: Date;
	/** Withdraws the notification when it aborts; an already aborted signal posts nothing. */
	signal?: AbortSignal;
}

/** {@link ShowOptions} with the data a notification of `Kind` carries. */
export type KindShowOptions<Kind> = ShowOptions &
	(NotificationData<Kind> extends undefined
		? { data?: undefined }
		: { data: NotificationData<Kind> });

/** The fields {@link NotificationHandle.update} changes; a field left out keeps its value. */
export interface UpdateOptions<Data = unknown> {
	title?: string;
	subtitle?: string;
	body?: string;
	silent?: boolean;
	group?: string;
	data?: Data;
}

/** A posted notification, changed or withdrawn by its id. */
export interface NotificationHandle<Data = unknown> {
	readonly id: string;
	/**
	 * Changes the fields given and posts it again under the same id: a scheduled one keeps its
	 * moment, a shown one shows again. Fails with `not-found` once it is gone.
	 */
	update(options: UpdateOptions<Data>): Promise<Result<void, NativeError>>;
	/** Withdraws it, whether still scheduled or already shown. */
	dismiss(): Promise<Result<void, NativeError>>;
}

/** A notification scheduled or still listed in Notification Center. */
export interface NotificationEntry {
	id: string;
	kind: string | null;
	title: string;
	subtitle: string;
	body: string;
	/** The data it was posted with, parsed from JSON, or `undefined` when it carries none. */
	data: unknown;
	/** When a scheduled one is delivered. */
	at?: Date;
	delivered: boolean;
}

/** An entry as Swift sends it: `data` as JSON and `at` as an ISO 8601 date. */
interface NativeEntry extends Omit<NotificationEntry, "data" | "at"> {
	data: string | null;
	at?: string;
}

/**
 * Names every kind after its key and keeps its literal types, so handlers read typed data
 * and action ids. Each kind becomes a macOS category, which is where its buttons live.
 *
 * @example export default notifications.define({ reminder: { data: s.object({ note: s.number() }), actions: { done: { title: "Mark Done", background: true } } } });
 */
export function define<const Specs extends Record<string, NotificationKind>>(
	specs: Specs,
): NotificationCatalog<Specs> {
	let catalog: Record<string, NamedNotificationKind> = {};
	for (let [name, spec] of Object.entries(specs)) catalog[name] = { ...spec, name };
	return catalog as NotificationCatalog<Specs>;
}

/**
 * Binds `handler` to one kind of a catalog, with `middleware` that runs only for it.
 *
 * @example export default notifications.createNotification(notificationset.reminder, ({ type, data }) => { if (type === "click") void windows.open(`/notes/${data.note}`); });
 */
export function createNotification<
	Kind extends NotificationKind,
	const Middleware extends readonly AnyNotificationMiddleware[] = [],
>(
	definition: Kind,
	handler:
		| KindHandler<Kind, Middleware>
		| { middleware?: Middleware; handler: KindHandler<Kind, Middleware> },
): NotificationHandler<Kind> {
	let options = typeof handler === "function" ? { handler } : handler;
	let run = options.handler as (context: unknown) => NotificationReturn;
	return {
		definition,
		middleware: options.middleware ?? [],
		handler: async (context) => run(context),
	};
}

/** Options for {@link createNotifications}. */
export interface NotificationsOptions<Middleware extends readonly AnyNotificationMiddleware[]> {
	/** Runs, in order, before every kind's own middleware and handler. */
	middleware?: Middleware;
}

/** Options for {@link NotificationRunner.listen} and {@link NotificationRunner.invoke}. */
export interface NotificationRunOptions {
	/** Stops listening and aborts the handlers in flight, or aborts an invoked one. */
	signal?: AbortSignal;
}

/** A response {@link NotificationRunner.invoke} runs, as a click on a `Kind` notification would. */
export type InvokedResponse<Kind> = NotificationResponse<NotificationActionName<Kind>> & {
	id?: string;
	data: NotificationData<Kind>;
};

/** Posts one catalog's kinds and answers what the user does with them. */
export interface NotificationRunner<
	Catalog extends NotificationCatalog,
	Entries extends ContextEntries,
	Mapped extends string = never,
> {
	/** Carries the runner's context type to {@link NotificationRunnerContext}. */
	readonly [PUBLISHES]?: Entries;
	/** Answers responses to `definition` with `handler`; mapping a kind twice is a type error. */
	map<Name extends Exclude<keyof Catalog & string, Mapped>>(
		definition: Catalog[Name] & { name: Name },
		handler: NotificationHandler<Catalog[Name]>,
	): NotificationRunner<Catalog, Entries, Mapped | Name>;
	/**
	 * Registers the catalog's buttons, then answers every response until `signal` aborts,
	 * the response that launched the app included. A failed handler reaches `reportError`.
	 */
	listen(options?: NotificationRunOptions): Promise<Result<void, NativeError>>;
	/**
	 * Posts a notification of `definition`, registering the catalog first. Fails with `denied`
	 * when the user turned notifications off and `invalid` for data its schema rejects.
	 */
	show<Name extends keyof Catalog & string>(
		definition: Catalog[Name] & { name: Name },
		options: KindShowOptions<Catalog[Name]>,
	): Promise<Result<NotificationHandle<NotificationData<Catalog[Name]>>, NativeError>>;
	/** Runs `definition`'s handler with `response` the way a click would, for tests and the app. */
	invoke<Name extends keyof Catalog & string>(
		definition: Catalog[Name] & { name: Name },
		response: InvokedResponse<Catalog[Name]>,
		options?: NotificationRunOptions,
	): Promise<NotificationOutcome>;
}

/** The context a runner's handlers receive, for {@link NotificationTypes}. */
export type NotificationRunnerContext<Runner> =
	// oxlint-disable-next-line typescript/no-explicit-any -- any catalog and mapped set
	Runner extends NotificationRunner<any, infer Entries, any>
		? NotificationContext<unknown, string, Entries>
		: never;

/**
 * Creates the runner for `catalog`, with `middleware` that runs before every kind.
 *
 * @example export const notificationRunner = notifications.createNotifications(notificationset).map(notificationset.reminder, reminder);
 */
export function createNotifications<
	Catalog extends NotificationCatalog,
	const Middleware extends readonly AnyNotificationMiddleware[] = [],
>(
	catalog: Catalog,
	options: NotificationsOptions<Middleware> = {},
): NotificationRunner<Catalog, Published<Middleware>> {
	let shared = options.middleware ?? [];
	let handlers = new Map<string, NotificationHandler>();
	let registered: Promise<Result<void, NativeError>> | undefined;

	/** Registers the catalog once; a failed registration is retried by the next caller. */
	async function register(): Promise<Result<void, NativeError>> {
		registered ??= call("notifications", "register", { kinds: kindsOf(catalog) });
		let result = await registered;
		if (isFailure(result)) registered = undefined;
		return result;
	}

	/** Checks `data` against `name`'s schema and runs the middleware chain and the handler. */
	async function run(
		name: string,
		response: NotificationResponse & { id: string; data: unknown },
		signal: AbortSignal,
	): Promise<NotificationOutcome> {
		let handler = handlers.get(name);
		if (!handler) return failure(new Error(`No handler is mapped to the notification "${name}".`));
		let data = await check(catalog[name], response.data);
		if (isFailure(data)) return data;
		let context = createContext({ ...response, data: data.data, kind: name }, signal);
		let chain = [...shared, ...handler.middleware];
		let step = async (index: number): Promise<NotificationOutcome> => {
			let middleware = chain[index];
			if (middleware) return middleware(context, async () => step(index + 1));
			return settle(await wrap(async () => handler.handler(context)));
		};
		let outcome = await wrap(async () => step(0));
		return isFailure(outcome) ? outcome : outcome.data;
	}

	let runner: NotificationRunner<Catalog, Published<Middleware>, string> = {
		map(definition, handler) {
			handlers.set(definition.name, handler as unknown as NotificationHandler);
			return runner;
		},
		async listen({ signal } = {}) {
			let result = await register();
			if (isFailure(result) || signal?.aborted) return result;
			let running = signal ?? new AbortController().signal;
			on(
				"notification",
				(detail) => {
					let request = detail as unknown as NotificationRequest;
					if (request.kind === null) return;
					let response = responseOf(request);
					void run(request.kind, response, running).then((outcome) => {
						if (isFailure(outcome) && !running.aborted) globalThis.reportError?.(outcome.error);
					});
				},
				{ signal },
			);
			return success(undefined);
		},
		async show(definition, showOptions) {
			let data = await check(definition, showOptions.data);
			if (isFailure(data)) return failure(new NativeError("invalid", data.error.message));
			let result = await register();
			if (isFailure(result)) return result;
			return post({ ...showOptions, kind: definition.name }) as never;
		},
		async invoke(definition, response, { signal = new AbortController().signal } = {}) {
			return run(definition.name, { id: "invoked", ...response }, signal);
		},
	};
	return runner as NotificationRunner<Catalog, Published<Middleware>>;
}

/**
 * Posts a notification with no kind: no buttons and no handler, for a message the user
 * only reads. Fails with `denied` when the user turned notifications off.
 */
export async function show(
	options: ShowOptions & { data?: unknown },
): Promise<Result<NotificationHandle, NativeError>> {
	return post(options);
}

/** A handle on the notification `id`, posted in this run or an earlier one. */
export function get<Data = unknown>(id: string): NotificationHandle<Data> {
	return {
		id,
		update: async (options) => {
			let { data, ...fields } = options;
			let args: Record<string, unknown> = { ...fields, id };
			if (data !== undefined) args.data = JSON.stringify(data);
			let result = await call<string>("notifications", "update", args);
			return isFailure(result) ? result : success(undefined);
		},
		dismiss: async () => dismiss(id),
	};
}

/** Withdraws the notifications `ids`, scheduled or shown, or every one of the app's when omitted. */
export async function dismiss(ids?: string | string[]): Promise<Result<void, NativeError>> {
	if (ids === undefined) return call("notifications", "dismiss");
	return call("notifications", "dismiss", { ids: typeof ids === "string" ? [ids] : ids });
}

/** The app's notifications still scheduled or listed in Notification Center, scheduled first. */
export async function list(): Promise<Result<NotificationEntry[], NativeError>> {
	let result = await call<NativeEntry[]>("notifications", "list");
	if (isFailure(result)) return result;
	return success(
		result.data.map(({ at, data, ...entry }) => ({
			...entry,
			data: parseData(data),
			...(at === undefined ? {} : { at: new Date(at) }),
		})),
	);
}

/** Sends `options` to Swift and answers a handle that withdraws it when `signal` aborts. */
async function post(
	options: ShowOptions & { data?: unknown; kind?: string },
): Promise<Result<NotificationHandle, NativeError>> {
	let { at, data, signal, ...rest } = options;
	if (signal?.aborted)
		return failure(new NativeError("aborted", "The signal was already aborted."));
	let args: Record<string, unknown> = { ...rest };
	if (at !== undefined) args.at = at.toISOString();
	if (data !== undefined) args.data = JSON.stringify(data);
	let result = await call<string>("notifications", "show", args);
	if (isFailure(result)) return result;
	let handle = get(result.data);
	signal?.addEventListener("abort", () => void handle.dismiss(), { once: true });
	return success(handle);
}

/** The catalog as Swift registers it: each kind's name, buttons and dismissal option. */
function kindsOf(catalog: NotificationCatalog): unknown[] {
	return Object.values(catalog).map((kind) => ({
		name: kind.name,
		dismiss: kind.dismiss === true,
		actions: Object.entries(kind.actions ?? {}).map(([id, action]) => ({ ...action, id })),
	}));
}

/** The response a `notification` event carries, its JSON data parsed. */
function responseOf(
	request: NotificationRequest,
): NotificationResponse & { id: string; data: unknown } {
	let data = parseData(request.data);
	if (request.type === "action" && request.action !== null) {
		return {
			id: request.id,
			type: "action",
			action: request.action,
			reply: request.reply ?? null,
			data,
		};
	}
	let type: "click" | "dismiss" = request.type === "dismiss" ? "dismiss" : "click";
	return { id: request.id, type, action: null, reply: null, data };
}

/** The value JSON `text` holds, or `undefined` for none or for text that is not JSON. */
function parseData(text: string | null): unknown {
	if (text === null) return undefined;
	try {
		return JSON.parse(text) as unknown;
	} catch {
		return undefined;
	}
}

/** `data` checked against `kind`'s schema; a kind without one carries `undefined`. */
async function check(
	kind: NotificationKind | undefined,
	data: unknown,
): Promise<Result<unknown, Error>> {
	if (kind?.data === undefined) return success(undefined);
	let result = await kind.data["~standard"].validate(data);
	if (result.issues === undefined) return success(result.value);
	let issues = result.issues.map((issue) => issue.message).join("; ");
	return failure(new Error(`The notification's data failed its schema: ${issues}`));
}

/** A fresh context for one response; values set on it live only for that response. */
function createContext(
	response: NotificationResponse & { id: string; data: unknown; kind: string },
	signal: AbortSignal,
): NotificationContext<unknown, string, ContextEntries> {
	let values = new Map<object, unknown>();
	return {
		...response,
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

/** A handler's return as an outcome: a thrown error, or a failed `Result`, fails the response. */
function settle(returned: Result<NotificationReturn, Error>): NotificationOutcome {
	if (isFailure(returned)) return returned;
	let value = returned.data;
	if (typeof value === "object" && value !== null && isFailure(value)) return value;
	return success(undefined);
}
