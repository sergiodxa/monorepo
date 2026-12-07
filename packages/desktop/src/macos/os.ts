/**
 * The `os` native module: the Mac the app runs on, read with the names `node:os` uses,
 * answered by Swift because the server bundle runs in WebKit. Facts fixed for the app's
 * life come from one read kept in memory; host names, processors, memory and load read live.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { isFailure, success } from "@sdxc/result";

import type { NativeError } from "./call.js";

import { call } from "./call.js";

/** The user the app runs as, from the password database. */
export interface UserInfo {
	username: string;
	uid: number;
	gid: number;
	shell: string;
	/** The user's real home folder, the same inside the App Sandbox. */
	homedir: string;
}

/** Milliseconds a processor spent in each mode since the Mac started. */
export interface CpuTimes {
	user: number;
	nice: number;
	sys: number;
	idle: number;
	irq: number;
}

/** One logical processor. */
export interface CpuInfo {
	/** Such as `"Apple M3 Pro"`. */
	model: string;
	/** MHz, `0` on Apple silicon, which reports no fixed frequency. */
	speed: number;
	times: CpuTimes;
}

/** The facts Swift answers once, fixed for the app's life. */
interface Fixed {
	release: string;
	version: string;
	macosVersion: string;
	machine: "arm64" | "x86_64";
	model: string;
	availableParallelism: number;
	totalmem: number;
	homedir: string;
	tmpdir: string;
	userInfo: UserInfo;
}

/** The first successful read of the fixed facts, shared by every later call. */
const CACHE: { fixed?: Promise<Result<Fixed, NativeError>> } = {};

/** The fixed facts, read from Swift on the first call. */
async function fixed(): Promise<Result<Fixed, NativeError>> {
	CACHE.fixed ??= call<Fixed>("os", "info").then((result) => {
		if (isFailure(result)) delete CACHE.fixed;
		return result;
	});
	return CACHE.fixed;
}

/** One fixed fact, failing as the read does. */
async function read<Key extends keyof Fixed>(key: Key): Promise<Result<Fixed[Key], NativeError>> {
	let result = await fixed();
	if (isFailure(result)) return result;
	return success(result.data[key]);
}

/** Always `"darwin"` inside the app, as `process.platform` reads. */
export async function platform(): Promise<Result<"darwin", NativeError>> {
	let result = await fixed();
	if (isFailure(result)) return result;
	return success("darwin");
}

/** Always `"Darwin"` inside the app, the kernel's name. */
export async function type(): Promise<Result<"Darwin", NativeError>> {
	let result = await fixed();
	if (isFailure(result)) return result;
	return success("Darwin");
}

/** The kernel release, such as `"24.2.0"`; {@link macosVersion} is the version people see. */
export async function release(): Promise<Result<string, NativeError>> {
	return read("release");
}

/** The kernel's build line, such as `"Darwin Kernel Version 24.2.0: …"`. */
export async function version(): Promise<Result<string, NativeError>> {
	return read("version");
}

/** The macOS version as `major.minor.patch`, such as `"15.2.0"`. */
export async function macosVersion(): Promise<Result<string, NativeError>> {
	return read("macosVersion");
}

/** The architecture the app's code runs as: `x64` for an Intel build, Rosetta included. */
export async function arch(): Promise<Result<"arm64" | "x64", NativeError>> {
	let result = await read("machine");
	if (isFailure(result)) return result;
	return success(result.data === "arm64" ? "arm64" : "x64");
}

/** The machine type the kernel reports for this process, `x86_64` under Rosetta. */
export async function machine(): Promise<Result<"arm64" | "x86_64", NativeError>> {
	return read("machine");
}

/** The Mac's model identifier, such as `"Mac15,8"`. */
export async function model(): Promise<Result<string, NativeError>> {
	return read("model");
}

/** How many processors the app can run work on at once. */
export async function availableParallelism(): Promise<Result<number, NativeError>> {
	return read("availableParallelism");
}

/** Bytes of installed memory. */
export async function totalmem(): Promise<Result<number, NativeError>> {
	return read("totalmem");
}

/** The home folder the app sees: its container's when sandboxed. */
export async function homedir(): Promise<Result<string, NativeError>> {
	return read("homedir");
}

/** The temporary folder the app writes to: its container's when sandboxed. */
export async function tmpdir(): Promise<Result<string, NativeError>> {
	return read("tmpdir");
}

/** The user the app runs as. */
export async function userInfo(): Promise<Result<UserInfo, NativeError>> {
	return read("userInfo");
}

/** The network host name, such as `"studio.local"`, read live. */
export async function hostname(): Promise<Result<string, NativeError>> {
	return call<string>("os", "hostname");
}

/** The name people gave the Mac in Settings › General › About, such as `"Ana's MacBook Pro"`. */
export async function computerName(): Promise<Result<string, NativeError>> {
	return call<string>("os", "computerName");
}

/** Each logical processor with the time it spent in each mode, read live. */
export async function cpus(): Promise<Result<CpuInfo[], NativeError>> {
	return call<CpuInfo[]>("os", "cpus");
}

/**
 * Bytes macOS can hand out now: unused memory plus what it reclaims on demand. The unused
 * figure alone stays low on purpose, so this is the one to compare against.
 */
export async function freemem(): Promise<Result<number, NativeError>> {
	return call<number>("os", "freemem");
}

/** Seconds since the Mac started. */
export async function uptime(): Promise<Result<number, NativeError>> {
	return call<number>("os", "uptime");
}

/** The 1, 5 and 15 minute load averages. */
export async function loadavg(): Promise<Result<[number, number, number], NativeError>> {
	return call<[number, number, number]>("os", "loadavg");
}
