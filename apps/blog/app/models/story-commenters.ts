/**
 * Each commenter's standing: whether their clean comments publish at once, and how many of
 * theirs were approved. Every write is one statement, so moderators approving at the same
 * moment each count.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ModelRow } from "@sdxc/data-model";

import { createModel } from "@sdxc/data-model";
import { sql } from "remix/data-table";

import type { SelectStoryCommenter } from "~/database/schema";

import { storyCommenters } from "~/database/schema";

/** Approved comments that make a commenter trusted. */
export const TRUSTED_AFTER = 3;

/** How far a commenter is trusted. */
export type CommenterTrust = SelectStoryCommenter["trust"];

export const StoryCommenters = createModel(storyCommenters, {
	optional: ["trust", "approved_count", "reply_emails"],

	methods: {
		/** A person's trust; someone who never commented is `new`. */
		async trustOf(userId: string): Promise<CommenterTrust> {
			let row = await this.find(userId);
			return row?.trust ?? "new";
		},

		/**
		 * Counts one approved comment, making the commenter trusted at {@link TRUSTED_AFTER}; a
		 * person approved before they had a row gets one.
		 */
		async recordApproval(userId: string): Promise<void> {
			let now = new Date().toISOString();
			await this.db.exec(sql`
				insert into "story_commenters" ("user_id", "trust", "approved_count", "created_at", "updated_at")
				values (${userId}, 'new', 1, ${now}, ${now})
				on conflict ("user_id") do update set
					"approved_count" = "approved_count" + 1,
					"trust" = case when "approved_count" + 1 >= ${TRUSTED_AFTER} then 'trusted' else "trust" end,
					"updated_at" = ${now}
			`);
		},

		/** Whether a person wants an email when someone replies to them, which starts as yes. */
		async wantsReplyEmails(userId: string): Promise<boolean> {
			let row = await this.find(userId);
			return row === null || Boolean(row.reply_emails);
		},

		/** Turns a person's reply emails on or off; sent again, it changes nothing. */
		async setReplyEmails(userId: string, on: boolean): Promise<void> {
			let now = new Date().toISOString();
			let value = on ? 1 : 0;
			await this.db.exec(sql`
				insert into "story_commenters" ("user_id", "reply_emails", "created_at", "updated_at")
				values (${userId}, ${value}, ${now}, ${now})
				on conflict ("user_id") do update set "reply_emails" = ${value}, "updated_at" = ${now}
			`);
		},

		/** Drops a commenter back to `new` with nothing approved, after a comment of theirs was spam. */
		async recordSpam(userId: string): Promise<void> {
			let now = new Date().toISOString();
			await this.db.exec(sql`
				insert into "story_commenters" ("user_id", "trust", "approved_count", "created_at", "updated_at")
				values (${userId}, 'new', 0, ${now}, ${now})
				on conflict ("user_id") do update set
					"approved_count" = 0, "trust" = 'new', "updated_at" = ${now}
			`);
		},
	},
});

/** A commenter's standing, as reads return it. */
export type StoryCommenter = ModelRow<typeof StoryCommenters>;

export default StoryCommenters;
