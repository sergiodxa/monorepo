/**
 * The dashboard: a busy server with things that need an administrator, one that began counting
 * sign-ins this week, and one nobody else uses yet.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import type { DailyChartProps } from "~/resources/components/daily-chart";

import { STORY_CONTEXT, STORY_NOW, STORY_PICTURE } from "~/app/test/stories";
import DashboardView from "~/resources/views/admin/dashboard";
import { SUBJECTS } from "~/resources/views/admin/subjects.stories";

const { t } = STORY_CONTEXT.intl;

/** How many days each chart covers. */
const DAYS = 30;

/** A day in milliseconds. */
const DAY_MS = 24 * 60 * 60 * 1000;

/** Names a day as the charts do. */
const DAY_NAMES = new Intl.DateTimeFormat("en", {
	month: "short",
	day: "numeric",
	timeZone: "UTC",
});

/** The day counting began on a server that started this week. */
const FIRST_COUNTED = "Dec 6";

/**
 * One month's chart up to the stories' day.
 *
 * @param totalOf - The total of a day by its position, or `null` for one that was not counted.
 */
function chartOf(
	chart: "people" | "signIns" | "refused",
	totalOf: (index: number) => number | null,
): DailyChartProps {
	let days = Array.from({ length: DAYS }, (_, index) => {
		let date = new Date(STORY_NOW.getTime() - (DAYS - 1 - index) * DAY_MS);
		let day = DAY_NAMES.format(date);
		let total = totalOf(index);
		return {
			day: date.toISOString().slice(0, 10),
			total,
			label:
				total === null
					? t("admin.dashboard.charts.unknown", { day })
					: t("admin.dashboard.charts.day", { day, total: String(total) }),
		};
	});
	let counted = days.flatMap(({ total }) => (total === null ? [] : [total]));

	return {
		id: `dashboard-${chart}`,
		title: t(`admin.dashboard.charts.${chart}.title`),
		total: counted.reduce((sum, total) => sum + total, 0).toLocaleString("en"),
		description:
			chart === "people" || counted.length === DAYS
				? t(`admin.dashboard.charts.${chart}.description`, { days: DAYS })
				: t(`admin.dashboard.charts.${chart}.since`, { day: FIRST_COUNTED }),
		days,
		from: DAY_NAMES.format(new Date(STORY_NOW.getTime() - (DAYS - 1) * DAY_MS)),
		to: t("admin.dashboard.charts.today"),
		peak: t("admin.dashboard.charts.peak", { total: String(Math.max(...counted)) }),
	};
}

/** The three counts; the last has no list to open. */
function statsOf(clients: string, subjects: string, sessions: string) {
	return [
		{
			label: t("admin.dashboard.stats.clients.label"),
			value: clients,
			description: t("admin.dashboard.stats.clients.description"),
			href: "/admin/clients",
		},
		{
			label: t("admin.dashboard.stats.subjects.label"),
			value: subjects,
			description: t("admin.dashboard.stats.subjects.description"),
			href: "/admin/subjects",
		},
		{
			label: t("admin.dashboard.stats.sessions.label"),
			value: sessions,
			description: t("admin.dashboard.stats.sessions.description"),
		},
	];
}

/** One app of the ranking, its bar measured against the most used one. */
function appRow(id: string, name: string, people: number) {
	let share = people / 1284;
	return {
		id,
		name,
		logoUrl: share === 1 ? STORY_PICTURE : null,
		href: `/admin/clients/${id}`,
		people: t("admin.dashboard.apps.people", { count: people }),
		share,
	};
}

/** One way in, with how often it worked and was refused. */
function methodRow(
	method: "email" | "pwd" | "pop" | "fed" | "otp",
	accepted: string,
	refused: string,
) {
	return { method, name: t(`admin.dashboard.methods.names.${method}`), accepted, refused };
}

/** Where what needs attention about a person is dealt with. */
const VIEW_USER = {
	href: "/admin/subjects/0198c1f2-11aa-7c3a-9a44-1f0d2c9b7e02",
	action: t("admin.dashboard.attention.viewUser"),
};

/** One of each kind of thing that may need an administrator. */
const ATTENTION = [
	{
		title: t("admin.dashboard.attention.reset.title", { person: "Grace Hopper" }),
		detail: t("admin.dashboard.attention.reset.detail", { date: "Dec 13, 2026, 9:00 AM" }),
		...VIEW_USER,
	},
	{
		title: t("admin.dashboard.attention.passkey.title", {
			person: "Grace Hopper",
			passkey: "Work laptop",
		}),
		detail: t("admin.dashboard.attention.passkey.detail"),
		...VIEW_USER,
	},
	{
		title: t("admin.dashboard.attention.locked.title", { person: "Grace Hopper" }),
		detail: t("admin.dashboard.attention.locked.detail", { date: "Dec 10, 2026, 3:45 PM" }),
		...VIEW_USER,
	},
	{
		title: t("admin.dashboard.attention.secret.title", { client: "Reader", secret: "Staging" }),
		detail: t("admin.dashboard.attention.secret.detail", { days: 90 }),
		href: "/admin/clients/0198c1f2-7b1e-7c3a-9a44-1f0d2c9b7e55",
		action: t("admin.dashboard.attention.viewClient"),
	},
];

/** A server many people use every day. */
const BUSY = {
	attention: {
		title: t("admin.dashboard.attention.title"),
		empty: t("admin.dashboard.attention.empty"),
		items: ATTENTION,
	},
	stats: statsOf("12", "3,102", "4,876"),
	charts: [
		chartOf("people", (index) => (index * 7) % 11),
		chartOf("signIns", (index) => 40 + ((index * 17) % 53)),
		chartOf("refused", (index) => (index % 9 === 4 ? 14 : index % 3)),
	],
	methods: {
		title: t("admin.dashboard.methods.title"),
		description: t("admin.dashboard.methods.description", { days: DAYS }),
		empty: t("admin.dashboard.methods.empty"),
		columns: {
			method: t("admin.dashboard.methods.columns.method"),
			accepted: t("admin.dashboard.methods.columns.accepted"),
			refused: t("admin.dashboard.methods.columns.refused"),
		},
		rows: [
			methodRow("email", "1,031", "31"),
			methodRow("pop", "612", "2"),
			methodRow("pwd", "240", "31"),
			methodRow("fed", "87", "0"),
			methodRow("otp", "—", "5"),
		],
	},
	apps: {
		title: t("admin.dashboard.apps.title"),
		description: t("admin.dashboard.apps.description"),
		empty: t("admin.dashboard.apps.empty"),
		rows: [
			appRow("0198c1f2-7b1e-7c3a-9a44-1f0d2c9b7e55", "Reader", 1284),
			appRow("0198c1f2-7b1e-7c3a-9a44-1f0d2c9b7e57", "Uptime", 731),
			appRow(
				"0198c1f2-7b1e-7c3a-9a44-1f0d2c9b7e56",
				"Internal reporting for the analytical engine team",
				64,
			),
			appRow("0198c1f2-7b1e-7c3a-9a44-1f0d2c9b7e59", "Books", 1),
		],
	},
	people: {
		title: t("admin.dashboard.people.title"),
		all: t("admin.dashboard.people.all"),
		allHref: "/admin/subjects",
		rows: SUBJECTS,
	},
};

/** What the first card says when nothing is waiting. */
const NOTHING_WAITING = { ...BUSY.attention, items: [] };

export default {
	busy: () => <DashboardView {...BUSY} />,
	countingBegan: () => (
		<DashboardView
			{...BUSY}
			attention={NOTHING_WAITING}
			charts={[
				chartOf("people", (index) => (index * 7) % 11),
				chartOf("signIns", (index) => (index < 25 ? null : 40 + index)),
				chartOf("refused", (index) => (index < 25 ? null : index % 3)),
			]}
			methods={{
				...BUSY.methods,
				description: t("admin.dashboard.methods.since", { day: FIRST_COUNTED }),
				rows: [
					methodRow("email", "198", "3"),
					methodRow("pop", "96", "1"),
					methodRow("pwd", "41", "2"),
				],
			}}
		/>
	),
	newServer: () => (
		<DashboardView
			{...BUSY}
			attention={NOTHING_WAITING}
			stats={statsOf("1", "1", "1")}
			charts={[
				chartOf("people", (index) => (index === DAYS - 1 ? 1 : 0)),
				chartOf("signIns", () => 0),
				chartOf("refused", () => 0),
			]}
			methods={{ ...BUSY.methods, rows: [] }}
			apps={{ ...BUSY.apps, rows: [] }}
			people={{ ...BUSY.people, rows: SUBJECTS.slice(0, 1) }}
		/>
	),
} satisfies Stories;
