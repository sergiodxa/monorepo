/**
 * Run with Bun by `scrypt.test.ts`: resolves `#platform/scrypt` under Bun's own conditions,
 * derives every shared vector with it and prints the variant and the hex as JSON, so the
 * expectations stay in the Vitest file.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { unwrap } from "@sdxc/result";

import platform from "#platform/scrypt";

import { Hex } from "../encoding.js";
import { toBytes } from "../lib/bytes.js";

import { SCRYPT_VECTORS } from "./scrypt.cases.js";

let derived: string[] = [];
for (let vector of SCRYPT_VECTORS) {
	let bytes = await platform.scrypt(
		toBytes(vector.secret),
		toBytes(vector.salt),
		vector.length,
		vector.cost,
	);
	derived.push(Hex.encode(unwrap(bytes)));
}

process.stdout.write(JSON.stringify({ variant: platform.variant, derived }));
