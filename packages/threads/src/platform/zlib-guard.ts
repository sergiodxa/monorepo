/**
 * Keeps an abort from killing the process on Node releases before 26.15.1: there, a worker
 * terminated after it builds a zlib handle and before it initializes it fails an assertion that
 * aborts every thread. The worker marks those microseconds, and the pool waits them out.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** Set by the pool once it will terminate the thread; the thread builds no zlib handle after. */
const STOPPING = 1;

/** Set by the thread from building a zlib handle until it is initialized. */
const BUILDING = 2;

/**
 * The longest a termination waits for a handle, in milliseconds. Building one takes a few
 * microseconds, so this is reached only when the machine leaves the thread unscheduled.
 */
const MAX_WAIT_MS = 100;

/**
 * The worker's half, as source text to run before any job with `guard`, the shared lock, in
 * scope. It wraps the native constructors every zlib API builds on, `CompressionStream`
 * included; where Node denies access to them (its permission model), zlib works unguarded.
 */
export const ZLIB_GUARD = `
let guardZlib = (lock) => {
	let enter = () => {
		if ((Atomics.or(lock, 0, ${BUILDING}) & ${STOPPING}) === 0) return;
		leave();
		for (;;) Atomics.wait(lock, 0, ${STOPPING});
	};
	let leave = () => {
		if (Atomics.and(lock, 0, ~${BUILDING}) & ${STOPPING}) Atomics.notify(lock, 0);
	};
	let { noDeprecation } = process;
	process.noDeprecation = true;
	try {
		let binding = process.binding("zlib");
		for (let name of ["Zlib", "BrotliEncoder", "BrotliDecoder", "ZstdCompress", "ZstdDecompress"]) {
			let Native = binding[name];
			if (typeof Native !== "function") continue;
			let { init } = Native.prototype;
			Native.prototype.init = function (...args) {
				try {
					return init.apply(this, args);
				} finally {
					leave();
				}
			};
			binding[name] = function (...args) {
				enter();
				try {
					return new Native(...args);
				} catch (error) {
					leave();
					throw error;
				}
			};
			binding[name].prototype = Native.prototype;
		}
	} catch {
	} finally {
		process.noDeprecation = noDeprecation;
	}
};
guardZlib(guard);
`;

/** Whether this runtime aborts when a worker is terminated inside a zlib handle's creation. */
export function needsZlibGuard(versions: { node?: string; bun?: string }): boolean {
	if (versions.bun !== undefined || versions.node === undefined) return false;
	let [major = 0, minor = 0, patch = 0] = versions.node
		.split(".")
		.map((part) => parseInt(part, 10));
	if (major !== 26) return major < 26;
	return minor < 15 || (minor === 15 && patch < 1);
}

/**
 * Blocks until the thread is outside a zlib handle's creation and can no longer enter one, so
 * terminating it is safe. Returns at once unless the thread is building a handle right now.
 */
export function holdZlib(lock: Int32Array<SharedArrayBuffer>): void {
	let state = Atomics.or(lock, 0, STOPPING);
	if (state & BUILDING) Atomics.wait(lock, 0, STOPPING | BUILDING, MAX_WAIT_MS);
}
