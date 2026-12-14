/**
 * The cases every `#platform/decompress` variant must pass, written once and run on each
 * runtime: the threads pool, workerd, Chromium and a Bun child process. Inputs are built here
 * or embedded, so no case needs an encoder, and each answers comparable JSON.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { isFailure } from "@sdxc/result";

import type { DecompressPlatform } from "./types.js";

/** What a decompression answered, reduced to what every variant must agree on. */
export type DecompressOutcome =
	| { ok: true; length: number; hash: number }
	| { ok: false; code: string };

/** A variant's answer and the one it must give. */
export interface DecompressComparison {
	actual: DecompressOutcome;
	expected: DecompressOutcome;
}

/** One named check against a variant. */
export interface DecompressCase {
	name: string;
	run(platform: DecompressPlatform): DecompressComparison;
}

/**
 * `SAMPLE` compressed by zlib's `deflateSync` at level 9, a stream of dynamic-Huffman blocks
 * that matches against earlier output.
 */
const SAMPLE_ZLIB =
	"78da8559016edb300cfc8abf9675515d2c4b8ac21bb0df2fb14cf1ee787281ae68625912c9e3f1c86deb75698ffbd67f3ddaf2f6fbf2b96cf4edfbeddfe7ba3cfe6cb78ffb75b9fcfc7bb9bf1dcfe3cb5fd7affbc7fd5d96ee4bb6cb8f5b2e9085ed78fc3ab0ff15db8f7bc41bafbffb97e38dfd233e375be8b56379989a66d2f2b1ebbe233d923762651c706a009cfefc894fe1fbc3b2fd779cf6fcdadad357c59bb05a3d3d1c15dbbcbe8057e8126371fa868c34fb4390c18d621c5ea6dbbe876b4d77f51d3a2c06fcfa47425a6c6f30969b3f7f8639192e8e691c0c0e16cfc4d7fd160a2087c5f1477f85b3811ce9738a4f1a5b1eeed21b905119b040366707818acf3b9ef54306bed6fc4707e13b25b604d1880278a426921a39831b1b4080a60f103f8973de0a420ef061a7ec0fec0998a5881c73830c0af2484b9e45d06314bcd5eed359b6929186ca2d0544d4f80a1eb71059c3287a4c583fa01516c7038391248434144fad5002978629f90b7c2674ccf90b60c1d02a29b157d8633ec3d36ea408539c5e0bd378ae1b9a5008a0523d46028f0263a22768062f659ecf2aa816044a9aea6a0a2cc50fb37d9d94715bd30d95132deafaa348085c39ff910729d6b6fee9b10171085246de73f177b492eee4eb4349a54c1508485e48e19ad62bae4594b0c416f5de4ae4c8bf95c1e0cfe2cb7ce443656a11638793580b82cd008dfa9013e829121ce860001afb14fc41dbb31ec47cc1db55a98b159b4908654d7d79d59b3226a54cb4ca2aa6429bfa29f0b7e5d4f611714955232593a5c4681da818ae2b474e18f555d55546bec84853121cc60aa47233cc32ccc20368c66f0d2e34518f108fb9b438653350d4952d5a315d18edb0901d939b8103f5b327b4092912a748cda430960c2661e872f0a43b2526146ffb8e994e493e36fa9e2e8770b052c86894f485612dae90c8e93392ca8d5c9b39e42bb38de2daeb80daa46912039fcd08bbe600bb59f741a449859c36d1ea35ee26b4ece8360c1b2bd3ab59b30986a39bc6dd9f516fa48921d2c812d84d678df34e95b85b45c8fadee5710a6fea024a76b1f4a912c8879f1c60e4bb4c74e22246e0e8bcc5295bb55e87150a167d1f125897826be4ceae4b838814a13493ca28981cb60c938ed86b3ead4e9f884032755ff18e0654215b454a9bb4ae82541e10cd048519dae804ea6420e62711723e4f5cf502dc2101ec4a3fd04e8a057793322e70f32669875bbd203e988d24eaf65628984c21eb7c3c71a03151f8cd4c582c39e98dfcc4e5ac406b4f8e41ae2cecb9b4b4f465720624379b3b8bd17e0c51c72b16c52c4225f19a90b5349322c822f94abedada0907aaabd40469db5b6d57a8bedaea391160dac2cafca0d53e8fd94d2b99fd1f8613ba37ea56a6e65642cce7c3be0d9f8f80cc60c54c201c3a4a7370ce96444a45e07bc057adb95e3d7c2b03cd674b01e5ff16f2ec78";

/** `SAMPLE` compressed by Brotli at quality 11 with a 22-bit window. */
const SAMPLE_BROTLI =
	"1b181b208cd4512d3c96c09a6e5a7f5e8bbc8da84d915b0c33a86cd04a10da6ee65a22806014c221aeba86f867e51bf5f6cd06d376ea58ec2370fb16ba4e577efe8775bc6357c7d77cfecd09c8a8e6f4e6e5df777feb5a73f48c3a74f3d0c6bed5b1e44b2884954c7a0fed734d4b86f82a95f3c78c481b49719391b3287b33892c84c6560632f069c3798d3ace2f217855a41998c99990754575f33fad4fb3c847c69f9f22a791809d33a5ca077e46fcb7f091db7333c808024f0bc1160a02b3e7b70fbb08659a35d7bbca096a86af8a2185637e9f597408ea12bd4e8c20fa436d51b9e4887e4c92c3ab5f4f77e80462affc202d4c13f302a50f434029e24b4d4e419cc9404cf36f9a90a60663bf18c83816b853227054804799885d184a0e0f41901bc205b786bdc3424e8fe61e05ae3a8c4317c695a092264c80f747e8e933984c6bb0919f966cba56234d6ea1b64bc807866258176a34b7a0d2c823b1c2770f2f4379fa2575c0a7f217a05945608e510312d054545c7d95446b4ea0df88b6695b9a100e7f0f99dcd3ba46f3ace5536e223603c09c84c0feabaae78172d8e9efa11f7e1e59a8514a80ac4a67250a88bb0cff69ca2203f459060c619df000cbf94ba006aa5e85b9b500538721fd58728239010dcf0209ca62cd011d036b542b54420abfe9009a713124366ca260d1022e47671be6fe29b1e36692b614da3c8086d1ad44e733efa5c9f2baa70283b10d8e5b48016605568c2f95a464058599a0ea12bc2193512299ea5e79da149030c9b2bad8073414d51230d2ddb110941aa6b31e7488a6654cf3b89801a16b28150100ab9d1b6e37a80c864de1be6926a1bc79890ffe8808af86480890d3c055d5c2b0be8b53590b2b0051623781b69702b24fab7e8c778fd91ed8a8e9ba547e9524b9db4777c5dd5cb46e83395196db6d473cecf90e10fe98172fe02eea3b914436d4cf69cef55a4def45214b7c77e5bc7223200ec6eac7aa20470075a0157c74c23a4b6a1c3972b1e2b62a0033c04b6794e3284b615f8fae74a306a3d45a69552da3667278713c0b4a7129a66ddff354b529e4414d6a59a953eab1c12a482527d22e1e723d92ac4c0ec4f86144658187ae78e5afeccf4c4622e7bf9502992d49b8571b704ce1117d9b5309a1e0b5823a0b057493c255bcc88fb9f9eaf1a932e5872eeb1c0da0d6e8ab81d8c32956f0bf10e7c0f55a6e3f899013160772ae76b80276f4fc935a9c5fdc653d7de6b66b2b573fcee476cc4b304fa08bd7ba8b6d47086c83c22d624bad6a485e6a03beafcc6ea5a43834c17a0fbc3b260714b70091fdc13e60322e498daf98d772f34e23d882101b3d6202";

/** Words the sample text repeats in a deterministic order, so it compresses like prose. */
const WORDS = ["glyph", "kerning", "outline", "table", "cmap", "font", "advance", "the", "of"];

/** About 7 KB of deterministic text, the plain bytes of the embedded streams. */
export function sample(): Uint8Array {
	let words: string[] = [];
	let state = 5;
	for (let index = 0; index < 1200; index++) {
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

/** Bytes from a hex string. */
function hex(text: string): Uint8Array {
	let bytes = new Uint8Array(text.length / 2);
	for (let index = 0; index < bytes.length; index++) {
		bytes[index] = Number.parseInt(text.slice(index * 2, index * 2 + 2), 16);
	}
	return bytes;
}

/** Adler-32, the checksum that ends a zlib stream. */
function adler32(bytes: Uint8Array): number {
	let a = 1;
	let b = 0;
	for (let byte of bytes) {
		a = (a + byte) % 65521;
		b = (b + a) % 65521;
	}
	return ((b << 16) | a) >>> 0;
}

/** A zlib stream of stored blocks of up to 64 KiB, the encoding needing no compressor. */
export function storedZlib(data: Uint8Array): Uint8Array {
	let out: number[] = [0x78, 0x01];
	let offset = 0;
	do {
		let length = Math.min(65535, data.length - offset);
		let final = offset + length >= data.length ? 1 : 0;
		out.push(final, length & 0xff, length >> 8, ~length & 0xff, (~length >> 8) & 0xff);
		for (let index = offset; index < offset + length; index++) out.push(data[index] ?? 0);
		offset += length;
	} while (offset < data.length);
	let check = adler32(data);
	out.push(check >>> 24, (check >>> 16) & 0xff, (check >>> 8) & 0xff, check & 0xff);
	return Uint8Array.from(out);
}

/** The RFC 7932 §11.1 trivial compressor: uncompressed Brotli meta-blocks of up to 64 KiB. */
export function storedBrotli(data: Uint8Array): Uint8Array {
	if (data.length === 0) return Uint8Array.of(6);
	let out: number[] = [12];
	let index = 0;
	for (; index + 65535 < data.length; index += 65536) {
		out.push(248, 255, 15, ...data.subarray(index, index + 65536));
	}
	if (index < data.length) {
		let rest = data.length - index - 1;
		out.push((rest & 31) << 3, rest >> 5, 8 + (rest >> 13), ...data.subarray(index));
	}
	out.push(3);
	return Uint8Array.from(out);
}

/** FNV-1a over the bytes, so outcomes compare without carrying the bytes. */
function fnv1a(bytes: Uint8Array): number {
	let hash = 0x811c9dc5;
	for (let byte of bytes) hash = Math.imul(hash ^ byte, 0x01000193);
	return hash >>> 0;
}

/** The outcome a successful decompression to `bytes` reports. */
function decoded(bytes: Uint8Array): DecompressOutcome {
	return { ok: true, length: bytes.length, hash: fnv1a(bytes) };
}

/** The outcome every corrupt stream reports. */
const MALFORMED: DecompressOutcome = { ok: false, code: "malformed" };

/** Reduces a variant's `Result` to an outcome. */
export function outcome(result: ReturnType<DecompressPlatform["inflate"]>): DecompressOutcome {
	if (isFailure(result)) return { ok: false, code: result.error.code };
	return decoded(result.data);
}

/** `bytes` with the byte at `index` inverted. */
function flipped(bytes: Uint8Array, index: number): Uint8Array {
	let copy = bytes.slice();
	copy[index] = (copy[index] ?? 0) ^ 0xff;
	return copy;
}

/** A case decoding a zlib `stream` that must answer `expected`. */
function inflateCase(
	name: string,
	stream: () => Uint8Array,
	size: number,
	expected: () => DecompressOutcome,
): DecompressCase {
	return {
		name: `inflate: ${name}`,
		run: (platform) => ({
			actual: outcome(platform.inflate(stream(), size)),
			expected: expected(),
		}),
	};
}

/** A case decoding a Brotli `stream` that must answer `expected`. */
function brotliCase(
	name: string,
	stream: () => Uint8Array,
	size: number | undefined,
	expected: () => DecompressOutcome,
): DecompressCase {
	return {
		name: `brotli: ${name}`,
		run: (platform) => ({
			actual: outcome(platform.decompressBrotli(stream(), size)),
			expected: expected(),
		}),
	};
}

const SAMPLE_LENGTH = sample().length;
const STORED = noise(150_000);

/** Every case, in the order the runners report them. */
export const DECOMPRESS_CASES: DecompressCase[] = [
	inflateCase(
		"a dynamic-Huffman stream",
		() => hex(SAMPLE_ZLIB),
		SAMPLE_LENGTH,
		() => decoded(sample()),
	),
	inflateCase(
		"stored blocks across 64 KiB",
		() => storedZlib(STORED),
		STORED.length,
		() => decoded(STORED),
	),
	inflateCase(
		"an empty stream",
		() => storedZlib(new Uint8Array()),
		0,
		() => decoded(new Uint8Array()),
	),
	inflateCase(
		"a header that is not zlib",
		() => flipped(hex(SAMPLE_ZLIB), 0),
		SAMPLE_LENGTH,
		() => MALFORMED,
	),
	inflateCase(
		"a header asking for a preset dictionary",
		() => Uint8Array.of(0x78, 0xbb, ...hex(SAMPLE_ZLIB).subarray(2)),
		SAMPLE_LENGTH,
		() => MALFORMED,
	),
	inflateCase(
		"a truncated stream",
		() => hex(SAMPLE_ZLIB).subarray(0, 200),
		SAMPLE_LENGTH,
		() => MALFORMED,
	),
	inflateCase(
		"a failed Adler-32 check",
		() => flipped(storedZlib(STORED), storedZlib(STORED).length - 1),
		STORED.length,
		() => MALFORMED,
	),
	inflateCase(
		"a stream longer than its size",
		() => hex(SAMPLE_ZLIB),
		SAMPLE_LENGTH - 1,
		() => MALFORMED,
	),
	inflateCase(
		"a stream shorter than its size",
		() => hex(SAMPLE_ZLIB),
		SAMPLE_LENGTH + 1,
		() => MALFORMED,
	),
	inflateCase(
		"corrupt block data",
		() => flipped(hex(SAMPLE_ZLIB), 40),
		SAMPLE_LENGTH,
		() => MALFORMED,
	),
	brotliCase(
		"a compressed stream",
		() => hex(SAMPLE_BROTLI),
		SAMPLE_LENGTH,
		() => decoded(sample()),
	),
	brotliCase(
		"a stream without a recorded size",
		() => hex(SAMPLE_BROTLI),
		undefined,
		() => decoded(sample()),
	),
	brotliCase(
		"uncompressed meta-blocks",
		() => storedBrotli(STORED),
		STORED.length,
		() => decoded(STORED),
	),
	brotliCase(
		"an empty stream",
		() => storedBrotli(new Uint8Array()),
		0,
		() => decoded(new Uint8Array()),
	),
	brotliCase(
		"a truncated stream",
		() => hex(SAMPLE_BROTLI).subarray(0, 100),
		SAMPLE_LENGTH,
		() => MALFORMED,
	),
	brotliCase(
		"no bytes at all",
		() => new Uint8Array(),
		10,
		() => MALFORMED,
	),
	brotliCase(
		"a stream longer than its size",
		() => hex(SAMPLE_BROTLI),
		SAMPLE_LENGTH - 1,
		() => MALFORMED,
	),
	brotliCase(
		"a stream shorter than its size",
		() => hex(SAMPLE_BROTLI),
		SAMPLE_LENGTH + 1,
		() => MALFORMED,
	),
	brotliCase(
		"corrupt data",
		() => flipped(hex(SAMPLE_BROTLI), 30),
		SAMPLE_LENGTH,
		() => MALFORMED,
	),
];
