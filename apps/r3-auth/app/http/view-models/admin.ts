/**
 * Shapes the admin screens' data for rendering: the chrome every page wears (document
 * title, navigation labels, breadcrumb trail, heading), the pagination links the two
 * listings show, and the row shapes for clients, subjects and sessions.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { formatParts } from "@sdxc/dates";
import { Pagination } from "@sdxc/pagination";

import type { AppContext } from "~/app/initializers/router";
import type { SelectClient, SelectClientSecret, SelectSubject } from "~/database/schema";
import type { AreaLayout } from "~/resources/layouts/area";

import { admitPictures } from "~/app/http/responses/page-policy";
import { areaShell } from "~/app/http/view-models/area-shell";
import { logoutUrisOf, redirectUrisOf } from "~/app/models/clients";
import { accountNumber } from "~/app/services/account-number";
import { logoSrc } from "~/app/services/logo-url";
import { personLetter } from "~/app/services/person-letter";
import { pictureSrc } from "~/app/services/picture-url";
import { describeLocale, describeTimeZone } from "~/app/services/regional-preferences";
import { securityEventsAddress } from "~/app/services/security-events";
import routes from "~/routes/web";

/** How many rows each admin listing shows on a page. */
export const PAGE_SIZE = 10;

export namespace AdminView {
	/** One page the rendered one sits under. */
	export interface Parent {
		label: string;
		href: string;
	}

	/** Which top-level admin section is current, so its nav link carries `aria-current`. */
	export type Section = "dashboard" | "clients" | "subjects" | "audit";

	/** Copy for the admin navigation, resolved once per request. */
	export interface Nav {
		/** The product's name, shared with the account area. */
		brand: string;
		/** The admin area's own name. */
		area: string;
		label: string;
		dashboard: string;
		clients: string;
		subjects: string;
		audit: string;
		/** Label of the link back to the admin's own account. */
		account: string;
	}

	/** The chrome an admin page wears around its own body: title, heading, breadcrumbs, and nav. */
	export interface Chrome {
		/** `<title>` for the document. */
		documentTitle: string;
		/** The page's one `<h1>`. */
		heading: string;
		/** One sentence under the heading. */
		description?: string;
		/** The pages above this one, outermost first; a section's own page has none. */
		parents: Parent[];
		/** Accessible name for the breadcrumb landmark. */
		breadcrumbsLabel: string;
		/** Navigation copy and which section is current. */
		nav: Nav;
		/** The person, the sidebar's state and its controls' names. */
		shell: AreaLayout.Shell;
		section: Section;
	}

	/** One entry of a listing's page row: a page link, or a gap standing for the pages left out. */
	export type PageItem =
		| { type: "page"; number: number; href: string; current: boolean }
		| { type: "gap" };

	/** A listing's pagination state, already resolved to links. */
	export interface Pagination {
		label: string;
		previous: { label: string; href?: string };
		next: { label: string; href?: string };
		/** The first, last and neighbouring pages, so the row stays short however long the list is. */
		pages: PageItem[];
		/** Where the reader is, such as "Page 2 of 7", shown where the page row has no room. */
		status: string;
		/** Whether the control is worth rendering at all. */
		visible: boolean;
	}

	/** A client as the list shows it, holding only fields safe to display to a viewer. */
	export interface ClientRow {
		id: string;
		name: string;
		redirectUri: string;
		logoUrl: string | null;
		createdAt: string;
		href: string;
		editHref: string;
		actions: ClientActions;
	}

	/**
	 * Which changes the viewer may make to a client, as the policy decides them, so a page
	 * offers only the controls whose action would succeed.
	 */
	export interface ClientActions {
		update: boolean;
		delete: boolean;
	}

	/** A client as the detail page shows it, again limited to fields safe to display. */
	export interface ClientDetail {
		id: string;
		name: string;
		description: string | null;
		/** The address typed for a logo hosted elsewhere, as the edit form shows it. */
		logoUrl: string | null;
		/** Where people open the app, or `null` when it registered no website. */
		websiteUrl: string | null;
		/** Where sign-ins and sign-outs may return, the main address first. */
		redirectUris: string[];
		logoutUris: string[];
		/** Whether signing in to this app always takes two steps. */
		secondFactorRequired: boolean;
		/** Seconds a sign-in to this client is accepted for, or `null` for no limit. */
		signInMaxAge: number | null;
		/** Where the app is told an account was deleted, the default address included. */
		securityEventsUri: string | null;
		/** Whether that address is the default one. */
		securityEventsDefault: boolean;
		backchannelLogoutUri: string | null;
		backchannelLogoutSessionRequired: boolean;
		/** Where an administrator's visit to the app starts, or `null` when it takes none. */
		supportUri: string | null;
		/** Where the app answers AI tools, or `null` when it takes none. */
		resourceUri: string | null;
		frontchannelLogoutUri: string | null;
		frontchannelLogoutSessionRequired: boolean;
		createdAt: string;
	}

	/** One of a client's secrets as its page lists it, recognizable without being readable. */
	export interface ClientSecretRow {
		id: string;
		name: string;
		/** The characters it ends with. */
		ending: string;
		/** When it was created and when it was last used, in the order shown. */
		facts: string[];
		/** The confirmation that revokes it, naming it. */
		confirmation: { title: string; description: string; confirm: string; cancel: string };
	}

	/** A subject as the list shows it. */
	export interface SubjectRow {
		id: string;
		displayName: string;
		username: string;
		emailAddress: string;
		avatar: string;
		/** `"user"` or `"admin"`; the column is an enum but reads back as a plain string. */
		role: string;
		letter: string;
		createdAt: string;
		href: string;
		editHref: string;
	}

	/** A subject as the detail and edit pages show it. */
	export interface SubjectDetail {
		id: string;
		/** What the person calls their account by; the page shows it beside the id. */
		accountNumber: string;
		displayName: string;
		username: string;
		emailAddress: string;
		avatar: string;
		/** `"user"` or `"admin"`; the column is an enum but reads back as a plain string. */
		role: string;
		letter: string;
		emailVerified: boolean;
		emailVerifiedAt: string | null;
		createdAt: string;
		/** The language and time zone they chose, or `null` for none. */
		locale: string | null;
		timezone: string | null;
	}
}

/**
 * Reads a listing's page number off the query string, clamped to at least 1.
 *
 * A missing, non-numeric or out-of-range value resolves to page 1, so a hand-edited
 * URL always renders the first page.
 */
export function readPageNumber(url: URL): number {
	let raw = Number(url.searchParams.get("page"));
	if (!Number.isFinite(raw)) return 1;
	return Math.max(1, Math.floor(raw));
}

/** Longest search read from the address; an email address is never longer. */
const SEARCH_MAX_LENGTH = 254;

/** The search in `?q=`, trimmed, and without the `@` a username is shown with. */
export function readSearch(url: URL): string {
	let typed = (url.searchParams.get("q") ?? "").trim().slice(0, SEARCH_MAX_LENGTH);
	return typed.replace(/^@/, "");
}

/** Absolute-path URL for one page of a listing, preserving every other query parameter. */
function pageHref(url: URL, page: number): string {
	let params = new URLSearchParams(url.search);
	params.set("page", String(page));
	return `${url.pathname}?${params.toString()}`;
}

/**
 * Builds a listing's pagination links from the current URL and the total row count.
 *
 * The view renders previous and next as inert exactly where `href` is undefined, at
 * the ends of the range.
 *
 * @param ctx - The request, for its address and translator.
 * @param page - The requested page; one past the end counts as the last.
 * @param totalCount - Rows across every page.
 * @param perPage - Rows the listing shows on a page.
 */
export function toPagination(
	ctx: AppContext,
	page: number,
	totalCount: number,
	perPage: number = PAGE_SIZE,
): AdminView.Pagination {
	let pagination = new Pagination({ page, perPage, total: totalCount });

	return {
		label: ctx.intl.t("admin.pagination.label"),
		previous: {
			label: ctx.intl.t("admin.pagination.previous"),
			href: pagination.prev === null ? undefined : pageHref(ctx.url, pagination.prev),
		},
		next: {
			label: ctx.intl.t("admin.pagination.next"),
			href: pagination.next === null ? undefined : pageHref(ctx.url, pagination.next),
		},
		pages: pagination.series().map((item) =>
			item.type === "gap"
				? item
				: {
						type: "page",
						number: item.page,
						href: pageHref(ctx.url, item.page),
						current: item.current,
					},
		),
		status: ctx.intl.t("admin.pagination.status", {
			page: pagination.page,
			pages: pagination.pages,
		}),
		visible: pagination.pages > 1,
	};
}

/**
 * Resolves the admin navigation copy for the current request.
 *
 * @param ctx - The request, for its translator.
 */
export function toNav(ctx: AppContext): AdminView.Nav {
	return {
		brand: ctx.intl.t("account.brand"),
		area: ctx.intl.t("admin.nav.area"),
		label: ctx.intl.t("admin.nav.label"),
		dashboard: ctx.intl.t("admin.nav.items.dashboard"),
		clients: ctx.intl.t("admin.nav.items.clients"),
		subjects: ctx.intl.t("admin.nav.items.subjects"),
		audit: ctx.intl.t("admin.nav.items.audit"),
		account: ctx.intl.t("admin.nav.items.account"),
	};
}

/**
 * Assembles a page's chrome, filling in the navigation copy and the breadcrumb
 * landmark's name so a controller only has to say which section it is in and what the
 * trail reads. The page may also show pictures, which the policy otherwise blocks.
 */
export function toChrome(
	ctx: AppContext,
	input: {
		documentTitle: string;
		heading: string;
		section: AdminView.Section;
		description?: string;
		parents?: AdminView.Parent[];
	},
): AdminView.Chrome {
	admitPictures(ctx);

	return {
		documentTitle: input.documentTitle,
		heading: input.heading,
		description: input.description,
		section: input.section,
		parents: input.parents ?? [],
		breadcrumbsLabel: ctx.intl.t("admin.breadcrumbs.label"),
		nav: toNav(ctx),
		shell: areaShell(ctx),
	};
}

/**
 * Formats an epoch-ms column as a UTC calendar date in the request's language, which is as
 * precise as "registered when" and "joined when" need.
 */
function toDate(value: number, locale: string): string {
	return formatParts(new Date(value), {
		locale,
		timeZone: "UTC",
		year: "numeric",
		month: "short",
		day: "numeric",
	})
		.map((part) => part.value)
		.join("");
}

/** The chrome of the page showing a client's new secret once, titled with the client itself. */
export function toRevealChrome(ctx: AppContext, name: string): AdminView.Chrome {
	return toChrome(ctx, {
		documentTitle: name,
		heading: name,
		section: "clients",
		parents: [
			{ label: ctx.intl.t("admin.clients.title"), href: routes.admin.clients.index.href() },
		],
	});
}

/**
 * The confirmation in front of deleting a client, naming it, so a person picking from a
 * list confirms against the app they meant.
 */
export function toDeleteClientCopy(ctx: AppContext, name: string) {
	return {
		title: ctx.intl.t("admin.clients.delete.title", { name }),
		description: ctx.intl.t("admin.clients.delete.description"),
		confirm: ctx.intl.t("admin.clients.delete.action"),
		cancel: ctx.intl.t("admin.cancel"),
	};
}

/**
 * Shapes a client row for the list, resolving its own links so the view renders ready-made
 * hrefs, beside the actions the viewer may take on it.
 */
export function toClientRow(
	client: SelectClient,
	locale: string,
	actions: AdminView.ClientActions,
): AdminView.ClientRow {
	return {
		id: client.id,
		name: client.name,
		redirectUri: client.redirect_uri,
		logoUrl: logoSrc(client),
		createdAt: toDate(client.created_at, locale),
		href: routes.admin.client.index.href({ clientId: client.id }),
		editHref: routes.admin.clientEdit.index.href({ clientId: client.id }),
		actions,
	};
}

/**
 * Shapes a client for the detail and edit pages.
 *
 * A generated secret is shown exactly once, at creation, so this shape keeps every
 * later page free of it.
 */
export function toClientDetail(client: SelectClient, locale: string): AdminView.ClientDetail {
	return {
		id: client.id,
		name: client.name,
		description: client.description,
		logoUrl: client.logo_url,
		websiteUrl: client.website_url,
		redirectUris: redirectUrisOf(client),
		logoutUris: logoutUrisOf(client),
		secondFactorRequired: client.second_factor_required === "true",
		signInMaxAge: client.sign_in_max_age,
		securityEventsUri: securityEventsAddress(client),
		securityEventsDefault: client.security_events_uri === null,
		backchannelLogoutUri: client.backchannel_logout_uri,
		backchannelLogoutSessionRequired: client.backchannel_logout_session_required === "true",
		supportUri: client.support_uri,
		resourceUri: client.resource_uri,
		frontchannelLogoutUri: client.frontchannel_logout_uri,
		frontchannelLogoutSessionRequired: client.frontchannel_logout_session_required === "true",
		createdAt: toDate(client.created_at, locale),
	};
}

/** Characters of a secret a page shows, enough to match it with the one an app holds. */
const SECRET_HINT_LENGTH = 4;

/** Shapes one of a client's secrets for its page, keeping only how the secret ends. */
export function toClientSecretRow(
	ctx: AppContext,
	secret: SelectClientSecret,
): AdminView.ClientSecretRow {
	let t = ctx.intl.t;

	return {
		id: secret.id,
		name: secret.name,
		ending: secret.secret.slice(-SECRET_HINT_LENGTH),
		facts: [
			t("admin.clients.secrets.createdOn", { date: toDate(secret.created_at, ctx.locale) }),
			secret.last_used_at === null
				? t("admin.clients.secrets.neverUsed")
				: t("admin.clients.secrets.lastUsedOn", {
						date: toDate(secret.last_used_at, ctx.locale),
					}),
		],
		confirmation: {
			title: t("admin.clients.secrets.revoke.title", { name: secret.name }),
			description: t("admin.clients.secrets.revoke.description"),
			confirm: t("admin.clients.secrets.revoke.confirm"),
			cancel: t("admin.cancel"),
		},
	};
}

/** Shapes a subject row for the list, resolving its own links. */
export function toSubjectRow(subject: SelectSubject, locale: string): AdminView.SubjectRow {
	return {
		id: subject.id,
		displayName: subject.display_name,
		username: subject.username,
		emailAddress: subject.email_address,
		avatar: pictureSrc(subject),
		role: subject.role,
		letter: personLetter(subject),
		createdAt: toDate(subject.created_at, locale),
		href: routes.admin.subject.index.href({ subjectId: subject.id }),
		editHref: routes.admin.subjectEdit.index.href({ subjectId: subject.id }),
	};
}

/** Shapes a subject for the detail and edit pages. */
export function toSubjectDetail(subject: SelectSubject, locale: string): AdminView.SubjectDetail {
	return {
		id: subject.id,
		accountNumber: accountNumber(subject.id),
		displayName: subject.display_name,
		username: subject.username,
		emailAddress: subject.email_address,
		avatar: pictureSrc(subject),
		role: subject.role,
		letter: personLetter(subject),
		emailVerified: subject.email_verified_at !== null,
		emailVerifiedAt:
			subject.email_verified_at === null ? null : toDate(subject.email_verified_at, locale),
		createdAt: toDate(subject.created_at, locale),
		locale: describeLocale(subject.locale, locale),
		timezone: describeTimeZone(subject.timezone),
	};
}
