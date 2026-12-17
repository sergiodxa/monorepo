/**
 * Every email this server sends, declared with the schema of its props. Importing it costs
 * the schemas alone, so a service sends an email without loading the template that renders
 * it, and the registry can enumerate every message for a preview.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { email, emails } from "@sdxc/mail";
import * as s from "remix/data-schema";

export default emails({
	/** The notice a subject receives when a session is opened on their account. */
	newSignIn: email({
		props: s.object({
			browser: s.string(),
			os: s.string(),
			deviceType: s.enum_(["desktop", "mobile", "tablet", "unknown"]),
			/** Address the sign-in came from; `null` when the platform recorded none. */
			ip: s.nullable(s.string()),
		}),
	}),

	/** The notice a subject receives once their password changed, by a recovery link or from their account. */
	passwordChanged: email({ props: s.object({}) }),

	/** The password-recovery link, valid for `minutes`. */
	resetPassword: email({ props: s.object({ url: s.string(), minutes: s.number() }) }),

	/** The link confirming the address an account is registered under. */
	verifyEmail: email({ props: s.object({ url: s.string(), expiresInMinutes: s.number() }) }),

	/** The one-time code that signs a person in, or creates their account, valid for `minutes`. */
	signInCode: email({ props: s.object({ code: s.string(), minutes: s.number() }) }),

	/** The notice that a passkey named `name` can now sign in to the account. */
	passkeyAdded: email({ props: s.object({ name: s.string() }) }),

	/** The notice that the passkey named `name` no longer signs in to the account. */
	passkeyRemoved: email({ props: s.object({ name: s.string() }) }),

	/** The notice that the account now has a password. */
	passwordAdded: email({ props: s.object({}) }),

	/** The one-time code asked for before adding a password after a provider's sign-in, valid for `minutes`. */
	passwordCode: email({ props: s.object({ code: s.string(), minutes: s.number() }) }),

	/** The one-time code that proves an address before another provider's account signs in with it, valid for `minutes`. */
	connectCode: email({ props: s.object({ code: s.string(), minutes: s.number() }) }),

	/** The one-time code that proves the address an account is about to move to, valid for `minutes`. */
	changeEmailCode: email({ props: s.object({ code: s.string(), minutes: s.number() }) }),

	/** The warning to the address an account moved away from, with the `url` that brings it back until `undoUntil`. */
	emailChanged: email({ props: s.object({ url: s.string(), undoUntil: s.number() }) }),

	/** The one-time code that proves the address an account is about to keep as its backup. */
	backupEmailCode: email({ props: s.object({ code: s.string(), minutes: s.number() }) }),

	/** The notice that the account's backup is now `address`, or that it has none. */
	backupEmailChanged: email({ props: s.object({ address: s.nullable(s.string()) }) }),

	/** The one-time code that proves a backup address to get back into its account. */
	recoveryCode: email({ props: s.object({ code: s.string(), minutes: s.number() }) }),

	/** The warning that a recovery can be finished from `opensAt`, with the `url` that stops it. */
	recoveryRequested: email({
		props: s.object({ opensAt: s.number(), url: s.string(), reminder: s.boolean() }),
	}),

	/** The notice that the account will be deleted unless its person signs in at `url` before `until`. */
	deletionRequested: email({ props: s.object({ until: s.number(), url: s.string() }) }),

	/** The notice that the account is gone. */
	accountDeleted: email({ props: s.object({}) }),

	/** The notice that `provider` no longer signs in to the account. */
	connectionRemoved: email({
		props: s.object({ provider: s.string(), removedBy: s.enum_(["owner", "admin"]) }),
	}),

	/** The notice that `provider` can now sign in to the account. */
	connectionAdded: email({ props: s.object({ provider: s.string() }) }),

	/** The notice that two-step sign-in was turned on or off, reset, passed with a recovery code, or given new ones. */
	twoStepChanged: email({
		props: s.object({
			change: s.enum_(["on", "off", "reset", "recoveryCodeUsed", "recoveryCodesReplaced"]),
		}),
	}),

	/** The one-time code asked for before resetting a lost authenticator app, valid for `minutes`. */
	twoStepResetCode: email({ props: s.object({ code: s.string(), minutes: s.number() }) }),

	/** The question whether `admin` may open `app` as the reader, answered at `url` before `answerBy`. */
	supportRequested: email({
		props: s.object({
			admin: s.string(),
			app: s.string(),
			reason: s.string(),
			/** What they could do, each in the app's own words. */
			permissions: s.array(s.string()),
			answerBy: s.number(),
			url: s.string(),
		}),
	}),

	/** What a person answered to an administrator's request, opened at `url` until `openBy`. */
	supportAnswered: email({
		props: s.object({
			person: s.string(),
			app: s.string(),
			allowed: s.boolean(),
			openBy: s.nullable(s.number()),
			url: s.string(),
		}),
	}),

	/** The notice that `admin` is using `app` as the reader until `endsAt`, ended at `url`. */
	supportStarted: email({
		props: s.object({
			admin: s.string(),
			app: s.string(),
			/** What they could do, each in the app's own words. */
			permissions: s.array(s.string()),
			endsAt: s.number(),
			url: s.string(),
		}),
	}),

	/** The notice that an AI tool from `host` can use `app` as the reader, ended at `url`. */
	agentConnected: email({
		props: s.object({
			agent: s.string(),
			host: s.string(),
			app: s.string(),
			/** What it may do, each in the app's own words. */
			permissions: s.array(s.string()),
			url: s.string(),
		}),
	}),

	/** The warning that a reset opens at `opensAt`, with the `url` that stops it. */
	twoStepResetRequested: email({
		props: s.object({ opensAt: s.number(), url: s.string(), reminder: s.boolean() }),
	}),
});
