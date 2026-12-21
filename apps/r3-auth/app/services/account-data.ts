/**
 * Everything this server has about one person, as a file they can keep or give to another
 * service. Secrets stay out, since a copy of them would let its reader in: the file says that a
 * password or an authenticator exists, and since when.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";
import type { ZipError } from "@sdxc/zip";

import { isFailure, success } from "@sdxc/result";
import { Zip } from "@sdxc/zip";

import type { AuthModels } from "~/app/models";
import type { SelectClient, SelectSubject } from "~/database/schema";

import { auditDetails } from "~/app/models/audit-events";
import { readAvatar } from "~/app/models/avatars";
import { supportStatus } from "~/app/models/support-requests";
import { accountNumber } from "~/app/services/account-number";

/** Names of the files inside the archive. */
const DATA_FILE = "account.json";
const PICTURE_FILE = "picture.webp";

/** A stored moment as people and programs both read it, or `null` when it never happened. */
function moment(value: number | null): string | null {
	return value === null ? null : new Date(value).toISOString();
}

/** A list stored as words separated by spaces. */
function words(value: string): string[] {
	return value.split(" ").filter((word) => word.length > 0);
}

/** An app by the name its people know, and the id that tells two of them apart. */
function app(id: string, client: SelectClient | null) {
	return { id, name: client?.name ?? null };
}

/** The stored rows about a person, in words that need no knowledge of how they are stored. */
async function collect(models: AuthModels, subject: SelectSubject, now: number) {
	let { id } = subject;
	let [
		backupEmail,
		emailChanges,
		password,
		passkeys,
		authenticator,
		recoveryCodesLeft,
		connections,
		sessions,
		grants,
		tools,
		requests,
		events,
	] = await Promise.all([
		models.backupEmails.findBySubjectId(id),
		models.emailChanges.findBySubjectId(id),
		models.credentials.findBySubjectId(id),
		models.passkeys.listBySubject(id),
		models.authenticators.findBySubject(id),
		models.recoveryCodes.countBySubject(id),
		models.connections.findBySubjectId(id),
		models.sessions.findDevices(id),
		models.grants.findBySubjectId(id),
		models.agentConnections.findBySubjectId(id),
		models.supportRequests.findBySubjectId(id),
		models.auditEvents.findBySubjectId(id),
	]);
	let clients = new Map((await models.clients.query().all()).map((client) => [client.id, client]));

	return {
		exportedAt: moment(now),
		profile: {
			id,
			accountNumber: accountNumber(id),
			name: subject.display_name,
			username: subject.username,
			email: subject.email_address,
			emailVerifiedAt: moment(subject.email_verified_at),
			pictureUrl: subject.avatar || null,
			pictureUploadedAt: moment(subject.avatar_uploaded_at),
			language: subject.locale,
			timeZone: subject.timezone,
			role: subject.role,
			createdAt: moment(subject.created_at),
			updatedAt: moment(subject.updated_at),
		},
		backupEmail: backupEmail && {
			address: backupEmail.address,
			verifiedAt: moment(backupEmail.verified_at),
		},
		previousEmails: emailChanges.map((change) => ({
			address: change.previous_address,
			changedAt: moment(change.changed_at),
			keptUntil: moment(change.undo_until),
		})),
		signIn: {
			password: password && {
				createdAt: moment(password.created_at),
				changedAt: moment(password.updated_at),
			},
			passkeys: passkeys.map((passkey) => ({
				name: passkey.name,
				createdAt: moment(passkey.created_at),
				lastUsedAt: moment(passkey.last_used_at),
			})),
			twoStep: authenticator && {
				turnedOnAt: moment(authenticator.created_at),
				lastUsedAt: moment(authenticator.last_used_at),
				recoveryCodesLeft,
			},
			connectedAccounts: connections.map((connection) => ({
				provider: connection.provider,
				id: connection.external_id,
				name: connection.account_name,
				connectedAt: moment(connection.created_at),
				lastUsedAt: moment(connection.last_used_at),
			})),
		},
		sessions: sessions.map((session) => ({
			app: app(session.client_id, session.client),
			ipAddress: session.ip_address,
			browser: session.user_agent,
			signedInAt: moment(session.created_at),
			lastUsedAt: moment(session.updated_at),
			expiresAt: moment(session.expires_at),
			methods: words(session.auth_methods),
		})),
		apps: grants.map((grant) => ({
			...app(grant.client_id, grant.client),
			allowedAt: moment(grant.created_at),
		})),
		aiTools: tools.map((tool) => ({
			name: tool.agent_name,
			app: app(tool.client_id, tool.client),
			permissions: words(tool.scope),
			connectedAt: moment(tool.created_at),
			lastUsedAt: moment(tool.renewed_at),
			expiresAt: moment(tool.expires_at),
		})),
		supportRequests: requests.map((request) => ({
			app: app(request.client_id, request.client),
			askedBy: request.admin?.display_name ?? null,
			reason: request.reason,
			permissions: words(request.scope),
			status: supportStatus(request, now),
			askedAt: moment(request.created_at),
			allowedAt: moment(request.allowed_at),
			declinedAt: moment(request.declined_at),
			endedAt: moment(request.ended_at),
			lastOpenedAt: moment(request.last_opened_at),
		})),
		activity: events.map((event) => {
			let own = event.actor_id === id;
			return {
				at: moment(event.created_at),
				action: event.action,
				outcome: event.outcome,
				by: own ? "you" : event.actor_type,
				toYourAccount: event.subject_id === id,
				app: event.client_id && app(event.client_id, clients.get(event.client_id) ?? null),
				details: auditDetails(event),
				ipAddress: own ? event.ip_address : null,
				browser: own ? event.user_agent : null,
			};
		}),
	};
}

/** What `account.json` holds. */
export type AccountData = Awaited<ReturnType<typeof collect>>;

/**
 * Packs what this server has about a person into a ZIP file: `account.json`, and their picture
 * when this server hosts one.
 */
export async function packAccountData(
	models: AuthModels,
	subject: SelectSubject,
	now: number,
): Promise<Result<ReadableStream<Uint8Array>, ZipError>> {
	let [data, picture] = await Promise.all([
		collect(models, subject, now),
		subject.avatar_uploaded_at === null ? null : readAvatar(subject.id, null),
	]);

	let modified = new Date(now);
	let zip = new Zip();
	let added = zip.add(DATA_FILE, `${JSON.stringify(data, null, "\t")}\n`, { modified });
	if (isFailure(added)) return added;
	if (picture?.body) {
		added = zip.add(PICTURE_FILE, picture.body, { modified });
		if (isFailure(added)) return added;
	}
	return success(zip.stream());
}
