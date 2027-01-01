/**
 * A value loaded on first use and shared by everyone who asks for it. Concurrent callers wait for
 * one load, later ones get the value it left, and a load whose request ended before it finished is
 * started again instead of failing every caller after it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** How a load went, as a value, so a wait that rejects can only mean the load was lost. */
type Settled<T> = { ok: true; value: T; keep: boolean } | { ok: false; error: unknown };

/** What {@link loadOnce} can be told about the value. */
export interface LoadOnceOptions<T> {
	/**
	 * Whether a loaded value stays for later calls. One that does not stay still answers everyone
	 * who was waiting for it, and the next call loads again.
	 *
	 * @default () => true
	 */
	keep?: (value: T) => boolean;
}

/** A shared value. Calling it answers the value, loading it when there is none. */
export interface LoadOnce<T> {
	/**
	 * Answers the value, joining the load in progress or starting one.
	 *
	 * @throws Whatever the load throws, and the next call loads again.
	 */
	(): Promise<T>;
	/** Puts a value obtained elsewhere in place, for every later call. */
	set(value: T): void;
	/** Forgets the value, so the next call loads again. Callers already waiting keep their load. */
	clear(): void;
}

/**
 * Wraps `load` so it runs once however many callers ask, and keeps what it answers. Create it where
 * it outlives a request, such as at module level or on a long-lived instance.
 *
 * @template T - What the load answers.
 * @param load - Produces the value, called on the first use and after a failure.
 * @param options - Which values are kept.
 * @returns A function answering the shared value.
 * @example const pages = loadOnce(() => readPages()); let all = await pages();
 * @example const roster = loadOnce(() => fetchRoster(), { keep: (result) => result.status === "success" });
 */
export function loadOnce<T>(
	load: () => T | Promise<T>,
	options: LoadOnceOptions<T> = {},
): LoadOnce<T> {
	let current: Promise<Settled<T>> | null = null;

	/** Runs the load and reports how it went, forgetting a failure and a value that is not kept. */
	function start(): Promise<Settled<T>> {
		let run = settle(load, options.keep).then((settled) => {
			if (current === run && !(settled.ok && settled.keep)) current = null;
			return settled;
		});
		return run;
	}

	/**
	 * Cloudflare Workers never settle a promise of a request that ended, and reject whoever waits for
	 * it from another one. A run reports its own failures as values, so that rejection is the only one
	 * there is, and it makes room for a new run.
	 */
	async function get(): Promise<T> {
		let run = (current ??= start());
		let settled = await run.catch(() => null);
		if (settled === null) {
			if (current === run) current = null;
			return await get();
		}
		if (!settled.ok) throw settled.error;
		return settled.value;
	}

	return Object.assign(get, {
		set(value: T): void {
			current = Promise.resolve({ ok: true, value, keep: true });
		},
		clear(): void {
			current = null;
		},
	});
}

/** Runs one load to its end, catching what it throws and what `keep` throws about its value. */
async function settle<T>(
	load: () => T | Promise<T>,
	keep: (value: T) => boolean = () => true,
): Promise<Settled<T>> {
	try {
		let value = await load();
		return { ok: true, value, keep: keep(value) };
	} catch (error) {
		return { ok: false, error };
	}
}
