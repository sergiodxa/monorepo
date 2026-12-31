/**
 * Words the admin dashboard: the facts its services found become the sentences, numbers and dates
 * of the reader's language.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AppContext } from "~/app/initializers/router";
import type { AppPeople, Attention, DayTotal, MethodTotal } from "~/app/services/dashboard";
import type { DailyChartProps } from "~/resources/components/daily-chart";

import { DASHBOARD_DAYS, IDLE_SECRET_DAYS } from "~/app/services/dashboard";
import { logoSrc } from "~/app/services/logo-url";
import routes from "~/routes/web";

/** The rows and cards the dashboard shows, already in the reader's words. */
export namespace DashboardPage {
	/** One count with its caption and the sentence explaining what it counts. */
	export interface Stat {
		label: string;
		/** The number, already formatted for the reader's language. */
		value: string;
		description: string;
		/** The list the count is of, when there is one. */
		href?: string;
	}

	/** Something that may need an administrator, with the page that deals with it. */
	export interface AttentionItem {
		title: string;
		detail: string;
		href: string;
		action: string;
	}

	/** An app and how many people use it. */
	export interface AppRow {
		id: string;
		name: string;
		logoUrl: string | null;
		href: string;
		people: string;
		/** How long its bar is beside the most used app's, from 0 to 1. */
		share: number;
	}

	/** One way in. */
	export interface MethodRow {
		method: string;
		name: string;
		accepted: string;
		refused: string;
	}
}

/** Groups a large count the way the reader's language writes it. */
export function formatCount(ctx: Pick<AppContext, "locale">, count: number): string {
	return new Intl.NumberFormat(ctx.locale).format(count);
}

/** Words one thing that needs attention and points at the page that deals with it. */
export function toAttentionItem(ctx: AppContext, item: Attention): DashboardPage.AttentionItem {
	let t = ctx.intl.t;
	let moment = new Intl.DateTimeFormat(ctx.locale, { dateStyle: "medium", timeStyle: "short" });

	if (item.kind === "secret") {
		return {
			title: t("admin.dashboard.attention.secret.title", {
				client: item.client.name,
				secret: item.name,
			}),
			detail: t("admin.dashboard.attention.secret.detail", { days: IDLE_SECRET_DAYS }),
			href: routes.admin.client.index.href({ clientId: item.client.id }),
			action: t("admin.dashboard.attention.viewClient"),
		};
	}

	let person = item.subject.display_name;
	let shared = {
		href: routes.admin.subject.index.href({ subjectId: item.subject.id }),
		action: t("admin.dashboard.attention.viewUser"),
	};

	if (item.kind === "reset") {
		return {
			title: t("admin.dashboard.attention.reset.title", { person }),
			detail: t("admin.dashboard.attention.reset.detail", { date: moment.format(item.opensAt) }),
			...shared,
		};
	}
	if (item.kind === "passkey") {
		return {
			title: t("admin.dashboard.attention.passkey.title", { person, passkey: item.name }),
			detail: t("admin.dashboard.attention.passkey.detail"),
			...shared,
		};
	}
	return {
		title: t("admin.dashboard.attention.locked.title", { person }),
		detail: t("admin.dashboard.attention.locked.detail", { date: moment.format(item.until) }),
		...shared,
	};
}

/** Stands for a number there is no answer for. */
const UNKNOWN = "—";

/** Names a UTC day in the reader's language, whatever zone they are in. */
function formatDay(ctx: Pick<AppContext, "locale">, day: string): string {
	return new Intl.DateTimeFormat(ctx.locale, {
		month: "short",
		day: "numeric",
		timeZone: "UTC",
	}).format(Date.parse(day));
}

/** The first counted day when counting began partway through these days, or `null` otherwise. */
function countedSince(totals: readonly DayTotal[]): string | null {
	let first = totals.find((day) => day.total !== null);
	return first && first !== totals[0] ? first.day : null;
}

/** Says which days the sign-in totals cover. */
export function describeMethodsPeriod(ctx: AppContext, totals: readonly DayTotal[]): string {
	let since = countedSince(totals);
	return since === null
		? ctx.intl.t("admin.dashboard.methods.description", { days: DASHBOARD_DAYS })
		: ctx.intl.t("admin.dashboard.methods.since", { day: formatDay(ctx, since) });
}

/**
 * Shapes one month of daily totals as a chart. While no day is counted yet, the total and the
 * busiest day both read as unknown, and a counted month in which nothing happened reads as zero.
 */
export function toDailyChart(
	ctx: Pick<AppContext, "intl" | "locale">,
	chart: "people" | "signIns" | "refused",
	totals: readonly DayTotal[],
): DailyChartProps {
	let t = ctx.intl.t;
	let name = (day: string) => formatDay(ctx, day);
	let counted = totals.flatMap((day) => (day.total === null ? [] : [day.total]));
	let since = countedSince(totals);
	let summarize = (count: number) => (counted.length === 0 ? UNKNOWN : formatCount(ctx, count));

	return {
		id: `dashboard-${chart}`,
		title: t(`admin.dashboard.charts.${chart}.title`),
		total: summarize(counted.reduce((sum, total) => sum + total, 0)),
		description:
			since === null || chart === "people"
				? t(`admin.dashboard.charts.${chart}.description`, { days: DASHBOARD_DAYS })
				: t(`admin.dashboard.charts.${chart}.since`, { day: name(since) }),
		days: totals.map(({ day, total }) => ({
			day,
			total,
			label:
				total === null
					? t("admin.dashboard.charts.unknown", { day: name(day) })
					: t("admin.dashboard.charts.day", { day: name(day), total: formatCount(ctx, total) }),
		})),
		from: name(totals[0]!.day),
		to: t("admin.dashboard.charts.today"),
		peak: t("admin.dashboard.charts.peak", { total: summarize(Math.max(0, ...counted)) }),
	};
}

/** Shapes how often one way in worked and was refused. */
export function toMethodRow(ctx: AppContext, total: MethodTotal): DashboardPage.MethodRow {
	return {
		method: total.method,
		name: ctx.intl.t(`admin.dashboard.methods.names.${total.method}`),
		accepted: total.method === "otp" ? UNKNOWN : formatCount(ctx, total.accepted),
		refused: formatCount(ctx, total.refused),
	};
}

/** Shapes the ranked apps, each bar measured against the most used one. */
export function toAppRows(ctx: AppContext, apps: readonly AppPeople[]): DashboardPage.AppRow[] {
	let most = apps[0]?.people ?? 1;
	return apps.map(({ client, people }) => ({
		id: client.id,
		name: client.name,
		logoUrl: logoSrc(client),
		href: routes.admin.client.index.href({ clientId: client.id }),
		people: ctx.intl.t("admin.dashboard.apps.people", { count: people }),
		share: people / most,
	}));
}
