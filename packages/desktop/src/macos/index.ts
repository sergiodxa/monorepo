/**
 * The bridge to the macOS host that every module under `@sdxc/desktop/macos/<module>`
 * builds on: host events, the error each call fails with, and `defineNative` for an app's
 * own Swift modules. Outside the app every call fails with `unavailable`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export type { CallOptions, NativeErrorCode, NativeMessage } from "./call.js";
export type { NativeFunctions } from "./define.js";
export type { SFSymbol } from "./sf-symbols.data.js";
export type {
	DesktopEvents,
	DesktopEventType,
	DesktopListener,
	DesktopListenerOptions,
} from "./events.js";

export { call, NativeError } from "./call.js";
export { defineNative } from "./define.js";
export { on } from "./events.js";
