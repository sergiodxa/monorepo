/**
 * The channel a running job reports progress through: the caller creates one, hands it to
 * `offload`, and reads each value the job passes to `thread.progress()` with `for await`, which ends
 * when the job settles. Values queue until read, so a slow reader still sees every one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** Delivers a value to the channel; only the pool holds this key. */
export const PUSH = Symbol("push");

/** Ends the channel once its job settles; only the pool holds this key. */
export const END = Symbol("end");

/** A read waiting for the next value; a method, so a channel of `T` is a channel of `unknown`. */
interface Waiter<T> {
	settle(next: IteratorResult<T>): void;
}

/**
 * The progress values of one job. Values reported on a thread arrive structured-cloned, inline
 * ones as the same object; iteration ends when the job settles, and a second `offload` with the same
 * channel adds nothing after that.
 *
 * @template T - What the job reports, e.g. `{ rows: number }`
 * @example let progress = new Progress<number>(); offload(url, "decode", [bytes], { progress });
 * @example for await (let rows of progress) console.log(rows);
 */
export class Progress<T> implements AsyncIterable<T> {
	#values: T[] = [];
	#waiting: Array<Waiter<T>> = [];
	#ended = false;

	/** Queues `value` for the next read, or hands it to a read that is waiting. */
	[PUSH](value: T): void {
		if (this.#ended) return;
		let waiter = this.#waiting.shift();
		if (waiter) waiter.settle({ value, done: false });
		else this.#values.push(value);
	}

	/** Ends iteration after the queued values. */
	[END](): void {
		this.#ended = true;
		for (let waiter of this.#waiting.splice(0)) waiter.settle({ value: undefined, done: true });
	}

	/**
	 * Yields every reported value in order and returns once the job settles.
	 *
	 * @yields Each value the job reported
	 */
	async *[Symbol.asyncIterator](): AsyncGenerator<T, void, undefined> {
		while (true) {
			if (this.#values.length > 0) {
				yield this.#values.shift() as T;
				continue;
			}
			if (this.#ended) return;
			let next = await new Promise<IteratorResult<T>>((resolve) =>
				this.#waiting.push({ settle: resolve }),
			);
			if (next.done) return;
			yield next.value;
		}
	}
}
