/**
 * The service every picture is checked with: Arachnid Shield, which knows child abuse material
 * that was found before. Its account's two secrets turn it on: with both set every picture goes
 * through it, and with either missing none does.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { MediaSafety } from "@sdxc/media-safety";

import { ArachnidShield } from "@sdxc/media-safety/providers/arachnid-shield";
import { env } from "cloudflare:workers";

/** A person is waiting on a form, and a picture is small, so a slow answer is an outage. */
const TIMEOUT = "10 seconds";

/** Opens the service, or answers `null` while there is no account for it. */
export function openMediaSafety(): MediaSafety | null {
	let { ARACHNID_SHIELD_USERNAME: username, ARACHNID_SHIELD_PASSWORD: password } = env;
	if (!username || !password) return null;
	return new ArachnidShield({ username, password, timeout: TIMEOUT });
}
