/**
 * The response security headers every identity-provider response is sent with. The Content
 * Security Policy is enforced and starts from nothing, so a page loads only what is named
 * here or what `app/http/responses/page-policy.ts` admits for that one page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CSP, SecurityHeaders } from "@sdxc/security-headers";

/**
 * The Content-Security-Policy Remix's `csp()` sends. The renderer stamps the response's nonce
 * on every inline script and style it writes, so markup injected into a page runs neither.
 * Violations are blocked, and still reported to `/reports/csp`.
 */
export const CONTENT_SECURITY_POLICY: CSP.Directives = {
	/** A fetch type nobody thought about fails closed; permitting one is a deliberate edit. */
	defaultSrc: ["none"],
	scriptSrc: ["self", "nonce"],
	styleSrc: ["self", "nonce"],
	/** `data:` admits the inline SVG masks the interface draws with, which fetch nothing. */
	imgSrc: ["self", "data:"],
	fontSrc: ["self"],
	connectSrc: ["self"],
	/** Browsers hold every redirect a form leads to to this list, so sign-in pages add theirs. */
	formAction: ["self"],
	frameSrc: ["none"],
	frameAncestors: ["none"],
	objectSrc: ["none"],
	baseUri: ["none"],
	reportTo: "csp",
};

/** The non-CSP headers every identity-provider response carries. */
export const SECURITY_POLICY: SecurityHeaders.Policy = {
	strictTransportSecurity: { maxAge: 31536000 },
	referrerPolicy: "strict-origin-when-cross-origin",
	xFrameOptions: "DENY",
	/**
	 * The camera is open to this origin on every page, though only the picture forms use it: the
	 * page a person arrived on sets the policy for those they navigate to without a reload.
	 */
	permissionsPolicy: {
		camera: ["self"],
		microphone: [],
		geolocation: [],
		payment: [],
		usb: [],
		"browsing-topics": [],
	},
};
