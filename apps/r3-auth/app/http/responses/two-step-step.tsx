/**
 * What every second-step page works on and is wrapped in: the sign-in held there, its
 * subject, and the document around the step.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "remix/component";

import type { HeldSignInStep } from "~/app/http/middleware/session";
import type { HeldSignIn } from "~/app/http/responses/held-sign-in";
import type { AppContext } from "~/app/initializers/router";
import type { Subject } from "~/app/models/subjects";

import { setHeldSignIn } from "~/app/http/middleware/session";
import { getHeldSignIn } from "~/app/http/responses/held-sign-in";
import { admitSignIn } from "~/app/http/responses/page-policy";
import { logoSrc } from "~/app/services/logo-url";
import DocumentLayout from "~/resources/layouts/document";

/** A sign-in held at one of the second step's pages, with its subject's row. */
export interface HeldTwoStep {
	held: HeldSignIn;
	subject: Subject;
}

/** The sign-in held at `step` with its subject, or `null` when there is none to continue. */
export async function getHeldTwoStep(
	ctx: AppContext,
	step: HeldSignInStep = "two-step",
): Promise<HeldTwoStep | null> {
	let held = await getHeldSignIn(ctx, step);
	let subject = held && (await ctx.models.subjects.find(held.subjectId));
	return held && subject ? { held, subject } : null;
}

/** The held sign-in with its second step proved right now, by a code either way. */
export function proveSecondStep(held: HeldSignIn): HeldSignIn {
	return { ...held, methods: [...held.methods, "otp"], secondFactorAt: Date.now() };
}

/** Moves a sign-in whose second step was just proved to its recovery codes. */
export function holdForRecoveryCodes(held: HeldSignIn): void {
	let { parked: _parked, ...state } = proveSecondStep(held);
	setHeldSignIn({ ...state, issuedAt: Date.now(), step: "recovery-codes" });
}

/** Renders one page of the second step, private to this browser; a refusal answers 400. */
export function twoStepPage(
	ctx: AppContext,
	held: HeldSignIn,
	page: { title: string; refused: boolean; children: RemixNode },
) {
	let { client, authz } = held.parked;
	admitSignIn(ctx, { logoUrl: logoSrc(client), redirectUri: authz.redirectUri });

	return ctx.render(
		<DocumentLayout assets={ctx.assets} title={page.title}>
			{page.children}
		</DocumentLayout>,
		{ status: page.refused ? 400 : 200, headers: { "Cache-Control": "private, no-store" } },
	);
}

/** The app a second-step page leads to, as its layout shows it. */
export function appOf(held: HeldSignIn): { name: string; logoUrl: string | null } {
	return { name: held.parked.client.name, logoUrl: logoSrc(held.parked.client) };
}
