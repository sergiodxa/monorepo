/**
 * An authenticator app for tests: puts one on a subject's account, produces the codes it
 * would show, and reads the secret off a rendered setup page, as scanning it would.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { totp } from "@sdxc/crypto";
import { unwrap } from "@sdxc/result";

import type { TestApp } from "~/app/test/http";
import type { Fixtures } from "~/app/test/seed";

/** Length of a code's time step. */
const STEP_MS = 30_000;

/** The 6-digit code an app holding `secret` shows right now. */
export async function codeFor(secret: string): Promise<string> {
	return unwrap(await totp.code(secret, { at: Date.now() }));
}

/** A code no app holding `secret` shows around now. */
export async function wrongCodeFor(secret: string): Promise<string> {
	let near = await Promise.all(
		[-2, -1, 0, 1, 2].map(async (drift) =>
			unwrap(await totp.code(secret, { at: Date.now() + drift * STEP_MS })),
		),
	);
	return ["000000", "111111", "222222", "333333", "444444", "555555"].find(
		(code) => !near.includes(code),
	)!;
}

/**
 * Turns two-step sign-in on for a subject, as a setup finished long ago left it.
 *
 * @returns The secret their app holds.
 */
export async function enrolAuthenticator(app: TestApp, subjectId: string): Promise<string> {
	let { sealFor } = await import("~/app/services/two-step-keys");
	let secret = totp.generateSecret();
	await app.models.authenticators.enrol(subjectId, await sealFor(subjectId, secret), 0, 0);
	return secret;
}

/** Records the second step as passed on every session a subject has, as their sign-in would. */
export async function passSecondStep(app: TestApp, subjectId: string): Promise<void> {
	await app.models.sessions
		.query()
		.where({ subject_id: subjectId })
		.update({ second_factor_at: Date.now() });
}

/** Makes the seeded client require two-step sign-in. */
export async function requireTwoStep(app: TestApp, fixtures: Fixtures): Promise<void> {
	unwrap(await app.models.clients.update(fixtures.clientId, { second_factor_required: "true" }));
}

/** The secret a setup page shows, read from the link that opens the app. */
export function setupSecret(html: string): string {
	let secret = /otpauth:[^"]*[?&](?:amp;)?secret=([A-Z2-7]+)/.exec(html)?.[1];
	if (!secret) throw new Error("The page shows no setup");
	return secret;
}

/** The recovery codes a page lists. */
export function shownRecoveryCodes(html: string): string[] {
	return [...html.matchAll(/<code[^>]*>([a-z2-7]{5}-[a-z2-7]{5})<\/code>/g)].map(
		(match) => match[1]!,
	);
}
