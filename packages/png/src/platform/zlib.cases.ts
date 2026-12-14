/**
 * The cases every `#platform/zlib` variant must pass, written once and run on each runtime:
 * the threads pool, workerd, Chromium and a Bun child process. Compressed bytes may differ
 * between variants, so each case answers what a round trip or an inflate produced, as JSON.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { ZlibPlatform, ZlibStream } from "./types.js";

/** A variant's answer and the one it must give. */
export interface ZlibComparison {
	actual: unknown;
	expected: unknown;
}

/** One named check against a variant. */
export interface ZlibCase {
	name: string;
	/** The case ends with a stream failing, on its input or under an abort. */
	fails?: boolean;
	run(platform: ZlibPlatform): Promise<ZlibComparison>;
}

/** What a stream produced, reduced to what every variant must agree on. */
type Outcome = { ok: true; length: number; hash: number } | { ok: false };

/** Words the sample text repeats in a deterministic order, so it compresses like prose. */
const WORDS = ["scanline", "filter", "paeth", "chunk", "deflate", "pixel", "row", "the", "of"];

/** `sample()` compressed by zlib's `deflateSync` at level 9; its raw data drops 2 and 4 bytes. */
const SAMPLE_ZLIB =
	"78da8d56d16e844008fc157fcd5cd7686af472b5693fbfa1b030c362d38733abb03b300cec5d6b9b9edb77dbed792ed35b5bf6f96ad3954c1f8ff9d8b7a34dcfb95debf43abfbaf9f77dd9f6abbdb2977a3cd6cfe3bd7b64c77331bb00ea4acec6306c8b2cfbe7d8d2bf80d3784ac46c6e902826c9fee6abc7b1a9da64ee82f2470611c0b9f417275fa1f4a940e75224620e7d977b32c5c88e9c21efee4dc8e8c9b4a4dc060c2c30efc8d941509abbace427a1e901ae89d05ee809b40610a3cc0240cc9e1e168cea2af0463211241f1c1d9473af405cfbced41089cfa2a908138f36ca2014ca86eb06fa4e90282ec25383a1a8bd972808cc7163e50bd9b932591bbebd6aaa22e75b15623228755c7b45a3de1e96151ef5439ca8219f885dda7543485c0b9e1f8aca2aaa6b50e438aeffd5b630acab595e4c042f190551ab76a8ea3064000568e8caf2a4c176a3109a1039f5218e4a558970cf139fcc2c0fedaad95d4e5d08e5eccae411b3c520086ac661c2379978123374c7dc365d525dba75a2e7fd5eba297734021387b3a1be7af92ec1362bc84f0ac0e2c640e815e0d28c7f0360eae7f9e93e7685c8fb0f45b05d63";

/** About 2 KB of deterministic text, the plain bytes of `SAMPLE_ZLIB`. */
function sample(): Uint8Array {
	let words: string[] = [];
	let state = 5;
	for (let index = 0; index < 400; index++) {
		state = (Math.imul(state, 1103515245) + 12345) >>> 0;
		words.push(WORDS[(state >>> 16) % WORDS.length] ?? "");
	}
	return new TextEncoder().encode(words.join(" "));
}

/** Deterministic pseudo-random bytes, which no compressor shrinks. */
function noise(length: number): Uint8Array {
	let bytes = new Uint8Array(length);
	let state = 7;
	for (let index = 0; index < length; index++) {
		state = (Math.imul(state, 1103515245) + 12345) >>> 0;
		bytes[index] = state >>> 24;
	}
	return bytes;
}

/** Scanline-like bytes: long runs with a little variation, the shape PNG rows have. */
function rows(length: number): Uint8Array {
	return Uint8Array.from(
		{ length },
		(_, index) => ((index >> 9) * 7 + (index % 97 === 0 ? 1 : 0)) & 0xff,
	);
}

/** Bytes from a hex string. */
function hex(text: string): Uint8Array {
	return Uint8Array.from({ length: text.length / 2 }, (_, index) =>
		Number.parseInt(text.slice(index * 2, index * 2 + 2), 16),
	);
}

/** FNV-1a over `bytes`, a cheap fingerprint every runtime computes alike. */
function hash(bytes: Uint8Array): number {
	let value = 0x811c9dc5;
	for (let byte of bytes) value = Math.imul(value ^ byte, 0x01000193) >>> 0;
	return value;
}

/** The outcome a stream must reach for `bytes`. */
function expected(bytes: Uint8Array): Outcome {
	return { ok: true, length: bytes.length, hash: hash(bytes) };
}

/**
 * Writes `pieces` to `stream`, awaiting `ready` before each as a producer does, then closes
 * it, and reads every output piece; a failure on either side is the outcome `{ ok: false }`.
 */
async function through(stream: ZlibStream, pieces: Uint8Array[]): Promise<Outcome> {
	let writer = writerOf(stream);
	let writing = (async () => {
		for (let piece of pieces) {
			await writer.ready;
			writer.write(piece).catch(() => undefined);
		}
		await writer.close();
	})().catch(() => undefined);
	let output = await readAll(stream.readable).catch(() => undefined);
	await writing;
	return output ? expected(output) : { ok: false };
}

/** `stream`'s writer, whose `closed` promise is observed so a failing stream reports once. */
function writerOf(stream: ZlibStream): WritableStreamDefaultWriter<Uint8Array> {
	let writer = stream.writable.getWriter();
	writer.closed.catch(() => undefined);
	return writer;
}

/** Every piece `readable` yields, joined; rejects with whatever the stream failed with. */
async function readAll(readable: ReadableStream<Uint8Array>): Promise<Uint8Array> {
	let pieces: Uint8Array[] = [];
	let size = 0;
	let reader = readable.getReader();
	reader.closed.catch(() => undefined);
	for (let read = await reader.read(); !read.done; read = await reader.read()) {
		pieces.push(read.value);
		size += read.value.length;
	}
	let joined = new Uint8Array(size);
	let offset = 0;
	for (let piece of pieces) {
		joined.set(piece, offset);
		offset += piece.length;
	}
	return joined;
}

/** `bytes` cut into pieces of `size`. */
function split(bytes: Uint8Array, size: number): Uint8Array[] {
	let pieces: Uint8Array[] = [];
	for (let offset = 0; offset < bytes.length; offset += size) {
		pieces.push(bytes.subarray(offset, offset + size));
	}
	return pieces;
}

/** `bytes` compressed by `platform`, written in pieces of 4093 bytes. */
async function compressed(
	platform: ZlibPlatform,
	bytes: Uint8Array,
	options: { raw?: boolean; level?: number } = {},
): Promise<Uint8Array> {
	let stream = platform.deflate(options);
	let output = readAll(stream.readable);
	let writer = writerOf(stream);
	for (let piece of split(bytes, 4093)) {
		await writer.ready;
		writer.write(piece).catch(() => undefined);
	}
	writer.close().catch(() => undefined);
	return await output;
}

/** A round trip of `bytes` through `platform`'s deflate and inflate. */
async function roundTrip(
	platform: ZlibPlatform,
	bytes: Uint8Array,
	options: { raw?: boolean; level?: number } = {},
): Promise<ZlibComparison> {
	let data = await compressed(platform, bytes, options);
	let actual = await through(platform.inflate({ raw: options.raw }), split(data, 1021));
	return { actual, expected: expected(bytes) };
}

/** What an inflate of `data` answered beside a failure, which every corrupt input must reach. */
async function fails(platform: ZlibPlatform, pieces: Uint8Array[], raw = false) {
	return { actual: await through(platform.inflate({ raw }), pieces), expected: { ok: false } };
}

/** Whether `promise` stays pending for `ms` milliseconds. */
function pending(promise: Promise<unknown>, ms: number): Promise<boolean> {
	return new Promise((resolve) => {
		let timer = setTimeout(resolve, ms, true);
		promise.then(
			() => {
				clearTimeout(timer);
				resolve(false);
			},
			() => {
				clearTimeout(timer);
				resolve(false);
			},
		);
	});
}

/**
 * Inflates `length` zeros, writing their compressed bytes in 64-byte pieces while nothing reads
 * the output until a write's `ready` has stayed pending for 50 ms, then reading everything.
 *
 * @returns Whether a `ready` stayed pending, and the whole output
 */
export async function unread(
	platform: ZlibPlatform,
	length: number,
): Promise<{ blocked: boolean; output: Uint8Array }> {
	let pieces = split(await compressed(platform, new Uint8Array(length)), 64);
	let stream = platform.inflate();
	let writer = writerOf(stream);
	let next = 0;
	let blocked = false;
	while (next < pieces.length && !blocked) {
		blocked = await pending(writer.ready, 50);
		if (!blocked) writer.write(pieces[next++] as Uint8Array).catch(() => undefined);
	}
	let writing = (async () => {
		for (; next < pieces.length; next++) {
			await writer.ready;
			writer.write(pieces[next] as Uint8Array).catch(() => undefined);
		}
		await writer.close();
	})();
	let output = await readAll(stream.readable);
	await writing;
	return { blocked, output };
}

/** What a read rejected with, or that it resolved. */
async function rejection(read: Promise<unknown>): Promise<unknown> {
	try {
		await read;
		return "resolved";
	} catch (error) {
		return error;
	}
}

/** Every case, in the order the runners report them. */
export const ZLIB_CASES: ZlibCase[] = [
	...[0, 1, 1000].map((length): ZlibCase => ({
		name: `round-trips ${length} bytes of noise`,
		run: (platform) => roundTrip(platform, noise(length)),
	})),
	{
		name: "round-trips 300 KB of noise",
		run: (platform) => roundTrip(platform, noise(300_000)),
	},
	{
		name: "round-trips 2 MB of scanline-like bytes",
		run: (platform) => roundTrip(platform, rows(2_000_000)),
	},
	...[1, 5, 9].map((level): ZlibCase => ({
		name: `round-trips at level ${level}`,
		run: (platform) => roundTrip(platform, rows(500_000), { level }),
	})),
	{
		name: "round-trips raw deflate data",
		run: (platform) => roundTrip(platform, rows(500_000), { raw: true }),
	},
	{
		name: "inflates a zlib stream another encoder wrote, in pieces of any size",
		run: async (platform) => ({
			actual: await through(platform.inflate(), split(hex(SAMPLE_ZLIB), 7)),
			expected: expected(sample()),
		}),
	},
	{
		name: "inflates raw deflate data another encoder wrote",
		run: async (platform) => ({
			actual: await through(platform.inflate({ raw: true }), [hex(SAMPLE_ZLIB).subarray(2, -4)]),
			expected: expected(sample()),
		}),
	},
	{
		name: "fails on data that is not a zlib stream",
		fails: true,
		run: (platform) => fails(platform, [Uint8Array.of(1, 2, 3, 4, 5, 6)]),
	},
	{
		name: "fails on an empty stream",
		fails: true,
		run: (platform) => fails(platform, []),
	},
	{
		name: "fails on a wrong Adler-32",
		fails: true,
		run: (platform) => {
			let data = hex(SAMPLE_ZLIB);
			data[data.length - 1] = (data[data.length - 1] ?? 0) ^ 0xff;
			return fails(platform, [data]);
		},
	},
	{
		name: "fails on a stream cut short",
		fails: true,
		run: (platform) => fails(platform, [hex(SAMPLE_ZLIB).subarray(0, 200)]),
	},
	{
		name: "fails on bytes past the end of the stream, in its last write",
		fails: true,
		run: (platform) => fails(platform, [Uint8Array.from([...hex(SAMPLE_ZLIB), 1, 2, 3])]),
	},
	{
		name: "fails on bytes past the end of the stream, in a later write",
		fails: true,
		run: (platform) => fails(platform, [hex(SAMPLE_ZLIB), Uint8Array.of(1, 2, 3)]),
	},
	{
		name: "fails on bytes past the end of raw deflate data",
		fails: true,
		run: (platform) => fails(platform, [hex(SAMPLE_ZLIB).subarray(2)], true),
	},
	{
		name: "hands out output before its input is closed",
		run: async (platform) => {
			let data = await compressed(platform, noise(1 << 20));
			let stream = platform.inflate();
			let writer = writerOf(stream);
			writer.write(data.subarray(0, data.length >> 1)).catch(() => undefined);
			let reader = stream.readable.getReader();
			let first = await reader.read();
			await reader.cancel();
			return { actual: !first.done && first.value.length > 0, expected: true };
		},
	},
	{
		name: "loses nothing when a producer waits on ready while its output goes unread",
		run: async (platform) => {
			let { blocked, output } = await unread(platform, 4 << 20);
			return {
				actual: { settled: typeof blocked, outcome: expected(output) },
				expected: { settled: "boolean", outcome: expected(new Uint8Array(4 << 20)) },
			};
		},
	},
	{
		name: "fails its output with the abort reason mid-stream",
		fails: true,
		run: async (platform) => {
			let controller = new AbortController();
			let data = await compressed(platform, noise(1 << 20));
			let stream = platform.inflate({ signal: controller.signal });
			let writer = writerOf(stream);
			writer.write(data.subarray(0, 1000)).catch(() => undefined);
			let reader = stream.readable.getReader();
			controller.abort("stop");
			let reason: unknown;
			for (reason = "resolved"; reason === "resolved";) {
				reason = await rejection(
					reader.read().then((read) => {
						if (read.done) throw new Error("ended");
					}),
				);
			}
			writer.abort().catch(() => undefined);
			return { actual: reason, expected: "stop" };
		},
	},
	{
		name: "fails at once under a signal already aborted",
		fails: true,
		run: async (platform) => {
			let stream = platform.deflate({ signal: AbortSignal.abort("early") });
			let writer = writerOf(stream);
			writer.write(noise(1000)).catch(() => undefined);
			writer.close().catch(() => undefined);
			let reason = await rejection(readAll(stream.readable));
			return { actual: reason, expected: "early" };
		},
	},
];
