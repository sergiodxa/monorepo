/**
 * The `crashes` native module: metadata the app attaches to crash reports and `crash` events,
 * and the reports the host wrote when it died, kept until `clear()` so the app can send each
 * one to Sentry or any other service and retry on the next launch.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Middleware } from "@remix-run/fetch-router";
import type { Result } from "@sdxc/result";

import type { NativeError } from "./call.js";

import { call } from "./call.js";

/** A JSON value the metadata holds. */
export type CrashMetadataValue =
	| string
	| number
	| boolean
	| null
	| CrashMetadataValue[]
	| { [key: string]: CrashMetadataValue };

/** One stack frame, innermost first. */
export interface CrashFrame {
	/** The return address as `0x` and sixteen hex digits, which a dSYM symbolicates. */
	address: string;
	/** The path of the image the address falls in, one of the report's `images`. */
	image?: string;
	/** The symbol the process resolved, such as `main + 12`, present for exported symbols. */
	symbol?: string;
}

/** A loaded binary a frame falls in, which matches the frame to its dSYM. */
export interface CrashImage {
	path: string;
	/** The Mach-O UUID, as `dwarfdump --uuid` prints it for the matching dSYM. */
	uuid: string;
	/** The image's load address, as `0x` and sixteen hex digits. */
	address: string;
	/** The size of its `__TEXT` segment in bytes. */
	size: number;
}

/** What the host recorded as it crashed. */
export interface CrashReport {
	/** Names the report in `clear()`. */
	id: string;
	/** An uncaught Objective-C exception, or a fatal signal. */
	kind: "exception" | "signal";
	/** The exception's name, such as `NSInvalidArgumentException`, or the signal's, such as `SIGSEGV`. */
	name: string;
	/** The exception's reason, or the signal's description, such as `Segmentation fault: 11`. */
	reason: string;
	/** The signal number, for a `signal` report. */
	signal?: number;
	/** When it crashed, as an ISO 8601 date. */
	time: string;
	/** `CFBundleShortVersionString` of the app that crashed. */
	version: string;
	/** `CFBundleVersion` of the app that crashed. */
	build: string;
	os: { version: string; build: string };
	/** The Mac's model identifier, such as `Mac14,2`, and the app's architecture. */
	device: { model: string; arch: "arm64" | "x86_64" };
	/** The metadata as `setMetadata` left it when the app crashed. */
	metadata: Record<string, CrashMetadataValue>;
	frames: CrashFrame[];
	/** Only the images a frame falls in. */
	images: CrashImage[];
}

/**
 * A `crash` event. `report` carries a saved report, every launch until `clear()` removes it;
 * `process` means a page's web content process or the server process ended and was restarted;
 * `script` is an uncaught error or unhandled rejection in a page (`window` set) or the server.
 */
export type CrashEvent =
	| { kind: "report"; report: CrashReport }
	| {
			kind: "process";
			process: "page" | "server";
			message: string;
			metadata: Record<string, CrashMetadataValue>;
			window?: string;
			/** The server process's exit status, when it ended with one. */
			exitCode?: number;
	  }
	| {
			kind: "script";
			process: "page" | "server";
			message: string;
			metadata: Record<string, CrashMetadataValue>;
			window?: string;
			source?: string;
			line?: number;
			column?: number;
			stack?: string;
			rejection?: boolean;
	  };

/**
 * Merges `values` into the metadata every later report and `crash` event carries, as a JSON
 * merge patch: a key set to `null` is removed. It fails with `invalid` past 16 KB of JSON.
 *
 * @example await crashes.setMetadata({ user: { id: "42" }, screen: "editor" });
 * @example await crashes.setMetadata({ user: null });
 */
export async function setMetadata(
	values: Record<string, CrashMetadataValue>,
): Promise<Result<void, NativeError>> {
	return call("crashes", "setMetadata", { values });
}

/** The saved crash reports, oldest first. */
export async function reports(): Promise<Result<CrashReport[], NativeError>> {
	return call<CrashReport[]>("crashes", "reports");
}

/**
 * Deletes the reports `ids`, or every report when omitted. A report stays on disk, and arrives
 * as a `crash` event on every launch, until it is cleared, so clear it once it has been sent.
 */
export async function clear(ids?: string[]): Promise<Result<void, NativeError>> {
	return call("crashes", "clear", ids === undefined ? {} : { ids });
}

/** Where `trackRoute()` records the request. */
export interface TrackRouteOptions {
	/**
	 * The metadata key the request goes under.
	 *
	 * @default "route"
	 */
	key?: string;
}

/**
 * Middleware that records each request as metadata, `{ method, path, params }` under `key`,
 * before the handler runs, so a crash while loading a page names it. `params` fill in on a
 * route's own middleware; the query string stays out; the request never waits on the host.
 *
 * @example createRouter({ middleware: [crashes.trackRoute()] });
 * @example router.map(routes.notes, lazy(load, [crashes.trackRoute()]));
 */
export function trackRoute(options: TrackRouteOptions = {}): Middleware {
	let { key = "route" } = options;
	return (context, next) => {
		void setMetadata({
			[key]: { method: context.method, path: context.url.pathname, params: { ...context.params } },
		});
		return next();
	};
}
