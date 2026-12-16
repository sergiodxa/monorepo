/**
 * The steps between proving who someone is and answering the app that asked: an offer of a
 * passkey or a password, then, for an account with no chosen name, a form for one. The proved sign-in
 * waits in this browser's session, and whoever needs neither step is answered at once.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { redirect } from "@sdxc/http/response";
import { createCookie } from "remix/cookie";

import type { AuthzState, HeldSignInState, HeldSignInStep } from "~/app/http/middleware/session";
import type { ParkedSignIn } from "~/app/http/responses/sign-in-page";
import type { AppContext } from "~/app/initializers/router";

import { getHeldSignInState, setHeldSignIn, unsetHeldSignIn } from "~/app/http/middleware/session";
import { getParkedSignIn, getSignInHref } from "~/app/http/responses/sign-in-page";
import { completeSubjectSignIn } from "~/app/http/responses/subject-sign-in";
import routes from "~/routes/web";

/** How long a held sign-in waits for an answer before it must be proved again. */
const HELD_SIGN_IN_TTL = 10 * 60 * 1000;

/**
 * Marks a browser whose person chose "Not now", for 180 days. It only skips the offer, so
 * a forged one costs nothing beyond going without it.
 */
export const passkeyOfferDeclined = createCookie("passkey_offer_declined", {
	path: "/",
	httpOnly: true,
	secure: true,
	sameSite: "Lax",
	maxAge: 60 * 60 * 24 * 180,
});

/** A held sign-in with the request it answers, both still current. */
export interface HeldSignIn extends HeldSignInState {
	parked: ParkedSignIn;
}

/**
 * A subject a sign-in was proved for, and whether this sign-in created it with a username
 * this server made up, which its person has not chosen anywhere.
 */
export interface ProvedSubject {
	id: string;
	unnamed: boolean;
}

/**
 * The sign-in this browser holds for `step`, or `null` when there is none, it waits on
 * another step, it is older than {@link HELD_SIGN_IN_TTL}, or its request is gone.
 */
export async function getHeldSignIn(
	ctx: AppContext,
	step: HeldSignInStep,
): Promise<HeldSignIn | null> {
	let held = getHeldSignInState();
	if (!held || held.step !== step) return null;
	if (Date.now() - held.issuedAt > HELD_SIGN_IN_TTL) return null;

	let parked = await getParkedSignIn(ctx);
	return parked ? { ...held, parked } : null;
}

/**
 * Whether this sign-in should pause on the offer: never for `prompt=none`, never in a
 * browser that declined, and only while the subject has no passkey.
 */
async function shouldOffer(ctx: AppContext, authz: AuthzState, subjectId: string) {
	if (authz.prompt?.includes("none")) return false;
	if ((await passkeyOfferDeclined.parse(ctx.request.headers.get("Cookie"))) === "1") return false;
	return (await ctx.models.passkeys.listBySubject(subjectId)).length === 0;
}

/**
 * Records that a new password was refused while this sign-in waits. The sign-in keeps its
 * age, so trying passwords never extends the time it has.
 *
 * @returns How many have been refused so far, this one included.
 */
export function countRefusedPassword({ parked: _parked, ...held }: HeldSignIn): number {
	let refusedPasswords = (held.refusedPasswords ?? 0) + 1;
	setHeldSignIn({ ...held, refusedPasswords });
	return refusedPasswords;
}

/**
 * The answer when a step's sign-in is missing or expired: back to the start of the same
 * sign-in, so a person who waited too long can simply go again.
 */
export function startOver(ctx: AppContext): Response {
	ctx.log.note("auth.held_sign_in_missing");
	return redirect(getSignInHref(), { status: redirect.Status.SeeOther });
}

/** Continues a sign-in just proved by an emailed code or GitHub, from the first step it needs. */
export async function completeProvedSignIn(
	ctx: AppContext,
	authz: AuthzState,
	subject: ProvedSubject,
): Promise<Response> {
	if (!(await shouldOffer(ctx, authz, subject.id))) return await leaveOffer(ctx, authz, subject);

	setHeldSignIn({
		subjectId: subject.id,
		unnamed: subject.unnamed,
		issuedAt: Date.now(),
		step: "offer",
	});
	ctx.log.note("passkey.offered");
	return redirect(routes.passkeyOffer.index.href(), { status: redirect.Status.SeeOther });
}

/** Continues past the offer, however it was answered: an unnamed account goes to onboarding. */
export async function leaveOffer(
	ctx: AppContext,
	authz: AuthzState,
	subject: ProvedSubject,
): Promise<Response> {
	if (!subject.unnamed) return await releaseSignIn(ctx, authz, subject.id);

	setHeldSignIn({ subjectId: subject.id, unnamed: true, issuedAt: Date.now(), step: "onboarding" });
	ctx.log.note("onboarding.started");
	return redirect(routes.onboarding.index.href(), { status: redirect.Status.SeeOther });
}

/** Forgets the held sign-in and answers the relying party for its subject. */
export async function releaseSignIn(
	ctx: AppContext,
	authz: AuthzState,
	subjectId: string,
): Promise<Response> {
	unsetHeldSignIn();
	return await completeSubjectSignIn(ctx, authz, subjectId);
}
