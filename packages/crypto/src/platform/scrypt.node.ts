/**
 * scrypt through `node:crypto`, the variant Node, Bun and workerd resolve: their native
 * derivation runs off the calling thread and answers the same bytes as the portable one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { scrypt } from "node:crypto";

import { failure, success } from "@sdxc/result";

import { CryptoError } from "../errors.js";

import type { ScryptPlatform } from "./types.js";

/** The runtime's native scrypt; a refused derivation is a `CryptoError`, never a throw. */
export default {
	variant: "node",
	scrypt: (secret, salt, length, cost) =>
		new Promise((resolve) => {
			try {
				scrypt(secret, salt, length, cost, (error, derived) => {
					if (error) resolve(failure(new CryptoError("Password derivation failed")));
					else resolve(success(new Uint8Array(derived)));
				});
			} catch {
				resolve(failure(new CryptoError("Password derivation failed")));
			}
		}),
} satisfies ScryptPlatform;
