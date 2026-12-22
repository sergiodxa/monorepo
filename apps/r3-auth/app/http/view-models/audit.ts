/**
 * Shapes audit entries for the admin pages: who each one names, whether they still exist, and the
 * values its sentence reads. Names are looked up when the page is read, so an entry always shows
 * the current one, and an account that is gone shows as its number.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { formatParts } from "@sdxc/dates";
import { inList } from "remix/data-table";

import type { AppContext } from "~/app/initializers/router";
import type { AuditAction, AuditDetails, AuditEvent } from "~/app/models/audit-events";
import type { SelectClient, SelectSubject } from "~/database/schema";

import { describeUserAgent } from "~/app/http/view-models/account-session";
import { formatMoment } from "~/app/http/view-models/two-step";
import { AUDIT_ACTIONS, auditDetails } from "~/app/models/audit-events";
import { accountNumber } from "~/app/services/account-number";
import { personLetter } from "~/app/services/person-letter";
import { pictureSrc } from "~/app/services/picture-url";
import { providerName } from "~/config/providers";
import routes from "~/routes/web";

/** Somebody or something an entry names. */
export type AuditMention =
	| { kind: "person"; name: string; href: string; picture: string; letter: string }
	| { kind: "app"; name: string; href: string }
	/** An account that was deleted, by its number, linked to what is left of its history. */
	| { kind: "deletedPerson"; label: string; number: string; href: string }
	/** An app that was deleted, by the name it had when that is known. */
	| { kind: "deletedApp"; label: string; name: string | null; href: string }
	/** Whoever has no page: a command, this server, or somebody who proved nothing. */
	| { kind: "command" | "system" | "stranger"; label: string };

/** What the sentences choose their words by. */
export interface AuditSentenceValues extends Record<string, string | number> {
	/** `self` when a person acted on their own account, or who else did it. */
	by: string;
	/** Whether the entry names an account. */
	account: "known" | "unknown";
	/** Whether the entry names an app. */
	app: "known" | "unknown";
	method: string;
	provider: string;
	role: string;
	name: string;
	scope: string;
	tool: string;
	count: number;
}

/** One entry, ready to render. */
export interface AuditRow {
	id: string;
	/** What happened, or `null` for an action this version has no sentence for. */
	action: AuditAction | null;
	/** The stored action, shown when there is no sentence. */
	code: string;
	values: AuditSentenceValues;
	actor: AuditMention;
	subject: AuditMention | null;
	client: AuditMention | null;
	refused: boolean;
	/** How, what changed and where from, in reading order. */
	facts: string[];
	/** When: short to read, whole with its time zone on hover, and for a machine. */
	at: { short: string; full: string; iso: string };
}

/** What {@link describeUserAgent} calls a browser or system it does not know. */
const UNKNOWN = "Unknown";

/** The sign-in methods the dashboard has names for. */
const METHODS = ["email", "pwd", "pop", "fed", "otp"] as const;

/** Every column an edit can change, by the message that names it. Two may share one. */
const FIELDS = {
	display_name: "name",
	username: "username",
	locale: "language",
	timezone: "timeZone",
	picture: "picture",
	email_verified_at: "emailVerified",
	name: "name",
	description: "description",
	logo_url: "logo",
	logo_uploaded_at: "logo",
	redirect_uri: "redirectUris",
	additional_redirect_uris: "redirectUris",
	logout_uri: "logoutUris",
	additional_logout_uris: "logoutUris",
	second_factor_required: "twoStep",
	sign_in_max_age: "signInMaxAge",
	security_events_uri: "securityEventsUri",
	backchannel_logout_uri: "backchannelLogout",
	backchannel_logout_session_required: "backchannelLogout",
	frontchannel_logout_uri: "frontchannelLogout",
	frontchannel_logout_session_required: "frontchannelLogout",
	support_uri: "supportUri",
	resource_uri: "resourceUri",
} as const;

/** Whether a changed column has a name to show. */
function isNamedField(field: string): field is keyof typeof FIELDS {
	return Object.hasOwn(FIELDS, field);
}

/** Each of some values once, without the missing ones. */
function present(values: (string | null)[]): string[] {
	return [...new Set(values.filter((value) => value !== null))];
}

/** The sentences under an entry: how it was done, what changed, and where it came from. */
function describeFacts(ctx: AppContext, row: AuditEvent, details: AuditDetails): string[] {
	let t = ctx.intl.t;
	let facts: string[] = [];

	let method = METHODS.find((known) => known === details.method);
	if (method && (row.action === "sign_in.completed" || row.action === "account.created")) {
		facts.push(t(`admin.dashboard.methods.names.${method}`));
	}

	let fields = present(
		(details.fields ?? []).map((field) =>
			isNamedField(field) ? t(`admin.audit.fields.${FIELDS[field]}`) : field,
		),
	);
	if (fields.length > 0) {
		let list = new Intl.ListFormat(ctx.locale, { type: "conjunction" }).format(fields);
		facts.push(t("admin.audit.changed", { fields: list }));
	}

	if (row.ip_address) facts.push(row.ip_address);
	if (row.user_agent) {
		let { browser, os } = describeUserAgent(row.user_agent);
		if (browser !== UNKNOWN || os !== UNKNOWN) facts.push(t("admin.audit.device", { browser, os }));
	}
	return facts;
}

/** A day and time as short as they read, in UTC like every date of the admin area. */
function shortMoment(epochMs: number, locale: string): string {
	return formatParts(new Date(epochMs), {
		locale,
		timeZone: "UTC",
		month: "short",
		day: "numeric",
		hour: "numeric",
		minute: "2-digit",
	})
		.map((part) => part.value)
		.join("");
}

/** Where to read everything about one account, deleted ones included. */
function deletedPerson(ctx: AppContext, subjectId: string): AuditMention {
	return {
		kind: "deletedPerson",
		label: ctx.intl.t("admin.audit.deleted.mention"),
		number: accountNumber(subjectId),
		href: routes.admin.subjectAudit.href({ subjectId }),
	};
}

/** Shapes a page of entries, reading everyone and every app they name at once. */
export async function toAuditRows(ctx: AppContext, events: AuditEvent[]): Promise<AuditRow[]> {
	let t = ctx.intl.t;
	let { models } = ctx;
	let subjectIds = present(events.flatMap((event) => [event.actor_id, event.subject_id]));
	let clientIds = present(events.map((event) => event.client_id));

	let [people, apps, deletedNames] = await Promise.all([
		models.subjects.query().where(inList("id", subjectIds)).all(),
		models.clients.query().where(inList("id", clientIds)).all(),
		models.auditEvents.deletedClientNames(clientIds),
	]);
	let peopleById = new Map<string, SelectSubject>(people.map((person) => [person.id, person]));
	let appsById = new Map<string, SelectClient>(apps.map((app) => [app.id, app]));

	/** A person as they are now, or what is left of them. */
	let mentionPerson = (subjectId: string): AuditMention => {
		let person = peopleById.get(subjectId);
		if (!person) return deletedPerson(ctx, subjectId);
		return {
			kind: "person",
			name: person.display_name,
			href: routes.admin.subject.index.href({ subjectId }),
			picture: pictureSrc(person),
			letter: personLetter(person),
		};
	};

	/** An app as it is now, or by the name it was deleted with. */
	let mentionApp = (clientId: string): AuditMention => {
		let app = appsById.get(clientId);
		if (app) {
			return { kind: "app", name: app.name, href: routes.admin.client.index.href({ clientId }) };
		}
		return {
			kind: "deletedApp",
			label: t("admin.audit.deleted.mention"),
			name: deletedNames.get(clientId) ?? null,
			href: routes.admin.clientAudit.href({ clientId }),
		};
	};

	/** Whoever did it. */
	let mentionActor = (event: AuditEvent): AuditMention => {
		if (event.actor_id) return mentionPerson(event.actor_id);
		if (event.actor_type === "command" || event.actor_type === "system") {
			return { kind: event.actor_type, label: t(`admin.audit.actors.${event.actor_type}`) };
		}
		return { kind: "stranger", label: t("admin.audit.actors.stranger") };
	};

	return events.map((event) => {
		let details = auditDetails(event);
		let own = event.actor_id !== null && event.actor_id === event.subject_id;
		return {
			id: event.id,
			action: AUDIT_ACTIONS.find((action) => action === event.action) ?? null,
			code: event.action,
			values: {
				by: own ? "self" : event.actor_type,
				account: event.subject_id ? "known" : "unknown",
				app: event.client_id ? "known" : "unknown",
				method: details.method ?? "",
				provider: details.provider ? providerName(details.provider) : "",
				role: details.role ?? "",
				name: details.name ?? "",
				scope: details.scope ?? "",
				tool: details.tool ?? "",
				count: details.count ?? 0,
			},
			actor: mentionActor(event),
			subject: event.subject_id ? mentionPerson(event.subject_id) : null,
			client: event.client_id ? mentionApp(event.client_id) : null,
			refused: event.outcome === "refused",
			facts: describeFacts(ctx, event, details),
			at: {
				short: shortMoment(event.created_at, ctx.locale),
				full: formatMoment(event.created_at, ctx.locale),
				iso: new Date(event.created_at).toISOString(),
			},
		};
	});
}
