/**
 * The RFC 7914 test vectors every `#platform/scrypt` variant must derive exactly, written once
 * and run on each runtime: the threads pool, workerd, Chromium and a Bun child process.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { ScryptCost } from "./types.js";

/** One published derivation and the hex it must produce. */
export interface ScryptVector {
	name: string;
	secret: string;
	salt: string;
	length: number;
	cost: ScryptCost;
	expected: string;
}

/** RFC 7914 section 12, minus the `N = 2^20` vector, which needs 1 GiB of memory. */
export const SCRYPT_VECTORS: ScryptVector[] = [
	{
		name: "an empty password and salt",
		secret: "",
		salt: "",
		length: 64,
		cost: { N: 16, r: 1, p: 1, maxmem: 32 * 1024 * 1024 },
		expected:
			"77d6576238657b203b19ca42c18a0497f16b4844e3074ae8dfdffa3fede21442fcd0069ded0948f8326a753a0fc81f17e8d3e0fb2e0d3628cf35e20c38d18906",
	},
	{
		name: "password / NaCl at N=1024, r=8, p=16",
		secret: "password",
		salt: "NaCl",
		length: 64,
		cost: { N: 1024, r: 8, p: 16, maxmem: 32 * 1024 * 1024 },
		expected:
			"fdbabe1c9d3472007856e7190d01e9fe7c6ad7cbc8237830e77376634b3731622eaf30d92e22a3886ff109279d9830dac727afb94a83ee6d8360cbdfa2cc0640",
	},
	{
		name: "pleaseletmein / SodiumChloride at N=16384, r=8, p=1",
		secret: "pleaseletmein",
		salt: "SodiumChloride",
		length: 64,
		cost: { N: 16384, r: 8, p: 1, maxmem: 32 * 1024 * 1024 },
		expected:
			"7023bdcb3afd7348461c06cd81fd38ebfda8fbba904f8e3ea9b543f6545da1f2d5432955613f0fcf62d49705242a9af9e61e85dc0d651e40dfcf017b45575887",
	},
];
