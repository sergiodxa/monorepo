/**
 * The people who sign in to the blog: lookups by the identifiers a login carries, and the
 * reconciliation of an auth provider's profile into a local account, which links an
 * existing account by email only when the provider verified that address.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ModelRow } from "@sdxc/data-model";
import type { Result } from "@sdxc/result";

import { createModel } from "@sdxc/data-model";
import { failure, isFailure, success } from "@sdxc/result";
import { generateUUID } from "@sdxc/uuid/v7";

import type { SelectUser } from "~/database/schema";

import { posts, users } from "~/database/schema";

/** The profile fields a login reads from the auth provider. */
export interface AuthProfile {
	/** The provider's stable identifier for the person, which links every later login. */
	subjectId: string;
	email: string;
	/** Whether the provider vouches the person controls `email`, which linking requires. */
	emailVerified: boolean;
	avatar: string;
	username: string;
	displayName: string;
}

/**
 * A first login refused because its email names an existing account and the provider has
 * not verified the person controls that address, so the account stays with its owner.
 */
export class UnverifiedEmailError extends Error {
	override name = "UnverifiedEmailError";
}

/** A login whose account could not be written, with the write's failure as `cause`. */
export class UserSaveError extends Error {
	override name = "UserSaveError";
}

export const Users = createModel(users, {
	generateId: generateUUID,
	optional: ["role"],

	methods: {
		findByEmail(email: string) {
			return this.findBy({ email });
		},

		findBySubjectId(subjectId: string) {
			return this.findBy({ subject_id: subjectId });
		},

		findByUsername(username: string) {
			return this.findBy({ username });
		},

		/**
		 * Forgets the person behind a deleted account, answering whether one was held. Deleting a row
		 * deletes its posts, so the row of an admin, or of anyone who ever wrote, is emptied instead:
		 * nothing personal stays in it and nobody can sign in as it.
		 */
		async forget(subjectId: string): Promise<boolean> {
			let user = await this.findBy({ subject_id: subjectId });
			if (user === null) return false;

			let wrote = await this.db.query(posts).where({ author_id: user.id }).exists();
			if (user.role !== "admin" && !wrote) {
				let guest = this.query().where({ id: user.id, role: "guest" });
				return (await guest.delete()).affectedRows > 0;
			}

			let forgotten = await this.update(user.id, {
				subject_id: null,
				role: "guest",
				email: `deleted-${user.id}@deleted.invalid`,
				avatar: "",
				username: `deleted-${user.id}`,
				display_name: "Deleted account",
			});
			if (isFailure(forgotten)) throw forgotten.error;
			return true;
		},

		/**
		 * Links a login to its account: by subject id first, then by email for a first login,
		 * which claims an existing account only when the provider verified the address. A
		 * person matching no account becomes a guest; a known one gets the profile's fields.
		 */
		async findOrCreateFromAuthProfile(
			profile: AuthProfile,
		): Promise<Result<SelectUser, UnverifiedEmailError | UserSaveError>> {
			let existing = await this.findBy({ subject_id: profile.subjectId });

			if (existing === null) {
				existing = await this.findBy({ email: profile.email });
				if (existing !== null && !profile.emailVerified) {
					return failure(new UnverifiedEmailError("The email names an account it cannot claim"));
				}
			}

			let fields = {
				subject_id: profile.subjectId,
				email: profile.email,
				avatar: profile.avatar,
				username: profile.username,
				display_name: profile.displayName,
			};

			let saved =
				existing === null
					? await this.create({ ...fields, role: "guest" })
					: await this.update(existing.id, fields);

			if (isFailure(saved)) {
				return failure(new UserSaveError("The account could not be saved", { cause: saved.error }));
			}
			return success(saved.data);
		},
	},
});

/** A signed-in person, as reads return them. */
export type User = ModelRow<typeof Users>;

export default Users;
