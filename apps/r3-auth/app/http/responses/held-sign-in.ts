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

import type {
	AuthzState,
	HeldSignInState,
	HeldSignInStep,
	SignInProof,
} from "~/app/http/middleware/session";
import type { ParkedSignIn } from "~/app/http/responses/sign-in-page";
import type { AppContext } from "~/app/initializers/router";
import type { Subject } from "~/app/models/subjects";

import { getHeldSignInState, setHeldSignIn, unsetHeldSignIn } from "~/app/http/middleware/session";
import { askForSecondFactor, awaitsSecondFactor } from "~/app/http/responses/second-factor";
import { getParkedSignIn, getSignInHref } from "~/app/http/responses/sign-in-page";
import { completeSubjectSignIn } from "~/app/http/responses/subject-sign-in";
import { canCreatePassword } from "~/app/services/password-policy";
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
 * A sign-in just proved, and whether it created its subject with a username this server made
 * up, which its person has not chosen anywhere.
 */
export interface ProvedSignIn extends SignInProof {
	unnamed: boolean;
}

/**
 * The proof of a first step passed right now.
 *
 * @param method - How it was passed, as the `amr` value the app will read.
 */
export function proveFirstStep(
	subjectId: string,
	method: SignInMethod,
	passkeySince: number | null = null,
): SignInProof {
	return {
		subjectId,
		methods: [method],
		authenticatedAt: Date.now(),
		secondFactorAt: null,
		passkeySince,
	};
}

/**
 * The `amr` value each way in reports: RFC 8176's `pwd` and `pop` for a password and a
 * passkey, `fed` for another provider's sign-in, and `email` for a code sent to the inbox.
 */
export type SignInMethod = "pwd" | "pop" | "fed" | "email";

/**
 * The sign-in this browser holds for `step`, or `null` when there is none, it waits on
 * another step, it is older than {@link HELD_SIGN_IN_TTL}, its person revoked sessions since,
 * or its request is gone.
 */
export async function getHeldSignIn(
	ctx: AppContext,
	step: HeldSignInStep,
): Promise<HeldSignIn | null> {
	let held = getHeldSignInState();
	if (!held || held.step !== step) return null;
	if (Date.now() - held.issuedAt > HELD_SIGN_IN_TTL) return null;

	let subject = await ctx.models.subjects.find(held.subjectId);
	if (!subject || (subject.sign_ins_ended_at ?? 0) >= held.issuedAt) return null;

	let parked = await getParkedSignIn(ctx);
	return parked ? { ...held, parked } : null;
}

/** A held sign-in whose subject may create a password, with that subject's row. */
export interface HeldPassword {
	held: HeldSignIn;
	subject: Subject;
}

/** The sign-in held at the offer, or `null` when there is none or its subject cannot create a password. */
export async function getHeldPassword(ctx: AppContext): Promise<HeldPassword | null> {
	let held = await getHeldSignIn(ctx, "offer");
	if (!held) return null;
	let subject = await ctx.models.subjects.find(held.subjectId);
	if (!subject || !(await canCreatePassword(ctx, subject))) return null;
	return { held, subject };
}

/**
 * Whether this sign-in should pause on the offer: never for `prompt=none`, never in a
 * browser that declined, and only while the subject has neither a passkey nor an authenticator,
 * since a sign-in that has yet to pass the second step may not add a way in. An account waiting to
 * be deleted is asked about that instead.
 */
async function shouldOffer(ctx: AppContext, authz: AuthzState, subjectId: string) {
	if (authz.prompt?.includes("none")) return false;
	if ((await passkeyOfferDeclined.parse(ctx.request.headers.get("Cookie"))) === "1") return false;
	if (await ctx.models.authenticators.findBySubject(subjectId)) return false;
	if ((await ctx.models.subjects.find(subjectId))?.deletes_at != null) return false;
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
 * Whether whoever holds this sign-in showed that they read the account's email: by signing in
 * with a code, or by typing one since. Another provider's word signs a person in, and adding
 * a password takes this as well.
 */
export function provedInbox(held: HeldSignIn): boolean {
	return held.methods.includes("email") || held.inboxProved === true;
}

/** Records that a code mailed while this sign-in waits was typed back. */
export function markInboxProved({ parked: _parked, ...held }: HeldSignIn): void {
	setHeldSignIn({ ...held, inboxProved: true });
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
	proved: ProvedSignIn,
): Promise<Response> {
	if (!(await shouldOffer(ctx, authz, proved.subjectId))) {
		return await continueSignIn(ctx, authz, proved);
	}

	setHeldSignIn({ ...proved, issuedAt: Date.now(), step: "offer" });
	ctx.log.note("passkey.offered");
	return redirect(routes.passkeyOffer.index.href(), { status: redirect.Status.SeeOther });
}

/**
 * Continues past the step just answered: to the second step while the app waits for one, to
 * onboarding for an account without a name of its own, and otherwise to the app.
 */
export async function continueSignIn(
	ctx: AppContext,
	authz: AuthzState,
	{
		subjectId,
		methods,
		authenticatedAt,
		secondFactorAt,
		passkeySince,
		expiresAt,
		renewed,
		unnamed,
	}: ProvedSignIn,
): Promise<Response> {
	let proof = {
		subjectId,
		methods,
		authenticatedAt,
		secondFactorAt,
		passkeySince,
		expiresAt,
		renewed,
	};

	if (await awaitsSecondFactor(ctx, authz, proof)) {
		return askForSecondFactor(ctx, { ...proof, unnamed });
	}
	if (!unnamed) return await releaseSignIn(ctx, authz, proof);

	setHeldSignIn({ ...proof, unnamed, issuedAt: Date.now(), step: "onboarding" });
	ctx.log.note("onboarding.started");
	return redirect(routes.onboarding.index.href(), { status: redirect.Status.SeeOther });
}

/** Forgets the held sign-in and answers the relying party for its subject. */
export async function releaseSignIn(
	ctx: AppContext,
	authz: AuthzState,
	proof: SignInProof,
): Promise<Response> {
	unsetHeldSignIn();
	return await completeSubjectSignIn(ctx, authz, proof);
}
