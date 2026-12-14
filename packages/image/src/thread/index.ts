/**
 * The `@sdxc/image/thread` entry point, for codec packages: run a decode or an encode on a
 * thread from `@sdxc/threads` when the job is large enough, with the readers, events and
 * aborts of `DecodedImage` and `EncodedImage` behaving as they do inline.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
export type { HeaderReader, ThreadedDecode } from "./decode.js";
export type { ThreadedEncode } from "./encode.js";
export type { DecodeRequest, DecodeTask, EncodeRequest, EncodeTask } from "./protocol.js";

export { serveDecode, threadedDecoder } from "./decode.js";
export { serveEncode, threadedEncoder } from "./encode.js";
export { Offloader, poolOf, wantsThread } from "./offloader.js";
