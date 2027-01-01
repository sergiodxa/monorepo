/**
 * One piece of work shared by every caller that asks while it runs. Issuer documents, key sets and
 * tokens go through it, so a hundred requests arriving together cost the provider one request, and
 * a request that ends halfway costs the others nothing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { isFailure, isSuccess, success, wrap } from "@sdxc/result";

/** The latest run of one piece of work: its value once it succeeds, and nothing after it fails. */
export class InFlight<T> {
	#current: Promise<Result<T, Error>> | null = null;

	/**
	 * Joins the run in progress, answers the value a finished one left, or starts one. Cloudflare
	 * Workers never settle a promise of a request that ended, and reject whoever waits for it from
	 * another one, so a run left that way is started again.
	 *
	 * @param work - Produces the value.
	 * @returns The value.
	 * @throws Whatever `work` throws, which leaves the next call free to try again.
	 */
	async run(work: () => Promise<T>): Promise<T> {
		let current = (this.#current ??= wrap(async () => await work()));
		let waited = await wrap(() => current);

		if (isSuccess(waited) && isSuccess(waited.data)) return waited.data.data;
		if (this.#current === current) this.#current = null;
		if (isSuccess(waited) && isFailure(waited.data)) throw waited.data.error;

		return await this.run(work);
	}

	/** Puts a value obtained elsewhere in front of every later call. */
	set(value: T): void {
		this.#current = Promise.resolve(success(value));
	}

	/** Forgets the value or the run, so the next call starts one. */
	clear(): void {
		this.#current = null;
	}
}
