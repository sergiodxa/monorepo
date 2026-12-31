/**
 * One client's page: everything filled in, only what is required, and this server's own, which
 * nobody changes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import type { AdminView } from "~/app/http/view-models/admin";

import { CLIENT_SECRET_NAME_MAX_LENGTH } from "~/app/models/client-secrets";
import { STORY_CONTEXT } from "~/app/test/stories";
import ClientDetailView from "~/resources/views/admin/client-detail";
import { SCOPES_SECTION } from "~/resources/views/admin/client-scopes.stories";
import { SECRETS, SECRETS_LABELS } from "~/resources/views/admin/client-secrets.stories";
import { deleteClientCopy } from "~/resources/views/admin/confirm-dialog.stories";

const { t } = STORY_CONTEXT.intl;

/** Seven days in seconds, one of the limits a client can carry. */
const WEEK_SECONDS = 7 * 24 * 60 * 60;

/** A client with every address and setting filled in. */
export const CLIENT: AdminView.ClientDetail = {
	id: "0198c1f2-7b1e-7c3a-9a44-1f0d2c9b7e55",
	name: "Reader",
	description: "Save articles and read them later, on any device.",
	logoUrl: null,
	websiteUrl: "https://reader.example.com",
	redirectUris: ["https://reader.example.com/callback", "http://localhost:3000/callback"],
	logoutUris: ["https://reader.example.com/logout"],
	secondFactorRequired: true,
	signInMaxAge: WEEK_SECONDS,
	securityEventsUri: "https://reader.example.com/.well-known/security-events",
	securityEventsDefault: true,
	backchannelLogoutUri: "https://reader.example.com/backchannel-logout",
	backchannelLogoutSessionRequired: true,
	supportUri: "https://reader.example.com/auth/support",
	resourceUri: "https://reader.example.com/mcp",
	frontchannelLogoutUri: "https://reader.example.com/frontchannel-logout",
	frontchannelLogoutSessionRequired: false,
	createdAt: "Dec 3, 2026",
};

/** The same client with only what registering one asks for. */
const REQUIRED_ONLY: AdminView.ClientDetail = {
	...CLIENT,
	description: null,
	websiteUrl: null,
	redirectUris: CLIENT.redirectUris.slice(0, 1),
	secondFactorRequired: false,
	signInMaxAge: null,
	backchannelLogoutUri: null,
	backchannelLogoutSessionRequired: false,
	supportUri: null,
	resourceUri: null,
	frontchannelLogoutUri: null,
};

/** The words of a client with a limit on how old a sign-in may be. */
const LABELS = {
	sections: {
		registration: t("admin.clients.sections.registration"),
		addresses: t("admin.clients.sections.addresses"),
		notifications: t("admin.clients.sections.notifications"),
	},
	id: t("admin.clients.detail.id"),
	websiteUrl: t("admin.clients.form.websiteUrl.label"),
	redirectUri: t("admin.clients.form.redirectUri.label"),
	logoutUri: t("admin.clients.form.logoutUri.label"),
	backchannelLogoutUri: t("admin.clients.form.backchannelLogoutUri.label"),
	securityEventsUri: t("admin.clients.form.securityEventsUri.label"),
	defaultAddress: t("admin.clients.detail.defaultAddress"),
	supportUri: t("admin.clients.form.supportUri.label"),
	resourceUri: t("admin.clients.form.resourceUri.label"),
	frontchannelLogoutUri: t("admin.clients.form.frontchannelLogoutUri.label"),
	secondFactor: {
		label: t("admin.clients.detail.secondFactor.label"),
		required: t("admin.clients.detail.secondFactor.required"),
		optional: t("admin.clients.detail.secondFactor.optional"),
	},
	signInMaxAge: {
		label: t("admin.clients.form.signInMaxAge.label"),
		value: t("admin.clients.signInMaxAge", { count: 7 }),
	},
	sessionRequired: t("admin.clients.detail.sessionRequired"),
	notSet: t("admin.clients.detail.notSet"),
	authorizedUsers: t("admin.clients.detail.authorizedUsers"),
	createdAt: t("admin.clients.table.createdAt"),
	copy: {
		label: t("admin.clients.actions.copy"),
		copied: t("admin.clients.actions.copied"),
	},
	danger: {
		title: t("admin.danger"),
		action: t("admin.clients.delete.action"),
		description: t("admin.clients.delete.description"),
	},
	confirm: deleteClientCopy(CLIENT.name),
	secrets: SECRETS_LABELS,
};

/** The same words for a client with no such limit. */
const NO_LIMIT_LABELS = {
	...LABELS,
	signInMaxAge: { ...LABELS.signInMaxAge, value: t("admin.clients.form.signInMaxAge.none") },
};

/** The props every state of the page shares. */
const PAGE = {
	intl: STORY_CONTEXT.intl,
	secretNameMaxLength: CLIENT_SECRET_NAME_MAX_LENGTH,
	refusedSecret: null,
	actions: { update: true, delete: true },
};

export default {
	complete: () => (
		<ClientDetailView
			{...PAGE}
			labels={LABELS}
			client={CLIENT}
			authorizedUsers="1,284"
			secrets={SECRETS}
			scopes={SCOPES_SECTION}
		/>
	),
	requiredOnly: () => (
		<ClientDetailView
			{...PAGE}
			labels={NO_LIMIT_LABELS}
			client={REQUIRED_ONLY}
			authorizedUsers="0"
			secrets={SECRETS.slice(0, 1)}
			scopes={{ ...SCOPES_SECTION, scopes: [] }}
		/>
	),
	ownServer: () => (
		<ClientDetailView
			{...PAGE}
			labels={NO_LIMIT_LABELS}
			client={{
				...REQUIRED_ONLY,
				id: "0198c1f2-7b1e-7c3a-9a44-1f0d2c9b7e58",
				name: "Auth",
				redirectUris: ["https://auth.example.com/callback"],
				logoutUris: ["https://auth.example.com/logout"],
				securityEventsUri: "https://auth.example.com/.well-known/security-events",
			}}
			authorizedUsers="3,102"
			actions={{ update: false, delete: false }}
			secrets={SECRETS.slice(0, 1)}
			scopes={null}
		/>
	),
} satisfies Stories;
