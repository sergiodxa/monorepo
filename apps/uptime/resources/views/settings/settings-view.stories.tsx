/**
 * The team settings: a full team seen by its owner, a new team seen by an admin, each refused
 * form, and the menus and dialogs of its rows open.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import type { TeamSettings } from "~/app/services/team-settings";

import {
	minutesAgo,
	refused,
	STORY_INTL,
	STORY_LOCALE,
	STORY_NOW,
	STORY_TEAM,
} from "~/app/test/stories";
import { DAY } from "~/app/test/story-records";
import TeamSettingsView from "~/resources/views/settings/settings-view";

const { t } = STORY_INTL;

/** One member's row, with the profile the identity provider holds for them. */
function person(id: string, displayName: string, emailAddress: string, role: "member" | "admin") {
	let at = minutesAgo(200 * DAY);
	return {
		membership: {
			id: `membership_${id}`,
			created_at: at,
			updated_at: at,
			subject_id: id,
			team_id: STORY_TEAM.id,
			role,
			last_daily_digest_at: null,
			last_weekly_digest_at: null,
		},
		subject: {
			id,
			createdAt: new Date(at),
			updatedAt: new Date(at),
			displayName,
			avatar: "",
			role: "user" as const,
			username: id,
			emailAddress,
		},
	};
}

/** The team's owner, an admin and a member with a long name. */
const PEOPLE = [
	person("subject_ada", "Ada Example", "ada@example.com", "admin"),
	person("subject_sam", "Sam Example", "sam@example.com", "admin"),
	person(
		"subject_long",
		"Maximiliana Featherstonehaugh-Example de la Torre",
		"maximiliana.featherstonehaugh@accounting.example.com",
		"member",
	),
];

/** A team with everything the page lists, and one member the identity provider no longer knows. */
const FULL: TeamSettings = {
	members: [
		...PEOPLE.map((entry) => entry.membership),
		person("subject_gone", "", "", "member").membership,
	],
	subjectsById: new Map(PEOPLE.map((entry) => [entry.subject.id, entry.subject])),
	pendingInvites: [
		{ id: "invite_new", email: "new.hire@example.com", days: 2 },
		{ id: "invite_old", email: "maximiliana.featherstonehaugh@accounting.example.com", days: 9 },
	].map(({ id, email, days }) => ({
		id,
		created_at: minutesAgo(days * DAY),
		updated_at: minutesAgo(days * DAY),
		accepted_at: null,
		sender_id: "subject_ada",
		team_id: STORY_TEAM.id,
		email,
	})),
	domains: [
		{
			id: "019ae1f0-0000-7000-8000-000000000001",
			hostname: "accounting-archive.example.com",
			verified_at: null,
		},
		{ id: "domain_verified", hostname: "example.com", verified_at: minutesAgo(30 * DAY) },
	].map((domain) => ({
		...domain,
		created_at: minutesAgo(31 * DAY),
		updated_at: minutesAgo(30 * DAY),
		team_id: STORY_TEAM.id,
	})),
};

/** What every state of the page is shown with: the owner looking at a full team. */
const PAGE = {
	settings: FULL,
	team: { ...STORY_TEAM, owner_id: "subject_ada" },
	viewer: { id: "subject_ada" },
	intl: STORY_INTL,
	locale: STORY_LOCALE,
	now: STORY_NOW,
};

export default {
	owner: () => <TeamSettingsView {...PAGE} />,
	adminOfANewTeam: () => (
		<TeamSettingsView
			{...PAGE}
			viewer={{ id: "subject_sam" }}
			settings={{ ...FULL, members: FULL.members.slice(0, 2), pendingInvites: [], domains: [] }}
		/>
	),
	profileRefused: () => (
		<TeamSettingsView
			{...PAGE}
			profileSubmission={refused(
				{ name: "", logo: "logo.png" },
				{
					name: t("page.settings.fieldErrors.name"),
					logo: t("page.settings.form.fields.logo.error"),
				},
			)}
		/>
	),
	inviteRefused: () => (
		<TeamSettingsView
			{...PAGE}
			inviteSubmission={refused(
				{ email: "sam@example" },
				{ email: t("actions.createInvite.errors.invalidEmail") },
			)}
		/>
	),
	domainRefused: () => (
		<TeamSettingsView
			{...PAGE}
			domainSubmission={refused(
				{ hostname: "https://example" },
				{ hostname: t("actions.addDomain.errors.invalidHostname") },
			)}
		/>
	),
	memberMenu: () => (
		<div data-story-press='[commandfor="member-menu-membership_subject_sam"]'>
			<TeamSettingsView {...PAGE} />
		</div>
	),
	domainMenu: () => (
		<div data-story-press='[commandfor="domain-menu-019ae1f0-0000-7000-8000-000000000001"]'>
			<TeamSettingsView {...PAGE} />
		</div>
	),
	deletingTheTeam: () => (
		<div data-story-press='[commandfor="delete-team"]'>
			<TeamSettingsView {...PAGE} />
		</div>
	),
} satisfies Stories;
