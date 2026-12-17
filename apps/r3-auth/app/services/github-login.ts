/**
 * GitHub sign-in: starts the redirect, completes the callback, and resolves the identity to
 * a subject, provisioning its connection and billing customer on first sign-in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";
import type { GitHubAuthProfile } from "remix/auth";

import { currentLog } from "@sdxc/logger";
import { failure, isFailure, success, unwrap } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { env } from "cloudflare:workers";
import { createGitHubAuthProvider, finishExternalAuth, startExternalAuth } from "remix/auth";
import * as s from "remix/data-schema";

import type { AppContext } from "~/app/initializers/router";
import type { AuthModels } from "~/app/models";
import type { Subject } from "~/app/models/subjects";

import emails from "~/app/emails";
import Customer from "~/app/services/customer";
import routes from "~/routes/web";

/** Value stored in `connections.provider` for a GitHub identity. */
const PROVIDER = "github";

/** GitHub's address list, the only place the per-address verification flag is published. */
const GITHUB_USER_EMAILS_ENDPOINT = "https://api.github.com/user/emails";

/**
 * The address list as this server reads it: the address and whether GitHub has
 * verified it, with every other field dropped. Wrapped in an object because the
 * validator takes a keyed input; the wrapper stays module-local.
 */
const GITHUB_EMAILS_SCHEMA = s.object({
	emails: s.array(s.object({ email: s.string(), verified: s.boolean() })),
});

/**
 * Reason reported when provisioning was rolled back — the same text regardless
 * of which write failed, since the relying party can only retry either way.
 */
const PROVISIONING_FAILED = "Could not complete the sign-up. Please try again.";

/**
 * A GitHub profile as this server reads it. `node_id` is not part of the
 * provider's declared profile type, but it is present in GitHub's response and
 * is the identifier already recorded for every connection, so it is kept here.
 */
type GitHubProfile = GitHubAuthProfile & { node_id?: unknown };

/**
 * A completed GitHub sign-in: the profile, and whether GitHub reports the
 * profile's own address as verified. Carried separately because the profile
 * itself has no such field, so the flag is never assumed from GitHub's behavior.
 */
export interface GitHubIdentity {
	/** The profile GitHub authenticated. */
	profile: GitHubProfile;
	/**
	 * Whether GitHub reports {@link GitHubIdentity.profile}'s own address as
	 * verified. `false` whenever that cannot be established, so an unproven
	 * address is never recorded as proven because a request failed.
	 */
	emailVerified: boolean;
}

/**
 * Why a GitHub sign-in could not be completed, in the shape an authorization error
 * response carries so the relying party is told something it can act on.
 */
export class ProviderLoginError extends Error {
	/** OAuth error code sent back to the relying party. */
	readonly code: string;
	/** Human-readable reason sent alongside {@link ProviderLoginError.code}. */
	readonly description: string;

	/**
	 * @param code - OAuth error code, such as `access_denied` or `server_error`.
	 * @param description - Reason safe to show a person; never carries provider internals.
	 */
	constructor(code: string, description: string) {
		super(description);
		this.name = "ProviderLoginError";
		this.code = code;
		this.description = description;
	}
}

/**
 * Builds the GitHub provider for the request's own origin. Created fresh per
 * request because the callback URL must match wherever the person actually
 * is — dev host, deployment hostname, or production — and GitHub compares it exactly.
 */
function createProvider(origin: string) {
	return createGitHubAuthProvider({
		clientId: env.GITHUB_CLIENT_ID,
		clientSecret: env.GITHUB_CLIENT_SECRET,
		redirectUri: new URL(routes.auth.providerCallback.href({ provider: PROVIDER }), origin),
	});
}

/**
 * Starts the GitHub flow: stores the OAuth transaction in this server's own
 * session and answers with the redirect to GitHub. The default scopes already
 * cover what this server needs, so none are requested explicitly.
 */
export async function startGitHubLogin(ctx: AppContext): Promise<Response> {
	return await startExternalAuth(createProvider(ctx.url.origin), ctx);
}

/**
 * Asks GitHub whether it has verified one address on the account that just
 * authorized this server; the profile carries no such flag. Fails closed on
 * any refused or unreadable response, logging only the status since the body can quote the address.
 *
 * @param accessToken - The provider token the callback exchanged; never logged.
 * @param email - The address to look up, as the profile reported it.
 */
async function isGitHubEmailVerified(accessToken: string, email: string | null): Promise<boolean> {
	if (!email) return false;

	let log = currentLog();

	try {
		let response = await fetch(GITHUB_USER_EMAILS_ENDPOINT, {
			headers: {
				Accept: "application/vnd.github+json",
				Authorization: `Bearer ${accessToken}`,
				"User-Agent": "auth.sergiodxa.com",
			},
		});

		if (!response.ok) {
			log?.note("auth.provider.emails_unreadable", { status: response.status });
			return false;
		}

		let parsed = await validate({ emails: await response.json() }, GITHUB_EMAILS_SCHEMA);
		if (isFailure(parsed)) {
			log?.note("auth.provider.emails_unreadable", { status: response.status });
			return false;
		}

		let wanted = email.toLowerCase();

		return parsed.data.emails.some(
			(entry) => entry.verified && entry.email.toLowerCase() === wanted,
		);
	} catch {
		log?.note("auth.provider.emails_request_failed");
		return false;
	}
}

/**
 * Completes the GitHub callback and returns the identity it authenticated,
 * together with GitHub's own verdict on the address. A provider `error` maps
 * to `access_denied`; anything else becomes a fixed `server_error`, so nothing leaks to the relying party.
 */
export async function finishGitHubLogin(
	ctx: AppContext,
): Promise<Result<GitHubIdentity, ProviderLoginError>> {
	let providerError = ctx.url.searchParams.get("error");

	if (providerError) {
		let description = ctx.url.searchParams.get("error_description") ?? providerError;
		return failure(new ProviderLoginError("access_denied", description));
	}

	try {
		let { result } = await finishExternalAuth(createProvider(ctx.url.origin), ctx);
		let profile = result.profile as GitHubProfile;

		return success({
			profile,
			emailVerified: await isGitHubEmailVerified(result.tokens.accessToken, profile.email ?? null),
		});
	} catch {
		return failure(new ProviderLoginError("server_error", "GitHub sign-in could not be completed"));
	}
}

/**
 * The identifier a GitHub identity is recorded under: `node_id`, matching
 * every existing connection in this database. Falls back to the numeric id
 * only when a response omits it, so an identity is never left unrecordable.
 */
function externalIdOf(profile: GitHubProfile): string {
	return typeof profile.node_id === "string" ? profile.node_id : String(profile.id);
}

/** The refusal for an address that has to be proved by an emailed code before GitHub can be used. */
function emailFirst(description: string) {
	return failure(new ProviderLoginError("access_denied", description));
}

/**
 * Whether a verified GitHub address may sign in to the subject holding the same one. An
 * unproved subject someone can already get into is left alone: whoever opened it never
 * showed that the address is theirs, and would keep their way in.
 */
async function canConnect(models: AuthModels, subject: Subject): Promise<boolean> {
	if (subject.email_verified_at !== null) return true;
	let [connections, passkeys] = await Promise.all([
		models.connections.findBySubjectId(subject.id),
		models.passkeys.listBySubject(subject.id),
	]);
	return connections.length === 0 && passkeys.length === 0;
}

/** Records the address as proved, on GitHub's word, when nothing had proved it before. */
async function trustAddress(models: AuthModels, subject: Subject): Promise<void> {
	if (subject.email_verified_at !== null) return;
	unwrap(await models.subjects.update(subject.id, { email_verified_at: Date.now() }));
	currentLog()?.note("auth.provider.address_verified");
}

/**
 * Connects a GitHub identity to the subject its verified address belongs to, and tells the
 * person by email, since the account has one more way in from now on.
 */
async function connectSubject(
	ctx: AppContext,
	subject: Subject,
	externalId: string,
): Promise<Result<{ id: string; unnamed: boolean }, ProviderLoginError>> {
	let created = await ctx.models.connections.create({
		provider: PROVIDER,
		external_id: externalId,
		subject_id: subject.id,
	});
	if (isFailure(created)) {
		ctx.log.warn("auth.provider.connection_create_failed", { subject_id: subject.id });
		return failure(new ProviderLoginError("server_error", PROVISIONING_FAILED));
	}

	await trustAddress(ctx.models, subject);

	let queued = await ctx.email.queue(emails.connectionAdded, {
		to: subject.email_address,
		props: { provider: "GitHub" },
	});
	if (isFailure(queued)) {
		ctx.log.warn("auth.provider.notice_not_queued", { error: queued.error.message });
	}

	ctx.log.set({ subject: { id: subject.id } });
	ctx.log.note("auth.provider.connected");
	return success({ id: subject.id, unnamed: false });
}

/**
 * Resolves a GitHub identity to the subject it signs in as: the one it is connected to, the
 * one its address belongs to, or a new one. Only an address GitHub verified can reach the
 * last two, so nobody gets into, or squats on, an account by typing its address at GitHub.
 *
 * @param identity - The profile GitHub authenticated and its verification verdict.
 * @returns The subject to sign in, and whether it was created under another username because its GitHub one was taken.
 */
export async function resolveGitHubSubject(
	ctx: AppContext,
	identity: GitHubIdentity,
): Promise<Result<{ id: string; unnamed: boolean }, ProviderLoginError>> {
	let { models, billing, log } = ctx;
	let { profile, emailVerified } = identity;
	let externalId = externalIdOf(profile);
	let email = profile.email;

	let connection =
		(await models.connections.findByIdentity(PROVIDER, externalId)) ??
		(await models.connections.findByIdentity(PROVIDER, String(profile.id)));

	if (connection) {
		log.set({ subject: { id: connection.subject_id } });
		log.note("auth.provider.connection_found");
		if (email && emailVerified) {
			let subject = await models.subjects.findByEmailIgnoringCase(email);
			if (subject?.id === connection.subject_id) await trustAddress(models, subject);
		}
		return success({ id: connection.subject_id, unnamed: false });
	}

	if (!email) {
		log.note("auth.provider.email_missing");
		return emailFirst("GitHub did not provide an email address");
	}

	if (!emailVerified) {
		log.note("auth.provider.email_unverified");
		return emailFirst(
			"GitHub has not verified this email address. Sign in with your email instead.",
		);
	}

	let existing = await models.subjects.findByEmailIgnoringCase(email);
	if (existing) {
		if (await canConnect(models, existing)) return await connectSubject(ctx, existing, externalId);
		log.note("auth.provider.email_unproved");
		return emailFirst(
			"An account already exists for this email address. Sign in with your email first.",
		);
	}

	let username = await models.subjects.freeUsername(profile.login);
	let subject = unwrap(
		await models.subjects.create({
			email_address: email,
			display_name: profile.name || profile.login,
			username,
			avatar: profile.avatar_url ?? "",
			email_verified_at: Date.now(),
		}),
	);

	try {
		unwrap(
			await models.connections.create({
				provider: PROVIDER,
				external_id: externalId,
				subject_id: subject.id,
			}),
		);
	} catch {
		await models.subjects.delete(subject.id);
		log.warn("auth.provider.connection_create_failed", { subject_id: subject.id });
		return failure(new ProviderLoginError("server_error", PROVISIONING_FAILED));
	}

	let customer = await Customer.findOrCreateByEmail(billing, subject);

	if (isFailure(customer)) {
		log.warn("auth.provider.customer_create_failed", {
			subject_id: subject.id,
			code: customer.error.code,
			provider_code: customer.error.providerCode,
		});
	}

	log.set({ subject: { id: subject.id } });
	log.note("auth.provider.subject_created");

	return success({ id: subject.id, unnamed: username !== profile.login });
}
