/**
 * Binds the OIDC engine to this server's storage: relational lookups for clients,
 * sessions, subjects, credentials and grants, and KV for single-use authorization
 * codes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { toUnixSeconds } from "@sdxc/dates";
import { currentLog } from "@sdxc/logger";
import { isFailure, unwrap } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { env } from "cloudflare:workers";
import * as s from "remix/data-schema";

import type { AuthModels } from "~/app/models";
import type { Delegation } from "~/app/services/tokens/delegation";
import type { SelectClient, SelectSession } from "~/database/schema";

import { logoutUrisOf } from "~/app/models/clients";
import { currentScope } from "~/app/services/app-scopes";
import { OIDC } from "~/app/services/oidc-provider";
import { pictureUrl } from "~/app/services/picture-url";
import { getSigningKey } from "~/app/services/signing-keys";
import { AUTHZ_CODE_TTL, ISSUER } from "~/config/oidc";

/**
 * Key prefix authorization codes are stored under. Frozen: a code issued by one
 * deployment has to stay redeemable by another reading the same namespace.
 */
const AUTHZ_CODE_KEY_PREFIX = "authz-code:";

/**
 * Shape of a stored authorization code. It is written and read by more than one
 * deployment against a shared namespace, so the property names and their nesting
 * are part of the storage contract and stay fixed.
 */
const AUTHZ_CODE_SCHEMA = s.object({
	clientId: s.string(),
	subjectId: s.string(),
	sessionId: s.string(),
	redirectUri: s.string(),
	pkce: s.nullable(
		s.object({ challenge: s.string(), method: s.enum_(["S256", "plain"] as const) }),
	),
	nonce: s.nullable(s.string()),
	scope: s.defaulted(s.array(s.string()), ["openid"]),
	authTime: s.optional(s.number()),
});

/**
 * Reshapes a client row into the engine's client: the columns the protocol reads to
 * name it and validate where a sign-out returns.
 */
function toEngineClient(client: SelectClient) {
	return {
		id: client.id,
		name: client.name,
		logoutUris: logoutUrisOf(client),
		secondFactorRequired: client.second_factor_required === "true",
		signInMaxAge: client.sign_in_max_age,
	};
}

/**
 * Reshapes a session row for the engine. The timestamps become `Date`s here, since
 * the columns hold epoch milliseconds and the engine compares instants.
 */
function toEngineSession(session: SelectSession, delegation: Delegation | null): OIDC.Session {
	return {
		id: session.id,
		clientId: session.client_id,
		subjectId: session.subject_id,
		expiresAt: new Date(session.expires_at),
		createdAt: new Date(session.created_at),
		scope: session.scope.split(" "),
		authentication: {
			authenticatedAt:
				session.authenticated_at === null ? null : new Date(session.authenticated_at),
			secondFactorAt: session.second_factor_at === null ? null : new Date(session.second_factor_at),
			methods: session.auth_methods.split(" ").filter((method) => method.length > 0),
		},
		delegation,
	};
}

/**
 * Reads a stored session for the engine. An administrator's visit exists only while its
 * request does, its visitor is still an administrator and the app offers something they were given; otherwise it answers `null`, as a
 * revoked session does.
 */
async function readSession(
	models: AuthModels,
	session: SelectSession | null,
): Promise<OIDC.Session | null> {
	if (!session) return null;
	if (session.support_request_id === null) return toEngineSession(session, null);

	let request = await models.supportRequests.findDetail(session.support_request_id);
	if (!request || request.ended_at !== null || request.admin?.role !== "admin") return null;

	let scope = await currentScope(models, request.client_id, request.scope);
	if (!scope) return null;

	return toEngineSession(session, {
		sessionId: session.id,
		actor: { id: request.admin.id, name: request.admin.display_name },
		scope,
		endsAt: toUnixSeconds(session.expires_at),
	});
}

/**
 * Reshapes a subject row into the identity claims the engine puts into tokens.
 *
 * @param subject - A subject row, with `email_verified_at` as epoch milliseconds or `null`.
 */
function toEngineSubject(subject: {
	id: string;
	avatar: string;
	avatar_uploaded_at: number | null;
	updated_at: number;
	username: string;
	display_name: string;
	email_address: string;
	email_verified_at: number | null;
	locale: string | null;
	timezone: string | null;
}): OIDC.Subject {
	return {
		id: subject.id,
		avatar: pictureUrl(subject),
		username: subject.username,
		displayName: subject.display_name,
		emailAddress: subject.email_address,
		emailVerifiedAt:
			subject.email_verified_at === null ? null : new Date(subject.email_verified_at),
		locale: subject.locale,
		timezone: subject.timezone,
	};
}

/**
 * Lists a subject's sessions joined to the logout configuration of the client each
 * belongs to, keeping only clients that registered the requested logout channel and
 * dropping the client that started the logout. A visit hears over the back channel alone,
 * since a front-channel frame would load in the person's browser, where the visitor is not.
 *
 * @param channel - Which logout URI a client must have registered to be included.
 * @param excludeClientId - The initiating client, which is notified by the response it already gets.
 */
async function findSessionsForLogout(
	models: AuthModels,
	subjectId: string,
	channel: "backchannel" | "frontchannel",
	excludeClientId?: string,
): Promise<OIDC.SessionWithClient[]> {
	let sessions = await models.sessions.findBySubjectId(subjectId);
	let result: OIDC.SessionWithClient[] = [];

	for (let session of sessions) {
		let client = session.client;
		if (!client) continue;

		let visit = session.support_request_id !== null;
		if (visit ? channel === "frontchannel" : client.id === excludeClientId) continue;

		let uri =
			channel === "backchannel" ? client.backchannel_logout_uri : client.frontchannel_logout_uri;
		if (!uri) continue;

		result.push({
			sessionId: session.id,
			clientId: client.id,
			backchannelLogoutUri: client.backchannel_logout_uri,
			backchannelLogoutSessionRequired: client.backchannel_logout_session_required,
			frontchannelLogoutUri: client.frontchannel_logout_uri,
			frontchannelLogoutSessionRequired: client.frontchannel_logout_session_required,
			visit,
		});
	}

	return result;
}

/**
 * Builds the storage the engine runs on, over the request's models and the KV namespace
 * bound to this worker. A write the database refuses throws, failing the engine call.
 *
 * @param models - The models every relational lookup and write goes through.
 */
export function createOidcRepository(models: AuthModels): OIDC.Repository {
	return {
		getSigningKey,

		/** Resolves a client id to the registration, or `null` when it is not registered. */
		async findClientById(clientId) {
			let client = await models.clients.find(clientId);
			return client ? toEngineClient(client) : null;
		},

		/** Lists every secret that authenticates a client. */
		async findClientSecrets(clientId) {
			let secrets = await models.clientSecrets.listByClient(clientId);
			return secrets.map((secret) => ({
				id: secret.id,
				secret: secret.secret,
				lastUsedAt: secret.last_used_at === null ? null : new Date(secret.last_used_at),
			}));
		},

		/** Records a secret's use, at most once per interval the model sets. */
		async recordClientSecretUse(secret) {
			await models.clientSecrets.recordUse(
				{ id: secret.id, last_used_at: secret.lastUsedAt?.getTime() ?? null },
				Date.now(),
			);
		},

		/**
		 * Resolves an exactly matching registered logout URI to its client, which is how
		 * a post-logout address is verified when nothing else identified a client.
		 */
		async findClientByLogoutUri(logoutUri) {
			let client = await models.clients.findByLogoutUri(logoutUri);
			return client ? toEngineClient(client) : null;
		},

		/**
		 * Deleting the entry before returning its data is what makes a code single-use
		 * (RFC 6749). A code that is missing, expired, or unreadable yields `null`, so
		 * the token endpoint answers `invalid_grant`.
		 */
		async findAuthorizationCodeData(code) {
			let stored = await env.KV.get(`${AUTHZ_CODE_KEY_PREFIX}${code}`);
			if (!stored) return null;

			await env.KV.delete(`${AUTHZ_CODE_KEY_PREFIX}${code}`);

			let parsed = await validate(JSON.parse(stored) as Record<string, unknown>, AUTHZ_CODE_SCHEMA);
			if (isFailure(parsed)) return null;

			return parsed.data;
		},

		/** Resolves a session by its public id, as an authorization code names it. */
		async findSessionById(sessionId) {
			return await readSession(models, await models.sessions.find(sessionId));
		},

		/** Resolves a presented refresh token to its session by the token's hash. */
		async findSessionByRefreshToken(refreshToken) {
			return await readSession(models, await models.sessions.findByRefreshToken(refreshToken));
		},

		/** Mints the session's refresh token, storing only its hash. */
		async issueRefreshToken(sessionId) {
			return await models.sessions.issueRefreshToken(sessionId);
		},

		/** Resolves a subject id to the identity claims tokens are built from. */
		async findSubjectById(subjectId) {
			let subject = await models.subjects.find(subjectId);
			return subject ? toEngineSubject(subject) : null;
		},

		/** Revokes one session, invalidating the refresh token issued on it. */
		async deleteSessionById(sessionId) {
			await models.sessions.delete(sessionId);
		},

		/** Revokes every session a subject holds, which is what a logout does here. */
		async deleteSessionBySubjectId(subjectId) {
			await models.sessions.deleteBySubjectId(subjectId);
		},

		/** Records that a session was just refreshed, so the device list shows real activity. */
		async touchSession(sessionId) {
			unwrap(await models.sessions.touch(sessionId));
		},

		/** Resolves an email address, in any letter case, to a subject, or `null` when nobody has it. */
		async findSubjectByEmail(email) {
			let subject = await models.subjects.findByEmailIgnoringCase(email);
			return subject ? toEngineSubject(subject) : null;
		},

		/** Reads a subject's password credential, or `null` when they sign in another way. */
		async findCredential(subjectId) {
			let credential = await models.credentials.findBySubjectId(subjectId);
			if (!credential) return null;

			return {
				subjectId: credential.subject_id,
				passwordHash: credential.password_hash,
				verifiedAt: credential.verified_at === null ? null : new Date(credential.verified_at),
			};
		},

		/** Rewrites the password hash of a credential that already exists. */
		async updateCredentialPasswordHash(subjectId, passwordHash) {
			await models.credentials.updatePasswordHash(subjectId, passwordHash);
		},

		/**
		 * Opens a session under a public id; its refresh token is minted only when a code
		 * redemption earns one.
		 */
		async createSession(subjectId, clientId, ip, ua, scope, authentication, supportRequestId) {
			let session = unwrap(
				await models.sessions.create({
					subject_id: subjectId,
					client_id: clientId,
					ip_address: ip,
					user_agent: ua,
					scope: scope.join(" "),
					authenticated_at: authentication?.authenticatedAt?.getTime() ?? null,
					second_factor_at: authentication?.secondFactorAt?.getTime() ?? null,
					expires_at: authentication?.expiresAt?.getTime(),
					auth_methods: authentication?.methods.join(" ") ?? "",
					support_request_id: supportRequestId ?? null,
				}),
			);
			return { id: session.id };
		},

		/** Records consent for a client, or returns the consent already on file. */
		async findOrCreateGrant(subjectId, clientId) {
			let grant = unwrap(await models.grants.findOrCreate(subjectId, clientId));
			return { id: grant.id, subjectId: grant.subject_id, clientId: grant.client_id };
		},

		/**
		 * Stores an authorization code for {@link AUTHZ_CODE_TTL}, after which KV drops
		 * it and redeeming it fails as an expired grant. The TTL is milliseconds and KV
		 * counts in seconds.
		 */
		async storeAuthorizationCode(code, data) {
			await env.KV.put(`${AUTHZ_CODE_KEY_PREFIX}${code}`, JSON.stringify(data), {
				expirationTtl: AUTHZ_CODE_TTL / 1000,
			});
		},

		/** Sessions whose clients registered a back-channel logout URI. */
		async findSessionsForBackchannelLogout(subjectId, excludeClientId) {
			return await findSessionsForLogout(models, subjectId, "backchannel", excludeClientId);
		},

		/** Sessions whose clients registered a front-channel logout URI. */
		async findSessionsForFrontchannelLogout(subjectId, excludeClientId) {
			return await findSessionsForLogout(models, subjectId, "frontchannel", excludeClientId);
		},
	};
}

/**
 * Builds the OIDC engine bound to the given models and to the log of the request or job it is
 * called in, so a failure the engine recovers from lands in that record. The issuer is fixed to {@link ISSUER}, the value relying parties pin.
 *
 * @param models - The models the engine's storage reads and writes through.
 */
export function createOidcProvider(models: AuthModels): OIDC {
	let log = currentLog();
	if (!log) throw new Error("The OIDC engine needs the log of a request or a job");
	return new OIDC(ISSUER, createOidcRepository(models), log);
}
