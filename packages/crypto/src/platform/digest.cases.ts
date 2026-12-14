/**
 * The digests every `#platform/digest` variant must answer exactly, written once and run on
 * each runtime: the threads pool, workerd, Chromium and a Bun child process. The inputs cover
 * every type the public API accepts, the padding boundaries and HMAC keys on both sides of the
 * block size; the expected hex was computed with `node:crypto` and published vectors.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { BinaryLike } from "../lib/bytes.js";

import { Hex } from "../encoding.js";
import { toBytes } from "../lib/bytes.js";

import type { DigestAlgorithm, DigestPlatform } from "./types.js";

/** One digest or HMAC a variant computes, beside the hex it must equal. */
export interface DigestCase {
	name: string;
	run: (variant: DigestPlatform) => { actual: string; expected: string };
}

/** Bytes that vary, filled the same way on every runtime. */
export function noise(length: number): Uint8Array<ArrayBuffer> {
	let bytes = new Uint8Array(length);
	let state = 0x2545f491;
	for (let index = 0; index < length; index++) {
		state ^= state << 13;
		state ^= state >>> 17;
		state ^= state << 5;
		bytes[index] = state & 0xff;
	}
	return bytes;
}

/** The algorithms every variant computes. */
export const ALGORITHMS: DigestAlgorithm[] = ["md5", "sha1", "sha256"];

/** Messages of every accepted type and around one and two 64-byte blocks, by name. */
export const MESSAGES: Record<string, () => BinaryLike> = {
	"empty text": () => "",
	"empty bytes": () => new Uint8Array(0),
	"empty ArrayBuffer": () => new ArrayBuffer(0),
	abc: () => "abc",
	fox: () => "The quick brown fox jumps over the lazy dog",
	"non-ASCII text": () => "ñandú 🦆 日本語",
	"a lone surrogate": () => "\uD800x",
	...Object.fromEntries(
		[55, 56, 63, 64, 65, 119, 120, 128].map((length) => [
			`${length} bytes of text`,
			() => "x".repeat(length),
		]),
	),
	"every byte value": () => Uint8Array.from({ length: 256 }, (_, index) => index),
	"an ArrayBuffer": () => noise(1000).buffer,
	"a view at an offset": () => noise(100).subarray(7, 77),
	"1 MB of bytes": () => noise(1_000_000),
};

/** HMAC keys on both sides of the 64-byte block, by name. */
export const KEYS: Record<string, () => BinaryLike> = {
	"an empty key": () => "",
	"a short key": () => "key",
	"a 20-byte key": () => new Uint8Array(20).fill(0x0b),
	"a 64-byte key": () => "k".repeat(64),
	"a 65-byte key": () => "k".repeat(65),
	"a 131-byte key": () => new Uint8Array(131).fill(0xaa),
	"an ArrayBuffer key": () => noise(40).buffer,
};

/** Messages each HMAC key signs, by name. */
export const SIGNED: Record<string, () => BinaryLike> = {
	fox: () => "The quick brown fox jumps over the lazy dog",
	"1000 bytes": () => noise(1000),
};

/** The hex each case must answer, by case name. */
const EXPECTED: Record<string, string> = {
	"md5 of empty text": "d41d8cd98f00b204e9800998ecf8427e",
	"md5 of empty bytes": "d41d8cd98f00b204e9800998ecf8427e",
	"md5 of empty ArrayBuffer": "d41d8cd98f00b204e9800998ecf8427e",
	"md5 of abc": "900150983cd24fb0d6963f7d28e17f72",
	"md5 of fox": "9e107d9d372bb6826bd81d3542a419d6",
	"md5 of non-ASCII text": "57256682a6290d579d79cfd0e5f8cd51",
	"md5 of a lone surrogate": "e240e5e976deb550ea69ec12f01d19ea",
	"md5 of 55 bytes of text": "04364420e25c512fd958a70738aa8f72",
	"md5 of 56 bytes of text": "668a72d5ba17f08e62dabcafad6db14b",
	"md5 of 63 bytes of text": "7dc2ca208106a2f703567bdff99d8981",
	"md5 of 64 bytes of text": "c1bb4f81d892b2d57947682aeb252456",
	"md5 of 65 bytes of text": "1bc932052302d074bdec39795fe00cf6",
	"md5 of 119 bytes of text": "ab347a5f68c8a443cfcddc633f12c24f",
	"md5 of 120 bytes of text": "fb98667f98096de92620b64f46e1c5b5",
	"md5 of 128 bytes of text": "d69cb61a6ee87200676eb0d4b90edbcb",
	"md5 of every byte value": "e2c865db4162bed963bfaa9ef6ac18f0",
	"md5 of an ArrayBuffer": "33d5ec57fca12e4d7bb9d984da552189",
	"md5 of a view at an offset": "cd471e48f75840c8e7797c29d46b517f",
	"md5 of 1 MB of bytes": "e5049f6af74d311567002cd160d413a6",
	"hmac-md5 with an empty key over fox": "ad262969c53bc16032f160081c4a07a0",
	"hmac-md5 with an empty key over 1000 bytes": "e0dfbc20e20eb3e2fc32da535334bbd7",
	"hmac-md5 with a short key over fox": "80070713463e7749b90c2dc24911e275",
	"hmac-md5 with a short key over 1000 bytes": "152f0d7421fdea1b8616a5a9fa517e1e",
	"hmac-md5 with a 20-byte key over fox": "92554eb56ddfe5bbc5abe2545c10ada3",
	"hmac-md5 with a 20-byte key over 1000 bytes": "ea2eea2f3728c4a3e35e7eecb9ccb087",
	"hmac-md5 with a 64-byte key over fox": "0982a8d9e739753398bfef0a5d090ce7",
	"hmac-md5 with a 64-byte key over 1000 bytes": "4c6401c68c7207731df634e954caf5e9",
	"hmac-md5 with a 65-byte key over fox": "41f33c98fada410aef73605f26d22dc9",
	"hmac-md5 with a 65-byte key over 1000 bytes": "f5e1cbc869b40301dafe169aca3944e5",
	"hmac-md5 with a 131-byte key over fox": "bf6e2e73d0d38733de80263e5f891092",
	"hmac-md5 with a 131-byte key over 1000 bytes": "f58f3394d5614bb4aa9088999eb7ad3a",
	"hmac-md5 with an ArrayBuffer key over fox": "a3dca304918bbdbbd1c33cfa98bf7149",
	"hmac-md5 with an ArrayBuffer key over 1000 bytes": "0830e1ad01ec983f3676b1159b588e29",
	"sha1 of empty text": "da39a3ee5e6b4b0d3255bfef95601890afd80709",
	"sha1 of empty bytes": "da39a3ee5e6b4b0d3255bfef95601890afd80709",
	"sha1 of empty ArrayBuffer": "da39a3ee5e6b4b0d3255bfef95601890afd80709",
	"sha1 of abc": "a9993e364706816aba3e25717850c26c9cd0d89d",
	"sha1 of fox": "2fd4e1c67a2d28fced849ee1bb76e7391b93eb12",
	"sha1 of non-ASCII text": "b2e7f01555d1dd490060209ba6e009d4c9662c87",
	"sha1 of a lone surrogate": "1b14366e732a705b712cbf9fca4e9e89dcf70b17",
	"sha1 of 55 bytes of text": "cef734ba81a024479e09eb5a75b6ddae62e6abf1",
	"sha1 of 56 bytes of text": "901305367c259952f4e7af8323f480d59f81335b",
	"sha1 of 63 bytes of text": "0ddc4e0cccd9a12850deb5abb0853a4425559fec",
	"sha1 of 64 bytes of text": "bb2fa3ee7afb9f54c6dfb5d021f14b1ffe40c163",
	"sha1 of 65 bytes of text": "78c741ddc482e4cdf8c474a0876347a0905b6233",
	"sha1 of 119 bytes of text": "4300320394f7ee239bcdce7d3b8bcee173a0cd5c",
	"sha1 of 120 bytes of text": "ceb2821639c4b6dcb10bce0e522ca2e608ce056d",
	"sha1 of 128 bytes of text": "150fa3fbdc899bd0b8f95a9fb6027f564d953762",
	"sha1 of every byte value": "4916d6bdb7f78e6803698cab32d1586ea457dfc8",
	"sha1 of an ArrayBuffer": "c092546541cfb71286ade1fdf71b04bf679fb5fb",
	"sha1 of a view at an offset": "549064a064ca719fcb1642a660adbd2bf26ba9d9",
	"sha1 of 1 MB of bytes": "42a6dc2911c0b1b5ffc12fc428bd7c6539fdf161",
	"hmac-sha1 with an empty key over fox": "2ba7f707ad5f187c412de3106583c3111d668de8",
	"hmac-sha1 with an empty key over 1000 bytes": "4d52fa210c61bc9ccfcfbaab60cc464e0949315f",
	"hmac-sha1 with a short key over fox": "de7c9b85b8b78aa6bc8a7a36f70a90701c9db4d9",
	"hmac-sha1 with a short key over 1000 bytes": "f825bb25e74e1da51af43148c13f017a300b7aa4",
	"hmac-sha1 with a 20-byte key over fox": "35ef9cfc35dfc22d2322e41ced4b8454954be061",
	"hmac-sha1 with a 20-byte key over 1000 bytes": "c940245416ff412b0d2177e440ce249d031d34d5",
	"hmac-sha1 with a 64-byte key over fox": "e18e57f7347ebf73fae7f230c1f08f2700c9cea6",
	"hmac-sha1 with a 64-byte key over 1000 bytes": "bc8eeb8321b23ae1b9d78e6f3b1de8bf1cf4ec8b",
	"hmac-sha1 with a 65-byte key over fox": "b4c7819e92695aeba571b9cf8c4d4cabbe292091",
	"hmac-sha1 with a 65-byte key over 1000 bytes": "18a4373dfa634bd02259e6bc8241ba2e5a4251de",
	"hmac-sha1 with a 131-byte key over fox": "8268097f39dcee73ffa2efbf8e0e95f51d4d8983",
	"hmac-sha1 with a 131-byte key over 1000 bytes": "b3f48db07dc651a5f3a068c8ea6bd15121ab3ab0",
	"hmac-sha1 with an ArrayBuffer key over fox": "45bc90fc06e45c895f2b5ba877c499b745620034",
	"hmac-sha1 with an ArrayBuffer key over 1000 bytes": "50f17c55aeec2f74009fdd024619367f456faf33",
	"sha256 of empty text": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
	"sha256 of empty bytes": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
	"sha256 of empty ArrayBuffer": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
	"sha256 of abc": "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
	"sha256 of fox": "d7a8fbb307d7809469ca9abcb0082e4f8d5651e46d3cdb762d02d0bf37c9e592",
	"sha256 of non-ASCII text": "bb72f9789d579495f40eea7dc938ce727a0e2079440d75c2cf3a977405c783c2",
	"sha256 of a lone surrogate": "a87ce46793cc659b79bd187e998f8488635f707d5be0957e1d565981efd2b04b",
	"sha256 of 55 bytes of text": "d5e285683cd4efc02d021a5c62014694958901005d6f71e89e0989fac77e4072",
	"sha256 of 56 bytes of text": "04c26261370ee7541549d16dee320c723e3fd14671e66a099afe0a377c16888e",
	"sha256 of 63 bytes of text": "75220b47218278e656f2013bb8f0c455a25eaf01e86c64924e9d48d89776d6f2",
	"sha256 of 64 bytes of text": "7ce100971f64e7001e8fe5a51973ecdfe1ced42befe7ee8d5fd6219506b5393c",
	"sha256 of 65 bytes of text": "9537c5fdf120482f7d58d25e9ed583f52c02b4e304ea814db1633ad565aed7e9",
	"sha256 of 119 bytes of text": "000b48d4edf0fa7bee3c6236ecd2785baa5db4eeb8bb54341b029e0d9fa5fb0c",
	"sha256 of 120 bytes of text": "13f05a0b594787f5ecd315edc96141bd3243203d1b7d4f0836f37308b276ba98",
	"sha256 of 128 bytes of text": "24da1b81d0b16df6428eee73c69fcb2a93c76bc6df706f0c6670fe6bfe800464",
	"sha256 of every byte value": "40aff2e9d2d8922e47afd4648e6967497158785fbd1da870e7110266bf944880",
	"sha256 of an ArrayBuffer": "d54dc7de66a1927118089e2567d30b11888708619b3928545d8d10205df8c0f1",
	"sha256 of a view at an offset":
		"ec303787e7fe1a7a6af5a010c03b74cd1c51a3e32a85faa1d3a5ece36d1584a9",
	"sha256 of 1 MB of bytes": "e8e1d89c06aca48258fac5fe138a1eaf52dc3a0e70ac37ecf3c85d28fec58085",
	"hmac-sha256 with an empty key over fox":
		"fb011e6154a19b9a4c767373c305275a5a69e8b68b0b4c9200c383dced19a416",
	"hmac-sha256 with an empty key over 1000 bytes":
		"52790d6f44538b1582f9522f340500d7492d24e8cf17a578fcfbff04d1b410eb",
	"hmac-sha256 with a short key over fox":
		"f7bc83f430538424b13298e6aa6fb143ef4d59a14946175997479dbc2d1a3cd8",
	"hmac-sha256 with a short key over 1000 bytes":
		"6e7698d6be9eb84b739cb8bcec0a5043ccfe76ad8afcc9a9ac13eeaa94b70573",
	"hmac-sha256 with a 20-byte key over fox":
		"236cb7cd1b8d6d107759d2b2a23cdad860c4fd46aab93d26917030797d20c6a0",
	"hmac-sha256 with a 20-byte key over 1000 bytes":
		"a44c634c3dbf2458c345692f4688f3e2c5003e5b4d47c75519c93d52b0277f94",
	"hmac-sha256 with a 64-byte key over fox":
		"bbbf90167fe46c7a3fa5b549325ad6428715eae339737730860fcea2c3f43d5c",
	"hmac-sha256 with a 64-byte key over 1000 bytes":
		"8febb85ab628d4b9f41272bda58706bfcb5355aa8ba5fbd8feaf41e71646d6e7",
	"hmac-sha256 with a 65-byte key over fox":
		"63f1ed5027bf6810091903c27a414315327d40360d0e4c3086c4b303c19efd60",
	"hmac-sha256 with a 65-byte key over 1000 bytes":
		"565b823bf5c6fc101ab5796d7b9d9e470f182853a3c0a9060bf8de8b88ee70fc",
	"hmac-sha256 with a 131-byte key over fox":
		"cb12e2903bcb35afbdaedb6a8e3987cd58ca549c59c36ca5471037a5f5d684ff",
	"hmac-sha256 with a 131-byte key over 1000 bytes":
		"ba5f1c7c00b14e68905f6be449dd967ab57a5a62893eaf3141d076725a96092f",
	"hmac-sha256 with an ArrayBuffer key over fox":
		"5a243622f8470a222203bdce51408581c1e6d029cc2aabf706048050e0503a00",
	"hmac-sha256 with an ArrayBuffer key over 1000 bytes":
		"7cc262591850c56733d929522d196b40fdddfb064def53073f106e6dff859568",
};

/** The name of a digest case. */
function digestName(algorithm: DigestAlgorithm, message: string): string {
	return `${algorithm} of ${message}`;
}

/** The name of an HMAC case. */
function hmacName(algorithm: DigestAlgorithm, key: string, message: string): string {
	return `hmac-${algorithm} with ${key} over ${message}`;
}

/** Every digest and HMAC case, in a fixed order. */
export const DIGEST_CASES: DigestCase[] = ALGORITHMS.flatMap((algorithm) => [
	...Object.entries(MESSAGES).map(([message, input]) => {
		let name = digestName(algorithm, message);
		return {
			name,
			run: (variant: DigestPlatform) => ({
				actual: Hex.encode(variant.digest(algorithm, toBytes(input()))),
				expected: EXPECTED[name] ?? "",
			}),
		};
	}),
	...Object.entries(KEYS).flatMap(([key, keyInput]) =>
		Object.entries(SIGNED).map(([message, input]) => {
			let name = hmacName(algorithm, key, message);
			return {
				name,
				run: (variant: DigestPlatform) => ({
					actual: Hex.encode(variant.hmac(algorithm, toBytes(keyInput()), toBytes(input()))),
					expected: EXPECTED[name] ?? "",
				}),
			};
		}),
	),
]);
