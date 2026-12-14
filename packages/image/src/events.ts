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
	/** The header's facts. */
	readonly info: ImageInfo;

	/** @param info - The header's facts */
	constructor(info: ImageInfo) {
		super("header");
		this.info = info;
	}
}

/**
 * `progress`: more rows are final, dispatched at most once per slice of work, so a listener
 * costs the codec nothing per row.
 */
export class ImageProgressEvent extends Event {
	/** Rows from the top that are final. */
	readonly rows: number;
	/** The image's height. */
	readonly height: number;

	/**
	 * @param rows - Rows from the top that are final
	 * @param height - The image's height
	 */
	constructor(rows: number, height: number) {
		super("progress");
		this.rows = rows;
		this.height = height;
	}
}

/**
 * `progress` on an encode: `bytes` of the file are written and `rows` of the source have been
 * read, all of them from the start for an `Image` in memory.
 */
export class ImageEncodeProgressEvent extends ImageProgressEvent {
	/** Bytes of the file written so far. */
	readonly bytes: number;

	/**
	 * @param bytes - Bytes of the file written so far
	 * @param rows - Rows of the source read so far
	 * @param height - The source's height
	 */
	constructor(bytes: number, rows: number, height: number) {
		super(rows, height);
		this.bytes = bytes;
	}
}

/**
 * `error`: the work failed with `error`, the same `ImageError` the readers fail with. With no
 * listener it is ignored.
 */
export class ImageErrorEvent extends Event {
	/** Why the work stopped. */
	readonly error: ImageError;

	/** @param error - Why the work stopped */
	constructor(error: ImageError) {
		super("error");
		this.error = error;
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
	#target: EventTarget;
	#key: () => number;
	#event: () => ImageProgressEvent;

	/**
	 * @param target - Where the event is dispatched
	 * @param key - A number that grows whenever the progress does
	 * @param event - The event for the progress now
	 */
	constructor(target: EventTarget, key: () => number, event: () => ImageProgressEvent) {
		this.#target = target;
		this.#key = key;
		this.#event = event;
	}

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
		let key = this.#key();
		if (key <= this.#reported) return;
		this.#reported = key;
		this.#target.dispatchEvent(this.#event());
	}
}
