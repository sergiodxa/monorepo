/**
 * Cloudflare Turnstile, which tells people from bots on the forms that mail an address somebody
 * typed. Its two keys turn it on: with both set every one of those forms is checked, and with
 * either missing none is.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Turnstile } from "@sdxc/captcha/turnstile";
import { env } from "cloudflare:workers";

/** Milliseconds an answer may take: a person is waiting on the form, so slower is an outage. */
const TIMEOUT_MS = 5000;

/** The widget's public key and the service that verifies what it answers. */
export interface TurnstileCheck {
	siteKey: string;
	service: Turnstile;
}

/** Opens the check, or answers `null` while it has no keys. */
export function openTurnstile(): TurnstileCheck | null {
	let { TURNSTILE_SITE_KEY: siteKey, TURNSTILE_SECRET_KEY: secretKey } = env;
	if (!siteKey || !secretKey) return null;
	return { siteKey, service: new Turnstile({ secretKey, timeout: TIMEOUT_MS }) };
}
