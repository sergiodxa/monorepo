/**
 * Plans and performs account erasure for the daily deletion sweep. A team the person owns goes
 * to another member, and one they have alone is deleted with them. {@link planAccountErasure}
 * previews that and {@link eraseAccount} performs it, ending billing first.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Billing } from "@sdxc/billing";
import type { Result } from "@sdxc/result";

import { failure, isFailure, success, unwrap } from "@sdxc/result";

import type { UptimeModels } from "~/app/models";

import { cancelSubscriptions } from "~/app/services/customer";

/** One team the subject owns: handed over when others are in it, deleted when nobody is. */
export interface OwnedTeamImpact {
	id: string;
	name: string;
	slug: string;
	/** Members other than the subject, one of whom becomes the owner. */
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
}

/**
 * One team that changed hands, so its new owner can be told. Once the erasure is over nothing
 * stored says the team was ever somebody else's.
 */
export interface HandedOverTeam {
	name: string;
	slug: string;
	newOwnerId: string;
	/** Whether the new owner already subscribes, so the team's checks go on, billed to them. */
	subscribed: boolean;
}

/** What one completed erasure removed, for the sweep's log line. */
export interface AccountErasureReport {
	subjectId: string;
	/** Teams deleted because the subject was alone in them. */
	teamsDeleted: number;
	/** Memberships given up in teams somebody else owns. */
	membershipsRemoved: number;
	/** Subscriptions cancelled on this run; `0` on a re-run of an already-cancelled account. */
	subscriptionsRevoked: number;
	/** The teams that changed hands on this run; empty on a re-run of an erased account. */
	handedOverTeams: HandedOverTeam[];
}

/**
 * Assembles the warning shown before anything is deleted. Splits memberships on
 * `owner_id`; an owned team's `otherMemberCount` excludes the subject, so `0` is a team that
 * is deleted and anything above it is one that gets a new owner.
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

	return { ownedTeams, joinedTeams };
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
	let handedOverTeams: HandedOverTeam[] = [];

	/**
	 * The plan that paid for these teams' checks just ended, so they stop before any team
	 * changes hands: a run cut short leaves a team waiting for its new owner's plan.
	 */
	await models.subscriptions.applyEntitlement(subjectId, false);

	for (let { team, isOwner } of memberships) {
		if (isOwner) {
			let newOwnerId = await models.memberships.successorOf(team);
			if (newOwnerId === null) {
				unwrap(await models.teams.delete(team.id));
				teamsDeleted++;
				continue;
			}

			await models.teams.handOver(team, newOwnerId);
			let subscribed = await models.subscriptions.isActive(newOwnerId);
			if (subscribed) await models.subscriptions.applyEntitlement(newOwnerId, true);
			handedOverTeams.push({ name: team.name, slug: team.slug, newOwnerId, subscribed });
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
		handedOverTeams,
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
