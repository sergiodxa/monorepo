/**
 * The Node globals the server bundle's npm dependencies expect, installed before the app's
 * own code runs: `process`, `Buffer`, `global`, `setImmediate`. WebKit has none of them,
 * and `sdxc-desktop build` imports this module ahead of the server entry.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Buffer } from "node:buffer";
import * as polyfill from "node:process";

/** Runs `callback` with `args` after the current task, before any timer. */
function nextTick(callback: (...args: unknown[]) => void, ...args: unknown[]): void {
	queueMicrotask(() => callback(...args));
}

/** Runs `callback` with `args` on the next turn of the event loop. */
function setImmediate(callback: (...args: unknown[]) => void, ...args: unknown[]): unknown {
	return setTimeout(callback, 0, ...args);
}

/**
 * Installs each global the runtime lacks. The bundler's `node:process` polyfill drops
 * `nextTick`'s arguments, which `node:stream` relies on, so its export is replaced too.
 */
function install(): void {
	let exports: object = polyfill;
	Reflect.set(exports, "nextTick", nextTick);
	let globals: Record<string, unknown> = {
		global: globalThis,
		process: { ...polyfill, nextTick, platform: "darwin" },
		Buffer,
		setImmediate,
		clearImmediate: clearTimeout,
	};
	for (let [name, value] of Object.entries(globals)) {
		if (!(name in globalThis)) Reflect.set(globalThis, name, value);
	}
}

install();
