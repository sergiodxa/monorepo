/**
 * GitHub sign-in: starts the redirect, completes the callback, and resolves the identity to a
 * subject, connecting it to an account or creating one once the address is proved.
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

import type { ProviderIdentity } from "~/app/http/middleware/session";
import type { AppContext } from "~/app/initializers/router";
import type { AuthModels } from "~/app/models";
import type { Connection } from "~/app/models/connections";
import type { Subject } from "~/app/models/subjects";
import type { ProviderId } from "~/config/providers";
import type { SelectSubject } from "~/database/schema";

import emails from "~/app/emails";
import { setLinking } from "~/app/http/middleware/session";
import { queueAvatarImport } from "~/app/services/avatar-import";
import Customer from "~/app/services/customer";
import { neutralUsername } from "~/app/services/email-code-sign-in";
import { guessPreferences } from "~/app/services/regional-preferences";
import { findReservation, ReservedAddressError } from "~/app/services/reserved-address";
import { toUsername } from "~/app/services/username";
import { providerName } from "~/config/providers";
import routes from "~/routes/web";

/** Value stored in `connections.provider` for a GitHub identity. */
const PROVIDER: ProviderId = "github";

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
 * Starts the GitHub flow to connect an account to the signed-in subject. GitHub shows its
 * account picker, so a person with two accounts there can connect either.
 */
export async function startGitHubLink(ctx: AppContext, subjectId: string): Promise<Response> {
	let response = await startExternalAuth(createProvider(ctx.url.origin), ctx);
	let location = new URL(response.headers.get("Location") ?? "");
	location.searchParams.set("prompt", "select_account");

	let state = location.searchParams.get("state");
	if (state) setLinking({ subjectId, state, issuedAt: Date.now() });

	let headers = new Headers(response.headers);
	headers.set("Location", location.toString());
	return new Response(null, { status: response.status, headers });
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

/** A GitHub profile as the rest of this server reads a provider's account. */
function toProviderIdentity(profile: GitHubProfile): ProviderIdentity {
	return {
		provider: PROVIDER,
		externalId: externalIdOf(profile),
		accountName: profile.login,
		displayName: profile.name || profile.login,
		avatar: profile.avatar_url ?? "",
	};
}

/**
 * The identifier a GitHub identity is recorded under: `node_id`, matching
 * every existing connection in this database. Falls back to the numeric id
 * only when a response omits it, so an identity is never left unrecordable.
 */
function externalIdOf(profile: GitHubProfile): string {
	return typeof profile.node_id === "string" ? profile.node_id : String(profile.id);
}

/** Who a GitHub sign-in signs in, or the address to prove first. */
export type GitHubOutcome =
	| { kind: "subject"; id: string; unnamed: boolean }
	| { kind: "confirm"; identity: ProviderIdentity; address: string };

/** A subject an identity signs in as, and whether its username was made up here. */
interface ResolvedSubject {
	id: string;
	unnamed: boolean;
}

/**
 * Whether a subject's address still has to be proved here before a provider's word connects
 * anything to it: nobody proved it, and someone can already get in, so whoever opened the
 * account may be someone else.
 */
async function needsProof(models: AuthModels, subject: Subject): Promise<boolean> {
	if (subject.email_verified_at !== null) return false;
	let [connections, passkeys] = await Promise.all([
		models.connections.findBySubjectId(subject.id),
		models.passkeys.listBySubject(subject.id),
	]);
	return connections.length > 0 || passkeys.length > 0;
}

/** Records the address as proved when nothing had proved it before. */
async function trustAddress(models: AuthModels, subject: Subject): Promise<void> {
	if (subject.email_verified_at !== null) return;
	unwrap(await models.subjects.update(subject.id, { email_verified_at: Date.now() }));
	currentLog()?.note("auth.provider.address_verified");
}

/** The connection a GitHub profile already has, under its node id or the older numeric one. */
async function findConnection(models: AuthModels, profile: GitHubProfile) {
	return (
		(await models.connections.findByIdentity(PROVIDER, externalIdOf(profile))) ??
		(await models.connections.findByIdentity(PROVIDER, String(profile.id)))
	);
}

/** Tells a subject by email that a provider's account can sign in to theirs from now on. */
async function notifyConnected(ctx: AppContext, subject: SelectSubject, provider: string) {
	let queued = await ctx.email.queue(emails.connectionAdded, {
		to: subject.email_address,
		props: { provider: providerName(provider) },
	});
	if (isFailure(queued)) {
		ctx.log.warn("auth.provider.notice_not_queued", { error: queued.error.message });
	}
}

/**
 * Stores the connection between a provider's account and a subject, used as of now. A refused
 * write is a failure whatever the database threw, so the caller can undo what came before.
 */
async function storeConnection(
	models: AuthModels,
	subjectId: string,
	identity: ProviderIdentity,
): Promise<Result<Connection, Error>> {
	try {
		return await models.connections.create({
			provider: identity.provider,
			external_id: identity.externalId,
			subject_id: subjectId,
			account_name: identity.accountName,
			last_used_at: Date.now(),
		});
	} catch (error) {
		return failure(error instanceof Error ? error : new Error("The connection was not written"));
	}
}

/**
 * Signs an identity in to the existing subject whose address it proved. It also connects the
 * two, unless the subject uses an authenticator: a new way in then takes the second step, so
 * the person connects it from their account.
 */
async function connectSubject(
	ctx: AppContext,
	subject: Subject,
	identity: ProviderIdentity,
): Promise<Result<ResolvedSubject, ProviderLoginError | ReservedAddressError>> {
	ctx.log.set({ subject: { id: subject.id } });

	if (await ctx.models.authenticators.findBySubject(subject.id)) {
		await trustAddress(ctx.models, subject);
		ctx.log.note("auth.provider.not_connected", { reason: "two_step" });
		return success({ id: subject.id, unnamed: false });
	}

	let created = await storeConnection(ctx.models, subject.id, identity);
	if (isFailure(created)) {
		ctx.log.warn("auth.provider.connection_create_failed", { subject_id: subject.id });
		return failure(new ProviderLoginError("server_error", PROVISIONING_FAILED));
	}

	await trustAddress(ctx.models, subject);
	await notifyConnected(ctx, subject, identity.provider);
	ctx.log.note("auth.provider.connected");
	ctx.audit.person("provider.connected", subject.id, {
		details: { provider: identity.provider },
	});
	return success({ id: subject.id, unnamed: false });
}

/**
 * Creates the subject an identity signs in as, with its proved address, its connection and its
 * billing customer, and asks for its picture to be copied here. A connection that cannot be written takes the subject back with it, which
 * leaves the address free for another try.
 */
async function createSubject(
	ctx: AppContext,
	identity: ProviderIdentity,
	address: string,
): Promise<Result<ResolvedSubject, ProviderLoginError | ReservedAddressError>> {
	let { models, billing, log } = ctx;

	let reservation = await findReservation(models, address, Date.now());
	if (reservation) {
		log.note("auth.provider.address_reserved", { as: reservation.as });
		return failure(new ReservedAddressError(reservation.as));
	}

	let wanted = toUsername(identity.accountName);
	let username = await models.subjects.freeUsername(wanted || neutralUsername());
	let subject = unwrap(
		await models.subjects.create({
			email_address: address,
			display_name: identity.displayName,
			username,
			avatar: identity.avatar,
			email_verified_at: Date.now(),
			...guessPreferences(ctx.request),
		}),
	);

	if (isFailure(await storeConnection(models, subject.id, identity))) {
		await models.subjects.delete(subject.id);
		log.warn("auth.provider.connection_create_failed", { subject_id: subject.id });
		return failure(new ProviderLoginError("server_error", PROVISIONING_FAILED));
	}

	await queueAvatarImport(ctx, subject.id);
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
	ctx.audit.person("account.created", subject.id, {
		details: { method: "fed", provider: identity.provider },
	});

	return success({ id: subject.id, unnamed: username !== wanted });
}

/**
 * Resolves a GitHub identity to the subject it signs in as: the one it is connected to, the
 * one its address belongs to, or a new one. An address GitHub did not verify, or one whose
 * account nobody proved, has to be proved by an emailed code first.
 *
 * @param identity - The profile GitHub authenticated and its verification verdict.
 */
export async function resolveGitHubSubject(
	ctx: AppContext,
	identity: GitHubIdentity,
): Promise<Result<GitHubOutcome, ProviderLoginError | ReservedAddressError>> {
	let { models, log } = ctx;
	let { profile, emailVerified } = identity;
	let email = profile.email;
	let account = toProviderIdentity(profile);

	let connection = await findConnection(models, profile);
	if (connection) {
		log.set({ subject: { id: connection.subject_id } });
		log.note("auth.provider.connection_found");
		await models.connections.recordUse(connection.id, account.accountName, Date.now());
		if (email && emailVerified) {
			let subject = await models.subjects.findByEmailIgnoringCase(email);
			if (subject?.id === connection.subject_id) await trustAddress(models, subject);
		}
		return success({ kind: "subject", id: connection.subject_id, unnamed: false });
	}

	if (!email) {
		log.note("auth.provider.email_missing");
		return failure(
			new ProviderLoginError("access_denied", "GitHub did not provide an email address"),
		);
	}

	let existing = await models.subjects.findByEmailIgnoringCase(email);
	if (!emailVerified || (existing && (await needsProof(models, existing)))) {
		log.note("auth.provider.email_unproved", { verified: emailVerified });
		return success({ kind: "confirm", identity: account, address: email });
	}

	let resolved = existing
		? await connectSubject(ctx, existing, account)
		: await createSubject(ctx, account, email);
	if (isFailure(resolved)) return resolved;
	return success({ kind: "subject", ...resolved.data });
}

/**
 * Finishes a provider sign-in whose address was just proved by an emailed code, as
 * {@link resolveGitHubSubject} would have for an address GitHub verified.
 */
export async function resolveConfirmedIdentity(
	ctx: AppContext,
	{ address, ...identity }: ProviderIdentity & { address: string },
): Promise<Result<ResolvedSubject, ProviderLoginError | ReservedAddressError>> {
	let { models } = ctx;
	let connection = await models.connections.findByIdentity(identity.provider, identity.externalId);
	if (connection) return success({ id: connection.subject_id, unnamed: false });

	let existing = await models.subjects.findByEmailIgnoringCase(address);
	return existing
		? await connectSubject(ctx, existing, identity)
		: await createSubject(ctx, identity, address);
}

/** How connecting an account from the account area ended, as the page reports it. */
export type LinkOutcome = "connected" | "already" | "taken" | "failed";

/**
 * Connects the GitHub account that just authorized this server to the signed-in subject,
 * whatever its address is: the person proved both here. One already connected to someone else
 * stays theirs.
 */
export async function linkGitHub(ctx: AppContext): Promise<LinkOutcome> {
	let subject = ctx.subject;
	let identity = await finishGitHubLogin(ctx);
	if (isFailure(identity)) {
		ctx.log.note("auth.provider.link_failed", { code: identity.error.code });
		return "failed";
	}

	let { profile } = identity.data;
	let connection = await findConnection(ctx.models, profile);
	if (connection) {
		let own = connection.subject_id === subject.id;
		ctx.log.note("auth.provider.link_exists", { own });
		return own ? "already" : "taken";
	}

	let account = toProviderIdentity(profile);
	let created = await storeConnection(ctx.models, subject.id, account);
	if (isFailure(created)) {
		ctx.log.warn("auth.provider.connection_create_failed", { subject_id: subject.id });
		return "failed";
	}

	await notifyConnected(ctx, subject, account.provider);
	ctx.log.note("auth.provider.linked");
	ctx.audit.person("provider.connected", subject.id, { details: { provider: account.provider } });
	return "connected";
}
