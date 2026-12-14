/**
 * The thread's side of a transcode: imports the source codec's `decode` and the target's
 * `encode` by the URLs the caller sent, runs the same chain the caller would, unsliced, reading
 * input from the job's port as the decoder asks, and sends the file's chunks back as written.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";

import type { EncodedImage } from "../encoded-image.js";
import type { ImageCodec } from "../image.js";
import type { FromThread, TranscodeRequest } from "../thread/protocol.js";

import { ImageError } from "../image.js";
import { inputStream } from "../thread/decode.js";
import { serializeError } from "../thread/protocol.js";

import { applyOperations, FORMAT } from "./operations.js";

/**
 * Runs one transcode for its task. The codec modules load before the handler reports itself
 * ready, so a module the thread cannot import fails the task untouched and the caller runs the
 * transcode itself.
 *
 * @param port - The job's port, the first argument of the task
 * @param request - The second argument of the task
 */
export async function serveTranscode(port: MessagePort, request: TranscodeRequest): Promise<void> {
	let [decoder, encoder] = (await Promise.all([
		import(request.decode),
		import(request.encode),
	])) as [ImageCodec.DecodeModule, ImageCodec.EncodeModule<Record<string, unknown>>];
	let send = (message: FromThread, transfer: Transferable[] = []) =>
		port.postMessage(message, transfer);
	let input = inputStream(port, request, () => undefined);
	send({ type: "ready" });
	let run = { budget: Infinity, maxPixels: request.maxPixels, thread: false };
	let output = await applyOperations(decoder.decode(input, run), request.operations, run);
	let result = isFailure(output)
		? output
		: await sendFile(encoder.encode(output.data, { ...request.options, ...run }), send);
	if (isFailure(result)) send({ type: "error", error: serializeError(result.error) });
	else send({ type: "done", fields: {} });
	port.close();
}

/**
 * Sends each chunk of `file` as the encoder writes it, copied, since an encoder may write views
 * of a buffer it keeps writing into, and transferred.
 */
async function sendFile(
	file: EncodedImage,
	send: (message: FromThread, transfer?: Transferable[]) => void,
): Promise<Result<void, ImageError>> {
	let reader = file.stream().getReader();
	try {
		for (;;) {
			let next = await reader.read();
			if (next.done) return success(undefined);
			let data = next.value.slice();
			send({ type: "chunk", data }, [data.buffer]);
		}
	} catch {
		let bytes = await file.bytes();
		if (isFailure(bytes)) return bytes;
		return failure(new ImageError(FORMAT, "corrupt", "The encoder's stream failed"));
	}
}
