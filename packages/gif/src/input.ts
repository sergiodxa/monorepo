/**
 * The bytes of a file as they arrive, for a decoder that reads them in order. What was read is let
 * go when more arrives, so a long animation takes only the memory of its unread part.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { DecodedImage } from "@sdxc/image";
import type { Result } from "@sdxc/result";

import { ImageError } from "@sdxc/image";
import { failure, success } from "@sdxc/result";

import type { Unread } from "./scanner.js";

import { FORMAT } from "./format.js";

/** An error about a file that ends early. */
export function truncated(message: string, cause?: unknown): ImageError {
	return new ImageError(FORMAT.format, "truncated", message, { cause });
}

/** The unread bytes of a decode's input. */
export class Input implements Unread {
	bytes: Uint8Array = new Uint8Array(0);
	offset = 0;
	#reader: ReadableStreamDefaultReader<Uint8Array>;

	/** Takes the input for itself until `release`. */
	constructor(job: DecodedImage.Job) {
		this.#reader = job.input.getReader();
	}

	/** Adds the next bytes, answering whether there were any. */
	async more(): Promise<Result<boolean, ImageError>> {
		try {
			let next = await this.#reader.read();
			if (next.done) return success(false);
			let { value } = next;
			let left = this.bytes.length - this.offset;
			if (left === 0) this.bytes = value;
			else {
				let joined = new Uint8Array(left + value.length);
				joined.set(this.bytes.subarray(this.offset));
				joined.set(value, left);
				this.bytes = joined;
			}
			this.offset = 0;
			return success(true);
		} catch (error) {
			if (error instanceof ImageError) return failure(error);
			return failure(truncated("The input failed before the file ended", error));
		}
	}

	/** Lets go of the input, since a decode that needs no more bytes leaves the rest unread. */
	release(): void {
		this.#reader.cancel().catch(() => undefined);
	}
}
