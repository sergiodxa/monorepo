/**
 * The `services` native module: `define()` declares the entries an app adds to every app's
 * Services menu, `createService()` types each handler, and `createServices()` maps them and
 * answers each run, writing a returned text back over the other app's selection.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, isFailure, success, wrap } from "@sdxc/result";

import type { ServiceDataType, ServiceSpec } from "../config.js";

import { call } from "./call.js";
import { on } from "./events.js";

/**
 * A key from `createContextKey()` in `remix/router`, so one key publishes a value to routes
 * and to service runs alike.
 */
export interface ContextKey<Value> {
	defaultValue?: Value;
}

/** A declared service, named after the key `define()` filed it under. */
export type Service<Name extends string = string, Spec extends ServiceSpec = ServiceSpec> = Spec & {
	name: Name;
};

/** The catalog `define()` answers: every entry named after its key, ready for `config.services`. */
export type ServiceCatalog<
	Specs extends Record<string, ServiceSpec> = Record<string, ServiceSpec>,
> = {
	[Name in keyof Specs & string]: Service<Name, Specs[Name]>;
};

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
export type ServiceSelection<Spec extends ServiceSpec> =
	true extends IsUnion<Spec["sendTypes"][number]>
		? Partial<Pick<SelectionFields, SelectionKey<Spec["sendTypes"][number]>>>
		: Pick<SelectionFields, SelectionKey<Spec["sendTypes"][number]>>;

/** What a handler answers: the replacement text for a service with return types, else nothing. */
export type ServiceAnswer<Spec extends ServiceSpec> = Spec extends { returnTypes: "text"[] }
	? string
	: void;

/** One run of a service, as its handler receives it. */
export interface ServiceContext<Spec extends ServiceSpec = ServiceSpec> {
	/** The key the service has in the catalog. */
	service: string;
	selection: ServiceSelection<Spec>;
	/**
	 * Aborts once a reply can no longer reach the other app: at the host's deadline for a
	 * service with return types, or when the runner stops listening.
	 */
	signal: AbortSignal;
	/**
	 * The value middleware published under `key`, or its default. Reading a key nothing
	 * set and with no default throws, the same as a route's context.
	 */
	get<Value>(key: ContextKey<Value>): Value;
	/** Publishes `value` under `key` for the middleware after this one and the handler. */
	set<Value>(key: ContextKey<Value>, value: Value): void;
	has(key: ContextKey<unknown>): boolean;
}

/** What a run ends with: the replacement text, nothing to keep the selection, or the error. */
export type ServiceOutcome = Result<string | void, Error>;

/**
 * Runs around a handler: it can publish values with `context.set`, wrap the run, or end it
 * early by answering a failure without calling `next`.
 *
 * @example let log: ServiceMiddleware = async (context, next) => { let outcome = await next(); currentLog().info("service", { ok: isSuccess(outcome) }); return outcome; };
 */
export type ServiceMiddleware = (
	context: ServiceContext,
	next: () => Promise<ServiceOutcome>,
) => Promise<ServiceOutcome>;

/** Middleware for every run of a runner, or for one service's runs in `map()`. */
export interface ServiceMiddlewareOptions {
	/** Runs in order, a runner's own before a service's. */
	middleware?: ServiceMiddleware[];
}

/**
 * Answers a run. A returned failure or a thrown error ends it with the error's message,
 * which the other app shows as the service's error.
 */
export type ServiceHandler<Spec extends ServiceSpec = ServiceSpec> = (
	context: ServiceContext<Spec>,
) =>
	| ServiceAnswer<Spec>
	| Result<ServiceAnswer<Spec>, Error>
	| Promise<ServiceAnswer<Spec> | Result<ServiceAnswer<Spec>, Error>>;

/** Maps each declared service to its handler and answers the runs other apps send. */
export interface ServiceRunner<Catalog extends ServiceCatalog, Mapped extends string = never> {
	/** Answers every run of `service` with `handler`; mapping a service twice is a type error. */
	map<Name extends Exclude<keyof Catalog & string, Mapped>, Spec extends ServiceSpec>(
		service: Service<Name, Spec>,
		handler: ServiceHandler<Spec>,
		options?: ServiceMiddlewareOptions,
	): ServiceRunner<Catalog, Mapped | Name>;
	/**
	 * Answers runs until `signal` aborts. A run of a service with no handler fails at once
	 * with a message naming the service, so the other app shows it without waiting.
	 */
	listen(options?: { signal?: AbortSignal }): void;
}

/** A run as the host sends it in the `service` event. */
export interface ServiceRequest {
	/** Names this run in the host's reply. */
	id: string;
	/** The key the service has in `config.services`. */
	service: string;
	/** Whether the other app waits for a reply, because the service has return types. */
	returns: boolean;
	/** Milliseconds until the host stops waiting, for a run that returns. */
	timeout?: number;
	text?: string;
	urls?: string[];
	files?: string[];
}

/**
 * Names every service after its key, so `config.services` takes the catalog as it is and
 * `map()` and `createService()` take its entries.
 *
 * @example export default services.define({ titleCase: { label: "Title Case", sendTypes: ["text"], returnTypes: ["text"] } });
 */
export function define<Specs extends Record<string, ServiceSpec>>(
	specs: Specs,
): ServiceCatalog<Specs> {
	let catalog: Record<string, Service> = {};
	for (let [name, spec] of Object.entries(specs)) catalog[name] = { ...spec, name };
	return catalog as ServiceCatalog<Specs>;
}

/**
 * Types a handler against its declaration, so it can live in its own file.
 *
 * @example export default services.createService(serviceset.titleCase, ({ selection }) => titleCase(selection.text));
 */
export function createService<Name extends string, Spec extends ServiceSpec>(
	_service: Service<Name, Spec>,
	handler: ServiceHandler<Spec>,
): ServiceHandler<Spec> {
	return handler;
}

/** A mapped handler with the middleware that runs before it. */
interface Route {
	handler: ServiceHandler;
	middleware: ServiceMiddleware[];
}

/**
 * Creates the runner that answers the services of `catalog`, running `middleware` around
 * every handler.
 *
 * @example services.createServices(serviceset, { middleware: [log] }).map(serviceset.titleCase, titleCase).listen();
 */
export function createServices<Catalog extends ServiceCatalog>(
	_catalog: Catalog,
	options: ServiceMiddlewareOptions = {},
): ServiceRunner<Catalog> {
	let shared = options.middleware ?? [];
	let routes = new Map<string, Route>();
	let runner: ServiceRunner<Catalog, string> = {
		map(service, handler, { middleware = [] } = {}) {
			routes.set(service.name, {
				handler: handler as unknown as ServiceHandler,
				middleware: [...shared, ...middleware],
			});
			return runner;
		},
		listen({ signal } = {}) {
			on("service", (request) => void run(request, routes.get(request.service), signal), {
				signal,
			});
		},
	};
	return runner as ServiceRunner<Catalog>;
}

/** Runs one request through its middleware and handler, and sends the outcome when the other app waits. */
async function run(
	request: ServiceRequest,
	route: Route | undefined,
	stop: AbortSignal | undefined,
): Promise<void> {
	if (!route) {
		if (request.returns) {
			await send(
				request.id,
				failure(new Error(`No handler answers the service ${request.service}.`)),
			);
		}
		return;
	}
	let context = createContext(request, runSignal(request, stop));
	let outcome = await through(route, context, 0);
	if (!request.returns || context.signal.aborted) return;
	await send(request.id, outcome);
}

/** Runs the middleware at `index`, or the handler once every middleware called `next`. */
async function through(
	route: Route,
	context: ServiceContext,
	index: number,
): Promise<ServiceOutcome> {
	let middleware = route.middleware[index];
	let outcome: Result<unknown, Error> = middleware
		? await wrap(async () => middleware(context, () => through(route, context, index + 1)))
		: await wrap(async () => route.handler(context));
	if (isFailure(outcome)) return outcome;
	return asOutcome(outcome.data);
}

/** The context a run's middleware and handler share, with its own store of published values. */
function createContext(request: ServiceRequest, signal: AbortSignal): ServiceContext {
	let values = new Map<ContextKey<unknown>, unknown>();
	return {
		service: request.service,
		selection: selectionOf(request),
		signal,
		get<Value>(key: ContextKey<Value>): Value {
			if (values.has(key)) return values.get(key) as Value;
			if ("defaultValue" in key) return key.defaultValue as Value;
			throw new Error(`No value was set for this context key in the service ${request.service}.`);
		},
		set(key, value) {
			values.set(key, value);
		},
		has(key) {
			return values.has(key);
		},
	};
}

/** Aborts when the host stops waiting for the run or the runner stops listening. */
function runSignal(request: ServiceRequest, stop: AbortSignal | undefined): AbortSignal {
	let controller = new AbortController();
	let abort = () => controller.abort(new DOMException("The service run ended.", "AbortError"));
	if (stop?.aborted) abort();
	stop?.addEventListener("abort", abort, { once: true });
	if (request.returns && request.timeout !== undefined) {
		let timer = setTimeout(abort, request.timeout);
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

/** A handler's or middleware's answer as an outcome, whether it returned a Result or a plain value. */
function asOutcome(answer: unknown): ServiceOutcome {
	if (isResult(answer)) return answer as ServiceOutcome;
	return success(typeof answer === "string" ? answer : undefined);
}

/** Whether `value` is a `Result` from `@sdxc/result`. */
function isResult(value: unknown): value is Result<unknown, Error> {
	if (typeof value !== "object" || value === null || !("status" in value)) return false;
	return (
		(value.status === "success" && "data" in value) ||
		(value.status === "failure" && "error" in value && value.error instanceof Error)
	);
}

/** Sends the host the text that replaces the selection, nothing to keep it, or the error. */
async function send(id: string, outcome: ServiceOutcome): Promise<void> {
	if (isFailure(outcome)) {
		await call("services", "reply", { id, error: outcome.error.message });
		return;
	}
	let text = outcome.data;
	await call("services", "reply", typeof text === "string" ? { id, text } : { id });
}
