/**
 * Every case the thread pool benchmarks time, against piscina and tinypool with the same pool
 * size and the same jobs: one warm round trip with no data, a 1200×630 RGBA buffer copied and
 * transferred, and a burst of short CPU-bound jobs. `bun run bench:images` reads this list.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { isFailure } from "@sdxc/result";
import { Piscina } from "piscina";
import { Tinypool } from "tinypool";

import type { BenchCase, Suite } from "../../../scripts/bench-images/suite.js";

import { defineCase } from "../../../scripts/bench-images/suite.js";
import { createThreads, Pool } from "../src/index.js";

import * as handlers from "./jobs.js";
import taskset from "./tasks.js";

/** Threads in every compared pool, so each one spreads the burst over the same cores. */
const THREADS = 4;

/** Bytes of a 1200×630 RGBA image, the social card size the codecs hand to a thread. */
const CARD_BYTES = 1200 * 630 * 4;

/** Jobs in the burst, and how long each holds its thread. */
const BURST = { jobs: 64, ms: 0.5 };

/** The three ways to call a job: one function per library, over that library's own pool. */
interface Runner {
	run(name: string, arg: unknown, transfer?: Transferable[]): Promise<unknown>;
}

/** Libraries run by name and created on first use, so a process measuring one starts one pool. */
const RUNNERS: Record<string, () => Runner> = {
	"@sdxc/threads": () => {
		let threads = createThreads({ tasks: taskset, pool: new Pool({ size: THREADS }) })
			.map(taskset.echo, handlers.echo)
			.map(taskset.bounce, handlers.bounce)
			.map(taskset.spin, handlers.spin);
		return {
			async run(name, arg, transfer) {
				let declaration = taskset[name as keyof typeof taskset] as typeof taskset.echo;
				let result = await threads.offload(declaration, { args: [arg], transfer });
				if (isFailure(result)) throw result.error;
				return result.data;
			},
		};
	},
	piscina: () => {
		let pool = new Piscina({
			filename: new URL("./piscina-jobs.ts", import.meta.url).href,
			minThreads: THREADS,
			maxThreads: THREADS,
			idleTimeout: 200,
		});
		return {
			run: (name, arg, transfer) => pool.run(arg, { name, transferList: transfer as never }),
		};
	},
	tinypool: () => {
		let pool = new Tinypool({
			filename: new URL("./tinypool-jobs.ts", import.meta.url).href,
			minThreads: THREADS,
			maxThreads: THREADS,
			idleTimeout: 200,
		});
		return {
			run: (name, arg, transfer) => pool.run(arg, { name, transferList: transfer as never }),
		};
	},
};

/** Each library's runner, created on its first call. */
const STARTED = new Map<string, Runner>();

/** The runner for `library`, starting its pool the first time. */
function runner(library: string): Runner {
	let started = STARTED.get(library);
	if (started) return started;
	let created = (RUNNERS[library] as () => Runner)();
	STARTED.set(library, created);
	return created;
}

/** One case timing `call` on every library's pool. */
function poolCase(name: string, call: (runner: Runner) => Promise<unknown>): BenchCase {
	return defineCase({
		name,
		input: () => true,
		libraries: [
			{ name: "@sdxc/threads", run: () => call(runner("@sdxc/threads")) },
			{ name: "piscina", package: "piscina", run: () => call(runner("piscina")) },
			{ name: "tinypool", package: "tinypool", run: () => call(runner("tinypool")) },
		],
	});
}

/** The buffer each library bounces, replaced by the one that comes back on every call. */
const BOUNCING = new Map<Runner, ArrayBuffer>();

/** Sends `runner`'s buffer to a thread and keeps the one it moves back. */
async function bounce(job: Runner): Promise<number> {
	let buffer = BOUNCING.get(job) ?? new ArrayBuffer(CARD_BYTES);
	let returned = (await job.run("bounce", buffer, [buffer])) as ArrayBuffer;
	BOUNCING.set(job, returned);
	return returned.byteLength;
}

/** The pool comparison, one table per runtime. */
export const SUITE: Suite = {
	layout: "tables",
	cases: [
		poolCase("round trip, no data", (job) => job.run("echo", 1)),
		poolCase("round trip, 1200×630 RGBA copied", (job) =>
			job.run("echo", new Uint8Array(CARD_BYTES)),
		),
		poolCase("round trip, 1200×630 RGBA transferred", bounce),
		poolCase(`${BURST.jobs} jobs of ${BURST.ms} ms on ${THREADS} threads`, (job) =>
			Promise.all(Array.from({ length: BURST.jobs }, () => job.run("spin", BURST.ms))),
		),
	],
};
