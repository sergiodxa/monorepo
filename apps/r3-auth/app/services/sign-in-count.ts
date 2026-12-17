/**
 * Adds a sign-in to the day's totals. Counting is beside the point of a sign-in, so a failure is
 * logged and the sign-in goes on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Log } from "@sdxc/logger";

import { isFailure, wrap } from "@sdxc/result";

import type { AuthModels } from "~/app/models";
import type { CountedMethod } from "~/app/models/sign-in-days";

/** The ways in a session's `amr` may begin with. */
const METHODS: ReadonlySet<string> = new Set<CountedMethod>(["email", "pwd", "pop", "fed"]);

/** What counting reads off a request. */
interface CountContext {
	models: AuthModels;
	log: Log;
}

/**
 * Counts a person signed in by the first thing they proved. A second step or an email proved
 * along the way belongs to that same sign-in.
 *
 * @param methods - The sign-in's `amr` values, in the order they were proved.
 */
export async function countSignIn(ctx: CountContext, methods: readonly string[]): Promise<void> {
	let method = methods.find((value): value is CountedMethod => METHODS.has(value));
	if (method) await count(ctx, method, "accepted");
}

/** Counts a wrong password or code, or a passkey that did not verify. */
export async function countRefusal(ctx: CountContext, method: CountedMethod): Promise<void> {
	await count(ctx, method, "refused");
}

async function count(
	{ models, log }: CountContext,
	method: CountedMethod,
	outcome: "accepted" | "refused",
): Promise<void> {
	let counted = await wrap(async () => await models.signInDays.record(method, outcome, Date.now()));
	if (isFailure(counted)) {
		log.warn("sign_in.count_failed", { method, outcome, error: counted.error.message });
	}
}
