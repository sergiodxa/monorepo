/**
 * The `crashes` native module: reports the host wrote when it died of an uncaught
 * exception or a fatal signal, kept in the app's data folder until `clear()`. Crashes as
 * they happen (processes, script errors) and saved reports arrive as `crash` events.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import type { NativeError } from "./call.js";

import { call } from "./call.js";

/** What the host recorded as it crashed. */
export interface CrashReport {
	/** Names the report in `clear()`. */
	id: string;
	/** The exception's name and reason, or the signal, such as `"Signal SIGSEGV (11)"`. */
	reason: string;
	/** Symbolicated frames, innermost first. */
	stack: string[];
	/** When it crashed, as an ISO 8601 date. */
	time: string;
	/** The app version that crashed. */
	version: string;
	/** The signal number, for a crash a signal ended. */
	signal?: number;
}

/**
 * A `crash` event. `native` carries a report from an earlier run; `page-process` and
 * `server-process` mean WebKit restarted that web view; `script` is an uncaught error or
 * unhandled rejection in a page (`window` set) or the server view.
 */
export type CrashEvent =
	| { kind: "native"; message: string; report: CrashReport }
	| { kind: "page-process"; message: string; window: number }
	| { kind: "server-process"; message: string }
	| {
			kind: "script";
			message: string;
			process: "page" | "server";
			window?: number;
			source?: string;
			line?: number;
			column?: number;
			stack?: string;
			rejection?: boolean;
	  };

/** The saved crash reports, oldest first. */
export async function reports(): Promise<Result<CrashReport[], NativeError>> {
	return call<CrashReport[]>("crashes", "reports");
}

/** Deletes the reports `ids`, or every report when omitted, once the server has sent them on. */
export async function clear(ids?: string[]): Promise<Result<void, NativeError>> {
	return call("crashes", "clear", ids === undefined ? {} : { ids });
}
