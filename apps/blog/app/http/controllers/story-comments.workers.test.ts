/**
 * Tests readers' comments through the real router and D1: writing needs a session, a chapter
 * readers cannot open takes none, a held comment shows only to its writer and the CMS, a write
 * from a frame comes back as the reader's thread, edits close after fifteen minutes, a deleted
 * comment with replies stays as `[deleted]`, and another site's form is refused.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Database } from "remix/data-table";

import { unwrap } from "@sdxc/result";
import { generateUUID } from "@sdxc/uuid/v4";
import { env } from "cloudflare:test";
import { beforeAll, describe, expect, test, vi } from "vitest";

import type { BlogModels } from "~/app/models";

import { PUBLISHED_COMMENTS } from "~/app/initializers/cache";
import { commentHoneypot } from "~/app/initializers/comment-honeypot";
import { jobQueue } from "~/app/initializers/queue";
import { createWebRouter } from "~/app/initializers/router";
import { replyEmailsUrl } from "~/app/services/stories/comment-emails";
import { NETWORK_COMMENT_CAP } from "~/app/services/stories/comment-likes";
import { moderateComment } from "~/app/services/stories/comments";
import { importManuscript } from "~/app/services/stories/import";
import { readManuscript } from "~/app/services/stories/manuscript";
import { migratedDatabase } from "~/app/test/d1";
import { bindModels } from "~/app/test/models";
import { seedAdmin, seedUser, signedInCookie } from "~/app/test/session";
import { SIGNED_IN_COOKIE } from "~/config/signed-in";
import { blockAnchor } from "~/resources/components/stories/story-block";
import routes from "~/routes/web";

/** A slug only this file's story uses. */
const SLUG = `comments-${generateUUID().slice(0, 8)}`;

/** The session secret the test router signs cookies and honeypot tokens with. */
const SECRET = "test";

/** A full `App.Env` over the real bindings, with the secrets a local run cannot read. */
function environment(): App.Env {
	return {
		IS_PROD: false,
		CLIENT_ID: "test",
		CLIENT_SECRET: "test",
		COOKIE_SESSION_SECRET: SECRET,
		AUTH: env.AUTH,
		REDIRECTS: env.REDIRECTS,
		CACHE: env.CACHE,
		MCP_RATE_LIMITER: undefined,
		waitUntil: () => {},
	};
}

/** Each request comes from its own address, so the per-network budgets never run out mid-file. */
let address = 0;

/** Sends one request through the router, the way the Worker entrypoint does. */
function fetchPath(path: string, init: RequestInit = {}) {
	address += 1;
	return fetchFrom(`198.51.${Math.floor(address / 250)}.${address % 250}`, path, init);
}

/** Sends one request from the network at `ip`. */
function fetchFrom(ip: string, path: string, init: RequestInit = {}) {
	let headers = new Headers(init.headers);
	headers.set("cf-connecting-ip", ip);
	return createWebRouter(environment()).fetch(
		new Request(new URL(path, "https://blog.test"), { ...init, headers }),
	);
}

/** A comment form's fields as the thread renders them, opened long enough ago to pass the timing check. */
async function formFields(): Promise<Record<string, string>> {
	let fields = unwrap(await commentHoneypot(SECRET).issue({ now: new Date(Date.now() - 10_000) }));
	return { [fields.tokenField]: fields.token, [fields.trapField]: "" };
}

/**
 * Posts a form as a browser on this site would, signed in as `cookie` when given: from a
 * thread's frame, as the reading page sends it, unless `frame` is false.
 */
async function post(
	path: string,
	fields: Record<string, string>,
	cookie?: string,
	site = "same-origin",
	frame = true,
) {
	let body = new FormData();
	for (let [name, value] of Object.entries(fields)) body.set(name, value);
	let headers: Record<string, string> = { "sec-fetch-site": site };
	if (frame) headers["x-remix-frame"] = "true";
	if (site !== "same-origin") headers.origin = "https://elsewhere.com";
	if (cookie) headers.cookie = cookie;
	return fetchPath(path, { method: "POST", body, headers });
}

/** The published thread, as the edge caches it for every reader. */
async function published(path: string): Promise<string> {
	let response = await fetchPath(`${path}${path.includes("?") ? "&" : "?"}frame`);
	expect(response.status).toBe(200);
	expect(response.headers.get("cache-control")).toBe(PUBLISHED_COMMENTS);
	expect(response.headers.get("cache-tag")).toMatch(/^comments:/);
	return response.text();
}

/** A thread as one reader sees it, signed in as `cookie` or anonymously; never cached. */
async function thread(path: string, cookie?: string): Promise<string> {
	let response = await fetchPath(`${path}${path.includes("?") ? "&" : "?"}frame&you`, {
		headers: cookie ? { cookie } : {},
	});
	expect(response.status).toBe(200);
	expect(response.headers.get("cache-control")).toBe("no-store");
	return response.text();
}

/** The id of the comment a write's redirect brings into view. */
function commentIdOf(response: Response): string {
	let location = response.headers.get("location") ?? "";
	let match = /comment=([0-9a-f-]+)/.exec(location);
	expect(match, location).not.toBeNull();
	return match![1]!;
}

let db: Database;
let models: BlogModels;
let adminCookie = "";
let chapterPath = "";
let scheduledPath = "";
let chapterId = "";

/** Signs a new guest in and answers their session cookie and id. */
async function newGuest(): Promise<{ cookie: string; id: string }> {
	let id = await seedUser(db, "guest");
	return { id, cookie: await signedInCookie(id, SECRET, { secondStep: false }) };
}

beforeAll(async () => {
	db = await migratedDatabase();
	models = bindModels(db);
	adminCookie = await signedInCookie(await seedAdmin(db), SECRET);
	let story = unwrap(await models.stories.create({ slug: SLUG, title: "A Story Discussed" }));
	let manuscript = unwrap(
		readManuscript(
			"# Chapter One - Part: Opening\n\nThe first paragraph, about the shop.\n\nThe second paragraph, about the robes.\n\n# Chapter Two - Part: Later\n\nSecond.\n",
		),
	);
	unwrap(await importManuscript(models, story, manuscript));
	let past = new Date(Date.now() - 60_000).toISOString();
	unwrap(await models.stories.update(story.id, { published_at: past }));
	let [first, second] = await models.chapters.inStory(story.id);
	chapterId = first!.id;
	unwrap(await models.chapters.update(first!.id, { status: "published", published_at: past }));
	unwrap(
		await models.chapters.update(second!.id, {
			status: "published",
			published_at: "2999-01-01T09:00:00.000Z",
		}),
	);
	chapterPath = routes.chapterComments.index.href({ story: SLUG, chapter: `1-${first!.slug}` });
	scheduledPath = routes.chapterComments.index.href({ story: SLUG, chapter: `2-${second!.slug}` });
});

describe("chapter comments", () => {
	test("keep the published thread the same for every reader, and each reader's thread apart", async () => {
		let guest = await newGuest();
		let held = await post(
			chapterPath,
			{ ...(await formFields()), body: "Mine alone until approved" },
			guest.cookie,
		);
		expect(held.status).toBe(303);
		let shared = await published(chapterPath);
		expect(shared).not.toContain("Mine alone until approved");
		expect(shared).not.toContain('name="body"');
		expect(shared).toContain('class="comment-form comment-shell"');
		let own = await thread(chapterPath, guest.cookie);
		expect(own.match(/<p>Mine alone until approved<\/p>/g)).toHaveLength(1);
		expect(own).toContain('name="body"');
		expect(own).toContain("Delete comment");
		expect(await thread(chapterPath)).toContain("Sign in to comment");
	});

	test("answer a write from a frame with the reader's thread, and one from its page with the page", async () => {
		let framed = await post(
			chapterPath,
			{ ...(await formFields()), body: "Sent from the frame" },
			adminCookie,
		);
		expect(framed.headers.get("location")).toMatch(
			new RegExp(`^${chapterPath}\\?frame&you&comment=[0-9a-f-]+$`),
		);
		let shown = await fetchPath(framed.headers.get("location")!, {
			headers: { cookie: adminCookie },
		});
		expect(shown.headers.get("cache-control")).toBe("no-store");
		expect(await shown.text()).toMatch(/<li id="comment-[0-9a-f-]+" class="comment new"/);

		let paged = await post(
			chapterPath,
			{ ...(await formFields()), body: "Sent from the page", view: "page" },
			adminCookie,
			"same-origin",
			false,
		);
		expect(paged.headers.get("location")).toMatch(new RegExp(`^${chapterPath}#comment-`));
	});

	test("hold the comment box's place while the thread loads, so nothing moves when it arrives", async () => {
		let page = await (await fetchPath(chapterPath.replace(/\/comments$/, ""))).text();
		let section = page.slice(page.indexOf('id="comments"'));
		expect(section).toContain(
			'<div class="comment-composer"><div class="comment-form comment-shell">',
		);
		expect(section).toContain(`href="${chapterPath}"`);
		expect(await published(chapterPath)).toMatch(
			/class="comment-composer">(?:<!--[^>]*-->)*<div class="comment-shell-open">/,
		);
	});

	test("give a refused comment back in its box rather than losing it", async () => {
		let fresh = unwrap(await commentHoneypot(SECRET).issue({ now: new Date() }));
		let fields = { [fresh.tokenField]: fresh.token, [fresh.trapField]: "" };
		let framed = await post(chapterPath, { ...fields, body: "Typed far too fast" }, adminCookie);
		expect(framed.status).toBe(422);
		expect(framed.headers.get("cache-control")).toBe("no-store");
		let shown = await framed.text();
		expect(shown).toContain(">Typed far too fast</textarea>");
		expect(shown).toContain("Something went wrong and the comment was not saved");

		let paged = await post(
			chapterPath,
			{ ...fields, body: "Typed far too fast", view: "page" },
			adminCookie,
			"same-origin",
			false,
		);
		expect(paged.status).toBe(303);
		expect(paged.headers.get("location")).toContain("notice=failed");
	});

	test("answer a reply in the same thread, starting with whom it answers", async () => {
		let top = commentIdOf(
			await post(chapterPath, { ...(await formFields()), body: "Top of the thread" }, adminCookie),
		);
		let reader = await newGuest();
		let reply = commentIdOf(
			await post(
				chapterPath,
				{ ...(await formFields()), body: "A first answer", parent: top },
				reader.cookie,
			),
		);
		unwrap(await models.storyComments.update(reply, { status: "published" }));

		let shown = await thread(`${chapterPath}?focus=reply:${reply}`, adminCookie);
		expect(shown).toContain(`id="reply-${reply}-body"`);
		expect(shown).toMatch(/Replying to <strong>[^<]+<\/strong>/);
		expect(shown).toMatch(new RegExp(`id="reply-${reply}-body"[^>]*>@guest-[^ ]+ </textarea>`));

		let answer = commentIdOf(
			await post(
				chapterPath,
				{ ...(await formFields()), body: "@guest a second", parent: top, answering: reply },
				adminCookie,
			),
		);
		expect((await models.storyComments.find(answer))?.parent_id).toBe(top);

		let fresh = unwrap(await commentHoneypot(SECRET).issue({ now: new Date() }));
		let refused = await post(
			chapterPath,
			{
				[fresh.tokenField]: fresh.token,
				[fresh.trapField]: "",
				body: "Kept for its box",
				parent: top,
				answering: reply,
			},
			adminCookie,
		);
		expect(refused.status).toBe(422);
		expect(await refused.text()).toMatch(
			new RegExp(
				`<details open data-keep-open[^>]*>(?:(?!</details>).)*id="reply-${reply}-body"[^>]*>Kept for its box</textarea>`,
				"s",
			),
		);
	});

	test("keep the chapter's box compact: the name beside the button and no paragraph hint", async () => {
		let chapter = await thread(chapterPath, adminCookie);
		expect(chapter).not.toContain("press the bubble");
		expect(chapter).not.toContain("Commenting as");
		expect(chapter).toMatch(/class="comment-buttons".*?class="comment-as">as <strong>/s);
		expect(chapter).toMatch(/<label[^>]*class="comment-sr"[^>]*>Your comment<\/label>/);
	});

	test("put the chapter's box above its comments, newest first, and a paragraph's below", async () => {
		await post(chapterPath, { ...(await formFields()), body: "Older of the two" }, adminCookie);
		await post(chapterPath, { ...(await formFields()), body: "Newer of the two" }, adminCookie);
		let chapter = await thread(chapterPath, adminCookie);
		expect(chapter.indexOf('class="comment-composer"')).toBeLessThan(
			chapter.indexOf('class="comment-list"'),
		);
		expect(chapter.indexOf("Newer of the two")).toBeLessThan(chapter.indexOf("Older of the two"));

		let [first] = await models.chapterBlocks.inChapter(chapterId);
		let anchor = blockAnchor(first!.id);
		await post(
			chapterPath,
			{ ...(await formFields()), body: "Para older", block: anchor },
			adminCookie,
		);
		await post(
			chapterPath,
			{ ...(await formFields()), body: "Para newer", block: anchor },
			adminCookie,
		);
		let paragraph = await thread(`${chapterPath}?block=${anchor}`, adminCookie);
		expect(paragraph.indexOf('class="comment-list"')).toBeLessThan(
			paragraph.indexOf('class="comment-composer"'),
		);
		expect(paragraph.indexOf("Para older")).toBeLessThan(paragraph.indexOf("Para newer"));
	});

	test("open a reply already in the reader's thread, with the cursor bound for it", async () => {
		let parent = commentIdOf(
			await post(chapterPath, { ...(await formFields()), body: "Ask me anything" }, adminCookie),
		);
		let shown = await thread(`${chapterPath}?focus=reply:${parent}`, adminCookie);
		expect(shown).toMatch(/<details open data-keep-open[^>]* class="comment-reply">/);
		expect(shown).toContain(`reply-${parent}-body`);
		expect(await thread(`${chapterPath}?focus=compose`)).toContain('id="sign-in-end"');
	});

	test("send a reader who is not signed in to the login and store nothing", async () => {
		let before = await models.storyComments.query().count();
		let response = await post(chapterPath, { ...(await formFields()), body: "Hello there" });
		expect(response.status).toBe(303);
		expect(response.headers.get("location")).toMatch(/^\/login\?next=/);
		expect(await models.storyComments.query().count()).toBe(before);
		expect(await thread(chapterPath)).toContain("Sign in to comment");
	});

	test("refuse a comment on a chapter readers cannot open yet", async () => {
		let guest = await newGuest();
		let response = await post(
			scheduledPath,
			{ ...(await formFields()), body: "Too soon" },
			guest.cookie,
		);
		expect(response.status).toBe(404);
		expect((await fetchPath(`${scheduledPath}?frame`)).status).toBe(404);
	});

	test("refuse a comment sent from another site", async () => {
		let guest = await newGuest();
		let before = await models.storyComments.query().count();
		let response = await post(
			chapterPath,
			{ ...(await formFields()), body: "Forged elsewhere" },
			guest.cookie,
			"cross-site",
		);
		expect(response.status).toBeGreaterThanOrEqual(400);
		expect(await models.storyComments.query().count()).toBe(before);
	});

	test("hold a new reader's comment for its writer and the CMS until it is approved", async () => {
		let writer = await newGuest();
		let other = await newGuest();
		let response = await post(
			chapterPath,
			{ ...(await formFields()), body: "My very first comment here" },
			writer.cookie,
		);
		expect(response.status).toBe(303);
		expect(response.headers.get("location")).toContain("notice=held");
		let id = commentIdOf(response);

		let own = await thread(chapterPath, writer.cookie);
		expect(own).toContain("My very first comment here");
		expect(own).toContain("Waiting for review");
		expect(own).toContain("Only you can see this until it is approved.");
		expect(await thread(chapterPath, other.cookie)).not.toContain("My very first comment here");
		expect(await thread(chapterPath)).not.toContain("My very first comment here");

		let queue = await fetchPath(routes.cms.comments.index.href(), {
			headers: { cookie: adminCookie },
		});
		expect(await queue.text()).toContain("My very first comment here");

		let approved = await post(
			routes.cms.comments.update.href({ id }),
			{ _method: "PUT", decision: "approve", status: "pending" },
			adminCookie,
		);
		expect(approved.status).toBe(303);
		let shown = await thread(chapterPath);
		expect(shown).toContain("My very first comment here");
		expect(shown).not.toContain("Waiting for review");
	});

	test("publish the author's comment at once with the Author badge", async () => {
		let response = await post(
			chapterPath,
			{ ...(await formFields()), body: "Thanks for reading, everyone" },
			adminCookie,
		);
		expect(response.headers.get("location")).not.toContain("notice=held");
		let shown = await thread(chapterPath);
		expect(shown).toContain("Thanks for reading, everyone");
		expect(shown).toContain("comment-badge");
	});

	test("keep a paragraph comment's quote after the paragraph is gone", async () => {
		let [, block] = await models.chapterBlocks.inChapter(chapterId);
		let anchor = blockAnchor(block!.id);
		let response = await post(
			chapterPath,
			{ ...(await formFields()), body: "This line about robes!", block: anchor },
			adminCookie,
		);
		expect(response.headers.get("location")).toContain(`?block=${anchor}&frame&you&comment=`);
		let id = commentIdOf(response);
		let stored = await models.storyComments.find(id);
		expect(stored?.block_id).toBe(block!.id);
		expect(stored?.quote).toBe("The second paragraph, about the robes.");

		let paragraph = await thread(`${chapterPath}?block=${anchor}`);
		expect(paragraph).toContain("This line about robes!");
		let counts = await fetchPath(
			routes.chapterCommentCounts.href({ story: SLUG, chapter: chapterPath.split("/")[3]! }),
		);
		let { counts: byParagraph } = (await counts.json()) as { counts: Record<string, number> };
		expect(byParagraph[anchor]).toBe(1);

		await models.chapterBlocks.delete(block!.id);
		expect((await models.storyComments.find(id))?.block_id).toBeNull();
		let chapter = await thread(chapterPath);
		expect(chapter).toContain("This line about robes!");
		expect(chapter).toContain("The second paragraph, about the robes.");
	});

	test("mask swearing for every reader while keeping what its writer typed", async () => {
		let writer = await newGuest();
		let id = commentIdOf(
			await post(chapterPath, { ...(await formFields()), body: "Oh. Shit." }, writer.cookie),
		);
		unwrap(await models.storyComments.update(id, { status: "published" }));

		let shared = await thread(chapterPath);
		expect(shared).toContain("<p>Oh. S***.</p>");
		expect(shared).not.toContain("Shit");
		expect(await thread(chapterPath, writer.cookie)).toContain("Oh. Shit.</textarea>");
		expect((await models.storyComments.find(id))?.body).toBe("Oh. Shit.");
	});

	test("hold abuse from a trusted reader, posted or edited in", async () => {
		let writer = await newGuest();
		for (let body of ["First kind note", "Second kind note", "Third kind note"]) {
			let id = commentIdOf(
				await post(chapterPath, { ...(await formFields()), body }, writer.cookie),
			);
			expect(await moderateComment(models, id, "approve")).toBe(true);
		}
		let send = async (body: string) =>
			commentIdOf(await post(chapterPath, { ...(await formFields()), body }, writer.cookie));

		let posted = await send("Just kill yourself");
		expect(await models.storyComments.find(posted)).toMatchObject({
			status: "pending",
			review_reason: "abuse",
		});

		let edited = await send("Fourth kind note, with a damn good shit pun");
		expect((await models.storyComments.find(edited))?.status).toBe("published");
		await post(
			routes.storyComment.update.href({ id: edited }),
			{ _method: "PUT", body: "Just k.y.s" },
			writer.cookie,
		);
		expect(await models.storyComments.find(edited)).toMatchObject({
			status: "pending",
			review_reason: "abuse",
		});
	});

	test("let a reader edit their comment for fifteen minutes only", async () => {
		let writer = await newGuest();
		let id = commentIdOf(
			await post(
				chapterPath,
				{ ...(await formFields()), body: "Typo in this commnet" },
				writer.cookie,
			),
		);
		let edited = await post(
			routes.storyComment.update.href({ id }),
			{ _method: "PUT", body: "Typo in this comment" },
			writer.cookie,
		);
		expect(edited.status).toBe(303);
		expect((await models.storyComments.find(id))?.body).toBe("Typo in this comment");

		let stranger = await newGuest();
		let refused = await post(
			routes.storyComment.update.href({ id }),
			{ _method: "PUT", body: "Hijacked" },
			stranger.cookie,
		);
		expect(refused.status).toBe(404);

		let old = new Date(Date.now() - 16 * 60 * 1000).toISOString();
		unwrap(await models.storyComments.update(id, { created_at: old }));
		let late = await post(
			routes.storyComment.update.href({ id }),
			{ _method: "PUT", body: "Too late now" },
			writer.cookie,
		);
		expect(late.headers.get("location")).toContain("notice=expired");
		expect((await models.storyComments.find(id))?.body).toBe("Typo in this comment");
	});

	test("keep a deleted comment with replies as [deleted], and drop one without", async () => {
		let parent = commentIdOf(
			await post(chapterPath, { ...(await formFields()), body: "A question for all" }, adminCookie),
		);
		let reader = await newGuest();
		let reply = commentIdOf(
			await post(
				chapterPath,
				{ ...(await formFields()), body: "An answer to it", parent },
				reader.cookie,
			),
		);
		expect((await models.storyComments.find(reply))?.parent_id).toBe(parent);
		unwrap(await models.storyComments.update(reply, { status: "published" }));

		let deleted = await post(
			routes.storyComment.destroy.href({ id: parent }),
			{ _method: "DELETE" },
			adminCookie,
		);
		expect(deleted.status).toBe(303);
		let shown = await thread(chapterPath);
		expect(shown).toContain("[deleted]");
		expect(shown).not.toContain("A question for all");
		expect(shown).toContain("An answer to it");

		await post(
			routes.storyComment.destroy.href({ id: reply }),
			{ _method: "DELETE" },
			reader.cookie,
		);
		expect(await models.storyComments.find(reply)).toBeNull();
	});
});

/** Taps a comment's heart as the page's script does, or as a plain form with `script` false. */
async function like(id: string, state: string, cookie?: string, script = true, ip?: string) {
	let body = new FormData();
	body.set("like", state);
	let headers = new Headers({ "sec-fetch-site": "same-origin" });
	if (script) headers.set("accept", "application/json");
	if (cookie) headers.set("cookie", cookie);
	let path = routes.commentLike.href({ id });
	return ip === undefined
		? fetchPath(path, { method: "POST", body, headers })
		: fetchFrom(ip, path, { method: "POST", body, headers });
}

/** The reader cookie a like sets, as the browser sends it back. */
function readerOf(response: Response): string {
	let [cookie] = response.headers.getSetCookie().filter((it) => it.startsWith("story-reader="));
	expect(cookie).toBeDefined();
	return cookie!.split(";")[0]!;
}

/** The heart's button in a thread, from its form's action to its icon. */
function heart(html: string, id: string): string {
	return html.split(`action="${routes.commentLike.href({ id })}"`)[1]!.split("<svg")[0]!;
}

describe("comment likes", () => {
	test("count once per reader, show as theirs alone, and are taken back", async () => {
		let id = commentIdOf(
			await post(chapterPath, { ...(await formFields()), body: "Worth a like" }, adminCookie),
		);
		let first = await like(id, "give");
		expect(first.headers.get("cache-control")).toBe("no-store");
		expect(await first.json()).toEqual({ count: 1, liked: true });
		let reader = readerOf(first);
		expect(await (await like(id, "give", reader)).json()).toEqual({ count: 1, liked: true });
		expect(await (await like(id, "give")).json()).toEqual({ count: 2, liked: true });

		expect(heart(await thread(chapterPath, reader), id)).toContain('aria-pressed="true"');
		expect(heart(await thread(chapterPath), id)).toContain('aria-pressed="false"');
		let shared = heart(await published(chapterPath), id);
		expect(shared).toContain('aria-pressed="false"');
		expect(shared).toContain("Like, 2 likes");

		expect(await (await like(id, "remove", reader)).json()).toEqual({ count: 1, liked: false });
	});

	test("stay the reader's own once they sign in", async () => {
		let id = commentIdOf(
			await post(chapterPath, { ...(await formFields()), body: "Liked, then signed" }, adminCookie),
		);
		let reader = readerOf(await like(id, "give"));
		let guest = await newGuest();
		let both = `${reader}; ${guest.cookie}`;
		expect(await (await like(id, "give", both)).json()).toEqual({ count: 1, liked: true });
		expect(await (await like(id, "remove", both)).json()).toEqual({ count: 0, liked: false });
	});

	test("stop counting past one network's cap", async () => {
		let id = commentIdOf(
			await post(chapterPath, { ...(await formFields()), body: "Everyone at once" }, adminCookie),
		);
		for (let count = 1; count <= NETWORK_COMMENT_CAP; count += 1) {
			await like(id, "give", undefined, true, "203.0.113.7");
		}
		let past = await like(id, "give", undefined, true, "203.0.113.7");
		expect(await past.json()).toEqual({ count: NETWORK_COMMENT_CAP, liked: false });
	});

	test("return a plain form post to the comment in its thread", async () => {
		let id = commentIdOf(
			await post(chapterPath, { ...(await formFields()), body: "Liked by form" }, adminCookie),
		);
		let response = await like(id, "give", undefined, false);
		expect(response.status).toBe(303);
		expect(response.headers.get("location")).toBe(`${chapterPath}#comment-${id}`);
	});

	test("are refused on a held comment, which shows no heart, and for an unknown tap", async () => {
		let guest = await newGuest();
		let held = commentIdOf(
			await post(chapterPath, { ...(await formFields()), body: "Still waiting" }, guest.cookie),
		);
		expect((await like(held, "give")).status).toBe(404);
		expect(await thread(chapterPath, guest.cookie)).not.toContain(
			`action="${routes.commentLike.href({ id: held })}"`,
		);
		unwrap(await models.storyComments.update(held, { status: "published" }));
		expect((await like(held, "love")).status).toBe(422);
	});
});

describe("editing after the first fifteen minutes", () => {
	/** Posts a comment as `cookie` and moves it an hour into the past. */
	async function oldComment(cookie: string, body: string): Promise<string> {
		let id = commentIdOf(await post(chapterPath, { ...(await formFields()), body }, cookie));
		let created_at = new Date(Date.now() - 60 * 60 * 1000).toISOString();
		unwrap(await models.storyComments.update(id, { created_at }));
		return id;
	}

	/** Sends an edit from the thread's frame. */
	function edit(id: string, body: string, cookie: string) {
		let path = routes.storyComment.update.href({ id });
		return post(path, { _method: "PUT", body }, cookie);
	}

	test("works for the author's own comment, which still offers it", async () => {
		let id = await oldComment(adminCookie, "A reply with a tpyo");
		expect(await thread(chapterPath, adminCookie)).toContain("A reply with a tpyo</textarea>");
		await edit(id, "A reply with a typo", adminCookie);
		let saved = await models.storyComments.find(id);
		expect(saved).toMatchObject({ body: "A reply with a typo", status: "published" });
		expect(saved?.edited_at).not.toBeNull();
	});

	test("is over for a reader, and the author cannot edit theirs", async () => {
		let guest = await newGuest();
		let id = await oldComment(guest.cookie, "An hour ago");
		expect(await thread(chapterPath, guest.cookie)).not.toContain("An hour ago</textarea>");
		let answer = await edit(id, "Rewritten", guest.cookie);
		expect(answer.headers.get("location")).toContain("notice=expired");
		expect((await edit(id, "Rewritten", adminCookie)).status).toBe(404);
		expect((await models.storyComments.find(id))?.body).toBe("An hour ago");
	});
});

describe("the signed-in cookie", () => {
	/** The cookie a thread's answer writes for a reader sending `cookie`, or `null` for none. */
	async function written(path: string, cookie = ""): Promise<string | null> {
		let response = await fetchPath(path, { headers: { cookie } });
		await response.body?.cancel();
		let cookies = response.headers.getSetCookie();
		return cookies.find((value) => value.startsWith(`${SIGNED_IN_COOKIE}=`)) ?? null;
	}

	/** Regression: scripts learned who was signed in from storage only the comment form wrote. */
	test("is set for a signed-in reader who lacks it, readable by the page's scripts", async () => {
		let guest = await newGuest();
		let set = await written(`${chapterPath}?frame&you`, guest.cookie);
		expect(set).not.toBeNull();
		expect(set).not.toMatch(/httponly/i);
		let held = `${guest.cookie}; ${set!.split(";")[0]}`;
		expect(await written(`${chapterPath}?frame&you`, held)).toBeNull();
	});

	test("is cleared once the session is gone, and never written for a visitor", async () => {
		expect(await written(`${chapterPath}?frame&you`, `${SIGNED_IN_COOKIE}=MQ==`)).toMatch(
			/max-age=0/i,
		);
		expect(await written(`${chapterPath}?frame&you`)).toBeNull();
	});

	test("stays off the thread the edge caches for everyone", async () => {
		let guest = await newGuest();
		expect(await written(`${chapterPath}?frame`, guest.cookie)).toBeNull();
	});
});

describe("reply emails", () => {
	/** The replies queued for an email while `write` ran. */
	async function queuedBy(write: () => Promise<unknown>): Promise<Array<string>> {
		let send = vi.spyOn(jobQueue, "send");
		try {
			await write();
			return send.mock.calls
				.map(([message]) => JSON.stringify(message))
				.filter((message) => message.includes("stories.notifyReply"));
		} finally {
			send.mockRestore();
		}
	}

	test("wait for a held reply's approval, and go out at once for a published one", async () => {
		let parent = commentIdOf(
			await post(chapterPath, { ...(await formFields()), body: "Ask me anything" }, adminCookie),
		);
		let guest = await newGuest();
		let held = "";
		let whileHeld = await queuedBy(async () => {
			let fields = { ...(await formFields()), body: "Who wins?", parent };
			held = commentIdOf(await post(chapterPath, fields, guest.cookie));
		});
		expect(whileHeld).toHaveLength(0);

		let approved = await queuedBy(() =>
			post(
				routes.cms.comments.update.href({ id: held }),
				{ _method: "PUT", decision: "approve", status: "pending" },
				adminCookie,
			),
		);
		expect((await models.storyComments.find(held))?.status).toBe("published");
		expect(approved).toHaveLength(1);
		expect(approved[0]).toContain(held);

		let answered = await queuedBy(async () =>
			post(chapterPath, { ...(await formFields()), body: "You will see", parent }, adminCookie),
		);
		expect(answered).toHaveLength(1);
	});

	test("stop from the link's page signed out, and start again there", async () => {
		let guest = await newGuest();
		let path = new URL(unwrap(await replyEmailsUrl(SECRET, guest.id))).pathname;
		let page = await fetchPath(path);
		expect(page.headers.get("cache-control")).toBe("no-store");
		expect(await page.text()).toContain("Stop the emails");
		expect(await models.storyCommenters.wantsReplyEmails(guest.id)).toBe(true);

		expect((await post(path, { replies: "off" }, undefined, "same-origin", false)).status).toBe(
			303,
		);
		expect(await models.storyCommenters.wantsReplyEmails(guest.id)).toBe(false);
		expect(await (await fetchPath(path)).text()).toContain("Turn them back on");
		await post(path, { replies: "on" }, undefined, "same-origin", false);
		expect(await models.storyCommenters.wantsReplyEmails(guest.id)).toBe(true);
	});

	test("stop on a mailbox provider's one-click request, which sends no cookie or origin", async () => {
		let guest = await newGuest();
		let path = new URL(unwrap(await replyEmailsUrl(SECRET, guest.id))).pathname;
		let response = await fetchPath(path, {
			method: "POST",
			body: new URLSearchParams({ "List-Unsubscribe": "One-Click" }),
		});
		expect(response.status).toBe(200);
		expect(await models.storyCommenters.wantsReplyEmails(guest.id)).toBe(false);
	});

	test("answer 404 to a link this site did not sign", async () => {
		let path = routes.replyEmails.index.href({ token: "made-up" });
		expect((await fetchPath(path)).status).toBe(404);
	});
});

describe("story comments", () => {
	test("take a comment on the story itself, apart from its chapters", async () => {
		let path = routes.storyComments.index.href({ story: SLUG });
		let response = await post(
			path,
			{ ...(await formFields()), body: "The whole story so far" },
			adminCookie,
		);
		expect(response.headers.get("location")).toMatch(new RegExp(`^${path}\\?frame&you&comment=`));
		expect(await thread(path)).toContain("The whole story so far");
		expect(await thread(chapterPath)).not.toContain("The whole story so far");
	});
});
