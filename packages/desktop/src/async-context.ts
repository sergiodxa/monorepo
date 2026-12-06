/**
 * `AsyncLocalStorage` for the server view, which runs on JavaScriptCore with web APIs only:
 * one current frame maps each storage to its store, scheduled callbacks run in the frame
 * they were scheduled in, and the build's `await` rewrite restores it at each resumption.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** Each storage's store, replaced whole on every change so a captured frame never moves. */
type Frame = ReadonlyMap<object, unknown>;

/** A function of any shape, as the patched scheduling APIs receive them. */
type AnyFunction = (...args: never[]) => unknown;

/** State every copy of this module shares through `globalThis`, so one frame is current. */
interface Shared {
	frame: Frame;
	empty: Frame;
	/** Whether a microtask will put the empty frame back once the current jobs drain. */
	resetQueued: boolean;
	promiseThen: (this: Promise<unknown>, ...args: unknown[]) => Promise<unknown>;
	queueMicrotask: (callback: () => void) => void;
}

/** The key of the {@link Shared} state and of the build rewrite's helpers on `globalThis`. */
export const ASYNC_CONTEXT_KEY = Symbol.for("sdxc.async-context");

/** The key of the shared state on `globalThis`. */
const SHARED_KEY = Symbol.for("sdxc.async-context.shared");

/** The process-wide state, created by whichever copy of this module loads first. */
const SHARED: Shared = sharedState();

/** Reads the shared state, creating it with the unpatched `then` and `queueMicrotask`. */
function sharedState(): Shared {
	let existing: unknown = Reflect.get(globalThis, SHARED_KEY);
	if (isShared(existing)) return existing;
	let empty: Frame = new Map();
	let promiseThen: unknown = Reflect.get(Promise.prototype, "then");
	let schedule: unknown = Reflect.get(globalThis, "queueMicrotask");
	let created: Shared = {
		frame: empty,
		empty,
		resetQueued: false,
		promiseThen: promiseThen as Shared["promiseThen"],
		queueMicrotask: (callback) => {
			if (typeof schedule === "function") Reflect.apply(schedule, globalThis, [callback]);
			else void Reflect.apply(promiseThen as AnyFunction, Promise.resolve(), [callback]);
		},
	};
	Reflect.set(globalThis, SHARED_KEY, created);
	return created;
}

/** Narrows the value stored under the shared key. */
function isShared(value: unknown): value is Shared {
	return typeof value === "object" && value !== null && "frame" in value;
}

/** Puts the empty frame back, so host calls between tasks start outside every store. */
function reset(): void {
	SHARED.resetQueued = false;
	SHARED.frame = SHARED.empty;
}

/**
 * Makes `frame` current outside any `run`, as a resumed `await` does. The frame stays
 * until the current microtasks drain, and the next task starts in the empty frame.
 */
function resume(frame: Frame): void {
	SHARED.frame = frame;
	if (frame === SHARED.empty || SHARED.resetQueued) return;
	SHARED.resetQueued = true;
	SHARED.queueMicrotask(reset);
}

/** Calls `fn` with `frame` current, and puts the caller's frame back however it ends. */
function runInFrame<R>(frame: Frame, fn: AnyFunction, thisArg: unknown, args: unknown[]): R {
	let previous = SHARED.frame;
	SHARED.frame = frame;
	try {
		return Reflect.apply(fn, thisArg, args) as R;
	} finally {
		SHARED.frame = previous;
	}
}

/** `frame` with `storage` set to `store`. */
function withStore(frame: Frame, storage: object, store: unknown): Frame {
	let next = new Map(frame);
	next.set(storage, store);
	return next;
}

/** `frame` without `storage`, or `frame` itself when it has none. */
function withoutStore(frame: Frame, storage: object): Frame {
	if (!frame.has(storage)) return frame;
	let next = new Map(frame);
	next.delete(storage);
	return next;
}

/**
 * Binds `fn` to the frame current now; anything else passes through untouched, so a
 * scheduling API keeps its own handling of a string or `null` callback.
 */
export function bindToCurrentFrame<T>(fn: T): T {
	if (typeof fn !== "function") return fn;
	let frame = SHARED.frame;
	let callback = fn as AnyFunction;
	return function bound(this: unknown, ...args: unknown[]) {
		return runInFrame(frame, callback, this, args);
	} as T;
}

/** The value a rejected `await` settles to, so the resumed function can rethrow it. */
class Rejection {
	readonly reason: unknown;
	constructor(reason: unknown) {
		this.reason = reason;
	}
}

/** Turns a rejection into a value the rewritten `await` resumes with. */
function toRejection(reason: unknown): Rejection {
	return new Rejection(reason);
}

/**
 * The helpers the build rewrite calls: `await x` becomes `r(c(), await b(x))` and
 * `yield x` in an async generator `r(c(), yield x)`, so the frame captured before the
 * pause is current again as the function resumes, whether it fulfilled or rejected.
 */
export const asyncContextHelpers = {
	/** Captures the current frame. */
	c(): Frame {
		return SHARED.frame;
	},
	/** Settles with `value`'s outcome, a rejection carried as a fulfilled {@link Rejection}. */
	b(value: unknown): Promise<unknown> {
		return SHARED.promiseThen.call(Promise.resolve(value), undefined, toRejection);
	},
	/** Restores `frame`, then returns the resumed value or rethrows the rejection. */
	r(frame: Frame, value: unknown): unknown {
		resume(frame);
		if (value instanceof Rejection) throw value.reason;
		return value;
	},
	/** Restores `frame`, as each `for await` iteration and the loop's exit do. */
	e(frame: Frame): void {
		resume(frame);
	},
};

/** The options `new AsyncLocalStorage()` takes. */
export interface AsyncLocalStorageOptions<T> {
	/** What `getStore()` answers outside every `run`. */
	defaultValue?: T;
	name?: string;
}

/**
 * Node's `AsyncLocalStorage`: a store visible to everything a `run` callback calls,
 * awaits or schedules, and to nothing outside it.
 * @template T The store's type.
 */
export class AsyncLocalStorage<T> {
	readonly name: string;
	#enabled = true;
	#defaultValue: T | undefined;

	constructor(options: AsyncLocalStorageOptions<T> = {}) {
		this.name = options.name ?? "";
		this.#defaultValue = options.defaultValue;
	}

	/** Binds `fn` to the stores current now, wherever it is called later. */
	static bind<F extends AnyFunction>(fn: F): F {
		return bindToCurrentFrame(fn);
	}

	/** Captures every current store; the result runs a function inside them. */
	static snapshot(): <R, A extends unknown[]>(fn: (...args: A) => R, ...args: A) => R {
		let frame = SHARED.frame;
		return (fn, ...args) => runInFrame(frame, fn as AnyFunction, undefined, args);
	}

	/** The store of the innermost `run`, or the default value outside every one. */
	getStore(): T | undefined {
		if (!this.#enabled) return undefined;
		let frame = SHARED.frame;
		return frame.has(this) ? (frame.get(this) as T) : this.#defaultValue;
	}

	/** Calls `fn` with `store` current for it and for everything it schedules or awaits. */
	run<R, A extends unknown[]>(store: T, fn: (...args: A) => R, ...args: A): R {
		this.#enabled = true;
		return runInFrame(withStore(SHARED.frame, this, store), fn as AnyFunction, undefined, args);
	}

	/** Calls `fn` outside this storage, every other storage's store kept. */
	exit<R, A extends unknown[]>(fn: (...args: A) => R, ...args: A): R {
		return runInFrame(withoutStore(SHARED.frame, this), fn as AnyFunction, undefined, args);
	}

	/** Makes `store` current for the rest of this synchronous run and what it schedules. */
	enterWith(store: T): void {
		this.#enabled = true;
		SHARED.frame = withStore(SHARED.frame, this, store);
	}

	/** Answers `undefined` from `getStore()` until the next `run` or `enterWith`. */
	disable(): void {
		this.#enabled = false;
		SHARED.frame = withoutStore(SHARED.frame, this);
	}
}

/** The options `new AsyncResource()` takes; the ids are answered, never tracked. */
export interface AsyncResourceOptions {
	triggerAsyncId?: number;
	requireManualDestroy?: boolean;
}

/** The last id an {@link AsyncResource} was given. */
const RESOURCE_IDS = { last: 1 };

/**
 * Node's `AsyncResource`: captures the stores current when it is created, so a library
 * with its own queue runs each callback in the stores of whoever queued it.
 */
export class AsyncResource {
	readonly type: string;
	#frame: Frame;
	#asyncId: number;
	#triggerAsyncId: number;

	constructor(type: string, options: AsyncResourceOptions | number = {}) {
		this.type = type;
		this.#frame = SHARED.frame;
		RESOURCE_IDS.last += 1;
		this.#asyncId = RESOURCE_IDS.last;
		this.#triggerAsyncId = typeof options === "number" ? options : (options.triggerAsyncId ?? 1);
	}

	/** Binds `fn` to a new resource's stores; `thisArg` fixes its `this`. */
	static bind<F extends AnyFunction>(fn: F, type = "bound-anonymous-fn", thisArg?: unknown): F {
		return new AsyncResource(type).bind(fn, thisArg);
	}

	/** Calls `fn` with this resource's stores current. */
	runInAsyncScope<R, A extends unknown[]>(fn: (...args: A) => R, thisArg?: unknown, ...args: A): R {
		return runInFrame(this.#frame, fn as AnyFunction, thisArg, args);
	}

	/** `fn` running in this resource's stores, with `thisArg` as its `this` when given. */
	bind<F extends AnyFunction>(fn: F, thisArg?: unknown): F {
		let frame = this.#frame;
		return function bound(this: unknown, ...args: unknown[]) {
			return runInFrame(frame, fn, thisArg ?? this, args);
		} as unknown as F;
	}

	/** Answers itself, so Node code that chains it keeps working. */
	emitDestroy(): this {
		return this;
	}

	/** A number unique to this resource, as Node code that logs it expects. */
	asyncId(): number {
		return this.#asyncId;
	}

	/** The id given as `triggerAsyncId` when it was created, or 1. */
	triggerAsyncId(): number {
		return this.#triggerAsyncId;
	}
}

/** One patched property, and how to put the original back. */
interface Patch {
	target: object;
	key: PropertyKey;
	original: PropertyDescriptor | undefined;
}

/** The `on…` handler properties whose callbacks run in the frame they were set in. */
const HANDLER_PROTOTYPES = [
	"AbortSignal",
	"BroadcastChannel",
	"EventSource",
	"FileReader",
	"MessagePort",
	"WebSocket",
	"Worker",
	"XMLHttpRequest",
	"XMLHttpRequestEventTarget",
];

/** Global functions whose first argument is a callback scheduled for later. */
const SCHEDULERS = [
	"setTimeout",
	"setInterval",
	"setImmediate",
	"queueMicrotask",
	"requestAnimationFrame",
	"requestIdleCallback",
];

/** The patches in place, so a second install answers the same undo. */
const INSTALLED: { patches: Patch[] | null } = { patches: null };

/**
 * Patches the scheduling APIs once so every callback runs in the frame current when it
 * was scheduled, and publishes the rewrite's helpers on `globalThis`. Answers a function
 * that removes the patches, which tests call; the server bundle keeps them for its life.
 */
export function installAsyncContext(): () => void {
	if (INSTALLED.patches === null) {
		let patches: Patch[] = [];
		patchThen(patches);
		for (let name of SCHEDULERS) patchScheduler(patches, name);
		patchEventTarget(patches);
		for (let name of HANDLER_PROTOTYPES) patchHandlers(patches, name);
		patchAsyncGenerators(patches);
		define(patches, globalThis, ASYNC_CONTEXT_KEY, {
			value: asyncContextHelpers,
			configurable: true,
		});
		INSTALLED.patches = patches;
	}
	return uninstall;
}

/** Puts every patched property back as it was. */
function uninstall(): void {
	let patches = INSTALLED.patches ?? [];
	INSTALLED.patches = null;
	for (let { target, key, original } of [...patches].reverse()) {
		if (original === undefined) Reflect.deleteProperty(target, key);
		else Reflect.defineProperty(target, key, original);
	}
}

/** Replaces `key` on `target`, recording the original descriptor. */
function define(
	patches: Patch[],
	target: object,
	key: PropertyKey,
	descriptor: PropertyDescriptor,
): void {
	patches.push({ target, key, original: Reflect.getOwnPropertyDescriptor(target, key) });
	Reflect.defineProperty(target, key, descriptor);
}

/** Replaces the method `key` of `target` with `make(original)`, if `target` has one. */
function wrapMethod(
	patches: Patch[],
	target: object | undefined,
	key: string,
	make: (original: AnyFunction) => AnyFunction,
): void {
	if (target === undefined) return;
	let original: unknown = Reflect.get(target, key);
	if (typeof original !== "function") return;
	define(patches, target, key, {
		value: make(original as AnyFunction),
		writable: true,
		configurable: true,
	});
}

/** `then` binds both reactions; `catch` and `finally` call `then`, so they follow. */
function patchThen(patches: Patch[]): void {
	wrapMethod(
		patches,
		Promise.prototype,
		"then",
		(then) =>
			function patchedThen(this: unknown, ...args: unknown[]) {
				return Reflect.apply(then, this, [
					bindToCurrentFrame(args[0]),
					bindToCurrentFrame(args[1]),
				]);
			},
	);
}

/** Binds the callback of the global scheduler `name`, when the runtime has one. */
function patchScheduler(patches: Patch[], name: string): void {
	wrapMethod(
		patches,
		globalThis,
		name,
		(schedule) =>
			function patchedScheduler(this: unknown, ...args: unknown[]) {
				args[0] = bindToCurrentFrame(args[0]);
				return Reflect.apply(schedule, this, args);
			},
	);
}

/** A listener as `addEventListener` takes it. */
type Listener = AnyFunction | { handleEvent: AnyFunction } | null;

/**
 * Binds each listener to the frame it was added in, remembering the bound copy per
 * target, type and phase so `removeEventListener` removes the copy actually added.
 */
function patchEventTarget(patches: Patch[]): void {
	if (typeof EventTarget !== "function") return;
	let bound = new WeakMap<object, Map<string, AnyFunction>>();
	let keyOf = (target: unknown, type: unknown, options: unknown) =>
		`${String(type)}:${captures(options)}:${targetId(target)}`;
	wrapMethod(
		patches,
		EventTarget.prototype,
		"addEventListener",
		(add) =>
			function patchedAdd(this: unknown, type: unknown, listener: Listener, options?: unknown) {
				if (listener === null || (typeof listener !== "object" && typeof listener !== "function")) {
					return Reflect.apply(add, this, [type, listener, options]);
				}
				let copies = bound.get(listener) ?? new Map<string, AnyFunction>();
				bound.set(listener, copies);
				let key = keyOf(this, type, options);
				let copy = copies.get(key) ?? bindListener(listener);
				copies.set(key, copy);
				return Reflect.apply(add, this, [type, copy, options]);
			},
	);
	wrapMethod(
		patches,
		EventTarget.prototype,
		"removeEventListener",
		(remove) =>
			function patchedRemove(this: unknown, type: unknown, listener: Listener, options?: unknown) {
				if (listener === null || (typeof listener !== "object" && typeof listener !== "function")) {
					return Reflect.apply(remove, this, [type, listener, options]);
				}
				let copies = bound.get(listener);
				let key = keyOf(this, type, options);
				let copy = copies?.get(key);
				copies?.delete(key);
				return Reflect.apply(remove, this, [type, copy ?? listener, options]);
			},
	);
}

/** Whether `addEventListener`'s third argument asks for the capture phase. */
function captures(options: unknown): boolean {
	if (typeof options === "boolean") return options;
	return (
		typeof options === "object" && options !== null && Reflect.get(options, "capture") === true
	);
}

/** Stable numbers for event targets, so listener copies are kept per target. */
const TARGET_IDS = { map: new WeakMap<object, number>(), last: 0 };

/** The number {@link TARGET_IDS} gave `target`. */
function targetId(target: unknown): number {
	if (typeof target !== "object" || target === null) return 0;
	let id = TARGET_IDS.map.get(target);
	if (id !== undefined) return id;
	TARGET_IDS.last += 1;
	TARGET_IDS.map.set(target, TARGET_IDS.last);
	return TARGET_IDS.last;
}

/** A function listener bound to the current frame, `handleEvent` objects included. */
function bindListener(listener: AnyFunction | { handleEvent: AnyFunction }): AnyFunction {
	if (typeof listener === "function") return bindToCurrentFrame(listener);
	return bindToCurrentFrame(function handle(event: never) {
		return Reflect.apply(listener.handleEvent, listener, [event]);
	});
}

/**
 * Binds the handler each `on…` property of the global class `name` is set to; reading
 * the property answers the function that was set.
 */
function patchHandlers(patches: Patch[], name: string): void {
	let constructor: unknown = Reflect.get(globalThis, name);
	if (typeof constructor !== "function") return;
	let prototype: unknown = Reflect.get(constructor, "prototype");
	if (typeof prototype !== "object" || prototype === null) return;
	let target = prototype;
	for (let key of Object.getOwnPropertyNames(target)) {
		let descriptor = Reflect.getOwnPropertyDescriptor(target, key);
		let { get, set } = descriptor ?? {};
		if (!key.startsWith("on") || get === undefined || set === undefined) continue;
		let set_ = set;
		let get_ = get;
		let originals = new WeakMap<object, unknown>();
		define(patches, target, key, {
			configurable: true,
			enumerable: descriptor?.enumerable ?? true,
			get(this: object) {
				let current: unknown = Reflect.apply(get_, this, []);
				return typeof current === "function" ? (originals.get(current) ?? current) : current;
			},
			set(this: object, handler: unknown) {
				let copy = bindToCurrentFrame(handler);
				if (typeof copy === "function") originals.set(copy, handler);
				Reflect.apply(set_, this, [copy]);
			},
		});
	}
}

/**
 * Puts the caller's frame back after an async generator's `next`, `return` or `throw`:
 * the generator restores its own frame as it resumes and keeps it until it pauses.
 */
function patchAsyncGenerators(patches: Patch[]): void {
	async function* sample(): AsyncGenerator<never> {}
	let prototype: object | undefined = Object.getPrototypeOf(Object.getPrototypeOf(sample()));
	for (let key of ["next", "return", "throw"]) {
		wrapMethod(
			patches,
			prototype,
			key,
			(method) =>
				function patchedStep(this: unknown, ...args: unknown[]) {
					let frame = SHARED.frame;
					try {
						return Reflect.apply(method, this, args);
					} finally {
						SHARED.frame = frame;
					}
				},
		);
	}
}
