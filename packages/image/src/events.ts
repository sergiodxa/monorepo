/**
 * The events a `DecodedImage` and an `EncodedImage` dispatch, so a page can draw a progress bar
 * or react to the header while the work runs. They carry the same facts the readers resolve to
 * and are dispatched beside them, never in their place.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { ImageError, ImageInfo } from "./image.js";

/** `header`: the file's header has been read; `info` is what `info()` resolves to. */
export class ImageHeaderEvent extends Event {
	/** @param info - The header's facts */
	constructor(readonly info: ImageInfo) {
		super("header");
	}
}

/**
 * `progress`: more rows are final, dispatched at most once per slice of work, so a listener
 * costs the codec nothing per row.
 */
export class ImageProgressEvent extends Event {
	/**
	 * @param rows - Rows from the top that are final
	 * @param height - The image's height
	 */
	constructor(
		readonly rows: number,
		readonly height: number,
	) {
		super("progress");
	}
}

/**
 * `progress` on an encode: `bytes` of the file are written and `rows` of the source have been
 * read, all of them from the start for an `Image` in memory.
 */
export class ImageEncodeProgressEvent extends ImageProgressEvent {
	/**
	 * @param bytes - Bytes of the file written so far
	 * @param rows - Rows of the source read so far
	 * @param height - The source's height
	 */
	constructor(
		readonly bytes: number,
		rows: number,
		height: number,
	) {
		super(rows, height);
	}
}

/**
 * `error`: the work failed with `error`, the same `ImageError` the readers fail with. With no
 * listener it is ignored.
 */
export class ImageErrorEvent extends Event {
	/** @param error - Why the work stopped */
	constructor(readonly error: ImageError) {
		super("error");
	}
}

/**
 * A listener for one event type, as a function or an object with `handleEvent`, typed with the
 * event that type carries.
 *
 * @template E - The event it receives
 */
export type ImageEventListener<E extends Event> =
	| ((event: E) => void)
	| { handleEvent(event: E): void };

/**
 * Coalesces progress into one dispatch per slice: a codec reports rows synchronously while it
 * works, and the dispatch runs once the slice awaits. Nothing is dispatched while `key`, which
 * grows with every change, stays the same.
 */
export class ProgressReporter {
	#reported = 0;
	#pending = false;

	/**
	 * @param target - Where the event is dispatched
	 * @param key - A number that grows whenever the progress does
	 * @param event - The event for the progress now
	 */
	constructor(
		private target: EventTarget,
		private key: () => number,
		private event: () => ImageProgressEvent,
	) {}

	/** Schedules a dispatch after the current slice, unless one is already scheduled. */
	schedule(): void {
		if (this.#pending) return;
		this.#pending = true;
		queueMicrotask(() => {
			if (this.#pending) this.flush();
		});
	}

	/** Dispatches now when the progress moved since the last dispatch, as `load` needs first. */
	flush(): void {
		this.#pending = false;
		let key = this.key();
		if (key <= this.#reported) return;
		this.#reported = key;
		this.target.dispatchEvent(this.event());
	}
}
