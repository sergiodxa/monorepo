/**
 * Database schema for the authorization server, declared with remix/data-table:
 * subjects and their password/social credentials, refresh-token sessions, registered
 * OAuth clients, and consent grants.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AnyTable, ColumnBuilder, TableRow } from "remix/data-table";

import { belongsTo, column as c, table } from "remix/data-table";

/** Payload accepted when creating or updating a row, with DB-defaulted columns optional. */
type InsertRow<sourceTable extends AnyTable> = Partial<TableRow<sourceTable>>;

/** People who can sign in. `role` gates the admin area; `username` and `email_address` are unique. */
export const subjects = table({
	name: "subjects",
	timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
	columns: {
		id: c.text().primaryKey(),
		created_at: c.integer(),
		updated_at: c.integer(),
		email_verified_at: c.integer().nullable(),
		display_name: c.text(),
		/** The address of a picture hosted elsewhere, blank for none. */
		avatar: c.text(),
		/** When the picture this server hosts was stored, or `null` when it hosts none. */
		avatar_uploaded_at: c.integer().nullable(),
		/** When a picture only its owner sees was uploaded, until its check ends, or `null`. */
		avatar_waiting_at: c.integer().nullable(),
		/** When the last picture was refused by its check, until its owner has dealt with it. */
		avatar_refused_at: c.integer().nullable(),
		role: c.enum(["user", "admin"]).default("user"),
		username: c.text(),
		email_address: c.text(),
		/** The language the person prefers, as a BCP 47 tag, or `null` while nobody chose one. */
		locale: c.text().nullable(),
		/** The IANA time zone the person keeps, wherever they are, or `null` for none. */
		timezone: c.text().nullable(),
		/** When sessions were last revoked: a sign-in left unfinished since before then is over. */
		sign_ins_ended_at: c.integer().nullable(),
		/** When an account its person asked to delete can be erased, or `null` while nobody asked. */
		deletes_at: c.integer().nullable(),
	},
});

export type SelectSubject = TableRow<typeof subjects>;
export type InsertSubject = InsertRow<typeof subjects>;

/**
 * A subject's password credential. `password_hash` holds a scrypt hash, and
 * `subject_id` is unique: a subject has at most one password.
 */
export const credentials = table({
	name: "credentials",
	timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
	columns: {
		id: c.text().primaryKey(),
		created_at: c.integer(),
		updated_at: c.integer(),
		verified_at: c.integer().nullable(),
		subject_id: c.text(),
		password_hash: c.text(),
	},
});

export type SelectCredential = TableRow<typeof credentials>;
export type InsertCredential = InsertRow<typeof credentials>;

/**
 * A social identity linked to a subject. The (`provider`, `external_id`) pair is
 * unique, which is what makes a returning provider login resolve to one subject.
 */
export const connections = table({
	name: "connections",
	timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
	columns: {
		id: c.text().primaryKey(),
		created_at: c.integer(),
		updated_at: c.integer(),
		subject_id: c.text(),
		external_id: c.text(),
		provider: c.text(),
		/** The account's name at the provider when it was last used, which tells two of them apart. */
		account_name: c.text().nullable(),
		last_used_at: c.integer().nullable(),
	},
});

export type SelectConnection = TableRow<typeof connections>;
export type InsertConnection = InsertRow<typeof connections>;

/**
 * A subject's live session with one client. `id` is public — relying parties see it as `sid`
 * — and the refresh token is stored only as `refresh_token_hash`, null until a code
 * redemption earns one. `authenticated_at`, `second_factor_at` and `auth_methods` record how
 * its person proved who they are; a session older than those columns reads as unproved.
 */
export const sessions = table({
	name: "sessions",
	timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
	columns: {
		id: c.text().primaryKey(),
		created_at: c.integer(),
		updated_at: c.integer(),
		expires_at: c.integer(),
		subject_id: c.text(),
		client_id: c.text(),
		user_agent: c.text().nullable(),
		ip_address: c.text().nullable(),
		scope: c.text().default("openid"),
		refresh_token_hash: c.text().nullable(),
		authenticated_at: c.integer().nullable(),
		second_factor_at: c.integer().nullable(),
		auth_methods: c.text().default(""),
		/** The request a visit by an administrator runs on; `null` for the person's own session. */
		support_request_id: c.text().nullable(),
	},
});

export type SelectSession = TableRow<typeof sessions>;
export type InsertSession = InsertRow<typeof sessions>;

/**
 * A registered relying party. `secret` is the one it was registered with; what authenticates
 * it are its rows in `client_secrets`.
 * `redirect_uri` and `logout_uri` are its main addresses; the `additional_*` lists hold the
 * others the same app runs at, each matched as exactly as the main one.
 */
export const clients = table({
	name: "clients",
	timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
	columns: {
		id: c.text().primaryKey(),
		created_at: c.integer(),
		updated_at: c.integer(),
		name: c.text(),
		description: c.text().nullable(),
		/** Where a logo hosted elsewhere is; `logo_uploaded_at` is set while this server hosts it. */
		logo_url: c.text().nullable(),
		logo_uploaded_at: c.integer().nullable(),
		/** Where people open the app, linked from their list of apps, or `null` when it has no page. */
		website_url: c.text().nullable(),
		secret: c.text(),
		redirect_uri: c.text(),
		logout_uri: c.text(),
		additional_redirect_uris: c.json() as ColumnBuilder<string[]>,
		additional_logout_uris: c.json() as ColumnBuilder<string[]>,
		/** Where the app is told that a person's account was deleted, or `null` for the default address. */
		security_events_uri: c.text().nullable(),
		backchannel_logout_uri: c.text().nullable(),
		backchannel_logout_session_required: c.enum(["true", "false"]).default("false"),
		frontchannel_logout_uri: c.text().nullable(),
		frontchannel_logout_session_required: c.enum(["true", "false"]).default("false"),
		second_factor_required: c.enum(["true", "false"]).default("false"),
		/** Seconds after which its people prove who they are again, or `null` for no limit. */
		sign_in_max_age: c.integer().nullable(),
		/** Where an administrator's visit to this app starts, or `null` when it takes none. */
		support_uri: c.text().nullable(),
		/** Where this app answers AI tools, without a trailing slash, or `null` when it takes none. */
		resource_uri: c.text().nullable(),
	},
});

export type SelectClient = TableRow<typeof clients>;
export type InsertClient = InsertRow<typeof clients>;

/**
 * A secret a client authenticates with, several per client. `secret` is plaintext, since it is
 * compared with what the client presents, and `last_used_at` is null until it authenticates.
 */
export const clientSecrets = table({
	name: "client_secrets",
	timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
	columns: {
		id: c.text().primaryKey(),
		created_at: c.integer(),
		updated_at: c.integer(),
		client_id: c.text(),
		name: c.text(),
		secret: c.text(),
		last_used_at: c.integer().nullable(),
	},
});

export type SelectClientSecret = TableRow<typeof clientSecrets>;

/**
 * A permission an app offers whoever acts for a person in it, such as an AI tool. `name` is what the app reads in the token, `label` and
 * `description` what the person reads, and one that `makes_changes` is given only when ticked.
 */
export const clientScopes = table({
	name: "client_scopes",
	timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
	columns: {
		id: c.text().primaryKey(),
		created_at: c.integer(),
		updated_at: c.integer(),
		client_id: c.text(),
		name: c.text(),
		label: c.text(),
		description: c.text().nullable(),
		makes_changes: c.enum(["true", "false"]),
	},
});

export type SelectClientScope = TableRow<typeof clientScopes>;

/**
 * A subject's standing consent for one client. Unique on (`subject_id`, `client_id`),
 * so consent is recorded once and re-authorization is silent afterwards.
 */
export const grants = table({
	name: "grants",
	timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
	columns: {
		id: c.text().primaryKey(),
		created_at: c.integer(),
		updated_at: c.integer(),
		subject_id: c.text(),
		client_id: c.text(),
	},
});

export type SelectGrant = TableRow<typeof grants>;
export type InsertGrant = InsertRow<typeof grants>;

/** The client a session belongs to, so a device list can name the app it signed into. */
export const sessionClient = belongsTo(sessions, clients, { foreignKey: "client_id" });

/** The client a grant was given to, so a consent list can name and picture the app. */
export const grantClient = belongsTo(grants, clients, { foreignKey: "client_id" });

/**
 * The email one-time code outstanding for one address, plus that address's send budget. One
 * row per address, unique on `email_address` (stored lowercased): a new request replaces the
 * code in place, so an older code stops working the moment a newer one is sent. `code_hash`
 * is null once the code is spent, burnt or never issued; the budget columns outlive it.
 */
export const emailCodes = table({
	name: "email_codes",
	timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
	columns: {
		id: c.text().primaryKey(),
		created_at: c.integer(),
		updated_at: c.integer(),
		email_address: c.text(),
		code_hash: c.text().nullable(),
		/** Digest of the nonce of the one browser the code can be typed in. */
		nonce_hash: c.text(),
		attempts: c.integer(),
		expires_at: c.integer(),
		burst_started_at: c.integer(),
		burst_count: c.integer(),
		day_started_at: c.integer(),
		day_count: c.integer(),
	},
});

export type SelectEmailCode = TableRow<typeof emailCodes>;

/**
 * A passkey enrolled by a signed-in subject. `credential_id` is the base64url id assertions
 * arrive keyed by, unique across every subject. `suspended_at` is set when an assertion's
 * counter fails to advance, a sign the key was cloned; a suspended passkey signs nobody in.
 */
export const passkeys = table({
	name: "passkeys",
	timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
	columns: {
		id: c.text().primaryKey(),
		created_at: c.integer(),
		updated_at: c.integer(),
		subject_id: c.text(),
		credential_id: c.text(),
		public_key: c.text(),
		algorithm: c.integer(),
		counter: c.integer(),
		transports: c.text(),
		aaguid: c.text(),
		backed_up: c.integer(),
		name: c.text(),
		last_used_at: c.integer().nullable(),
		suspended_at: c.integer().nullable(),
	},
});

export type SelectPasskey = TableRow<typeof passkeys>;

/**
 * The authenticator app a subject confirmed, at most one each. `sealed_secret` is encrypted,
 * `last_used_step` is the newest 30-second step a code was accepted for, so each code works
 * once, and wrong codes count up to `locked_until`, across every browser.
 */
export const authenticators = table({
	name: "authenticators",
	timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
	columns: {
		id: c.text().primaryKey(),
		created_at: c.integer(),
		updated_at: c.integer(),
		subject_id: c.text(),
		sealed_secret: c.text(),
		last_used_step: c.integer(),
		last_used_at: c.integer(),
		failed_attempts: c.integer().default(0),
		locked_until: c.integer().nullable(),
	},
});

export type SelectAuthenticator = TableRow<typeof authenticators>;

/**
 * The recovery codes a subject has left. A row holds a keyed digest of its code, and using the
 * code deletes the row, so the rows that exist are exactly the codes that still work.
 */
export const recoveryCodes = table({
	name: "recovery_codes",
	timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
	columns: {
		id: c.text().primaryKey(),
		created_at: c.integer(),
		updated_at: c.integer(),
		subject_id: c.text(),
		code_hash: c.text(),
	},
});

export type SelectRecoveryCode = TableRow<typeof recoveryCodes>;

/**
 * A two-step reset a subject asked for and is waiting on, at most one each. It can be finished
 * from `opens_at` until `closes_at`, so a forgotten request stops being a way in.
 */
export const twoStepResets = table({
	name: "two_step_resets",
	timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
	columns: {
		id: c.text().primaryKey(),
		created_at: c.integer(),
		updated_at: c.integer(),
		subject_id: c.text(),
		opens_at: c.integer(),
		closes_at: c.integer(),
	},
});

export type SelectTwoStepReset = TableRow<typeof twoStepResets>;

/**
 * An address an account moved away from, which can come back until `undo_until`. Nobody else
 * gets an account with it before then. `proved_at` is when whoever changed it had signed in.
 */
export const emailChanges = table({
	name: "email_changes",
	timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
	columns: {
		id: c.text().primaryKey(),
		created_at: c.integer(),
		updated_at: c.integer(),
		subject_id: c.text(),
		previous_address: c.text(),
		proved_at: c.integer(),
		changed_at: c.integer(),
		undo_until: c.integer(),
	},
});

export type SelectEmailChange = TableRow<typeof emailChanges>;

/**
 * The address an account can be recovered with, one per account and unique on `address`. The
 * two dates are set while a recovery is under way: it can be finished between them.
 */
export const backupEmails = table({
	name: "backup_emails",
	timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
	columns: {
		id: c.text().primaryKey(),
		created_at: c.integer(),
		updated_at: c.integer(),
		subject_id: c.text(),
		address: c.text(),
		verified_at: c.integer(),
		opens_at: c.integer().nullable(),
		closes_at: c.integer().nullable(),
	},
});

export type SelectBackupEmail = TableRow<typeof backupEmails>;

/**
 * A notice that an account was deleted, kept until its app confirms it, unique on (`client_id`,
 * `subject_id`). `subject_id` names an account that is gone, so it references nothing.
 */
export const securityEvents = table({
	name: "security_events",
	timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
	columns: {
		id: c.text().primaryKey(),
		created_at: c.integer(),
		updated_at: c.integer(),
		client_id: c.text(),
		subject_id: c.text(),
		attempts: c.integer().default(0),
	},
});

export type SelectSecurityEvent = TableRow<typeof securityEvents>;

/**
 * How many sign-ins one way in accepted and refused on one UTC day, unique on (`day`, `method`).
 * Only totals are kept, so the rows say nothing about any person.
 */
export const signInDays = table({
	name: "sign_in_days",
	timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
	columns: {
		id: c.text().primaryKey(),
		created_at: c.integer(),
		updated_at: c.integer(),
		/** As `YYYY-MM-DD`. */
		day: c.text(),
		method: c.enum(["email", "pwd", "pop", "fed", "otp"]),
		accepted: c.integer().default(0),
		refused: c.integer().default(0),
	},
});

export type SelectSignInDay = TableRow<typeof signInDays>;

/** The subject a reset belongs to, so the daily reminder knows where to write. */
export const resetSubject = belongsTo(twoStepResets, subjects, { foreignKey: "subject_id" });

/** The account a backup address belongs to, so the daily reminder knows where to write. */
export const backupSubject = belongsTo(backupEmails, subjects, { foreignKey: "subject_id" });

/**
 * An administrator's request to open one app as one person. It waits until `answer_by`, opens
 * until `open_by` once allowed, and stays afterwards as the record of who asked and why.
 */
export const supportRequests = table({
	name: "support_requests",
	timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
	columns: {
		id: c.text().primaryKey(),
		created_at: c.integer(),
		updated_at: c.integer(),
		/** Whose account it is about. */
		subject_id: c.text(),
		/** The administrator who asked, the only one who can open it. */
		admin_id: c.text(),
		client_id: c.text(),
		reason: c.text(),
		/** The permissions asked for, separated by spaces. */
		scope: c.text(),
		answer_by: c.integer(),
		allowed_at: c.integer().nullable(),
		open_by: c.integer().nullable(),
		declined_at: c.integer().nullable(),
		ended_at: c.integer().nullable(),
		last_opened_at: c.integer().nullable(),
	},
});

export type SelectSupportRequest = TableRow<typeof supportRequests>;

/** The app a support request is for. */
export const supportClient = belongsTo(supportRequests, clients, { foreignKey: "client_id" });

/** The administrator who made a support request. */
export const supportAdmin = belongsTo(supportRequests, subjects, { foreignKey: "admin_id" });

/** The person a support request is about. */
export const supportSubject = belongsTo(supportRequests, subjects, { foreignKey: "subject_id" });

/**
 * An AI tool a person connected to one app. `agent_id` is the address of the tool's own document
 * and `agent_name` what it called itself when it was connected. The current refresh token and the
 * one before it are kept as hashes, so one used twice is recognised.
 */
export const agentConnections = table({
	name: "agent_connections",
	timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
	columns: {
		id: c.text().primaryKey(),
		created_at: c.integer(),
		updated_at: c.integer(),
		subject_id: c.text(),
		client_id: c.text(),
		agent_id: c.text(),
		agent_name: c.text(),
		/** The permissions the person gave, separated by spaces. */
		scope: c.text(),
		refresh_token_hash: c.text().nullable(),
		previous_token_hash: c.text().nullable(),
		renewed_at: c.integer(),
		expires_at: c.integer(),
	},
});

export type SelectAgentConnection = TableRow<typeof agentConnections>;

/** The app a tool was connected to. */
export const agentClient = belongsTo(agentConnections, clients, { foreignKey: "client_id" });

/**
 * One thing somebody did, kept for 90 days. Rows are only ever added, and name people and apps by
 * id with no foreign key, so what a deleted account or app did stays readable. `details` is JSON
 * with no secret and nothing personal in it.
 */
export const auditEvents = table({
	name: "audit_events",
	columns: {
		/** A UUIDv7, so ordering by it orders by time. */
		id: c.text().primaryKey(),
		created_at: c.integer(),
		action: c.text(),
		outcome: c.enum(["done", "refused"]),
		actor_type: c.enum(["person", "admin", "command", "system"]),
		/** Who did it, or `null` when nobody proved who they were. */
		actor_id: c.text().nullable(),
		/** The account it was done to. */
		subject_id: c.text().nullable(),
		client_id: c.text().nullable(),
		details: c.text(),
		ip_address: c.text().nullable(),
		user_agent: c.text().nullable(),
		/** The trace the server's logs of the same request carry. */
		trace_id: c.text().nullable(),
		/** What one browser did in one go shares it. `null` for what no browser did. */
		visit_id: c.text().nullable(),
	},
});

export type SelectAuditEvent = TableRow<typeof auditEvents>;
