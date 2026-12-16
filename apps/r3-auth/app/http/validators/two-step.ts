/**
 * Schemas for every two-step form: the code or recovery code typed at the second step, the
 * reset a lost authenticator app needs, the link that stops one, and the account page's
 * changes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "remix/data-schema";
import * as checks from "remix/data-schema/checks";

/** Longest code accepted, above any recovery code with its spaces, so a paste stays bounded. */
const CODE_MAX_LENGTH = 64;

/** A code as typed. What it is, and whether it is right, is for the service to tell. */
function typedCode() {
	return s.string().pipe(checks.minLength(1), checks.maxLength(CODE_MAX_LENGTH));
}

/** A code from the authenticator app, or a recovery code in its place. */
export const TwoStepCodeSchema = s.object({ code: typedCode() });

/** The reset page's two forms: one asks for an email, the other answers it. */
export const TwoStepResetSchema = s.variant("intent", {
	send: s.object({ intent: s.literal<"send">("send") }),
	verify: s.object({ intent: s.literal<"verify">("verify"), code: typedCode() }),
});

/** The parts of a cancel link, read from its address and posted back by its button. */
export const ResetCancelSchema = s.object({
	reset: s.string().pipe(checks.minLength(1), checks.maxLength(64)),
	token: s.string().pipe(checks.minLength(1), checks.maxLength(128)),
});

/**
 * What the account page was asked to do. Every change that weakens two-step sign-in carries a
 * code, so a browser left open is not enough to make it.
 */
export const TwoStepIntentSchema = s.variant("intent", {
	"turn-off": s.object({ intent: s.literal<"turn-off">("turn-off"), code: typedCode() }),
	replace: s.object({ intent: s.literal<"replace">("replace"), code: typedCode() }),
	"new-codes": s.object({ intent: s.literal<"new-codes">("new-codes"), code: typedCode() }),
	"codes-saved": s.object({ intent: s.literal<"codes-saved">("codes-saved") }),
	"cancel-reset": s.object({ intent: s.literal<"cancel-reset">("cancel-reset") }),
});
