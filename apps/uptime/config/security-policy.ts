/**
 * The response security headers every uptime response is sent with. The public status page,
 * whose body a team writes as a Liquid theme, enforces the Content Security Policy; every
 * other page sends it Report-Only until real traffic shows it can be enforced. Both report
 * to `/reports/csp`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CSP, SecurityHeaders } from "@sdxc/security-headers";

/** Where Cloudflare Turnstile loads its script and renders its challenge iframe. */
const TURNSTILE_ORIGIN = "https://challenges.cloudflare.com";

/** Where the Cloudflare Web Analytics beacon script loads from. */
const WEB_ANALYTICS_SCRIPT_ORIGIN = "https://static.cloudflareinsights.com";

/** Where the Web Analytics beacon sends its measurements. */
const WEB_ANALYTICS_BEACON_ORIGIN = "https://cloudflareinsights.com";

/**
 * The Content-Security-Policy Remix's `csp()` sends, enforced or Report-Only by page. Styles are
 * inline because `remix/component` and status page themes write them that way; images take any
 * HTTPS origin because a status page shows the logo and artwork its team links.
 */
export const CONTENT_SECURITY_POLICY: CSP.Directives = {
	defaultSrc: ["self"],
	scriptSrc: ["self", "nonce", WEB_ANALYTICS_SCRIPT_ORIGIN, TURNSTILE_ORIGIN],
	styleSrc: ["self", "unsafe-inline"],
	imgSrc: ["self", "data:", "https:"],
	fontSrc: ["self"],
	connectSrc: ["self", WEB_ANALYTICS_BEACON_ORIGIN],
	frameSrc: [TURNSTILE_ORIGIN],
	frameAncestors: ["none"],
	objectSrc: ["none"],
	baseUri: ["self"],
	reportTo: "csp",
};

/**
 * The policy of the theme editor's preview: the public page's, enforced the same way, and
 * framed only by the editor on this origin.
 */
export const THEME_PREVIEW_CONTENT_SECURITY_POLICY: CSP.Directives = {
	...CONTENT_SECURITY_POLICY,
	frameAncestors: ["self"],
};

/** The non-CSP policy for every uptime response. */
export const SECURITY_POLICY: SecurityHeaders.Policy = {
	strictTransportSecurity: { maxAge: 31536000 },
	referrerPolicy: "strict-origin-when-cross-origin",
	xFrameOptions: "DENY",
	permissionsPolicy: {
		camera: [],
		microphone: [],
		geolocation: [],
		payment: [],
		usb: [],
		"browsing-topics": [],
	},
};
