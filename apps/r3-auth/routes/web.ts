/**
 * The route registry: every URL this server answers, declared once so `.href(...)`
 * is typed everywhere and the URL surface can be read in one place.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { form, get, post, route } from "remix/routes";

/**
 * The paths below are a frozen contract: relying parties hardcode `/authorize`,
 * `/oauth/token`, `/userinfo`, `/.well-known/jwks.json`, and `/oidc/logout` instead
 * of reading discovery, so moving any of them needs a coordinated client release.
 *
 * @example
 * routes.admin.client.index.href({ clientId });
 */
export default route({
	/** Redirects to {@link routes.authorize}, so the bare domain lands in the flow. */
	home: get("/"),
	/** The dependency health report uptime monitors poll, in `application/health+json`. */
	health: get("/health"),
	/** What every person agrees to; discovery names both addresses. */
	legal: {
		privacy: get("/legal/privacy"),
		terms: get("/legal/terms"),
	},
	userinfo: get("/userinfo"),
	/** Renders the sign-in UI, or answers straight away for someone already signed in (SSO). */
	authorize: get("/authorize"),
	/**
	 * GET renders the confirmation for a still-live token; POST spends it, split so a
	 * mail scanner following the `GET` link cannot burn the token before the person
	 * clicks, and reachable without a session so a valid token never meets a sign-in guard.
	 */
	verifyEmail: form("/verify-email"),

	/**
	 * Sign-in by email one-time code, completing the authorization request parked by
	 * `/authorize`: `request` takes the address and asks for its password or
	 * mails a code, `verify` shows and checks the code form, and
	 * `cancel` abandons the address and returns to the first step.
	 */
	emailCode: {
		request: post("/authorize/email"),
		verify: form("/authorize/code"),
		cancel: post("/authorize/code/cancel"),
	},

	/** Signs in with a passkey assertion, completing the request parked by `/authorize`. */
	passkeySignIn: post("/authorize/passkey"),

	/**
	 * The password step for an address whose account has one: GET asks for it, and POST signs
	 * in and answers the parked request.
	 */
	passwordSignIn: form("/authorize/password"),

	/**
	 * Offers a passkey or a password after a sign-in by code or GitHub, before the relying
	 * party is answered: GET shows the offer, POST enrols a passkey or skips.
	 */
	passkeyOffer: form("/authorize/passkey/offer"),

	/** The offer's other answer: GET asks for a new password, POST stores it and continues. */
	passwordOffer: form("/authorize/password/new"),

	/**
	 * Proves the inbox before a password is added after a GitHub sign-in: GET asks for the code
	 * once one was sent, and POST mails or checks it.
	 */
	passwordConfirm: form("/authorize/password/confirm"),

	/**
	 * Proves the address another provider gave before its account signs in: GET asks for the
	 * code, and POST checks it and continues, or sends another once the last one stopped working.
	 */
	connectConfirm: form("/authorize/provider/confirm"),

	/**
	 * Someone already signed in goes on to an app they had not opened before, which the page at
	 * {@link routes.authorize} names and asks about.
	 */
	continueTo: post("/authorize/continue"),

	/** The answer to an AI tool that asked, at {@link routes.authorize}, to use one app. */
	agentAnswer: post("/authorize/agent"),

	/**
	 * The second step, for an app that requires it: GET asks for the code of the authenticator
	 * app, or for a recovery code with `?method=recovery`, and POST checks it and continues.
	 */
	twoStep: form("/authorize/two-step"),

	/** Sets an authenticator app up in the middle of a sign-in that requires one. */
	twoStepSetup: form("/authorize/two-step/setup"),

	/** Shows the recovery codes a setup issued, until the person says they saved them. */
	twoStepCodes: form("/authorize/two-step/recovery-codes"),

	/** Resets a lost authenticator app: mails a code, checks it, and resets or starts the wait. */
	twoStepReset: form("/authorize/two-step/reset"),

	/**
	 * Stops a waiting reset, reached from the link in its emails without signing in: GET shows
	 * the button, so a mail scanner following the link changes nothing, and POST stops it.
	 */
	twoStepResetCancel: form("/two-step/reset/cancel"),

	/**
	 * Brings an account's earlier address back, reached from the link in the warning sent to it
	 * and without signing in: GET shows the button, and POST undoes the change.
	 */
	emailUndo: form("/email/undo"),

	/**
	 * Gets someone back into an account with its backup address: POST mails a code to it, checks
	 * the code and starts the wait or finishes it, or starts over, by `intent`.
	 */
	recover: form("/recover"),

	/**
	 * Stops a recovery, reached from the link in its warnings without signing in: GET shows the
	 * button, and POST stops it.
	 */
	recoverStop: form("/recover/stop"),

	/**
	 * Asks a new person for an optional name and username, the last step before the relying
	 * party is answered: GET shows the form, POST saves what was filled in and continues.
	 */
	onboarding: form("/authorize/onboarding"),

	/**
	 * Asks someone who signs in to an account waiting to be deleted whether to keep it: GET shows
	 * when it goes, and POST keeps it and continues, or leaves it as it is, by `intent`.
	 */
	keepAccount: form("/authorize/keep-account"),

	/** Whether `?username=` is free, for the person typing it on onboarding or their profile. */
	usernameAvailability: get("/usernames/availability"),

	/**
	 * A person's picture, for this server's pages and every app that shows one. Apps store this
	 * address, so it stays where it is.
	 */
	userAvatar: get("/user/:username/avatar"),

	/** An app's logo, for this server's pages and any site that shows one. */
	clientLogo: get("/client/:clientId/logo"),

	password: {
		/** GET asks for an address; POST mails a reset link when one belongs to a subject. */
		forgot: form("/password/forgot"),
		/** GET renders the new-password form for a token; POST consumes it and sets the hash. */
		reset: form("/password/reset"),
	},

	auth: {
		provider: post("/auth/:provider"),
		providerCallback: get("/auth/:provider/callback"),
		callback: get("/auth/callback"),
	},

	oauth: {
		token: post("/oauth/token"),
		revoke: post("/oauth/revoke"),
		introspect: post("/oauth/introspect"),
	},

	oidc: {
		/** GET = RP-initiated logout; POST = the interactive logout button. */
		logout: form("/oidc/logout"),
	},

	wellKnown: {
		openidConfiguration: get("/.well-known/openid-configuration"),
		oauthAuthorizationServer: get("/.well-known/oauth-authorization-server"),
		jwks: get("/.well-known/jwks.json"),
		/** Where a password manager sends a person to change the password it holds. */
		changePassword: get("/.well-known/change-password"),
		/** Tells a password manager where passkeys are added and looked after. */
		passkeyEndpoints: get("/.well-known/passkey-endpoints"),
	},

	/**
	 * Where an app sends a person to look after their account: opens `page` and, with `client_id`
	 * and `return_to`, offers the way back to the app on every page of the area.
	 */
	portal: get("/portal"),

	account: {
		profile: get("/account/profile"),
		profileEdit: form("/account/profile/edit"),
		/** The picture its owner just uploaded, which only they see until it is checked. */
		picture: get("/account/picture"),
		/**
		 * Moves the account to another address: POST mails a code to it, checks the code, or
		 * starts over with a different address, by `intent`.
		 */
		email: form("/account/email"),
		/**
		 * The address that gets the subject back in: POST mails a code to one, checks the code,
		 * removes it or stops a recovery, by `intent`.
		 */
		backupEmail: form("/account/backup-email"),
		/** Says what a copy of the person's data has; POST answers with the file. */
		download: form("/account/download"),
		/** Says what deleting the account takes with it; POST starts the wait and signs out. */
		delete: form("/account/delete"),
		sessions: form("/account/sessions"),
		grants: form("/account/grants"),
		/** Changes the subject's password, or mails someone without one the link that creates it. */
		password: form("/account/password"),
		/**
		 * The subject's passkeys: `GET` lists them and issues an enrolment challenge, and
		 * `POST` enrols, renames or removes one, by `intent`.
		 */
		passkeys: form("/account/passkeys"),
		/**
		 * The other services' accounts the subject signs in with: `GET` lists them, and `POST`
		 * starts connecting one or disconnects one, by `intent`.
		 */
		connections: form("/account/connections"),
		/** Where a provider's answer about connecting an account lands, through the sign-in callback. */
		connectionFinish: get("/account/connections/finish"),
		/** Sends the subject to the payment platform's page for their cards, invoices and plans. */
		billing: get("/account/billing"),
		/**
		 * Administrators' requests to open an app as the subject: `GET` lists them, and `POST`
		 * allows, declines or ends one, by `intent`.
		 */
		support: form("/account/support"),
		/** Two-step sign-in: GET shows its state, and POST changes it by `intent`. */
		twoStep: form("/account/two-step"),
		/** Sets an authenticator app up, or replaces the current one once it was proved. */
		twoStepSetup: form("/account/two-step/setup"),
		/** Mails a fresh verification link to the signed-in subject's own address. */
		verifyEmailResend: post("/account/verify-email/resend"),
	},

	admin: {
		dashboard: get("/admin"),
		clients: form("/admin/clients"),
		clientNew: form("/admin/clients/new"),
		client: form("/admin/clients/:clientId"),
		clientEdit: form("/admin/clients/:clientId/edit"),
		/** What anybody did in the last 90 days, whole or about one person or app. */
		audit: get("/admin/audit"),
		/** Everything done in one visit, in order. */
		auditVisit: get("/admin/audit/visits/:visitId"),
		clientAudit: get("/admin/clients/:clientId/audit"),
		subjectAudit: get("/admin/subjects/:subjectId/audit"),
		subjects: get("/admin/subjects"),
		subject: form("/admin/subjects/:subjectId"),
		subjectEdit: form("/admin/subjects/:subjectId/edit"),
		/** Asks a person to let an administrator open one app as them, and lists those requests. */
		subjectSupport: form("/admin/subjects/:subjectId/support"),
		/** Sends the administrator to the app an allowed request is for, once they prove it is them. */
		supportVisit: get("/admin/support/:requestId"),
	},

	api: {
		subject: get("/api/subjects/:subjectId"),
	},
	/** Where browsers send the Content Security Policy violation reports the policy names. */
	cspReports: post("/reports/csp"),
});
