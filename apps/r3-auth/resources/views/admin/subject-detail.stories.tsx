/**
 * One user's page: somebody signed in on several devices, a new admin with nothing else yet, and
 * somebody who asked to delete their account.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import type { AdminView } from "~/app/http/view-models/admin";

import { STORY_CONTEXT, STORY_PICTURE } from "~/app/test/stories";
import SubjectDetailView from "~/resources/views/admin/subject-detail";

const { t } = STORY_CONTEXT.intl;

/** A user with everything filled in. */
export const SUBJECT: AdminView.SubjectDetail = {
	id: "0198c1f2-11aa-7c3a-9a44-1f0d2c9b7e01",
	accountNumber: "482-019-7736",
	displayName: "Ada Lovelace",
	username: "ada",
	emailAddress: "ada@example.com",
	avatar: STORY_PICTURE,
	role: "user",
	letter: "A",
	emailVerified: true,
	emailVerifiedAt: "Mar 14, 2026",
	createdAt: "Mar 14, 2026",
	locale: "🇬🇧 British English",
	timezone: "🇬🇧 Europe/London",
};

/** The confirmation in front of ending the session on `device`. */
function revokeCopy(device: string) {
	return {
		title: t("admin.subjects.sessions.confirm.revoke.title"),
		description: t("admin.subjects.sessions.confirm.revoke.description", { device }),
		confirm: t("admin.subjects.sessions.confirm.revoke.confirm"),
		cancel: t("admin.cancel"),
	};
}

/** A computer in use, a phone, and a browser left for weeks that nobody recognizes. */
const SESSIONS = [
	{
		id: "0198c1f2-33bb-7c3a-9a44-1f0d2c9b7e30",
		deviceType: "desktop" as const,
		isStale: false,
		name: t("sessions.name", { browser: "Safari", os: "macOS" }),
		facts: ["Reader", "203.0.113.24", t("sessions.expires", { date: "Jan 09, 2027" })],
		active: t("sessions.active", { when: "2 hours ago" }),
		confirmation: revokeCopy(t("sessions.name", { browser: "Safari", os: "macOS" })),
	},
	{
		id: "0198c1f2-33bb-7c3a-9a44-1f0d2c9b7e31",
		deviceType: "mobile" as const,
		isStale: false,
		name: t("sessions.name", { browser: "Chrome", os: "Android" }),
		facts: ["Uptime", "203.0.113.80", t("sessions.expires", { date: "Jan 07, 2027" })],
		active: t("sessions.active", { when: "2 days ago" }),
		confirmation: revokeCopy(t("sessions.name", { browser: "Chrome", os: "Android" })),
	},
	{
		id: "0198c1f2-33bb-7c3a-9a44-1f0d2c9b7e32",
		deviceType: "unknown" as const,
		isStale: true,
		name: t("sessions.name", { browser: "Unknown", os: "Unknown" }),
		facts: ["2001:db8:85a3::8a2e:370:7334", t("sessions.expires", { date: "Dec 19, 2026" })],
		active: t("sessions.active", { when: "3 weeks ago" }),
		confirmation: revokeCopy(t("sessions.name", { browser: "Unknown", os: "Unknown" })),
	},
];

/** An app with a logo, and one that is gone and so has no page. */
const APPS = [
	{
		id: "0198c1f2-7b1e-7c3a-9a44-1f0d2c9b7e55",
		name: "Reader",
		logoUrl: STORY_PICTURE,
		href: "/admin/clients/0198c1f2-7b1e-7c3a-9a44-1f0d2c9b7e55",
		authorized: t("grants.authorizedOn", { date: "Dec 3, 2026" }),
	},
	{
		id: "0198c1f2-7b1e-7c3a-9a44-1f0d2c9b7e57",
		name: "Uptime",
		logoUrl: null,
		href: null,
		authorized: t("grants.authorizedOn", { date: "Mar 14, 2026" }),
	},
];

/** A connected GitHub account. */
const CONNECTIONS = [
	{
		id: "0198c1f2-44cc-7c3a-9a44-1f0d2c9b7e40",
		provider: "github",
		name: "GitHub · ada-lovelace",
		facts: [
			t("connections.connectedOn", { date: "Mar 14, 2026" }),
			t("connections.lastUsedOn", { date: "Dec 8, 2026" }),
			t("admin.subjects.connections.externalId", { id: "1815121" }),
		],
		confirmation: {
			title: t("admin.subjects.connections.disconnect.title"),
			description: t("admin.subjects.connections.disconnect.description", {
				name: "GitHub (ada-lovelace)",
			}),
			confirm: t("admin.subjects.connections.disconnect.action"),
			cancel: t("admin.cancel"),
		},
	},
];

/** The words every state of the page shares. */
const LABELS = {
	accountNumber: t("admin.subjects.detail.accountNumber"),
	id: t("admin.subjects.detail.id"),
	emailVerifiedAt: t("admin.subjects.detail.emailVerifiedAt"),
	notVerified: t("admin.subjects.detail.notVerified"),
	createdAt: t("admin.subjects.table.createdAt"),
	locale: t("admin.subjects.detail.locale"),
	timezone: t("admin.subjects.detail.timezone"),
	notSet: t("admin.subjects.detail.notSet"),
	admin: t("admin.subjects.roles.admin"),
	copy: {
		label: t("admin.clients.actions.copy"),
		copied: t("admin.clients.actions.copied"),
	},
	sessions: {
		stale: t("sessions.stale"),
		device: {
			desktop: t("sessions.device.desktop"),
			mobile: t("sessions.device.mobile"),
			tablet: t("sessions.device.tablet"),
			unknown: t("sessions.device.unknown"),
		},
		title: t("admin.subjects.sessions.title"),
		empty: {
			title: t("admin.subjects.sessions.empty.title"),
			description: t("admin.subjects.sessions.empty.description"),
		},
		revoke: t("admin.subjects.sessions.actions.revoke"),
		revokeAll: t("admin.subjects.sessions.actions.revokeAll"),
		revokeAllConfirm: {
			title: t("admin.subjects.sessions.confirm.revokeAll.title"),
			description: t("admin.subjects.sessions.confirm.revokeAll.description"),
			confirm: t("admin.subjects.sessions.confirm.revokeAll.confirm"),
			cancel: t("admin.cancel"),
		},
	},
	apps: {
		title: t("admin.subjects.apps.title"),
		empty: {
			title: t("admin.subjects.apps.empty.title"),
			description: t("admin.subjects.apps.empty.description"),
		},
	},
	connections: {
		title: t("admin.subjects.connections.title"),
		disconnect: t("admin.subjects.connections.disconnect.action"),
		empty: {
			title: t("admin.subjects.connections.empty.title"),
			description: t("admin.subjects.connections.empty.description"),
		},
	},
	danger: {
		title: t("admin.danger"),
		action: t("admin.subjects.delete.action"),
		description: t("admin.subjects.delete.description"),
	},
	confirm: {
		title: t("admin.subjects.delete.title", { name: SUBJECT.displayName }),
		description: t("admin.subjects.delete.description"),
		confirm: t("admin.subjects.delete.action"),
		cancel: t("admin.cancel"),
	},
};

export default {
	active: () => (
		<SubjectDetailView
			labels={LABELS}
			subject={SUBJECT}
			sessions={SESSIONS}
			apps={APPS}
			connections={CONNECTIONS}
		/>
	),
	newAdmin: () => (
		<SubjectDetailView
			labels={LABELS}
			subject={{
				...SUBJECT,
				role: "admin",
				emailVerified: false,
				emailVerifiedAt: null,
				createdAt: "Dec 10, 2026",
				locale: null,
				timezone: null,
			}}
			sessions={[]}
			apps={[]}
			connections={[]}
		/>
	),
	askedToBeDeleted: () => (
		<SubjectDetailView
			labels={{
				...LABELS,
				danger: {
					...LABELS.danger,
					description: t("admin.subjects.delete.asked", { date: "December 24 at 3:30 PM UTC" }),
				},
			}}
			subject={SUBJECT}
			sessions={[]}
			apps={APPS.slice(0, 1)}
			connections={CONNECTIONS}
		/>
	),
} satisfies Stories;
