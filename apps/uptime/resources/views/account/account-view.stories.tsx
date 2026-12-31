/**
 * The account settings: usual, in no team, with a deletion queued, with a team name refused, and
 * with the dialog that confirms deleting the account open.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import type { AccountOverview } from "~/app/services/account-overview";

import { minutesAgo, refused, STORY_INTL, STORY_LOCALE, STORY_TEAM } from "~/app/test/stories";
import { DAY, LONG_NAME } from "~/app/test/story-records";
import AccountView from "~/resources/views/account/account-view";

/** A team the viewer belongs to. */
function team(id: string, name: string) {
	let at = minutesAgo(200 * DAY);
	return {
		id,
		name,
		slug: id,
		logo: null,
		owner_id: "subject_ada",
		created_at: at,
		updated_at: at,
	};
}

/** An account that owns two teams and joined two, with one digest turned off. */
const OVERVIEW: AccountOverview = {
	memberships: [
		{ team: team("acme", "Acme"), role: "admin", isOwner: true },
		{ team: team("side", "Side project"), role: "admin", isOwner: true },
		{ team: team("client", "Client"), role: "admin", isOwner: false },
		{ team: team("archive", LONG_NAME), role: "member", isOwner: false },
	],
	preferences: {
		id: "preferences_ada",
		created_at: minutesAgo(90 * DAY),
		updated_at: minutesAgo(90 * DAY),
		subject_id: "subject_ada",
		preferred_language: "es",
		unsubscribed_emails: ["teamDailyDigest"],
	},
	plan: {
		ownedTeams: [
			{ id: "acme", name: "Acme", slug: "acme", otherMemberCount: 3 },
			{ id: "side", name: "Side project", slug: "side", otherMemberCount: 0 },
		],
		joinedTeams: [{ id: "client", name: "Client", slug: "client", role: "admin" }],
	},
	queuedDeletion: null,
};

/** What every state of the page is shown with. */
const PAGE = {
	overview: OVERVIEW,
	viewer: { name: "Ada Example", email: "ada@example.com", avatar: null },
	portalHref: "https://auth.example.com/portal",
	team: STORY_TEAM,
	intl: STORY_INTL,
	locale: STORY_LOCALE,
};

export default {
	usual: () => <AccountView {...PAGE} />,
	noTeams: () => (
		<AccountView
			{...PAGE}
			overview={{
				memberships: [],
				preferences: null,
				plan: { ownedTeams: [], joinedTeams: [] },
				queuedDeletion: null,
			}}
		/>
	),
	deletionQueued: () => (
		<AccountView
			{...PAGE}
			overview={{
				...OVERVIEW,
				queuedDeletion: {
					id: "deletion_ada",
					created_at: minutesAgo(60),
					subject_id: "subject_ada",
					email: "ada@example.com",
					requested_at: minutesAgo(60),
					purged_at: null,
				},
			}}
		/>
	),
	teamRefused: () => (
		<AccountView
			{...PAGE}
			createTeamSubmission={refused(
				{ name: "" },
				{ name: STORY_INTL.t("actions.createTeam.errors.name") },
			)}
		/>
	),
	leavingATeam: () => (
		<div data-story-press='[commandfor="leave-team-archive"]'>
			<AccountView {...PAGE} />
		</div>
	),
	deletingTheAccount: () => (
		<div data-story-press='[commandfor="request-account-deletion"]'>
			<AccountView {...PAGE} />
		</div>
	),
} satisfies Stories;
