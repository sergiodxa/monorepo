/**
 * Runs the new-comment job against a migrated database and a recording mail transport: a
 * reader's comment on a paragraph mails the author the paragraph, the comment and a link
 * straight to it, a held one says it waits for review, and the author's own sends nothing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Database as DataTable } from "remix/data-table";

import { Database } from "@sdxc/database-middleware";
import { createJobContext, Job } from "@sdxc/jobs";
import { Mailer } from "@sdxc/mail";
import { MemoryTransport } from "@sdxc/mail/memory";
import { CurrentMailer } from "@sdxc/mail/middleware/jobs";
import { unwrap } from "@sdxc/result";
import { beforeEach, describe, expect, test } from "vitest";

import { mail } from "~/app/initializers/mail";
import jobs from "~/app/jobs";
import handler from "~/app/jobs/stories/notify-comment";
import { importManuscript } from "~/app/services/stories/import";
import { readManuscript } from "~/app/services/stories/manuscript";
import { testDatabase } from "~/app/test/database";
import { seedAuthor } from "~/app/test/fixtures";
import { bindModels, publishModels } from "~/app/test/models";
import { MAIL_FROM } from "~/config/mail";
import { blockAnchor } from "~/resources/components/stories/story-block";

let db: DataTable;
let transport: MemoryTransport;
let comment: (fields: { status?: "published" | "pending"; isAuthor?: boolean }) => Promise<string>;
let paragraph = "";

beforeEach(async () => {
	db = await testDatabase();
	transport = new MemoryTransport();
	let models = bindModels(db);
	let user = await seedAuthor(db);
	let story = unwrap(
		await models.stories.create({
			slug: "dracaena",
			title: "Dracaena Malfoy and The Boy Who Lived",
		}),
	);
	unwrap(
		await importManuscript(
			models,
			story,
			unwrap(
				readManuscript("# Chapter One - First Year: Madam Malkin's\n\nThe shop smelled of wool.\n"),
			),
		),
	);
	let chapter = (await models.chapters.inStory(story.id))[0]!;
	let block = (await models.chapterBlocks.inChapter(chapter.id))[0]!;
	paragraph = block.id;
	comment = async ({ status = "published", isAuthor = false }) =>
		unwrap(
			await models.storyComments.create({
				subject_type: "chapter",
				story_id: story.id,
				chapter_id: chapter.id,
				block_id: block.id,
				parent_id: null,
				user_id: user,
				is_author: isAuthor,
				body: "Wool, of course it smelled of wool.",
				body_hash: "hash",
				quote: "The shop smelled of wool.",
				status,
				review_reason: status === "pending" ? "new-commenter" : null,
				spam_score: 0,
				spam_signals: "[]",
				ip_hash: null,
			}),
		).id;
});

/** Runs the job for one comment with a mailer over the recording transport. */
async function notify(commentId: string): Promise<void> {
	let ctx = createJobContext(jobs.stories.notifyComment, {
		id: "m",
		attempts: 1,
		input: { commentId },
	});
	ctx.set(Database, db, { property: "db" });
	publishModels(ctx, db);
	ctx.set(CurrentMailer, new Mailer({ transport, from: MAIL_FROM, mail }), { property: "email" });
	try {
		await handler(ctx);
	} catch (error) {
		if (!(error instanceof Job.Ack)) throw error;
	}
}

describe("the new-comment email", () => {
	test("quote the paragraph and the comment, and link straight to the comment", async () => {
		let id = await comment({});
		await notify(id);

		expect(transport.messages).toHaveLength(1);
		expect(transport.last?.subject).toMatch(/commented on Chapter 1: Madam Malkin's$/);
		expect(transport.last?.text).toContain("The shop smelled of wool.");
		expect(transport.last?.text).toContain("Wool, of course it smelled of wool.");
		expect(transport.last?.text).toContain(
			`https://sergiodxa.com/stories/dracaena/1-madam-malkins/comments?block=${blockAnchor(paragraph)}&comment=${id}#comment-${id}`,
		);
	});

	test("come from Stories, whatever sender the other jobs default to", async () => {
		await notify(await comment({}));

		expect(transport.last?.from).toEqual({
			email: "stories@support.sergiodxa.com",
			name: "Stories by sergiodxa",
		});
	});

	test("say a held comment waits for review", async () => {
		await notify(await comment({ status: "pending" }));

		expect(transport.last?.subject).toMatch(/^\[Held\] /);
		expect(transport.last?.text).toContain("https://sergiodxa.com/cms/comments");
	});

	test("send nothing for the author's own comment", async () => {
		await notify(await comment({ isAuthor: true }));

		expect(transport.messages).toHaveLength(0);
	});
});
