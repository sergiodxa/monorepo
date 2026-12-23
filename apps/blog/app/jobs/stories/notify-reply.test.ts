/**
 * Runs the reply job against a migrated database and a recording mail transport: whoever a
 * reply answers gets one email from Stories, with a link that stops them, and nobody gets one
 * for their own reply, a held one, a second approval, or after turning them off.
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
import { beforeEach, describe, expect, test, vi } from "vitest";

import type { BlogModels } from "~/app/models";

import { mail } from "~/app/initializers/mail";
import jobs from "~/app/jobs";
import { replyEmailsReader } from "~/app/services/stories/comment-emails";
import { importManuscript } from "~/app/services/stories/import";
import { readManuscript } from "~/app/services/stories/manuscript";
import { testDatabase } from "~/app/test/database";
import { bindModels, publishModels } from "~/app/test/models";
import { MAIL_FROM } from "~/config/mail";

/** The secret stop links are signed with here. */
const SECRET = "reply-secret";

/**
 * A Secrets Store read as the Workers runtime answers it: a callable that resolves when awaited
 * without being a `Promise`, so a caller that only checks for one never sees the value.
 */
function secretRead(): unknown {
	return new Proxy(() => {}, {
		get: (_target, property) => {
			let read = Promise.resolve(SECRET);
			return property === "then" ? read.then.bind(read) : undefined;
		},
	});
}

vi.doMock("cloudflare:workers", () => ({
	env: { COOKIE_SESSION_SECRET: { get: secretRead } },
}));

const { default: handler } = await import("~/app/jobs/stories/notify-reply");

let db: DataTable;
let models: BlogModels;
let transport: MemoryTransport;
let where: { story_id: string; chapter_id: string };

/** Adds a person who can comment. */
async function person(username: string, role: "admin" | "guest" = "guest"): Promise<string> {
	let user = unwrap(
		await models.users.create({
			subject_id: `subject-${username}`,
			role,
			email: `${username}@example.com`,
			avatar: "https://example.com/a.png",
			username,
			display_name: `The ${username}`,
		}),
	);
	return user.id;
}

/** Adds a comment by `user`, a reply when it names a `parent`. */
async function comment(
	user: string,
	body: string,
	parent: string | null = null,
	status: "published" | "pending" = "published",
): Promise<string> {
	let created = unwrap(
		await models.storyComments.create({
			...where,
			subject_type: "chapter",
			block_id: null,
			parent_id: parent,
			user_id: user,
			body,
			body_hash: body,
			status,
			ip_hash: null,
		}),
	);
	return created.id;
}

/** Runs the job for one reply. */
async function notify(commentId: string): Promise<void> {
	let ctx = createJobContext(jobs.stories.notifyReply, {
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

/** Who each email sent so far went to. */
function recipients(): Array<string | undefined> {
	return transport.messages.map((message) => message.to[0]?.email);
}

beforeEach(async () => {
	db = await testDatabase();
	models = bindModels(db);
	transport = new MemoryTransport();
	let story = unwrap(await models.stories.create({ slug: "dracaena", title: "Dracaena" }));
	unwrap(
		await importManuscript(
			models,
			story,
			unwrap(readManuscript("# Chapter One - First Year: The Match\n\nThe crowd roared.\n")),
		),
	);
	let past = new Date(Date.now() - 60_000).toISOString();
	unwrap(await models.stories.update(story.id, { published_at: past }));
	let chapter = (await models.chapters.inStory(story.id))[0]!;
	unwrap(await models.chapters.update(chapter.id, { status: "published", published_at: past }));
	where = { story_id: story.id, chapter_id: chapter.id };
});

describe("the reply job", () => {
	test("emails whoever wrote the comment, once, with a link that stops them", async () => {
		let roger = await person("roger");
		let author = await person("sergio", "admin");
		let question = await comment(roger, "Will you still post there? ||He wins||");
		let reply = await comment(author, "Yes, ||she|| said so", question);
		await notify(reply);
		await notify(reply);

		expect(recipients()).toEqual(["roger@example.com"]);
		let sent = transport.last!;
		expect(sent.from.name).toBe("Stories by sergiodxa");
		expect(sent.subject).toBe("The sergio replied to your comment on Chapter 1: The Match");
		expect(sent.text).toContain("Will you still post there? [spoiler]");
		expect(sent.text).toContain("Yes, [spoiler] said so");
		expect(sent.text).toContain(`#comment-${reply}`);
		expect(sent.headers["List-Unsubscribe-Post"]).toBe("List-Unsubscribe=One-Click");
		let token = /reply-emails\/([^>]+)>/.exec(sent.headers["List-Unsubscribe"]!)![1]!;
		expect(await replyEmailsReader(SECRET, decodeURIComponent(token))).toBe(roger);
		expect(await replyEmailsReader("another", decodeURIComponent(token))).toBeNull();
	});

	test("masks swearing in both comments it quotes", async () => {
		let roger = await person("roger");
		let author = await person("sergio", "admin");
		await notify(await comment(author, "Shit happens", await comment(roger, "Oh. Fuck.")));
		expect(transport.last!.text).toContain("S*** happens");
		expect(transport.last!.text).toContain("Oh. F***.");
	});

	test("goes to the person a reply names rather than to whoever started the thread", async () => {
		let roger = await person("roger");
		let salt = await person("salt");
		let luna = await person("luna");
		let start = await comment(roger, "What a match");
		await comment(salt, "Loved it", start);
		await notify(await comment(luna, "@salt me too", start));
		expect(recipients()).toEqual(["salt@example.com"]);

		await notify(await comment(luna, "@nobody here", start));
		expect(recipients()).toEqual(["salt@example.com", "roger@example.com"]);
	});

	test("goes to whoever else replied last when the thread's starter follows up", async () => {
		let roger = await person("roger");
		let salt = await person("salt");
		let luna = await person("luna");
		let start = await comment(roger, "What a match");
		await comment(luna, "Loved it", start);
		await comment(salt, "Me too", start);
		await comment(roger, "Right?", start);
		await notify(await comment(roger, "And that ending!", start));
		expect(recipients()).toEqual(["salt@example.com"]);
	});

	test("sends nothing for a held reply, their own, or one to the author", async () => {
		let roger = await person("roger");
		let salt = await person("salt");
		let author = await person("sergio", "admin");
		let question = await comment(roger, "Anyone?");
		await notify(await comment(salt, "Me", question, "pending"));
		await notify(await comment(roger, "Never mind", question));
		await notify(await comment(salt, "Thanks for writing", await comment(author, "Hello all")));
		expect(recipients()).toEqual([]);
	});

	test("sends nothing once they turned reply emails off, until they turn them on", async () => {
		let roger = await person("roger");
		let salt = await person("salt");
		let question = await comment(roger, "Anyone?");
		let reply = await comment(salt, "Me", question);
		await models.storyCommenters.setReplyEmails(roger, false);
		await notify(reply);
		expect(recipients()).toEqual([]);

		await models.storyCommenters.setReplyEmails(roger, true);
		await notify(reply);
		expect(recipients()).toEqual(["roger@example.com"]);
	});
});
