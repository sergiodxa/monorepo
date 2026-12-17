/**
 * Daily totals of sign-ins, one row per UTC day and way in, for the admin dashboard. Sessions
 * cannot answer this: they are deleted when they end, and a refused sign-in never opens one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ModelRow } from "@sdxc/data-model";

import { createModel } from "@sdxc/data-model";
import { generateUUID } from "@sdxc/uuid/v7";
import { gte, sql } from "remix/data-table";

import type { SelectSignInDay } from "~/database/schema";

import { signInDays } from "~/database/schema";

/**
 * A way in: a code by email, a password, a passkey, another provider, or an authenticator's code.
 * The last one follows another, so it only ever counts refusals.
 */
export type CountedMethod = SelectSignInDay["method"];

/** The UTC day an instant falls on, as rows name it. */
export function dayOf(instant: number): string {
	return new Date(instant).toISOString().slice(0, 10);
}

export const SignInDays = createModel(signInDays, {
	generateId: generateUUID,

	methods: {
		/** Adds one to a day's total in a single statement, so simultaneous sign-ins all count. */
		async record(
			method: CountedMethod,
			outcome: "accepted" | "refused",
			now: number,
		): Promise<void> {
			let accepted = outcome === "accepted" ? 1 : 0;
			await this.db.exec(sql`
				insert into "sign_in_days"
					("id", "created_at", "updated_at", "day", "method", "accepted", "refused")
				values (${generateUUID()}, ${now}, ${now}, ${dayOf(now)}, ${method}, ${accepted}, ${1 - accepted})
				on conflict ("day", "method") do update set
					"updated_at" = excluded."updated_at",
					"accepted" = "accepted" + excluded."accepted",
					"refused" = "refused" + excluded."refused"
			`);
		},

		/** Every total from a day on, oldest first. */
		since(day: string) {
			return this.query().where(gte("day", day)).orderBy("day", "asc").all();
		},

		/** The first day anything was counted, or `null` when nothing was. */
		async firstDay(): Promise<string | null> {
			return (await this.query().orderBy("day", "asc").first())?.day ?? null;
		},
	},
});

/** One day's totals for one way in, as reads return them. */
export type SignInDay = ModelRow<typeof SignInDays>;

export default SignInDays;
