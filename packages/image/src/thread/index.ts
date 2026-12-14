/**
 * The `@sdxc/image/thread` entry point, for codec and operation authors: run a decode, an
 * encode or an image operation on a thread from `@sdxc/threads` when the job is large enough,
 * with the readers, events and aborts of `DecodedImage` and `EncodedImage` behaving as inline.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
export type { HeaderReader, ThreadedDecode } from "./decode.js";
export type { ThreadedEncode } from "./encode.js";
export type { Operation, ThreadedOperation } from "./operation.js";
export type {
	DecodeRequest,
	DecodeTask,
	EncodeRequest,
	EncodeTask,
	OperationRequest,
	OperationTask,
} from "./protocol.js";

export { serveDecode, threadedDecoder } from "./decode.js";
export { serveEncode, threadedEncoder } from "./encode.js";
export { Offloader, poolOf, wantsThread } from "./offloader.js";
export { offload, serveOperation } from "./operation.js";
