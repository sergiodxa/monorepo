/**
 * What a codec's job and its caller say to each other over the job's own `MessagePort`: input
 * chunks and source bands one way, decoded rows and encoded chunks the other, then one outcome.
 * Errors cross flattened, so an `ImageError` keeps its format and code on the other side.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { ImageInfo } from "../image.js";

import { ImageError } from "../image.js";

/** What a decode on a thread starts with. */
export interface DecodeRequest {
	format: string;
	/** The bytes the caller read before handing the decode over, copies it can keep. */
	chunks: Uint8Array[];
	/** Whether `chunks` are the whole file, so no more arrive on the port. */
	ended: boolean;
	maxPixels: number;
}

/** What an encode on a thread starts with: the source's header and the codec's own options. */
export interface EncodeRequest {
	format: string;
	info: ImageInfo;
	/** Whether the source is pixels in memory rather than a decode, which some codecs treat apart. */
	whole: boolean;
	options: Record<string, unknown>;
}

/** What an image operation, such as a resize, on a thread starts with. */
export interface OperationRequest {
	/** The operation's own format, which its errors report. */
	format: string;
	/** Which operation of the handler's table runs. */
	operation: string;
	/** The source's header. */
	info: ImageInfo;
	/** Whether the source is pixels in memory rather than a decode, which some operations treat apart. */
	whole: boolean;
	options: Record<string, unknown>;
}

/** What a transcode on a thread starts with: where to find its codecs, its input so far, its steps. */
export interface TranscodeRequest {
	/** The output's format, which errors the thread raises itself report. */
	format: string;
	/** The URL of the module holding the source codec's `decode`. */
	decode: string;
	/** The URL of the module holding the target codec's `encode`. */
	encode: string;
	/** The bytes the caller read before handing the transcode over, copies it can keep. */
	chunks: Uint8Array[];
	/** Whether `chunks` are the whole file, so no more arrive on the port. */
	ended: boolean;
	/** The caller's `maxPixels`, absent for each step's default. */
	maxPixels?: number;
	/** The operations, each a name and the arguments after the source. */
	operations: ReadonlyArray<readonly [string, ...unknown[]]>;
	/** The target codec's own options. */
	options: Record<string, unknown>;
}

/**
 * The signature the transcode task is declared with: the job's port and its request.
 *
 * @example export default tasks({ image: { transcode: task<TranscodeTask>() } });
 */
export type TranscodeTask = (port: MessagePort, request: TranscodeRequest) => void;

/**
 * The signature an image operation's task is declared with: the job's port and its request.
 *
 * @example export default tasks({ image: { resize: task<OperationTask>() } });
 */
export type OperationTask = (port: MessagePort, request: OperationRequest) => void;

/**
 * The signature a codec declares its decode task with: the job's port and its request.
 *
 * @example export default tasks({ jpeg: { decode: task<DecodeTask>() } });
 */
export type DecodeTask = (port: MessagePort, request: DecodeRequest) => void;

/**
 * The signature a codec declares its encode task with: the job's port and its request.
 *
 * @example export default tasks({ jpeg: { encode: task<EncodeTask>() } });
 */
export type EncodeTask = (port: MessagePort, request: EncodeRequest) => void;

/** An error flattened to cross threads; `image` is set when it was an `ImageError`. */
export interface SerializedError {
	name: string;
	message: string;
	image?: { format: string; code: ImageError.Code };
}

/** What the caller sends a job: more input or source rows, their end, or why they stopped. */
export type ToThread =
	| { type: "chunk"; data: Uint8Array }
	| { type: "band"; y: number; height: number; data: Uint8ClampedArray }
	| { type: "end" }
	| { type: "fail"; error: SerializedError };

/**
 * What a job sends back: that its handler runs, requests for the next input chunk, its output,
 * then one outcome.
 */
export type FromThread =
	| { type: "ready" }
	| { type: "pull" }
	| { type: "rows"; y: number; rows: number; data: Uint8ClampedArray }
	| { type: "chunk"; data: Uint8Array }
	| { type: "done"; fields: Record<string, unknown> }
	| { type: "error"; error: SerializedError };

/** `error` flattened for `postMessage`, keeping an `ImageError`'s format and code. */
export function serializeError(error: unknown): SerializedError {
	if (error instanceof ImageError) {
		return {
			name: error.name,
			message: error.message,
			image: { format: error.format, code: error.code },
		};
	}
	if (error instanceof Error) return { name: error.name, message: error.message };
	return { name: "Error", message: String(error) };
}

/** The error `serializeError` flattened, an `ImageError` again when it was one. */
export function deserializeError(serialized: SerializedError): Error {
	if (serialized.image) {
		return new ImageError(serialized.image.format, serialized.image.code, serialized.message);
	}
	let error = new Error(serialized.message);
	error.name = serialized.name;
	return error;
}
