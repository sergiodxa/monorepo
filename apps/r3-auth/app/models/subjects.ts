/**
 * The people who can sign in: lookup by email, the oldest-first listing the admin screens
 * page through, and the writes login flows and administration share, so both read one
 * description of who a subject is and how a new one gets its id.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ModelRow } from "@sdxc/data-model";

import { Hex, randomBytes } from "@sdxc/crypto";
import { createModel } from "@sdxc/data-model";
import { generateUUID } from "@sdxc/uuid/v7";
import { ilike, inList, lte, or } from "remix/data-table";

import { accountNumber, readAccountNumber } from "~/app/services/account-number";
import { subjects } from "~/database/schema";

/** Random bytes behind the ending of a username already taken, written as four hex digits. */
const USERNAME_SUFFIX_BYTES = 2;

/** One page of a listing, as the admin screens request it. */
export interface PageWindow {
	limit: number;
	offset: number;
}

export const Subjects = createModel(subjects, {
	generateId: generateUUID,
	optional: ["role"],

	scopes: {
		/**
		 * The people whose name, username or email contains a term in any letter case, or whose id
		 * is the term or one of `ids`. `_` and `%` stay wildcards, so a term with one may also match
		 * a near miss.
		 */
		matching: (query, term: string, ids: readonly string[]) =>
			query.where(
				or(
					ilike("display_name", `%${term}%`),
					ilike("username", `%${term}%`),
					ilike("email_address", `%${term}%`),
					inList("id", [term, ...ids]),
				),
			),
	},

	methods: {
		/** The subject registered under an address, or `null` when nobody registered it. */
		findByEmail(emailAddress: string) {
			return this.findBy({ email_address: emailAddress });
		},

		/**
		 * The subject registered under an address in any letter case, or `null`. Addresses
		 * created before sign-in by code kept the case their provider sent, so a lowercased
		 * address still finds them. `ilike` narrows the read and an exact lowercase comparison
		 * decides, since `_` and `%` in an address are wildcards to `ilike`.
		 */
		async findByEmailIgnoringCase(emailAddress: string) {
			let wanted = emailAddress.toLowerCase();
			let candidates = await this.query().where(ilike("email_address", wanted)).all();
			return candidates.find((row) => row.email_address.toLowerCase() === wanted) ?? null;
		},

		/**
		 * Ends every sign-in this subject has proved and not finished, in any browser. Called with
		 * each revocation of sessions, so one waiting on a step cannot open a session afterwards.
		 */
		async endHeldSignIns(id: string, now: number): Promise<void> {
			await this.query().where({ id }).update({ sign_ins_ended_at: now });
		},

		/** Sets when an account can be erased, or with `null` keeps it. */
		async setDeletion(id: string, deletesAt: number | null): Promise<void> {
			await this.query().where({ id }).update({ deletes_at: deletesAt });
		},

		/** The accounts whose time to change their mind is over. */
		dueForDeletion(now: number) {
			return this.query().where(lte("deletes_at", now)).orderBy("deletes_at", "asc").all();
		},

		/** The subject with a username, or `null`, compared exactly as the unique index does. */
		findByUsername(username: string) {
			return this.findBy({ username });
		},

		/**
		 * Records the picture this server hosts, or that there is none. Either answer replaces a
		 * picture hosted elsewhere, so its address is cleared with it, and ends any check.
		 */
		async setAvatar(id: string, avatar: { uploadedAt: number | null }): Promise<void> {
			await this.query().where({ id }).update({
				avatar: "",
				avatar_uploaded_at: avatar.uploadedAt,
				avatar_waiting_at: null,
				avatar_refused_at: null,
			});
		},

		/** Records a picture only its owner sees until it is checked. Everyone else's stays. */
		async holdAvatar(id: string, uploadedAt: number): Promise<void> {
			await this.query()
				.where({ id })
				.update({ avatar_waiting_at: uploadedAt, avatar_refused_at: null });
		},

		/**
		 * Makes the waiting picture the one everybody sees, only while it is still the one waiting.
		 *
		 * @returns Whether it was; `false` means the person replaced or removed it first.
		 */
		async releaseAvatar(id: string, uploadedAt: number): Promise<boolean> {
			let result = await this.query()
				.where({ id, avatar_waiting_at: uploadedAt })
				.update({ avatar: "", avatar_uploaded_at: uploadedAt, avatar_waiting_at: null });
			return result.affectedRows === 1;
		},

		/** Ends the wait of a picture that cannot be used, only while it is still the one waiting. */
		async refuseAvatar(id: string, uploadedAt: number): Promise<void> {
			await this.query()
				.where({ id, avatar_waiting_at: uploadedAt })
				.update({ avatar_waiting_at: null, avatar_refused_at: Date.now() });
		},

		/** Forgets that a picture was refused, once its owner saw it and kept the one they had. */
		async dismissRefusedAvatar(id: string): Promise<void> {
			await this.query().where({ id }).update({ avatar_refused_at: null });
		},

		/** The accounts whose picture has waited for its check since before `time`. */
		withAvatarWaitingSince(time: number) {
			return this.query().where(lte("avatar_waiting_at", time)).all();
		},

		/**
		 * Records a hosted copy of the picture at `address`, only while that address is still the
		 * account's picture.
		 *
		 * @returns Whether it was; `false` means the person chose or removed a picture first.
		 */
		async adoptAvatar(id: string, address: string, uploadedAt: number): Promise<boolean> {
			let result = await this.query()
				.where({ id, avatar: address, avatar_uploaded_at: null })
				.update({ avatar: "", avatar_uploaded_at: uploadedAt });
			return result.affectedRows === 1;
		},

		/**
		 * Whether somebody else holds a username in any letter case, since a name saved before all
		 * were lowercase would pass for its lowercase twin.
		 *
		 * @param exceptId - The account asking, whose own name is free to it.
		 */
		async usernameTaken(username: string, exceptId?: string): Promise<boolean> {
			let rows = await this.query().where(ilike("username", username)).all();
			return rows.some(
				(row) => row.id !== exceptId && row.username.toLowerCase() === username.toLowerCase(),
			);
		},

		/**
		 * The username wanted when it is free, or the same one with a short random ending, so
		 * a name somebody else holds never stops an account from being created.
		 */
		async freeUsername(wanted: string): Promise<string> {
			let username = wanted;
			while (await this.usernameTaken(username)) {
				username = `${wanted}-${Hex.encode(randomBytes(USERNAME_SUFFIX_BYTES))}`;
			}
			return username;
		},

		/**
		 * The ids of the accounts with the number a term is, none when it is not one. Numbers are
		 * computed, so this reads every id, as any search here reads every row.
		 */
		async numbered(term: string): Promise<string[]> {
			let wanted = readAccountNumber(term);
			if (wanted === null) return [];
			let rows = await this.query().select("id").all();
			return rows.flatMap(({ id }) => (accountNumber(id) === wanted ? [id] : []));
		},

		/**
		 * One page of subjects oldest first, so a page number keeps pointing at the same people.
		 *
		 * @param term - Keeps only the people it matches; empty keeps everyone.
		 */
		async page(window: PageWindow, term = "") {
			let ids = await this.numbered(term);
			return await (term ? this.matching(term, ids) : this.query())
				.orderBy("created_at", "asc")
				.limit(window.limit)
				.offset(window.offset)
				.all();
		},

		/** How many subjects a term matches, or how many there are when it is empty. */
		async countMatching(term: string): Promise<number> {
			let ids = await this.numbered(term);
			return await (term ? this.matching(term, ids) : this.query()).count();
		},
	},
});

/** A registered subject, as reads return it. */
export type Subject = ModelRow<typeof Subjects>;

export default Subjects;
