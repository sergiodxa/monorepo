/**
 * What single pages add to the Content Security Policy: the app a sign-in returns to and its
 * logo, or the pictures the signed-in areas list. Each page names its own needs, so a page
 * that takes a password reaches the one app it is for and nobody else.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CSP } from "@sdxc/security-headers";

import { patchCsp } from "@sdxc/security-headers/csp-patch";

import type { AppContext } from "~/app/initializers/router";

import { CONTENT_SECURITY_POLICY } from "~/config/security-policy";

/** Where "Continue with GitHub" leads, after this server's own address. */
const GITHUB_ORIGIN = "https://github.com";

/**
 * The narrowest source covering an address: its origin, or its scheme for a native app's
 * redirect, which has none. An unreadable address covers nothing.
 */
function sourceOf(address: string | null): CSP.Source[] {
	let url = address ? URL.parse(address) : null;
	if (!url) return [];
	return [(url.origin === "null" ? url.protocol : url.origin) as CSP.Source];
}

/** Lets a page show one app's logo and, on a page about one person, their picture. */
export function admitLogo(
	ctx: AppContext,
	logoUrl: string | null,
	pictureUrl: string | null = null,
): void {
	let sources = CONTENT_SECURITY_POLICY.imgSrc ?? [];
	let pictures = [...sourceOf(logoUrl), ...sourceOf(pictureUrl)];
	patchCsp(ctx, { policy: { imgSrc: [...sources, ...pictures] } });
}

/**
 * Lets a sign-in step show its app's logo and end at the address that app registered.
 *
 * @param options.github - Whether the step offers GitHub, whose sign-in starts with a form.
 */
export function admitSignIn(
	ctx: AppContext,
	app: { logoUrl: string | null; redirectUri: string; pictureUrl?: string },
	{ github = false }: { github?: boolean } = {},
): void {
	admitLogo(ctx, app.logoUrl, app.pictureUrl);
	let formAction: CSP.Source[] = ["self", ...sourceOf(app.redirectUri)];
	if (github) formAction.push(GITHUB_ORIGIN);
	patchCsp(ctx, { policy: { formAction } });
}

/**
 * Lets a page frame the Turnstile widget. Its script needs nothing here, since the page's nonce
 * admits it, and everything it loads or sends happens inside the frame.
 */
export function admitBotCheck(ctx: AppContext): void {
	patchCsp(ctx, { policy: { frameSrc: ["https://challenges.cloudflare.com"] } });
}

/** Lets an account page send a person to GitHub, which a form on it starts. */
export function admitGitHubForm(ctx: AppContext): void {
	patchCsp(ctx, { policy: { formAction: ["self", GITHUB_ORIGIN] } });
}

/** Lets a self-submitting authorization response post to its app, and nowhere else. */
export function admitFormPost(ctx: Parameters<typeof patchCsp>[0], redirectUri: string): void {
	patchCsp(ctx, { policy: { formAction: sourceOf(redirectUri) } });
}

/**
 * Lets a signed-in page show avatars and logos, which live wherever each person or app
 * registered them.
 */
export function admitPictures(ctx: AppContext): void {
	let sources = CONTENT_SECURITY_POLICY.imgSrc ?? [];
	patchCsp(ctx, { policy: { imgSrc: [...sources, "https:"] } });
}
