/**
 * The service every picture is checked with: Arachnid Shield, which knows child abuse material
 * that was found before. It is off until its account's two secrets are set, and then every
 * upload goes through it with no other change.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { MediaSafety } from "@sdxc/media-safety";

import { ArachnidShield } from "@sdxc/media-safety/providers/arachnid-shield";
import { env } from "cloudflare:workers";

/** A person is waiting on a form, and a picture is small, so a slow answer is an outage. */
const TIMEOUT = "10 seconds";

/** Opens the service, or answers `null` while its credentials are missing. */
export function openMediaSafety(): MediaSafety | null {
	let { ARACHNID_SHIELD_USERNAME: username, ARACHNID_SHIELD_PASSWORD: password } = env;
	if (!username || !password) return null;
	return new ArachnidShield({ username, password, timeout: TIMEOUT });
}
