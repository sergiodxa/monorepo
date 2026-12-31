/**
 * The list of users: a few with an admin among them, one page of many, and a search that finds
 * somebody or nobody.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import type { AdminView } from "~/app/http/view-models/admin";

import { STORY_CONTEXT, STORY_PICTURE } from "~/app/test/stories";
import { paginationOf } from "~/resources/views/admin/pagination.stories";
import SubjectsView from "~/resources/views/admin/subjects";

const { t } = STORY_CONTEXT.intl;

/** The list's own address. */
const LIST_URL = "https://auth.example.com/admin/subjects";

/** One user of the list. */
function subjectRow(
	subject: Pick<
		AdminView.SubjectRow,
		"id" | "displayName" | "username" | "emailAddress" | "createdAt"
	>,
	role: "user" | "admin" = "user",
): AdminView.SubjectRow {
	return {
		...subject,
		role,
		avatar: STORY_PICTURE,
		letter: subject.displayName.charAt(0),
		href: `/admin/subjects/${subject.id}`,
		editHref: `/admin/subjects/${subject.id}/edit`,
	};
}

/** An admin, a user, and one whose name and address are longer than their row. */
export const SUBJECTS = [
	subjectRow(
		{
			id: "0198c1f2-11aa-7c3a-9a44-1f0d2c9b7e01",
			displayName: "Ada Lovelace",
			username: "ada",
			emailAddress: "ada@example.com",
			createdAt: "Dec 9, 2026",
		},
		"admin",
	),
	subjectRow({
		id: "0198c1f2-11aa-7c3a-9a44-1f0d2c9b7e02",
		displayName: "Grace Hopper",
		username: "grace",
		emailAddress: "grace@example.com",
		createdAt: "Dec 7, 2026",
	}),
	subjectRow({
		id: "0198c1f2-11aa-7c3a-9a44-1f0d2c9b7e03",
		displayName: "Pablo Diego José Francisco de Paula Juan Nepomuceno Crispín Ruiz y Picasso",
		username: "pablo-diego-jose-francisco-de-paula",
		emailAddress: "pablo.diego.jose.francisco.de.paula.juan.nepomuceno@paintings.example.com",
		createdAt: "Nov 30, 2026",
	}),
];

/** The search with nothing typed in it. */
const SEARCH = {
	url: new URL(LIST_URL),
	locale: "en",
	label: t("admin.subjects.search.label"),
	placeholder: t("admin.subjects.search.placeholder"),
	clear: t("admin.subjects.search.clear"),
	clearHref: null,
	status: null,
};

/** The props every state of the list shares. */
const LIST = {
	search: SEARCH,
	labels: {
		empty: {
			title: t("admin.subjects.empty.title"),
			description: t("admin.subjects.empty.description"),
		},
		columns: {
			name: t("admin.subjects.table.name"),
			username: t("admin.subjects.form.username.label"),
			createdAt: t("admin.subjects.table.createdAt"),
			actions: t("admin.subjects.table.actions"),
		},
		actions: {
			edit: t("admin.subjects.actions.edit"),
			more: t("admin.subjects.actions.more"),
		},
		admin: t("admin.subjects.roles.admin"),
	},
};

export default {
	few: () => (
		<SubjectsView
			{...LIST}
			subjects={SUBJECTS}
			pagination={paginationOf("/admin/subjects", 1, 3)}
		/>
	),
	manyPages: () => (
		<SubjectsView
			{...LIST}
			subjects={Array.from({ length: 10 }, (_, index) =>
				subjectRow({
					id: `0198c1f2-11aa-7c3a-9a44-1f0d2c9b7f${String(index).padStart(2, "0")}`,
					displayName: `Reader ${String(index + 81)}`,
					username: `reader-${String(index + 81)}`,
					emailAddress: `reader-${String(index + 81)}@example.com`,
					createdAt: "Sep 9, 2026",
				}),
			)}
			pagination={paginationOf("/admin/subjects", 9, 184)}
		/>
	),
	found: () => (
		<SubjectsView
			{...LIST}
			subjects={SUBJECTS.slice(1, 2)}
			pagination={paginationOf("/admin/subjects", 1, 1)}
			search={{
				...SEARCH,
				url: new URL(`${LIST_URL}?q=grace`),
				clearHref: "/admin/subjects",
				status: t("admin.subjects.search.found", { count: 1 }),
			}}
		/>
	),
	noMatches: () => (
		<SubjectsView
			{...LIST}
			subjects={[]}
			pagination={paginationOf("/admin/subjects", 1, 0)}
			search={{
				...SEARCH,
				url: new URL(`${LIST_URL}?q=charles`),
				clearHref: "/admin/subjects",
				status: t("admin.subjects.search.found", { count: 0 }),
			}}
			labels={{
				...LIST.labels,
				empty: {
					title: t("admin.subjects.search.empty.title", { search: "charles" }),
					description: t("admin.subjects.search.empty.description"),
				},
			}}
		/>
	),
} satisfies Stories;
