/**
 * Plans and performs account erasure for the daily deletion sweep. Owning a team destroys it
 * along with every other member's access, since this schema has no owner-transfer feature;
 * {@link planAccountErasure} previews that impact and {@link eraseAccount} performs it, ending billing first.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Billing } from "@sdxc/billing";
import type { Result } from "@sdxc/result";

import { failure, isFailure, success, unwrap } from "@sdxc/result";

import type { UptimeModels } from "~/app/models";

import { cancelSubscriptions } from "~/app/services/customer";

/** One team the subject owns, and therefore one team that deletion destroys. */
export interface OwnedTeamImpact {
	id: string;
	name: string;
	slug: string;
	/** Members other than the subject who lose access when this team goes. */
	otherMemberCount: number;
}

/** One team the subject belongs to but does not own, which survives their deletion. */
export interface JoinedTeamImpact {
	id: string;
	name: string;
	slug: string;
	role: "member" | "admin";
}

/**
 * What deleting this account would do, in the terms the confirmation has to state. The
 * other-member counts make the warning concrete while keeping other people's identities
 * out of a page about erasing one's own account.
 */
export interface AccountErasurePlan {
	ownedTeams: OwnedTeamImpact[];
	joinedTeams: JoinedTeamImpact[];
	/** Everyone other than the subject who loses a team, summed across the owned teams. */
	othersLosingAccess: number;
}

/**
 * One destroyed team and the people who lost it, snapshotted so they can be told. Carries
 * only the team name and the other members' subject ids, enough to ask the identity
 * provider for an address, and excludes the erased subject, who gets their own confirmation.
 */
export interface DeletedTeamNotice {
	/** Display name of the team that no longer exists. */
	teamName: string;
	/** Subjects other than the erased one who were members when it was deleted. */
	memberIds: string[];
}

/** What one completed erasure removed, for the sweep's log line. */
export interface AccountErasureReport {
	subjectId: string;
	/** Teams destroyed because the subject owned them. */
	teamsDeleted: number;
	/** Memberships given up in teams that survive. */
	membershipsRemoved: number;
	/** Subscriptions cancelled on this run; `0` on a re-run of an already-cancelled account. */
	subscriptionsRevoked: number;
	/**
	 * The destroyed teams that had other members, for the sweep to notify. Empty for a
	 * personal team nobody else joined, and also empty on a re-run of an already-erased
	 * account, since the membership rows it reads from are already gone by then.
	 */
	deletedTeams: DeletedTeamNotice[];
}

/**
 * Assembles the warning shown before anything is deleted. Splits memberships on
 * `owner_id`, the only fact that decides whether a team survives; an owned team's
 * `otherMemberCount` excludes the subject, so a personal team nobody else joined warns for `0`.
 */
export async function planAccountErasure(
	models: UptimeModels,
	subjectId: string,
): Promise<AccountErasurePlan> {
	let memberships = await models.teams.listWithRoleForSubject(subjectId);

	let ownedTeams: OwnedTeamImpact[] = [];
	let joinedTeams: JoinedTeamImpact[] = [];

	for (let { team, role, isOwner } of memberships) {
		if (!isOwner) {
			joinedTeams.push({ id: team.id, name: team.name, slug: team.slug, role });
			continue;
		}

		let members = await models.memberships.inTeam(team.id).all();
		ownedTeams.push({
			id: team.id,
			name: team.name,
			slug: team.slug,
			otherMemberCount: members.filter((member) => member.subject_id !== subjectId).length,
		});
	}

	return {
		ownedTeams,
		joinedTeams,
		othersLosingAccess: ownedTeams.reduce((total, team) => total + team.otherMemberCount, 0),
	};
}

/**
 * Cancels billing before erasing anything, aborting the whole run if billing cannot be
 * cancelled. Returns a failure instead of throwing, so the queued row survives as the retry;
 * the caller removes that row itself, once the confirmation mail is accepted.
 *
 * @param models - The models bound to the app database.
 * @param billing - The configured platform, used only to end the subject's subscriptions.
 * @param subjectId - The OIDC subject being erased.
 * @param address - The address captured with the request, used to find a trial lead and the
 * invitations to forget. `null` reads it from the billing platform, before billing ends.
 */
export async function eraseAccount(
	models: UptimeModels,
	billing: Billing,
	subjectId: string,
	address: string | null,
): Promise<Result<AccountErasureReport, Error>> {
	let known = address === null ? await billingAddress(billing, subjectId) : success(address);
	if (isFailure(known)) return known;
	let email = known.data;

	let revoked = await cancelBilling(billing, subjectId);
	if (isFailure(revoked)) return revoked;

	let memberships = await models.teams.listWithRoleForSubject(subjectId);
	let teamsDeleted = 0;
	let membershipsRemoved = 0;
	let deletedTeams: DeletedTeamNotice[] = [];

	for (let { team, isOwner } of memberships) {
		if (isOwner) {
			/**
			 * Who else is in this team is read while the team still exists, since the membership rows
			 * are the only record of it and deleting the team removes them along with everything else
			 * the team owns — which is what takes away their access.
			 */
			let others = (await models.memberships.inTeam(team.id).all())
				.map((member) => member.subject_id)
				.filter((memberId) => memberId !== subjectId);

			unwrap(await models.teams.delete(team.id));
			teamsDeleted++;
			if (others.length > 0) deletedTeams.push({ teamName: team.name, memberIds: others });
			continue;
		}

		await models.monitors
			.query()
			.where({ team_id: team.id, author_id: subjectId })
			.update({ author_id: team.owner_id });
		await models.memberships.remove(team.id, subjectId);
		membershipsRemoved++;
	}

	/**
	 * The local projection of the platform's state. Cancelling upstream leaves a row saying
	 * "revoked" about a person who no longer exists here, while the invoices that must survive
	 * stay on the platform's side.
	 */
	await models.subscriptions.query().where({ external_customer_id: subjectId }).delete();

	await models.trialConversions.query().where({ owner_id: subjectId }).delete();
	await models.supportVisits.query().where({ subject_id: subjectId }).delete();
	await models.supportVisits.query().where({ actor_id: subjectId }).delete();

	await models.userPreferences.query().where({ subject_id: subjectId }).delete();

	/**
	 * Pending invitations mentioning this person, in either direction: one addressed to them
	 * is personal data sitting in somebody else's team, and one they sent is an offer from an
	 * account being deleted. Accepted invites already vanished into a membership row.
	 */
	if (email !== null) await models.invites.query().where({ email }).delete();
	await models.invites.query().where({ sender_id: subjectId }).delete();

	/**
	 * A trial lead tied to this address is forgotten too, so erasure reaches data captured
	 * before any account existed. `forget` performs the same hard delete an unsubscribe does.
	 */
	let lead = email === null ? null : await models.leads.findByEmail(email);
	if (lead) await models.leads.forget(lead.id);

	return success({
		subjectId,
		teamsDeleted,
		membershipsRemoved,
		subscriptionsRevoked: revoked.data,
		deletedTeams,
	});
}

/**
 * The address the billing platform holds for a subject, `null` when it knows no such person. A
 * platform that cannot answer fails the erasure, so the address is looked up again tomorrow.
 */
async function billingAddress(
	billing: Billing,
	subjectId: string,
): Promise<Result<string | null, Error>> {
	let customer = await billing.customers.find({ externalId: subjectId });
	if (!isFailure(customer)) return success(customer.data.email);
	if (customer.error.code === "not_found") return success(null);
	return failure(new Error(`Could not read the customer ${subjectId}: ${customer.error.message}`));
}

/**
 * Ends every subscription the subject holds and reports how many. A refusal aborts the whole
 * erasure, since deleting the account while its billing keeps renewing is the one outcome
 * neither side can correct afterwards.
 */
async function cancelBilling(billing: Billing, subjectId: string): Promise<Result<number, Error>> {
	let cancelled = await cancelSubscriptions(billing, subjectId);

	if (isFailure(cancelled)) {
		return failure(
			new Error(`Could not cancel billing for ${subjectId}: ${cancelled.error.message}`),
		);
	}

	return cancelled;
}
