/**
 * The response security policy: the Content Security Policy the page middleware sends with its
 * nonce, and the rest of the security headers. The game loads nothing from another origin, and
 * its simulation runs in a same-origin module Web Worker, which `workerSrc` allows.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CSP, SecurityHeaders } from "@sdxc/security-headers";

import { WIKI_SCRIPT_HASH } from "@sdxc/wiki";

import { WIKI_BASE } from "./constants";

/** Every resource comes from this origin; inline scripts run only with the request's nonce. */
export const CONTENT_SECURITY_POLICY: CSP.Directives = {
	defaultSrc: ["self"],
	scriptSrc: ["self", "nonce"],
	workerSrc: ["self"],
	styleSrc: ["self", "unsafe-inline"],
	imgSrc: ["self", "data:"],
	fontSrc: ["self"],
	connectSrc: ["self"],
	formAction: ["self"],
	frameAncestors: ["none"],
	baseUri: ["none"],
	objectSrc: ["none"],
};

/**
 * The policy of the wiki, whose pages are cached for everyone: a nonce in one would be repeated to every
 * reader, so its only inline script is allowed by hash.
 */
const WIKI_POLICY: CSP.Directives = {
	...CONTENT_SECURITY_POLICY,
	scriptSrc: ["self", WIKI_SCRIPT_HASH],
};

/** The policy of an address: the wiki's below its base, the game's everywhere else. */
export function policyFor(pathname: string): CSP.Directives {
	let isWiki = pathname === WIKI_BASE || pathname.startsWith(`${WIKI_BASE}/`);
	return isWiki ? WIKI_POLICY : CONTENT_SECURITY_POLICY;
}

/** HSTS, referrer, opener isolation, framing and a permissions policy that grants nothing. */
export const SECURITY_POLICY: SecurityHeaders.Policy = {
	strictTransportSecurity: { maxAge: 31_536_000 },
	referrerPolicy: "strict-origin-when-cross-origin",
	crossOriginOpenerPolicy: "same-origin",
	xFrameOptions: "DENY",
	permissionsPolicy: { camera: [], microphone: [], geolocation: [], payment: [], usb: [] },
};
