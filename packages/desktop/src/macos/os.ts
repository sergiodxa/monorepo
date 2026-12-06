/**
 * The `os` native module: the Mac the app runs on, the facts a Node server reads from
 * `node:os` (version, architecture, host name, processors, memory, uptime, locale, time
 * zone, user), answered by Swift because the server bundle runs in WebKit.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import type { NativeError } from "./call.js";

import { call } from "./call.js";

/** Memory in bytes. */
export interface Memory {
	total: number;
	/** Pages nothing uses, which macOS keeps low on purpose. */
	free: number;
	/** Free memory plus what macOS reclaims on demand, the figure to compare against. */
	available: number;
}

/** The Mac and the user the app runs for. */
export interface OSInfo {
	platform: "darwin";
	/** The macOS version, as `major.minor.patch`. */
	version: string;
	arch: "arm64" | "x86_64";
	hostname: string;
	/** Active processor cores. */
	cpus: number;
	/** Such as `"Apple M3 Pro"`. */
	cpuModel: string;
	memory: Memory;
	/** Seconds since the Mac started. */
	uptime: number;
	/** The user's locale as a BCP 47 tag, such as `"en-US"`. */
	locale: string;
	/** An IANA zone, such as `"Europe/Madrid"`. */
	timeZone: string;
	/** The home folder the app sees: its container's when sandboxed. */
	homeDir: string;
	tempDir: string;
	userName: string;
	/** Whether the app runs in the App Sandbox, which limits `process` to bundled executables. */
	sandboxed: boolean;
}

/**
 * The Mac's version, hardware, memory, locale and user, read when called.
 *
 * @example let result = await os.info(); if (isSuccess(result)) log.info(result.data.version);
 */
export async function info(): Promise<Result<OSInfo, NativeError>> {
	return call<OSInfo>("os", "info");
}
